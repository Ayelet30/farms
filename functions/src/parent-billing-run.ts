import type { SupabaseClient } from '@supabase/supabase-js';

// Shared by the secretary's manual run and the daily job. Keep this module browser-safe.
type BillingDb = Pick<SupabaseClient<any, string>, 'from' | 'rpc'>;

export function israelBillingDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function billingPeriod(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const iso = (monthIndex: number, d: number) =>
    new Date(Date.UTC(year, monthIndex, d)).toISOString().slice(0, 10);
  const previousEnd = iso(month - 1, 0);
  return {
    day,
    start: iso(month - 1, 1),
    end: iso(month, 0),
    previousStart: iso(month - 2, 1),
    previousEnd,
    previousDate: iso(month - 2, Math.min(day, Number(previousEnd.slice(-2)))),
  };
}

// Supabase can cap a response below the requested page size.
async function readIds(
  read: (offset: number) => PromiseLike<{
    data: Record<string, string>[] | null;
    count: number | null;
    error: unknown;
  }>,
  field: string,
) {
  const ids = new Set<string>();
  let offset = 0;
  while (true) {
    const { data, count, error } = await read(offset);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error('Invalid billing query result');
    for (const row of data) {
      if (row[field]) ids.add(row[field]);
    }
    offset += data.length;
    if (count === null || offset >= count) return ids;
    if (!data.length) throw new Error('Incomplete billing query result');
  }
}

async function unbilledParents(db: BillingDb, month: string, parents: Set<string>) {
  const ids = await readIds(offset =>
    db.rpc('get_unbilled_lessons_for_month', { p_month: month }, { count: 'exact' })
      .order('parent_uid').range(offset, offset + 999), 'parent_uid');
  return new Set([...ids].filter(id => parents.has(id)));
}

export const monthlyBillingSchema = 'bereshit_farm';

interface BillingChange {
  slot?: string;
  scheduleChanged?: boolean;
  paymentPlanId?: string | null;
  fromDay?: string;
  status?: string;
  kind: 'missing' | 'lesson' | 'offset' | 'remove' | 'special' | 'reprice';
  oldPrice?: number;
  newPrice?: number;
  day: string | null;
  amount: number;
  child?: string;
  childName?: string;
  lesson?: string;
  exception?: string;
  description?: string;
}

export interface ClosingLesson {
  source: string;
  sourceCharge: string;
  day: string;
  childName: string;
  original: number;
  prior: number;
  pending: boolean;
  reason: string | null;
  bankRef: string | null;
  bankDate: string | null;
  bankAmount: number;
  note: string | null;
}

export type ClosingOffset = ClosingLesson & { amount: number; manual: number };

export function verifiedClosing(plan: MonthlyPlan, checked: ReadonlySet<string>): boolean {
  const rows = plan.closing ?? [];
  return Array.isArray(rows) && rows.every(row =>
    Number.isSafeInteger(row.amount) && row.amount >= 0 && (!row.amount ||
      (checked.has(row.source) && !row.reason && !row.bankRef && !row.pending && !row.prior &&
        row.original === row.amount + row.manual && row.manual >= 0))) &&
    rows.reduce((sum,row) => sum + row.amount,0) === (plan.closingTotal ?? 0) &&
    (!plan.closingTotal || plan.requiresApproval);
}

export interface MonthlyPlan {
  closing?: ClosingOffset[];
  closingTotal?: number;
  chargeId?: string | null;
  collectionReview?: {
    noBalance?: boolean;
    eligible?: boolean;
    issues?: { childName?: string; day?: string; reason: string }[];
  };
  blockedCancellation?: string;
  history?: {
    month: string;
    chargeId: string | null;
    before: number;
    after: number;
    lines: { day: string; childName: string; reason: string; oldPrice: number; newPrice: number }[];
  }[];
  date: string;
  parentUid: string;
  parentName: string;
  token: string;
  expiresAt?: string;
  before: number;
  after: number;
  remaining: number;
  requiresApproval: boolean;
  protected: boolean;
  created: boolean;
  changes: BillingChange[];
  issues: { reason: string; source: Partial<BillingChange> }[];
}

export interface MonthlyRun {
  date: string;
  mode: 'preview' | 'apply' | 'scheduled';
  plans: MonthlyPlan[];
  failed: { uid: string; message: string }[];
  offsets: number;
  missing: number;
  removed: number;
  remaining: number;
  issues: number;
}

// Each RPC is atomic for one family. Never retry a failed save as a legacy run.
export async function reconcileMonthlyBilling(
  db: BillingDb, date: string,
  request: { mode: 'preview' | 'scheduled' } | { mode: 'apply'; preview: MonthlyRun; approveHistory?: boolean; approvedSources?: ReadonlySet<string> },
  active = () => true,
  currentDb: () => BillingDb = () => db,
): Promise<MonthlyRun> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error('תאריך החיוב אינו תקין');
  }
  const day = billingPeriod(date).day;
  const ids = await readIds(offset =>
    db.from('parents').select('uid', { count: 'exact' })
      .eq('billing_day_of_month', day).order('uid').range(offset, offset + 999), 'uid');
  const tokens = new Map<string, string>();
  let queue = [...ids];
  if (request.mode === 'apply') {
    const preview = request.preview;
    if (preview.plans.some(p => !verifiedClosing(p,request.approvedSources ?? new Set()))) {
      throw new Error('יש לבדוק ולאשר כל קיזוז בנפרד');
    }
    if (preview.plans.some(p => p.requiresApproval) && request.approveHistory !== true) {
      throw new Error('נדרש אישור מפורש לתיקוני עבר');
    }
    const byExpiry = [...preview.plans].sort((a,b) => Date.parse(a.expiresAt!) - Date.parse(b.expiresAt!));
    if (byExpiry.some(p => !(Date.parse(p.expiresAt!) > Date.now()))) {
      throw new Error('תוקף התצוגה פג. יש לחשב מחדש לפני שמירה');
    }
    for (const p of byExpiry) tokens.set(p.parentUid, p.token);
    queue = [...tokens.keys()];
    if (preview.mode !== 'preview' || preview.date !== date || preview.failed.length ||
        ids.size !== tokens.size || [...ids].some(uid => !tokens.get(uid))) {
      throw new Error('רשימת ההורים או התאריך השתנו. יש להציג מחדש את החישוב');
    }
  }
  const result: MonthlyRun = {
    date, mode: request.mode, plans: [], failed: [], offsets: 0, missing: 0, removed: 0,
    remaining: 0, issues: 0,
  };
  async function processFamily(uid: string) {
    if (!active()) throw new Error('החווה השתנתה. הריצה הופסקה');
    try {
      const closing = request.mode === 'apply' && request.preview.plans.some(p => p.parentUid === uid && p.closingTotal);
      const call = () => currentDb().rpc('reconcile_parent_month', {
        p_parent_uid: uid, p_billing_date: date, p_mode: closing ? 'apply_closing' : request.mode, p_expected: tokens.get(uid) ?? null,
        p_approve_history: request.mode === 'apply' && request.approveHistory === true,
      });
      let response = await call();
      // Only retry a confirmed PostgreSQL lock rollback, never an uncertain write.
      for (let retry = 1; response.error?.code === '55P03' && retry <= 2 && active(); retry++) {
        await new Promise(resolve => setTimeout(resolve, 200 * retry));
        if (!active()) break;
        response = await call();
      }
      if (response.error) throw response.error;
      const plan = response.data as MonthlyPlan;
      if (typeof plan?.requiresApproval !== 'boolean' ||
          (request.mode === 'preview' && !Number.isFinite(Date.parse(plan.expiresAt!))) ||
          (request.mode === 'scheduled' && plan.requiresApproval) || plan?.date !== date || plan.parentUid !== uid || !plan.token ||
          !Array.isArray(plan.changes) || !Array.isArray(plan.issues) ||
          ![plan.before, plan.after, plan.remaining].every(Number.isSafeInteger) ||
          (request.mode === 'apply' && plan.token !== tokens.get(uid))) {
        throw new Error('תוצאת חישוב לא תקינה. יש לבדוק את הטיוטה');
      }
      result.plans.push(plan);
      result.remaining += plan.remaining;
      result.offsets += plan.closingTotal ?? 0;
      result.issues += plan.issues.length + (plan.closing ?? []).filter(row => row.manual || row.reason || row.pending).length;
      for (const c of plan.changes) {
        if (c.kind === 'offset') result.offsets -= c.amount;
        if (c.kind === 'missing') result.missing += c.amount;
        if (c.kind === 'remove') result.removed -= c.amount;
      }
    } catch (e: any) {
      result.failed.push({ uid, message: e?.message || 'החישוב נכשל' });
      if (e?.code === 'PGRST202' || e?.code === '42501') {
        if (request.mode === 'apply') {
          // Keep successful families visible after a partial save.
          const index = queue.indexOf(uid);
          result.failed.push(...queue.slice(index + 1).map(uid => ({uid, message: 'לא נשמר עקב הפסקת הריצה'})));
          queue.length = index + 1;
          return;
        }
        throw new Error('מנגנון החישוב אינו זמין לחווה או שאין הרשאה. יש לבדוק את מצב הטיוטות');
      }
    }
  }
  // Previews read independent snapshots. Financial writes remain sequential.
  const width = request.mode === 'preview' ? 4 : 1;
  for (let i = 0; i < queue.length; i += width) {
    await Promise.all(queue.slice(i, i + width).map(processFamily));
  }
  return result;
}

async function calculateCharge(
  db: BillingDb, parentUid: string, date: string, hasMissingLessons: boolean,
) {
  const month = date.slice(0, 7) + '-01';
  const { data: charge, error } = await db.from('charges')
    .select('status')
    .eq('parent_uid', parentUid)
    .eq('billing_month', month)
    .eq('charge_kind', 'monthly')
    .maybeSingle();
  if (error) throw error;

  if (!charge || charge.status === 'draft') {
    const result = await db.rpc('create_monthly_charge_for_parent', {
      p_parent_uid: parentUid, p_billing_date: date,
    });
    if (result.error) throw result.error;
  } else if (hasMissingLessons) {
    // Preserve finalized charges. Only add lessons not already billed.
    const result = await db.rpc('create_missing_lessons_charge_for_parent', {
      p_parent_uid: parentUid, p_month: month,
    });
    if (result.error) throw result.error;
  }
}

export async function runParentBilling(
  db: BillingDb, date: string,
  onError: (date: string, parentUid: string | null, error: unknown) => void,
) {
  const period = billingPeriod(date);
  const parents = await readIds(offset =>
    db.from('parents').select('uid', { count: 'exact' })
      .eq('billing_day_of_month', period.day).order('uid').range(offset, offset + 999), 'uid');
  const result = {
    period, parents: parents.size, previousMissing: 0, previousRemaining: 0,
    previousFailed: 0, currentFailed: 0, verificationFailed: false,
  };
  if (!parents.size) return result;

  const previous = await unbilledParents(db, period.previousStart, parents);
  const current = await unbilledParents(db, period.start, parents);
  result.previousMissing = previous.size;
  for (const uid of previous) {
    try {
      await calculateCharge(db, uid, period.previousDate, true);
    } catch (error) {
      result.previousFailed++;
      onError(period.previousDate, uid, error);
    }
  }

  for (const uid of parents) {
    try {
      await calculateCharge(db, uid, date, current.has(uid));
    } catch (error) {
      result.currentFailed++;
      onError(date, uid, error);
    }
  }

  if (previous.size) {
    try {
      result.previousRemaining = (await unbilledParents(db, period.previousStart, parents)).size;
    } catch (error) {
      result.verificationFailed = true;
      onError(period.previousDate, null, error);
    }
  }
  return result;
}
