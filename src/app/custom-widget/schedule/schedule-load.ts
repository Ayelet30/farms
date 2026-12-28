export type LoadStatus = 'unready' | 'loading' | 'ready' | 'empty' | 'error' | 'forbidden';

export function failureStatus(error: unknown): 'forbidden' | 'error' {
  const e = error as { status?: number; code?: string } | null;
  return e?.status === 401 || e?.status === 403 || e?.code === '42501' ? 'forbidden' : 'error';
}

// Supabase builders support abortSignal. For other promises guard the continuation.
export async function checked<T extends PromiseLike<unknown>>(request: T, signal: AbortSignal): Promise<Awaited<T>> {
  signal.throwIfAborted();
  const builder = request as T & { abortSignal?: (signal: AbortSignal) => T };
  const value = await (builder.abortSignal?.(signal) ?? request);
  signal.throwIfAborted();
  return value;
}

/** One lane per mounted page. Only pending reads are shared, never settled data. */
export class ScheduleLoad {
  status: LoadStatus = 'unready';
  private pending?: { key: string; controller: AbortController; result: Promise<void> };
  private closed = false;

  get signal() { return this.pending?.controller.signal; }
  get busy() { return this.status === 'loading'; }
  get failed() { return this.status === 'error' || this.status === 'forbidden'; }
  get message() {
    return this.status === 'forbidden' ? 'אין הרשאה לצפות בלוח זה.' :
      this.status === 'error' ? 'טעינת הלוח נכשלה. לחצו על רענון כדי לנסות שוב.' : '';
  }

  run(key: string, read: (signal: AbortSignal) => Promise<number>): Promise<void> {
    if (this.closed) return Promise.resolve();
    if (this.pending?.key === key) return this.pending.result;
    this.invalidate();
    const controller = new AbortController();
    const { signal } = controller;
    this.status = 'loading';
    const result = Promise.resolve().then(async () => {
      if (signal.aborted) return;
      try {
        const size = await read(signal);
        if (!signal.aborted) this.status = size ? 'ready' : 'empty';
      } catch (error) {
        if (signal.aborted) return;
        this.status = failureStatus(error);
        // Stop siblings of a failed parallel read as well.
        controller.abort();
      } finally {
        if (this.pending?.controller === controller) this.pending = undefined;
      }
    });
    this.pending = { key, controller, result };
    return result;
  }

  filtered(size: number) {
    if (this.status === 'ready' || this.status === 'empty') this.status = size ? 'ready' : 'empty';
  }

  invalidate() {
    this.pending?.controller.abort();
    this.pending = undefined;
    this.status = 'unready';
  }

  close() {
    this.closed = true;
    this.invalidate();
  }
}
