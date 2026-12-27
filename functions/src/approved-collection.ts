import type {Evidence, Reason, ReportStatus} from './tranzila-debit-report';
import type { SupabaseClient } from '@supabase/supabase-js';

// Tranzila processor codes for final refusals relevant to debit transactions.
// https://docs.tranzila.com/docs/payments-and-billing/transaction-response-codes
// A transaction index identifies a logged request, including a rejected one.
const declineReasons: Readonly<Record<string, string>> = {
  '001': 'הכרטיס חסום',
  '002': 'הכרטיס מסומן כגנוב אצל המנפיק',
  '003': 'נדרש אישור מחברת האשראי',
  '004': 'חברת האשראי סירבה לעסקה ללא פירוט נוסף. יש לברר מול המנפיק',
  '005': 'הכרטיס מסומן כמזויף אצל המנפיק',
  '006': 'מספר הזהות או קוד האבטחה שגוי',
  '007': 'אימות הכרטיס נכשל (CAVV/UCAF)',
  '008': 'אימות הכתובת נכשל',
  '011': 'אין מספיק נקודות למימוש ההטבה',
  '012': 'הכרטיס אינו מורשה במסוף הזה',
  '013': 'קוד היתרה שגוי',
  '014': 'הכרטיס אינו משויך לרשת',
  '015': 'תוקף הכרטיס פג',
  '016': 'המטבע אינו מורשה',
  '017': 'סוג האשראי אינו מורשה לעסקה',
  '026': 'מספר הזהות שגוי',
  '300': 'הסולק אינו מאשר את סוג העסקה',
  '301': 'הסולק אינו מאשר את המטבע',
  '303': 'הסולק אינו מאשר עסקה ללא נוכחות הכרטיס',
  '304': 'הסולק אינו מאשר את סוג האשראי',
  '318': 'הסולק אינו מאשר את המטבע בסוג אשראי זה',
  '341': 'המנפיק אינו מאשר את סוג העסקה',
  '342': 'המנפיק אינו מאשר את המטבע',
  '343': 'המנפיק אינו מאשר עסקה ללא נוכחות הכרטיס',
  '344': 'המנפיק אינו מאשר את סוג האשראי',
  '354': 'המנפיק אינו מאשר את המטבע בסוג אשראי זה',
  '410': 'העסקה נדחתה מסיבת DCODE',
  '415': 'פרטי העסקה אינם תקינים',
  '416': 'תאריך התפוגה אינו תקין',
  '417': 'מספר המסוף אינו תקין',
  '418': 'חסרים פרטים חיוניים בעסקה',
  '420': 'מספר הכרטיס אינו תקין לעסקה ללא נוכחות הכרטיס',
  '429': 'הכרטיס אינו מופיע ברשימת הכרטיסים התקפים',
  '439': 'סוג האשראי אינו מורשה לעסקה זו',
  '440': 'כרטיס תייר אינו מורשה לסוג אשראי זה',
  '441': 'הכרטיס אינו מורשה לסוג העסקה',
  '445': 'הכרטיס מאפשר חיוב מיידי בלבד',
  '447': 'מספר הכרטיס שגוי',
  '731': 'מספר הכרטיס לא נמצא',
};

function absentOrZero(value: unknown): boolean {
  return value == null || value === 0 || (typeof value === 'string' && /^0*$/.test(value.trim()));
}

function finalDecline(result: Result, code: string, providerId: string) {
  if (result.ok !== false || result.declined !== true || !/^\d{3}$/.test(code) || !declineReasons[code]) return;
  for (const part of [result.raw.transaction_result, result.raw]) {
    if (![part.auth_number, part.authorization_number, part.ConfirmationCode, part.confirmation_code,
          part.transtatus].every(absentOrZero) || part.approved || part.paid ||
        (part.transaction_id != null && !absentOrZero(part.transaction_id) &&
          !/^[1-9]\d{0,10}$/.test(providerId))) return;
  }
  const index = absentOrZero(providerId) ? null : providerId;
  if (index ? result.provider_id !== index : !absentOrZero(result.provider_id)) return;
  return { index, reason: `העסקה נדחתה (טרנזילה ${code}). ${declineReasons[code]}` };
}

// An explicit conflict always wins. A representation difference can only be
// resolved by an independently authenticated lookup for this very transaction.
function inspectResponse(result:Result, code:string, id:string, amount:number, conflictingId:boolean) {
  const raw=result.raw, tx=raw?.transaction_result;
  const reject=(reason:Reason)=>({reason,blocked:true,authorization:undefined});
  if(conflictingId || (id && result.provider_id!==id))return reject('index_conflict');
  if(!/^\d{3}$/.test(code)||!tx)return reject('unknown_response');
  if(code==='000' ? !result.ok||!id||absentOrZero(id)||result.declined :
      !result.declined||result.ok||!declineReasons[code])return reject('unknown_response');
  let reason:Reason|undefined, authorization:string|undefined;
  for(const part of [tx,raw]){
    if(part.error_code!=null && !absentOrZero(part.error_code))return reject('api_error');
    if(part.error && !absentOrZero(part.error))return reject('api_error');
    if(part.error_message && !/^(success|ok|0+)$/i.test(String(part.error_message).trim()))return reject('api_error');
    if(part.error_message||part.error||(part.error_code!=null && ![0,'0'].includes(part.error_code)))reason='envelope_format';
    if(part.processor_response_code!=null && (typeof part.processor_response_code!=='string'||
        part.processor_response_code.trim()!==code))return reject('processor_conflict');
    if(part.processor_response_code!=null && part.processor_response_code!==code)reason='envelope_format';
    if(part.txn_type!=null){
      if(typeof part.txn_type!=='string'||part.txn_type.trim().toLowerCase()!=='debit')return reject('type_conflict');
      if(part.txn_type!==part.txn_type.trim())reason='type_format';
    }
    for(const cur of [part.currency_code,part.txn_currency_code]){
      if(cur==null||cur==='ILS')continue;
      if(cur!==1 && !(typeof cur==='string' && ['ILS','NIS','1'].includes(cur.trim().toUpperCase())))return reject('currency_conflict');
      reason='currency_format';
    }
    if(part.amount!=null){
      if(!['number','string'].includes(typeof part.amount))return reject('amount_conflict');
      const value=String(part.amount).trim();
      if(!/^\d+(\.\d{1,2}0*)?$/.test(value))return reject('amount_conflict');
      const [whole,fraction='']=value.split('.');
      const agorot=Number(whole)*100+Number(fraction.padEnd(2,'0').slice(0,2));
      if(agorot!==amount){
        if(value!==String(amount))return reject('amount_conflict');
        reason='amount_format';
      }else if(fraction.length>2||value!==String(part.amount))reason='amount_format';
    }
    if(code==='000'){
      if(part.approved===false||part.paid===false)return reject('authorization_conflict');
      for(const auth of [part.auth_number,part.authorization_number,part.ConfirmationCode,part.confirmation_code]){
        if(auth==null || auth==='')continue;
        if(!['number','string'].includes(typeof auth)||!/^\d{1,12}$/.test(String(auth))||absentOrZero(auth)||
          (authorization!=null && Number(auth)!==Number(authorization)))return reject('authorization_conflict');
        authorization=String(auth);
      }
    }
  }
  return {reason,blocked:false,authorization};
}

type Actor = { uid: string; tenantId: string };
type Result = { ok: boolean; provider_id: string | null; raw: any; error?: string; declined?: boolean };
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

export class ApprovalError extends Error {
  constructor(message = 'החיוב השתנה או שהאישור חסר, פג או כבר נוצל. נדרש אימות מחדש') { super(message); }
}

export function approvedAmount(body: any, method: string): number {
  const { chargeId, chargeIds, expectedRemainingAgorot: amount, approvalId, attemptId } = body;
  if (![chargeId, approvalId, attemptId].every(v => typeof v === 'string' && uuid.test(v)) ||
      typeof body.parentUid !== 'string' || !body.parentUid.trim() ||
      !Number.isSafeInteger(amount) || amount <= 0 || amount > 2147483647 ||
      (method === 'credit_card'
        ? !Array.isArray(chargeIds) || chargeIds.length !== 1 || chargeIds[0] !== chargeId
        : chargeIds !== undefined)) throw new ApprovalError();
  return amount;
}

export type CardEvent = {
  chargeId: string; attemptId: string; amountAgorot: number;
  responseIssue?:Reason; reportStatus?:ReportStatus;
  processorCode: string | null; transactionId: string | null;
  stage: 'claim' | 'send' | 'timeout' | 'response' | 'save_paid' | 'save_decline' | 'save_hold' | 'invoice' | 'setup';
  outcome: 'started' | 'rejected' | 'paid' | 'declined' | 'uncertain' | 'error';
};

export function cardEvent(body: any, stage: CardEvent['stage'], outcome: CardEvent['outcome']): CardEvent {
  return {chargeId: body.chargeId, attemptId: body.attemptId, amountAgorot: body.expectedRemainingAgorot,
    processorCode: null, transactionId: null, stage, outcome};
}

// SQL binds this exact tuple to the authenticated approval and reserves the family.
export async function collectApproved(
  db: Pick<SupabaseClient, 'rpc'>, actor: Actor, body: any, method: string,
  action: { profile: string; send: (amount: number) => Promise<Result>;
    report?: (evidence:Evidence) => Promise<ReportStatus>; log?: (entry: CardEvent) => void }
    | { note: string | null }
) {
  const amount = approvedAmount(body, method);
  const card = 'send' in action;
  if (card !== (method === 'credit_card')) throw new ApprovalError();
  const { attemptId } = body;
  let processorCode: string | null = null;
  let transactionId: string | null = null;
  let issue:Reason|undefined,reportStatus:ReportStatus|undefined;
  const log = (stage: CardEvent['stage'], outcome: CardEvent['outcome']) => {
    if (!card) return;
    try { action.log?.({...cardEvent(body,stage,outcome), processorCode, transactionId,
      ...(issue?{responseIssue:issue}:{}),...(reportStatus?{reportStatus}:{})}); }
    catch { /* Logging must never affect settlement. */ }
  };
  try {
    const reservation = await db.rpc('claim_collection', {
      p_approval: body.approvalId, p_attempt: attemptId, p_subject: actor.uid, p_tenant: actor.tenantId,
      p_parent: body.parentUid, p_charge: body.chargeId, p_amount: amount, p_method: method,
    });
    if (reservation.error || reservation.data !== attemptId) throw reservation.error;
  } catch (err) {
    log('claim','rejected');
    const rejection = new ApprovalError();
    const code = (err as {code?:unknown} | undefined)?.code;
    if (typeof code === 'string' && /^[A-Z0-9]{5}$/.test(code)) Object.assign(rejection,{code});
    throw rejection;
  }
  const finish = async (outcome: string, extra: Record<string, unknown> = {}) => {
    const {data, error} = await db.rpc('finish_collection', {
      p_attempt: attemptId, p_outcome: outcome, ...extra,
    });
    if (error || !data) throw new Error('Payment not recorded');
    return String(data);
  };
  let stage: CardEvent['stage'] = 'send';
  let declined: string | undefined;
  try {
    if (!card) {
      return { paymentId: await finish('paid', {p_note: action.note, p_invoice: body.shouldCreateInvoice === true}),
        providerId: null };
    }
    log('send','started');
    const started=Date.now();
    const result = await action.send(amount);
    const received=Date.now();
    stage = 'response';
    const raw = result.raw;
    const tx = raw?.transaction_result;
    const code = typeof tx?.processor_response_code === 'string' ? tx.processor_response_code.trim() : '';
    processorCode = /^\d{3}$/.test(code) ? code : null;
    const id = tx?.transaction_id ?? raw?.transaction_id;
    const providerId = typeof id === 'string' || Number.isSafeInteger(id) ? String(id).trim() : '';
    const conflictingId = tx?.transaction_id != null && raw?.transaction_id != null &&
      String(tx.transaction_id) !== String(raw.transaction_id);
    // Never substitute a card token, authorization number or a raw error for the transaction index.
    transactionId = !conflictingId && /^[1-9]\d{0,10}$/.test(providerId) ? providerId : null;
    const check=inspectResponse(result,code,providerId,amount,conflictingId);
    const refusal=code!=='000' && !check.blocked ? finalDecline(result,code,providerId) : undefined;
    const incomplete=tx?.amount==null || tx?.currency_code==null || tx?.txn_type==null;
    issue=check.reason ?? (check.blocked || (code!=='000'&&!refusal) ? 'authorization_conflict' :
      (action.report && incomplete && transactionId ? 'missing_fields' : undefined));
    if(check.blocked || (code!=='000' && !refusal))throw new Error('Unconfirmed provider response');
    if(issue){
      if(!transactionId || !action.report)throw new Error('Unverified response format');
      reportStatus='unavailable';
      reportStatus=await action.report({index:transactionId,code,amount,started,received,authorization:check.authorization});
      if(reportStatus!=='verified')throw new Error('Report did not confirm transaction');
    }
    if (code==='000') {
      stage = 'save_paid';
      const paymentId=await finish('paid', {p_provider:providerId,p_profile:action.profile});
      log(stage,'paid');
      return {paymentId, providerId};
    }
    if(!refusal)throw new Error('Unconfirmed refusal');
    stage = 'save_decline';
    await finish('declined', {p_provider: refusal.index, p_note: refusal.reason});
    declined = refusal.reason;
    log(stage,'declined');
  } catch (error) {
    if (stage === 'send' && error instanceof Error && ['AbortError','TimeoutError'].includes(error.name)) stage='timeout';
    log(stage,'uncertain');
    try {
      if (card) {
        const held = await db.rpc('hold_card_collection', {
          p_attempt:attemptId, p_profile:action.profile, p_stage:stage,
          p_code:processorCode, p_provider:transactionId,
        });
        if (held.error || held.data !== attemptId) throw new Error('Hold not confirmed');
      } else await finish('uncertain');
    } catch {
      log('save_hold','error');
      // A lost acknowledgement may already have committed. Never send another debit.
      try { if (card) await finish('uncertain'); } catch { /* processing also keeps the reservation */ }
    }
    if(processorCode==='000' && transactionId)throw new ApprovalError(
      `התקבל קוד אישור 000 בעסקה ${transactionId}. תוצאת הרישום אינה ודאית. אין לגבות שוב. יש לבדוק במסך עסקאות בבירור.`);
    throw new ApprovalError('תוצאת התשלום אינה ודאית. אין לנסות שוב לפני בירור מול הספק ובמסד');
  }
  throw new ApprovalError(declined);
}
