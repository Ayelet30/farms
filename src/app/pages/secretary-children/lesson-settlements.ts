import type { Charge, LessonItem, LessonPayment } from './child-ledger';

export const financialLabels = {
  paid: 'שולם', none: 'ללא חיוב', open: 'ממתין לתשלום', settled: 'נסגר עם זיכוי או ללא גבייה',
  offset: 'קוזז במלואו', partialOffset: 'קוזז חלקית', draftOffset: 'קיזוז ממתין למימוש בטיוטה',
  credit: 'זוכה במלואו', partialCredit: 'זוכה חלקית', bank: 'הוחזר בהעברה בנקאית מאומתת',
  reported: 'החזר דווח וממתין לאימות', pending: 'ממתין לקיזוז או להחזר', review: 'נדרש בירור',
  recorded: 'קיזוז נרשם וטרם מומש', combined: 'הוסדר בשילוב פיצויים',
} as const;
export type FinancialState = keyof typeof financialLabels;
export interface RawCharge {
  id: string; parent_uid: string; status: string; billing_month: string | null;
  amount_agorot: number; currency: string;
}
export interface Adjustment {
  id: string; child_id: string; parent_uid: string; charge_id: string; source_id: string | null;
  source_table: string | null; item_code: string; item_date: string; related_lesson_id: string;
  quantity: number; amount_agorot: number; exception_id?: string; source_charge_id?: string; original?: string;
}
export interface Credit {
  id: string; child_id: string | null; parent_uid: string; amount_agorot: number;
  reason: string | null; related_charge_id: string | null;
}
export interface Receipt {
  source: string; sourceCharge: string; child: string; lesson: string; day: string;
  original: number; exception?: string; prior?: number; reason?: string;
  bankAmount?: number; bankDate?: string; pending?: boolean; conflict?: boolean;
}
export interface Evidence {
  charges: RawCharge[]; adjustments: Adjustment[]; credits: Credit[]; receipts: Receipt[];
  missing: string[];
}
export interface Detail {
  kind: 'קיזוז' | 'זיכוי' | 'החזר בנקאי';
  amount: number; month?: string | null; charge?: Charge; status: 'מומש' | 'טיוטה' | 'טרם מומש';
}
export interface Settlement {
  source: string; originalLabel: string; details: Detail[]; warnings: string[];
  offset: number; credit: number; bank: number; remaining: number | null; net: number | null;
  reported: boolean;
}
export interface Occurrence {
  childId: string; lessonId: string; occurDate: string; exceptionDate?: string;
  isCancellation: boolean; isBillable: boolean | null; cancellation?: { id: string; is_billable?: boolean | null };
}
export const voided = (status: string) => ['cancelled','canceled','void'].includes(status);
const positive = (n: number | null | undefined): n is number => Number.isSafeInteger(n) && n! > 0;
const closed = (h: RawCharge, v: Charge) => ['paid','succeeded'].includes(h.status) &&
  v.status === 'paid' && v.remaining_agorot === 0 && h.amount_agorot >= 0 &&
  Number.isSafeInteger(v.paid_agorot) && Number.isSafeInteger(v.credits_agorot) &&
  v.paid_agorot >= 0 && v.credits_agorot >= 0 && v.paid_agorot + v.credits_agorot === h.amount_agorot;
const consistent = (h: RawCharge | undefined, v: Charge | undefined, parent: string) =>
  !!h && !!v && h.currency === 'ILS' && h.parent_uid === parent && v.parent_uid === parent &&
  h.amount_agorot === v.charge_amount_agorot && v.paymentVerified === true;

// A free-text date, an amount and a family charge are not source identifiers.
// Accept only a single explicit reference. Other credits remain unallocated.
function creditRef(reason: string | null) {
  return /^(lesson_billing_items?|lesson_billing_item_id|exception_id|lesson_occurrence_exceptions)\s*[:=]\s*([a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})$/i.exec(reason?.trim() ?? '');
}

function index<T>(rows: T[], key: (row: T) => string) {
  const map = new Map<string,T[]>();
  for (const row of rows) {
    const k = key(row);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(row);
  }
  return map;
}
const occurrenceKey = (id: string, day: string) => id + '_' + day;
export class LessonSettlements {
  private readonly raw;
  private readonly views;
  private readonly receipts;
  private readonly offsets;
  private readonly byDay;
  private readonly credits;
  private readonly allocatedCredits;
  constructor(private child: string, private evidence: Evidence, views: Charge[]) {
    this.raw = new Map(evidence.charges.map(h => [h.id, h]));
    this.views = new Map(views.map(v => [v.id, v]));
    this.receipts = index(evidence.receipts.filter(r => r.child === child), r => r.source);
    const adjustments = evidence.adjustments.filter(a => a.child_id === child);
    this.offsets = index(adjustments, a => a.source_id || '');
    this.byDay = index(adjustments, a => occurrenceKey(a.related_lesson_id, a.item_date));
    const credits = evidence.credits.filter(c => !c.child_id || c.child_id === child);
    this.credits = index(credits, c => c.parent_uid);
    this.allocatedCredits = new Set(adjustments.filter(a => a.source_table === 'parent_credits').map(a => a.source_id));
  }

  resolve(row: Occurrence, line: LessonItem, base: LessonPayment): LessonPayment {
    if (!line.id || !line.charge_id || row.childId !== this.child || line.child_id !== this.child ||
        row.lessonId !== line.lesson_id || ![row.occurDate,row.exceptionDate].includes(line.occur_date))
      return { ...base, state: 'review', label: financialLabels.review };
    const origin = this.raw.get(line.charge_id);
    const view = this.views.get(line.charge_id);
    if (origin && voided(origin.status)) return { ...base, state: 'none', label: 'חיוב בוטל' };
    const billable = row.isBillable ?? row.cancellation?.is_billable;
    const cancelled = row.isCancellation && billable === false;
    const receipts = this.receipts.get(line.id) || [];
    const linked = new Set([...(this.offsets.get(line.id) || []),
      ...(this.byDay.get(occurrenceKey(line.lesson_id, line.occur_date)) || [])]);
    const parent = origin?.parent_uid || view?.parent_uid;
    const credits = parent ? this.credits.get(parent) || [] : [];
    const receipt = receipts[0];
    const issues = new Set<string>();
    if (row.isCancellation && billable == null) issues.add('לא ידוע אם הביטול מחויב');
    if (row.isCancellation && row.cancellation?.is_billable != null && row.cancellation.is_billable !== billable)
      issues.add('נתוני החיוב של הביטול אינם תואמים');
    const details: Detail[] = [];
    let offset = 0, credit = 0, bank = 0, recorded = 0, reported = false;
    const original = line.amount_agorot;
    const unverified = 'לא ניתן לאמת את החיוב המקורי';
    if (!origin || !view || !parent || !consistent(origin, view, parent) || !positive(original)) {
      if (original === 0 && !linked.size && !receipt && origin && view && consistent(origin, view, parent!))
        return { ...base, state: 'none', label: financialLabels.none };
      issues.add(unverified);
    }
    const paid = !!origin && !!view && !issues.has(unverified) && closed(origin,view);
    if (receipt) {
      if (receipts.length !== 1 || receipt.sourceCharge !== line.charge_id || receipt.lesson !== line.lesson_id ||
          receipt.day !== line.occur_date || receipt.original !== original || receipt.conflict ||
          (row.cancellation?.id && receipt.exception && row.cancellation.id !== receipt.exception)) {
        issues.add('החזר או חריגה עם פרטי מקור סותרים');
      } else {
        reported = !!receipt.pending;
        if (positive(receipt.bankAmount) && receipt.bankDate) {
          bank = receipt.bankAmount;
          details.push({ kind: 'החזר בנקאי', amount: bank / 100, month: receipt.bankDate, status: 'מומש' });
        } else if (receipt.bankAmount) issues.add('החזר ללא אימות מלא');
      }
    }
    const exception = row.cancellation?.id || receipt?.exception;
    const seen = new Set<string>();
    const usedCredits = new Set<string>();
    const allocated = new Map<string,number>();
    const ambiguous = 'נמצא זיכוי ללא שיוך או מימוש ודאי';
    const mismatch = 'נמצא קיזוז עם פרטי מקור או חיוב סותרים';
    const add = (kind: 'זיכוי' | 'קיזוז', id: string | null, amount: number) => {
      const h = id && this.raw.get(id);
      const v = id && this.views.get(id);
      if (h && voided(h.status)) return;
      if (!h || !v || !parent || !consistent(h,v,parent) || !positive(amount) ||
          (kind === 'זיכוי' ? v.credits_agorot < amount : id === line.charge_id)) {
        issues.add(kind === 'זיכוי' ? ambiguous : mismatch);
        return;
      }
      if (kind === 'זיכוי') {
        const sum = (allocated.get(h.id) ?? 0) + amount;
        if (sum > v.credits_agorot) { issues.add(ambiguous); return; }
        allocated.set(h.id,sum);
      }
      const status = h.status === 'draft' ? 'טיוטה' : closed(h,v) ? 'מומש' : 'טרם מומש';
      details.push({ kind, amount: amount / 100, month: h.billing_month, charge: v, status });
      if (kind === 'קיזוז') recorded += amount;
      if (status === 'מומש') {
        if (kind === 'קיזוז') offset += amount;
        else credit += amount;
      }
    };
    for (const a of linked) {
      if (seen.has(a.id) || voided(this.raw.get(a.charge_id)?.status || '')) continue;
      seen.add(a.id);
      if (a.parent_uid !== parent || a.item_date !== line.occur_date || a.related_lesson_id !== line.lesson_id ||
          a.quantity !== 1 || !positive(-a.amount_agorot) ||
          (a.exception_id && exception && a.exception_id !== exception) ||
          (a.source_charge_id && a.source_charge_id !== line.charge_id) ||
          (a.original != null && Number(a.original) !== original)) {
        issues.add(mismatch);
        continue;
      }
      if (a.item_code === 'prior_month_lesson_credit' && a.source_table === 'lesson_billing_items' && a.source_id === line.id) {
        add('קיזוז',a.charge_id,-a.amount_agorot);
      } else if (a.source_table === 'parent_credits' && a.item_code !== 'prior_month_lesson_credit') {
        const c = credits.find(c => c.id === a.source_id);
        if (c && c.amount_agorot === -a.amount_agorot && c.related_charge_id === a.charge_id && !usedCredits.has(c.id)) {
          usedCredits.add(c.id);
          add('זיכוי',a.charge_id,c.amount_agorot);
        } else issues.add(ambiguous);
      } else issues.add(mismatch);
    }
    for (const c of credits) {
      if (usedCredits.has(c.id) || this.allocatedCredits.has(c.id)) continue;
      const ref = creditRef(c.reason);
      if (!ref) {
        if (cancelled && (paid || linked.size)) issues.add(ambiguous);
        continue;
      }
      const source = /exception/i.test(ref[1]) ? exception : line.id;
      if (!source && cancelled) issues.add(ambiguous);
      if (source !== ref[2].toLowerCase()) continue;
      usedCredits.add(c.id);
      add('זיכוי',c.related_charge_id,c.amount_agorot);
    }
    // "prior" includes drafts. It corroborates the recorded amount only.
    if (receipt?.prior != null && receipt.prior !== recorded) issues.add('סכום הקיזוזים אינו תואם לרישום הסגירה');
    const total = offset + credit + bank;
    const waiting = details.filter(d => d.status !== 'מומש');
    const excess = original == null || total > original;
    if (excess || (original != null && total + waiting.reduce((n,d) => n + Math.round(d.amount * 100),0) > original))
      issues.add('חשש לכפל פיצוי');
    if (reported && total) issues.add('דווח גם על החזר בנקאי');
    const relevant = cancelled || !!receipt || !!linked.size || !!usedCredits.size;
    if (relevant || this.evidence.missing.includes('קיזוזים')) {
      for (const name of this.evidence.missing) issues.add('חסרים נתוני ' + name);
    }
    if (!paid && (base.state === 'paid' || base.state === 'settled' || details.length)) issues.add(unverified);
    if (receipt?.reason) issues.add(receipt.reason);
    if (cancelled && view?.credits_agorot && !usedCredits.size && !credits.length) issues.add(ambiguous);
    if (!relevant && !issues.size) {
      return { ...base, net: paid && !view?.credits_agorot && !this.evidence.missing.length ? base.amount : null,
        outstanding: base.state === 'open' && view && !view.paid_agorot && !view.credits_agorot &&
          view.remaining_agorot >= original! ? base.amount : null };
    }
    let state: FinancialState = 'review';
    if (paid && !excess && total > 0) {
      if (offset === total) state = offset === original ? 'offset' : 'partialOffset';
      else if (credit === total) state = credit === original ? 'credit' : 'partialCredit';
      else if (bank === total) state = 'bank';
      else state = 'combined';
    } else if (!excess && reported) state = 'reported';
    else if (paid && waiting.length && waiting.every(d => d.kind === 'קיזוז'))
      state = waiting.every(d => d.status === 'טיוטה') ? 'draftOffset' : 'recorded';
    else if (!issues.size && paid && cancelled) state = 'pending';
    else if (!issues.size && !paid && !details.length && base.state !== 'review') return base;
    if (waiting.some(d => d.kind === 'זיכוי')) issues.add(ambiguous);
    const remaining = paid && original != null && !excess && (total === original || (!issues.size && !reported))
      ? (original - total) / 100 : null;
    const net = remaining != null && !issues.size && !view?.credits_agorot && !reported ? remaining : null;
    return { ...base, state, label: financialLabels[state], net, settlement: {
      source: line.id, originalLabel: base.label, details, warnings: [...issues], reported,
      offset: excess ? 0 : offset / 100, credit: excess ? 0 : credit / 100, bank: excess ? 0 : bank / 100,
      remaining, net,
    }};
  }
}
