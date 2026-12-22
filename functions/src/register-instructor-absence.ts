import type { SupabaseClient } from '@supabase/supabase-js';
import { insertFarmCancellations, prepareFarmCancellations } from './farm-cancellation';

type Affected = Awaited<ReturnType<typeof prepareFarmCancellations>>['occurrences'];
type Registration = {
  schema: string;
  instructorId: string;
  fromDate: string;
  toDate: string;
  hours: { start: string; end: string } | null;
  absence: {
    instructor_id_number: string;
    from_ts: string;
    to_ts: string;
    all_day: boolean;
    category: string;
    reason: string | null;
    sick_note_file_path: string | null;
  };
  decisionNote: string | null;
  decidedByUid: string | null;
  request?: { id: string; snapshot: unknown };
};

// An omitted flag must never turn a partial request into a whole day in Bereshit.
export function validAbsenceWindow(schema: string, flag: unknown, start: unknown, end: unknown) {
  if (schema !== 'bereshit_farm') return true;
  if (flag === true || flag === 'true') return !start && !end;
  return (flag === false || flag === 'false') && !!start && !!end;
}

export async function registerInstructorAbsence(
  db: Pick<SupabaseClient<any, string>, 'from' | 'rpc'>, input: Registration,
): Promise<{ affected: Affected; reviewCount: number } | null> {
  const { request, decisionNote, decidedByUid, absence } = input;
  const role = request ? 'instructor' : 'secretary';
  const note = decisionNote?.trim() || (request ? 'בוטל עקב חופש מדריך' : 'בוטל עקב היעדרות מדריך');
  if (input.schema === 'bereshit_farm') {
    // The database compares the pending request to the exact data used by this handler.
    // Do not retry through the legacy multi-request path after an RPC failure.
    const { data, error } = await db.rpc('record_instructor_absence', {
      p_absence: absence, p_request: request?.snapshot ?? null,
      p_decided_by: decidedByUid, p_decision_note: decisionNote, p_cancel_note: note,
    });
    if (error) throw error;
    if (data?.conflict === true) return null;
    if (!Array.isArray(data?.affected) || !Array.isArray(data?.review)) {
      throw new Error('לא ניתן לאמת את תוצאת רישום ההיעדרות');
    }
    return { affected: data.affected, reviewCount: data.review.length };
  }

  const { defaults, occurrences } = await prepareFarmCancellations(db, input);
  if (request) {
    const { data, error } = await db.from('secretarial_requests').update({
      status: 'APPROVED', decided_by_uid: decidedByUid,
      decided_at: new Date().toISOString(), decision_note: decisionNote,
    }).eq('id', request.id).eq('status', 'PENDING').select('id,status').maybeSingle();
    if (error) throw error;
    if (!data) return null;
  }
  const { error } = await db.from('instructor_unavailability').insert(absence);
  if (error) throw error;
  return { affected: await insertFarmCancellations(db, occurrences, defaults, role, note), reviewCount: 0 };
}
