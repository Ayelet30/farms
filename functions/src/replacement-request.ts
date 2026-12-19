import type { SupabaseClient } from '@supabase/supabase-js';

export async function releaseReplacement(db: Pick<SupabaseClient<any, string>, 'from'>,
  lessonId: string, childId: string, payload: any, pending: 'נשלחה בקשה להשלמה' | 'נשלחה בקשה למילוי מקום') {
  const base = payload?.base_lesson_uid;
  if (typeof base !== 'string' || !base.trim() || !lessonId || !childId) return null;
  const source = await db.from('lessons').select('id').eq('id', lessonId).eq('child_id', childId).maybeSingle();
  if (source.error) throw source.error;
  if (!source.data) return null;
  // The pending transition changes status only. Preserve both secretary flags,
  // including any concurrent revocation while the request was pending.
  let query = db.from('lesson_occurrence_exceptions').update({ status: 'בוטל' })
    .eq('id', base).eq('lesson_id', lessonId).eq('status', pending);
  if (payload.original_lesson_date) query = query.eq('occur_date', payload.original_lesson_date);
  const { data, error } = await query.select('occur_date').maybeSingle();
  if (error) throw error;
  return data?.occur_date ?? null;
}
