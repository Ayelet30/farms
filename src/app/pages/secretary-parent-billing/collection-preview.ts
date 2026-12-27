import type { BillingRow } from './billing-list';

export type CollectionIssue = { childName?: string | null; day?: string | null; reason: string };
export type CollectionBlock = {
  overrideFingerprint?: string;
  chargeId: string;
  parentName: string;
  amountAgorot: number;
  issues: CollectionIssue[];
  instruction: string;
  action: 'recalculate' | 'details' | 'refresh';
};

export function previewRow(c: BillingRow) {
  return {chargeId:c.id, parentUid:c.parent_uid, expectedRemainingAgorot:c.remaining_agorot,
    sourceStatus:c.raw_status, viewStatus:c.status};
}

type Problem = 'lesson' | 'pending' | 'missing' | 'balance' | 'family' | 'changed';
type Hold = {problem: Problem; issues: CollectionIssue[]; overrideFingerprint?: string};
export type OverrideTicket = {overrideId:string; fingerprint:string; expiresAt:string};

export function checkPreview(selection: BillingRow[], response: unknown, changes: Map<string,string>,
    tickets: ReadonlyMap<string,OverrideTicket> = new Map()) {
  const invalid = new Error('בדיקת השרת אינה תואמת לבחירה. לא ניתן להמשיך לגבייה. יש לרענן ולבדוק שוב.');
  const remaining = new Map(selection.map(c => [c.id,previewRow(c)]));
  if (!Array.isArray(response) || !selection.length || response.length !== selection.length ||
      remaining.size !== selection.length) throw invalid;
  const holds = new Map<string,Hold>();
  const children = new Map<string,string>();
  for (const row of response) {
    const expected = remaining.get(row?.chargeId);
    if (!expected || Object.entries(expected).some(([k,v]) => v == null || row[k] !== v) ||
        !Array.isArray(row.issues) || (row.children != null && typeof row.children !== 'string')) throw invalid;
    if (row.children) children.set(row.chargeId,row.children);
    remaining.delete(row.chargeId);
    const ticket = tickets.get(row.chargeId);
    if (row.eligible === true && row.problem === null && !row.issues.length) {
      if (ticket) throw invalid;
      continue;
    }
    if (row.eligible !== false || !['lesson','pending','balance','missing'].includes(row.problem) ||
        !row.issues.length || row.issues.some((i: CollectionIssue) =>
          typeof i?.reason !== 'string' || !i.reason.trim() ||
          (i.childName != null && typeof i.childName !== 'string') ||
          (i.day != null && typeof i.day !== 'string'))) throw invalid;
    const overrideFingerprint = row.problem==='lesson' && typeof row.overrideFingerprint==='string' &&
      /^[a-f0-9]{64}$/.test(row.overrideFingerprint) ? row.overrideFingerprint : undefined;
    if (ticket && overrideFingerprint && ticket.fingerprint===overrideFingerprint &&
        Date.parse(ticket.expiresAt)>Date.now()) continue;
    holds.set(row.chargeId,{problem:row.problem,issues:row.issues,overrideFingerprint});
  }
  for (const [id,reason] of changes) {
    const server = holds.get(id);
    if (server?.problem === 'pending') continue;
    const issues: CollectionIssue[] = [{childName:children.get(id),reason}];
    if (server?.problem === 'lesson') issues.push(...server.issues);
    holds.set(id,{problem:'changed',issues});
  }
  // A second selected bill for the same family stays out of this payment run.
  const families = new Set(selection.filter(c => holds.has(c.id)).map(c => c.parent_uid));
  for (const c of selection) {
    if (families.has(c.parent_uid) && !holds.has(c.id)) {
      holds.set(c.id,{problem:'family',issues:[{childName:children.get(c.id),reason:'חיוב אחר של אותה משפחה בבחירה דורש טיפול'}]});
    }
  }
  return holds;
}

export function describeBlock(c: BillingRow, parentName: string, hold: Hold, canRecalculate: boolean): CollectionBlock {
  const base = {chargeId:c.id,parentName,amountAgorot:c.remaining_agorot,issues:hold.issues,
    overrideFingerprint:hold.overrideFingerprint};
  switch (hold.problem) {
    case 'lesson':
      return canRecalculate
        ? {...base,action:'recalculate',instruction:'יש לחשב מחדש, לבדוק את השינויים ולאחר השמירה לבדוק שוב את החיוב.'}
        : {...base,action:'details',instruction:'יש להשוות את פירוט החיוב ללוח השיעורים ולברר את הפער לפני גבייה.'};
    case 'pending':
      return {...base,action:'details',instruction:'יש לבדוק את התשלומים ואת מצב העסקה אצל הספק לפני ניסיון נוסף.'};
    case 'family':
      return {...base,action:'details',instruction:'יש לטפל בחיוב החסום של המשפחה ולבדוק שוב את הבחירה.'};
    default:
      return {...base,action:'refresh',instruction:'יש לרענן את הרשימה ולבדוק שוב את פרטי החיוב והיתרה.'};
  }
}

export function blockText(block: CollectionBlock) {
  return block.issues.map(i => [i.childName,i.day,i.reason].filter(Boolean).join(' · ')).join('\n');
}
