import { LessonSettlements, financialLabels, voided, type Adjustment, type Credit, type Evidence,
  type FinancialState, type Occurrence, type RawCharge, type Receipt, type Settlement } from './lesson-settlements';

// Amounts are always from this child's lines or documents. The settlement state
// belongs to the charge, which may also cover siblings.
export interface LessonItem {
  id?: string;
  child_id: string;
  lesson_id: string;
  occur_date: string;
  charge_id: string | null;
  amount_agorot: number | null;
}
export interface ChildInvoice {
  id: string;
  child_id: string;
  charge_id: string;
  payment_id: string;
  document_number: string | null;
  created_at: string;
  amount_agorot: number;
  invoice_storage_bucket: string | null;
  invoice_storage_path: string | null;
  invoice_url: string | null;
  tranzila_pdf_url: string | null;
}
interface InvoicePayment {
  parent_uid?: string;
  amount?: number;
  id: string;
  charge_id: string;
  date: string;
  payment_method: string | null;
}
export interface Charge {
  parent_uid?: string;
  paymentVerified?: boolean;
  charge_amount_agorot?: number;
  id: string;
  status: string;
  paid_agorot: number;
  credits_agorot: number;
  remaining_agorot: number;
}
export interface LessonPayment {
  label: string;
  state: FinancialState;
  settlement?: Settlement;
  net?: number | null;
  outstanding?: number | null;
  amount: number | null;
  invoices: ChildInvoice[];
}

export async function readAllPages<T>(query: () => any): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, count, error } = await query().range(rows.length, rows.length + 249);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    if (count != null && rows.length >= count) return rows;
  }
}

function paymentState(charge: Charge | undefined): Pick<LessonPayment, 'label' | 'state'> {
  if (!charge) return { label: 'לא ידוע', state: 'review' };
  const status = charge.status?.toLowerCase();
  if (['cancelled', 'canceled', 'void'].includes(status)) return { label: 'חיוב בוטל', state: 'none' };
  if (status === 'draft') return { label: 'טיוטה', state: 'open' };
  if (status === 'failed') return { label: 'חיוב נכשל', state: 'open' };
  // As in parent billing, credits reduce the outstanding balance.
  const remaining = charge.charge_amount_agorot == null ? charge.remaining_agorot
    : Math.max(0, charge.charge_amount_agorot - (charge.paid_agorot ?? 0) - (charge.credits_agorot ?? 0));
  if (remaining > 0 && (status === 'partial' || charge.paid_agorot > 0))
    return { label: 'חיוב שולם חלקית', state: 'open' };
  if (remaining === 0 && charge.credits_agorot > 0)
    return { label: 'נסגר עם זיכוי', state: 'settled' };
  if (remaining === 0 && (status === 'paid' || (charge.charge_amount_agorot ?? 0) > 0))
    return charge.paid_agorot > 0
      ? { label: 'שולם', state: 'paid' }
      : { label: 'נסגר ללא גבייה', state: 'settled' };
  if (status === 'open' || status === 'pending' || status === 'unpaid') return { label: 'ממתין לתשלום', state: 'open' };
  return { label: 'לבדיקה', state: 'review' };
}

export class ChildLedger {
  readonly invoices: ChildInvoice[];
  readonly payments = new Map<ChildInvoice, InvoicePayment>();
  readonly byOccurrence = new Map<string, LessonPayment>();
  readonly byCharge = new Map<string, LessonItem[]>();

  private readonly settlements?: LessonSettlements;
  private readonly lines = new Map<string,LessonItem>();
  readonly missing: string[];

  // One immutable evidence snapshot per ledger refresh. Flags may be edited
  // in place, so key the cache by the current occurrence and decision fields.
  private readonly resolved = new WeakMap<Occurrence,{ signature: string; result: LessonPayment }>();
  forLesson(row: Occurrence): LessonPayment | undefined {
    if (row.childId !== this.childId) return { state: 'review', label: financialLabels.review, amount: null, invoices: [] };
    const key = row.lessonId + '_' + row.occurDate;
    const originalKey = row.lessonId + '_' + row.exceptionDate;
    const effective = this.byOccurrence.get(key);
    const original = row.exceptionDate && originalKey !== key ? this.byOccurrence.get(originalKey) : undefined;
    const base = effective ?? original;
    if (!base || !this.settlements) return base;
    const line = this.lines.get(effective ? key : originalKey);
    if (!line || (effective && original)) return { ...base, state: 'review', label: financialLabels.review };
    const signature = [row.childId,key,originalKey,row.isCancellation,row.isBillable,row.cancellation?.id,row.cancellation?.is_billable].join('|');
    const cached = this.resolved.get(row);
    if (cached?.signature === signature) return cached.result;
    const result = this.settlements.resolve(row,line,base);
    this.resolved.set(row,{ signature, result });
    return result;
  }

  constructor(private readonly childId: string, items: LessonItem[], invoices: ChildInvoice[], charges: Charge[],
              readonly itemsError = false, readonly invoicesError = false, readonly chargesError = false, payments: InvoicePayment[] = [],
              evidence?: Evidence) {
    this.missing = evidence?.missing ?? [];
    if (evidence) this.settlements = new LessonSettlements(childId,evidence,charges);
    this.invoices = invoices.filter(i => i.child_id === childId);
    const transactions = new Map(payments.map(p => [p.id, p]));
    for (const invoice of this.invoices) {
      const tx = transactions.get(invoice.payment_id);
      if (tx && tx.charge_id === invoice.charge_id) this.payments.set(invoice, tx);
    }
    const raw = new Map(evidence?.charges.map(h => [h.id,h]));
    const states = new Map(charges.map(c => {
      const status = raw.get(c.id)?.status;
      return [c.id, paymentState(status && (status === 'draft' || voided(status)) ? { ...c, status } : c)];
    }));
    const groups = new Map<string, LessonItem[]>();
    for (const item of items) {
      if (item.child_id !== childId) continue;
      const key = item.lesson_id + '_' + item.occur_date;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
      if (item.charge_id) {
        if (!this.byCharge.has(item.charge_id)) this.byCharge.set(item.charge_id, []);
        this.byCharge.get(item.charge_id)!.push(item);
      }
    }
    for (const [key, lines] of groups) {
      const active = lines.filter(i => !i.charge_id || states.get(i.charge_id)?.state !== 'none');
      const candidates = active.length ? active : lines;
      const ids = new Set(candidates.map(i => i.charge_id));
      const id = candidates[0].charge_id;
      const state = ids.size > 1 ? { label: 'מספר חיובים', state: 'review' as const }
        : (id && states.get(id)) || paymentState(undefined);
      if (candidates.length === 1) this.lines.set(key,candidates[0]);
      this.byOccurrence.set(key, {
        ...state,
        amount: ids.size === 1 && candidates.every(i => Number.isSafeInteger(i.amount_agorot))
          ? candidates.reduce((sum, i) => sum + i.amount_agorot!, 0) / 100 : null,
        invoices: this.invoices.filter(i => i.charge_id && ids.has(i.charge_id)),
      });
    }
  }
}

export async function readChildLedger(db: any, id: string, readInvoices: () => Promise<ChildInvoice[]>,
    schema: () => string = () => ''): Promise<ChildLedger> {
  const [lines, documents] = await Promise.allSettled([
    readAllPages<LessonItem>(() => db.from('lesson_billing_items')
      .select('id,lesson_id,occur_date,child_id,charge_id,amount_agorot', { count: 'exact' })
      .eq('child_id', id).order('occur_date').order('lesson_id').order('charge_id').order('id')),
    readInvoices(),
  ]);
  const items = lines.status === 'fulfilled' ? lines.value.filter(i => i.child_id === id) : [];
  const invoices = documents.status === 'fulfilled' ? documents.value.filter(i => i.child_id === id) : [];
  const missing: string[] = [];
  const read = async <T>(name: string, fetch: () => Promise<T[]>): Promise<T[]> => {
    try { return await fetch(); }
    catch { missing.push(name); return []; }
  };
  const batch = async <T>(table: string, fields: string, field: string, values: string[]) => {
    const rows: T[] = [];
    const unique = [...new Set(values.filter(Boolean))];
    for (let i = 0; i < unique.length; i += 60) {
      rows.push(...await readAllPages<T>(() => db.from(table).select(fields, { count: 'exact' })
        .in(field, unique.slice(i, i + 60)).order('id')));
    }
    return rows;
  };
  const linked = items.some(i => i.id && i.charge_id);
  const rawFields = 'id,status,amount_agorot,billing_month,currency,parent_uid';
  const sourceIds = items.flatMap(i => i.charge_id ? [i.charge_id] : []);
  const [raw,adjustments,receipts] = await Promise.all([
    linked ? read('חיובים', () => batch<RawCharge>('charges',rawFields,'id',sourceIds)) : [],
    linked ? read('קיזוזים', () => readAllPages<Adjustment>(() => db.from('charge_items')
      .select('id,child_id,parent_uid,charge_id,item_code,item_date,related_lesson_id,source_table,source_id,quantity,amount_agorot,exception_id:metadata->>exception_id,source_charge_id:metadata->>source_charge_id,original:metadata->>original', { count: 'exact' })
      .eq('child_id',id).lt('amount_agorot',0).or('item_code.eq.prior_month_lesson_credit,source_table.eq.parent_credits').order('id'))) : [],
    linked && schema() === 'bereshit_farm' ? read('החזרים', async (): Promise<Receipt[]> => {
      const result = await db.rpc('child_lesson_receipts', { p_child_id: id });
      if (result.error || !Array.isArray(result.data)) throw new Error('Receipts unavailable');
      return result.data;
    }) : [],
  ]);
  const credits = await read('זיכויים', () => batch<Credit>('parent_credits',
    'id,parent_uid,child_id,amount_agorot,related_charge_id,reason','parent_uid',raw.map(h => h.parent_uid)));
  const targets = new Set(adjustments.map(a => a.charge_id));
  for (const c of credits) {
    if (c.related_charge_id && (!c.child_id || c.child_id === id)) targets.add(c.related_charge_id);
  }
  for (const h of raw) targets.delete(h.id);
  const chargeIds = [...sourceIds,...targets];
  const [destinations,charges,payments] = await Promise.all([
    read('חיובים', () => batch<RawCharge>('charges',rawFields,'id',[...targets])),
    read('יתרות', () => batch<Charge>('v_parent_charges',
      'id,parent_uid,status,charge_amount_agorot,paid_agorot,credits_agorot,remaining_agorot','id',chargeIds)),
    read('תשלומים', () => batch<InvoicePayment>('payments','id,charge_id,parent_uid,date,payment_method,amount',
      'charge_id',[...chargeIds,...invoices.map(i => i.charge_id)])),
  ]);
  const totals = new Map<string,number>();
  for (const p of payments) {
    const key = p.charge_id + '/' + p.parent_uid;
    totals.set(key,(totals.get(key) ?? 0) + (p.amount == null ? NaN : Math.round(Number(p.amount)*100)));
  }
  for (const v of charges) {
    v.paymentVerified = !missing.includes('תשלומים') &&
      (totals.get(v.id + '/' + v.parent_uid) ?? 0) === v.paid_agorot;
  }
  return new ChildLedger(id, items, invoices, charges, lines.status === 'rejected', documents.status === 'rejected',
    missing.includes('יתרות'), payments, linked ? { charges: [...raw,...destinations], adjustments, credits, receipts, missing } : undefined);
}
