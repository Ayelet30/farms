// Amounts are always from this child's lines or documents. The settlement state
// belongs to the charge, which may also cover siblings.
export interface LessonItem {
  child_id: string;
  lesson_id: string;
  occur_date: string;
  charge_id: string | null;
  amount_agorot: number | null;
}
export interface ChildInvoice {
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
  id: string;
  charge_id: string;
  date: string;
  payment_method: string | null;
}
interface Charge {
  charge_amount_agorot?: number;
  id: string;
  status: string;
  paid_agorot: number;
  credits_agorot: number;
  remaining_agorot: number;
}
export interface LessonPayment {
  label: string;
  state: 'paid' | 'settled' | 'open' | 'review' | 'none';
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

  constructor(childId: string, items: LessonItem[], invoices: ChildInvoice[], charges: Charge[],
              readonly itemsError = false, readonly invoicesError = false, readonly chargesError = false, payments: InvoicePayment[] = []) {
    this.invoices = invoices.filter(i => i.child_id === childId);
    const transactions = new Map(payments.map(p => [p.id, p]));
    for (const invoice of this.invoices) {
      const tx = transactions.get(invoice.payment_id);
      if (tx && tx.charge_id === invoice.charge_id) this.payments.set(invoice, tx);
    }
    const states = new Map(charges.map(c => [c.id, paymentState(c)]));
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
      this.byOccurrence.set(key, {
        ...state,
        amount: ids.size === 1 && candidates.every(i => Number.isSafeInteger(i.amount_agorot))
          ? candidates.reduce((sum, i) => sum + i.amount_agorot!, 0) / 100 : null,
        invoices: this.invoices.filter(i => i.charge_id && ids.has(i.charge_id)),
      });
    }
  }
}

export async function readChildLedger(db: any, id: string): Promise<ChildLedger> {
  const [lines, documents] = await Promise.allSettled([
    readAllPages<LessonItem>(() => db.from('lesson_billing_items')
      .select('lesson_id,occur_date,child_id,charge_id,amount_agorot', { count: 'exact' })
      .eq('child_id', id).order('occur_date').order('lesson_id').order('charge_id')),
    readAllPages<ChildInvoice>(() => db.from('payment_invoices')
      .select('child_id,charge_id,payment_id,created_at,document_number,amount_agorot,invoice_url,tranzila_pdf_url,invoice_storage_bucket,invoice_storage_path', { count: 'exact' })
      .eq('child_id', id).eq('status', 'ready').order('created_at', { ascending: false }).order('payment_id')),
  ]);
  const items = lines.status === 'fulfilled' ? lines.value : [];
  const invoices = documents.status === 'fulfilled' ? documents.value : [];
  const ids = [...new Set(items.filter(i => i.child_id === id).map(i => i.charge_id).filter(Boolean))];
  const paymentIds = [...new Set(invoices.filter(i => i.child_id === id).map(i => i.payment_id).filter(Boolean))];
  const payments: InvoicePayment[] = [];
  const charges: Charge[] = [];
  let failed = false;
  for (let index = 0; index < paymentIds.length; index += 60) {
    try {
      payments.push(...await readAllPages<InvoicePayment>(() => db.from('payments')
        .select('id,charge_id,date,payment_method', { count: 'exact' })
        .in('id', paymentIds.slice(index, index + 60)).order('id')));
    } catch {
      // The document remains available even if payment details are restricted.
      break;
    }
  }
  for (let index = 0; index < ids.length; index += 60) {
    try {
      charges.push(...await readAllPages<Charge>(() => db.from('v_parent_charges')
        .select('id,status,charge_amount_agorot,paid_agorot,credits_agorot,remaining_agorot', { count: 'exact' })
        .in('id', ids.slice(index, index + 60)).order('id')));
    } catch {
      failed = true;
    }
  }
  return new ChildLedger(id, items, invoices, charges, lines.status === 'rejected', documents.status === 'rejected', failed, payments);
}
