import type { SupabaseClient } from '@supabase/supabase-js';

// Used from both the availability screen and the tenant's Firebase functions.
type Tenant = Pick<SupabaseClient<any, string>, 'from'>;
type Policy = {
  farm_cancel_is_billable?: boolean | null;
  farm_cancel_charge_target?: string | null;
  farm_cancel_makeup_allowed?: boolean | null;
  farm_max_makeups_in_period?: number | null;
  max_makeups_in_period?: number | null;
};

export function farmCancellationDefaults(settings: Policy) {
  const target = settings.farm_cancel_charge_target;
  const billable = settings.farm_cancel_is_billable ??
    (target === 'cancelled_lesson' ? true : target === 'makeup_lesson' ? false : null);
  if (typeof billable !== 'boolean') {
    throw new Error('חסרה מדיניות חיוב לביטול חווה');
  }
  // Legacy positive quotas were enabled in the original farm flow. Missing
  // quotas used the settings form's fallback of 1. Never infer what zero means.
  const legacyQuota = settings.farm_max_makeups_in_period ?? settings.max_makeups_in_period ?? 1;
  const allowed = settings.farm_cancel_makeup_allowed ??
    (Number.isInteger(legacyQuota) && legacyQuota > 0 ? true : null);
  if (allowed === null) throw new Error('אין מדיניות זכאות ברורה לביטול חווה. יש להגדיר זכאות מפורשת לפני הביטול.');
  if (typeof allowed !== 'boolean') throw new Error('הגדרת זכאות לא תקינה');
  return {
    is_billable: billable,
    is_makeup_allowed: allowed,
  };
}

// Read the affected occurrences before registering the absence, which may
// itself change how lessons_occurrences presents these dates.
export async function prepareFarmCancellations(db: Tenant, range: {
  instructorId: string; fromDate: string; toDate?: string;
  hours?: { start: string; end: string } | null;
  lessonId?: string; childId?: string;
}) {
  const defaults = await loadFarmCancellationDefaults(db);
  const occurrences: (Occurrence & {
    child_id: string | null; instructor_id: string | null; start_time: string; end_time: string;
  })[] = [];
  let offset = 0;
  for (;;) {
    let query = db.from('lessons_occurrences').select(cancellationOccurrenceColumns, { count: 'exact' })
      .eq('instructor_id', range.instructorId).gte('occur_date', range.fromDate);
    if (range.toDate) query = query.lte('occur_date', range.toDate);
    if (range.lessonId) query = query.eq('lesson_id', range.lessonId);
    if (range.childId) query = query.eq('child_id', range.childId);
    const { data, error, count } = await query.order('occur_date').order('lesson_id')
      .range(offset, offset + 499);
    if (error) throw error;
    const rows = data ?? [];
    const hours = range.hours;
    occurrences.push(...rows.filter(row => !hours ||
      (String(row.start_time).slice(0, 5) < hours.end && String(row.end_time).slice(0, 5) > hours.start)));
    offset += rows.length;
    if (count === null ? rows.length < 500 : offset >= count) break;
    if (!rows.length) throw new Error('טעינת השיעורים לא הושלמה');
  }
  return { defaults, occurrences };
}

export async function loadFarmCancellationDefaults(db: Tenant) {
  // Older schemas may lack the newer columns. Selecting a missing column by
  // name would fail before we can fall back to the older settings.
  const { data, error } = await db.from('farm_settings').select('*')
    .order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('לא נמצאו הגדרות חווה');
  return farmCancellationDefaults(data);
}

export const cancellationOccurrenceColumns =
  'lesson_id,occur_date,original_occur_date,start_time,end_time,child_id,instructor_id,status,is_cancellation';

type Occurrence = {
  lesson_id: string;
  occur_date: string;
  original_occur_date: string | null;
  status: string;
  is_cancellation: boolean | null;
};

export async function insertFarmCancellations<T extends Occurrence>(
  db: Tenant, occurrences: T[], defaults: ReturnType<typeof farmCancellationDefaults>,
  role: 'secretary' | 'instructor', note: string,
): Promise<T[]> {
  const candidates = new Map<string, T>();
  const blocked = new Set<string>();
  for (const row of occurrences) {
    const date = (row.original_occur_date || row.occur_date).slice(0, 10);
    const key = row.lesson_id + ':' + date;
    // Never choose one of two conflicting representations of the same source.
    if (row.is_cancellation || !['אושר', 'ממתין לאישור'].includes(row.status) ||
        (candidates.has(key) && candidates.get(key)?.occur_date !== row.occur_date)) {
      blocked.add(key);
      candidates.delete(key);
      continue;
    }
    if (blocked.has(key) || candidates.has(key)) continue;
    // Older writers may have used the moved date instead of the source key.
    if (date !== row.occur_date.slice(0, 10)) {
      const { data, error } = await db.from('lesson_occurrence_exceptions')
        .select('lesson_id').eq('lesson_id', row.lesson_id).eq('occur_date', row.occur_date).maybeSingle();
      if (error) throw error;
      if (data) {
        blocked.add(key);
        continue;
      }
    }
    candidates.set(key, row);
  }

  const inserted: T[] = [];
  const now = new Date().toISOString();
  const rows = Array.from(candidates.values());
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200).map(row => ({
      lesson_id: row.lesson_id,
      occur_date: (row.original_occur_date || row.occur_date).slice(0, 10),
      status: 'בוטל',
      note,
      canceller_role: role,
      cancelled_at: now,
      ...defaults,
    }));
    // ON CONFLICT DO NOTHING, including when another writer wins after the
    // occurrence query. Only new rows belong in the count and notifications.
    const { data, error } = await db.from('lesson_occurrence_exceptions')
      .upsert(batch, { onConflict: 'lesson_id,occur_date', ignoreDuplicates: true })
      .select('lesson_id,occur_date');
    if (error) throw error;
    for (const saved of data ?? []) {
      const row = candidates.get(saved.lesson_id + ':' + saved.occur_date);
      if (row) inserted.push(row);
    }
  }
  return inserted;
}
