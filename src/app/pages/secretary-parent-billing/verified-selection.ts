import type { BillingRow } from './billing-list';

export type VerifiedCharge = {chargeId: string; expectedRemainingAgorot: number};
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const invalid = (n: number) => new Error('מבנה או סכום לא תקין ברשומה ' + n);

// Excel CSV, including quoted names, escaped double quotes and UTF-8 BOM.
function csv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false, closed = false;
  const s = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') + '\n';
  const delimiter = s.split('\n', 1)[0].includes(';') ? ';' : ',';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (s[i+1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (ch === delimiter || ch === '\n') {
      row.push(cell.trim());
      closed = false;
      cell = '';
      if (ch === '\n') {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else if (closed || (ch === '"' && cell)) throw invalid(rows.length + 1);
    else if (ch === '"') quoted = true;
    else cell += ch;
  }
  if (quoted) throw invalid(rows.length + 1);
  return rows;
}

export function parseVerified(text: string): VerifiedCharge[] {
  const [header, ...lines] = csv(text);
  if (!header || !lines.length || lines.length > 2000) throw new Error('נדרשות 1 עד 2,000 שורות חיוב');
  const column = (keys: string[]) => {
    const cols = header.map((s,i) => keys.includes(s) ? i : -1).filter(i => i >= 0);
    if (cols.length !== 1) throw new Error('נדרשת עמודה יחידה של ' + keys.join(' / '));
    return cols[0];
  };
  const id = column(['chargeId','charge_id','מזהה חיוב']);
  const value = column(['expectedRemainingAgorot','expected_remaining_agorot','expected_ils','יתרה בשקלים']);
  const agorot = header[value].includes('Agorot') || header[value].includes('agorot');
  const seen = new Set<string>();
  return lines.map((row,i) => {
    if (row.length !== header.length) throw invalid(i+2);
    if (header.includes('result') && row[header.indexOf('result')] !== 'MATCH')
      throw new Error('קובץ הבדיקה מכיל חיוב שלא עבר אימות בשורה ' + (i+2));
    const chargeId = row[id].toLowerCase();
    if (!uuid.test(chargeId)) throw invalid(i+2);
    if (seen.has(chargeId)) throw new Error('מזהה חיוב כפול בקובץ ' + chargeId);
    seen.add(chargeId);
    const raw = row[value];
    if (!(agorot ? /^\d+$/ : /^\d+(?:\.\d{1,2}0*)?$/).test(raw)) throw invalid(i+2);
    const [whole, fraction = ''] = raw.split('.');
    const expectedRemainingAgorot = agorot ? Number(raw) : Number(whole)*100 + Number((fraction+'00').slice(0,2));
    if (!Number.isSafeInteger(expectedRemainingAgorot) || expectedRemainingAgorot <= 0 ||
        expectedRemainingAgorot > 2147483647) throw invalid(i+2);
    return {chargeId,expectedRemainingAgorot};
  });
}

export function matchVerified(expected: VerifiedCharge[], rows: BillingRow[]) {
  const map = new Map(rows.map(r => [r.id,r]));
  const selected = new Set<string>();
  const errors: string[] = [];
  for (const {chargeId, expectedRemainingAgorot: amount} of expected) {
    const row = map.get(chargeId);
    const open = ['draft','open','partial'];
    if (!row) errors.push(chargeId + ' · לא נמצא בחווה');
    else if (row.remaining_agorot !== amount || row.charge_amount_agorot-row.credits_agorot-row.paid_agorot !== amount)
      errors.push(chargeId + ' · יתרה צפויה ' + (amount/100).toFixed(2) + ' ₪, כעת ' + (row.remaining_agorot/100).toFixed(2) + ' ₪');
    else if (!open.includes(row.raw_status ?? '') || !open.includes(row.status) || !row.parent_uid)
      errors.push(chargeId + ' · מצב החיוב אינו מאפשר גבייה');
    else selected.add(chargeId);
  }
  return {selected,errors};
}

type PaymentChoice = {chargeId:string; parentUid:string; amountAgorot:number; paymentMethod:string};
export function checkChoices(original: BillingRow[], rows: PaymentChoice[]) {
  const byId = new Map(original.map(c => [c.id,c]));
  if (!original.length || rows.length !== original.length || rows.some(r => {
    const c = byId.get(r.chargeId);
    byId.delete(r.chargeId);
    return !c || c.parent_uid !== r.parentUid || c.remaining_agorot !== r.amountAgorot ||
      !['credit_card','cash','bank_transfer','check'].includes(r.paymentMethod);
  })) throw new Error('רשימת האישור שונה מהרשימה שנבחרה. יש לבדוק שוב');
}

export type ApprovalRow = VerifiedCharge & {parentUid:string; paymentMethod:string; sourceStatus:string; viewStatus:string; overrideId?:string};
export type Attempt = ApprovalRow & {attemptId:string};
export function bindAttempts(rows: ApprovalRow[], response: {approvalId:string;rows:Attempt[]}) {
  const invalidBatch = new Error('רשימת האישור מהשרת אינה תואמת לבחירה');
  if (!response || !uuid.test(response.approvalId) || !Array.isArray(response.rows) ||
      response.rows.length !== rows.length) throw invalidBatch;
  const attempts = new Map(response.rows.map(r => [r.chargeId, r]));
  if (new Set(response.rows.map(r => r.attemptId)).size !== rows.length ||
      attempts.size !== rows.length || rows.some(row => {
        const a = attempts.get(row.chargeId);
        return !a || !uuid.test(a.attemptId) || a.overrideId !== row.overrideId ||
          (Object.keys(row) as (keyof ApprovalRow)[]).some(k => row[k] !== a[k]);
      })) throw invalidBatch;
  return rows.map(r => ({chargeId:r.chargeId, expectedRemainingAgorot:r.expectedRemainingAgorot,
    approvalId:response.approvalId, attemptId:attempts.get(r.chargeId)!.attemptId}));
}
