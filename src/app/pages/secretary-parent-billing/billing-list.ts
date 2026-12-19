import type { ListParentChargesOpts, ParentChargeRow, PaymentsService } from '../../services/payments.service';
import type { dbTenant } from '../../services/supabaseClient.service';

type Db = ReturnType<typeof dbTenant>;
export type BillingRow = ParentChargeRow & {
  hasPaymentMethod?: boolean;
  hasExpiredPaymentMethod?: boolean;
  paymentBlockReason?: string | null;
  collectedPaymentMethod?: string | null;
  failure_reason?: string | null;
};

// PostgREST may return fewer rows than the requested range.
async function readPages<T>(read: (offset: number) => Promise<{ rows: T[]; count: number | null }>) {
  const rows: T[] = [];
  for (;;) {
    const page = await read(rows.length);
    rows.push(...page.rows);
    if (page.count == null || rows.length >= page.count) return rows;
    if (!page.rows.length) throw new Error('טעינת החיובים לא הושלמה. יש לרענן את הרשימה.');
  }
}

// Bound the length of IN filters and the number of simultaneous requests.
async function batches<T>(ids: string[], read: (ids: string[]) => Promise<T[]>): Promise<T[]> {
  const result: T[] = [];
  for (let i = 0; i < ids.length; i += 240) {
    const parts = [i, i + 80, i + 160].filter(n => n < ids.length);
    const pages = await Promise.all(parts.map(n => read(ids.slice(n, n + 80))));
    result.push(...pages.flat());
  }
  return result;
}

async function relatedRows<T>(query: () => any): Promise<T[]> {
  return readPages<T>(async offset => {
    const { data, count, error } = await query().range(offset, offset + 499);
    if (error) throw error;
    return { rows: data ?? [], count };
  });
}

export async function readBillingRows(
  payments: PaymentsService, db: Db, opts: ListParentChargesOpts,
  isExpired: (profile: any) => boolean,
): Promise<BillingRow[]> {
  const read = (options: ListParentChargesOpts) => readPages<ParentChargeRow>(
    offset => payments.listParentCharges({ ...options, offset, limit: 500 })
  );
  const rows = opts.chargeIds
    ? await batches(opts.chargeIds, chargeIds => read({ ...opts, chargeIds }))
    : await read(opts);
  if (new Set(rows.map(c => c.id)).size !== rows.length) {
    throw new Error('הרשימה השתנתה בזמן הטעינה. יש לרענן אותה.');
  }

  const parents = [...new Set(rows.map(c => c.parent_uid))];
  const paid = rows.filter(c => c.paid_agorot > 0).map(c => c.id);
  const [profiles, receipts] = await Promise.all([
    batches(parents, ids => relatedRows<{parent_uid: string}>(() => db.from('payment_profiles')
      .select('parent_uid,expiry_month,expiry_year', { count: 'exact' })
      .in('parent_uid', ids).eq('active', true).order('id'))),
    batches(paid, ids => relatedRows<{charge_id: string; payment_method: string; method: string}>(() =>
      db.from('payments').select('charge_id,payment_method,method', { count: 'exact' })
        .in('charge_id', ids).order('date', { ascending: false }).order('id'))),
  ]);
  const hasCard = new Set(profiles.map(p => p.parent_uid));
  const valid = new Set(profiles.filter(p => !isExpired(p)).map(p => p.parent_uid));
  const methods = new Map<string, string>();
  for (const p of receipts) {
    if (!methods.has(p.charge_id)) methods.set(p.charge_id, p.payment_method || p.method);
  }
  return rows.map(row => {
    const hasPaymentMethod = hasCard.has(row.parent_uid);
    const hasExpiredPaymentMethod = hasPaymentMethod && !valid.has(row.parent_uid);
    return {
      ...row, hasPaymentMethod, hasExpiredPaymentMethod,
      collectedPaymentMethod: methods.get(row.id),
      paymentBlockReason: !hasPaymentMethod ? 'אין כרטיס פעיל' : hasExpiredPaymentMethod ? 'כרטיס פג תוקף' : null,
    };
  });
}

// Load names only when the secretary searches by child. Never recalculate charges for a search.
export async function readChargeChildren(db: Db, ids: string[]) {
  const names = new Map<string, Set<string>>();
  const details = await batches(ids, batch => relatedRows<{charge_id: string; child_name: string}>(() =>
    db.from('charge_details_with_office_note').select('charge_id,child_name', { count: 'exact' })
      .in('charge_id', batch).not('child_name', 'is', null).order('charge_id').order('id')));
  for (const { charge_id, child_name } of details) {
    if (!names.has(charge_id)) names.set(charge_id, new Set());
    names.get(charge_id)!.add(child_name);
  }
  return new Map([...names].map(([id, children]) => [id, [...children].join(' · ')]));
}
