import type { SupabaseClient } from '@supabase/supabase-js';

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

// Service credentials are used only after Firebase authentication. SQL binds this
// exact tuple to the authenticated Supabase approval and reserves the family.
export async function collectApproved(
  db: Pick<SupabaseClient, 'rpc'>, actor: Actor, body: any, method: string,
  action: { profile: string; send: (amount: number) => Promise<Result> } | { note: string | null }
) {
  const amount = approvedAmount(body, method);
  const card = 'send' in action;
  if (card !== (method === 'credit_card')) throw new ApprovalError();
  const { attemptId } = body;
  const reservation = await db.rpc('claim_collection', {
    p_approval: body.approvalId, p_attempt: attemptId, p_subject: actor.uid, p_tenant: actor.tenantId,
    p_parent: body.parentUid, p_charge: body.chargeId, p_amount: amount, p_method: method,
  });
  if (reservation.error || reservation.data !== attemptId) throw new ApprovalError();
  const finish = async (outcome: string, extra: Record<string, unknown> = {}) => {
    const {data, error} = await db.rpc('finish_collection', {
      p_attempt: attemptId, p_outcome: outcome, ...extra,
    });
    if (error || !data) throw new Error('Payment not recorded');
    return String(data);
  };
  try {
    if (!card) {
      return { paymentId: await finish('paid', {p_note: action.note, p_invoice: body.shouldCreateInvoice === true}),
        providerId: null };
    }
    // One invocation, one card, no fallback on a timeout or ambiguous response.
    const result = await action.send(amount);
    const tx = result.raw?.transaction_result;
    const code = String(tx?.processor_response_code ?? '').trim();
    const id = tx?.transaction_id ?? result.raw?.transaction_id;
    const providerId = typeof id === 'string' || Number.isSafeInteger(id) ? String(id).trim() : '';
    const conflictingId = tx?.transaction_id != null && result.raw?.transaction_id != null &&
      String(tx.transaction_id) !== String(result.raw.transaction_id);
    const consistent = result.raw?.error_code == null || String(result.raw.error_code) === '0';
    if (consistent && !conflictingId && result.ok && code === '000' && providerId && providerId !== '0' &&
        providerId === result.provider_id && !result.raw?.error) {
      const paymentId = await finish('paid', {p_provider: providerId, p_profile: action.profile});
      return {paymentId, providerId};
    }
    if (consistent && id == null && !result.ok && result.declined && code === '004' && !providerId && !result.provider_id) {
      await finish('declined', {p_note: 'processor_response_code=004'});
      throw new ApprovalError('העסקה נדחתה. יש לבדוק את החיוב לפני אישור נוסף');
    }
    throw new Error('Unconfirmed provider response');
  } catch (error) {
    if (error instanceof ApprovalError) throw error;
    // Even if the update fails, processing stays reserved indefinitely.
    try { await finish('uncertain'); } catch { /* fail closed */ }
    throw new ApprovalError('תוצאת התשלום אינה ודאית. אין לנסות שוב לפני בירור מול הספק ובמסד');
  }
}
