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
