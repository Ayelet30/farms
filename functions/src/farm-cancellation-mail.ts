import type { SupabaseClient } from '@supabase/supabase-js';

type Row = { lesson_id?: string; occur_date?: string; original_occur_date?: string | null };
const key = (row: Row) => row.lesson_id + ':' + (row.original_occur_date || row.occur_date);
const unknown = 'לבירור פרטי הביטול אפשר לפנות למזכירות.';

export function cancellationText(row: { is_billable?: boolean | null; is_makeup_allowed?: boolean | null },
  replacement?: boolean | null) {
  const original = typeof row.is_billable !== 'boolean' ? unknown
    : row.is_billable ? 'השיעור מחויב בתשלום.' : 'השיעור אינו מחויב.';
  if (row.is_makeup_allowed !== true) return original;
  const extra = typeof replacement !== 'boolean' ? '' : replacement
    ? ' שיעור ההשלמה מחויב בתשלום.' : ' שיעור ההשלמה אינו מחויב.';
  return original + ' ניתן לתאם השלמה בכפוף לזמינות.' + extra;
}

// Query persisted flags by source occurrence, including manually changed values.
// A missing or ambiguous record must never result in a promise about payment.
export async function cancellationMessages(db: Pick<SupabaseClient<any, string>, 'from'>, rows: Row[]) {
  const messages = new Map<string, string>();
  const wanted = new Set(rows.map(key));
  const ids = [...new Set(rows.map(r => r.lesson_id).filter((x): x is string => !!x))];
  const dates = rows.map(r => r.original_occur_date || r.occur_date).filter(Boolean).sort();
  try {
    const { data: settings, error: settingsError } = await db.from('farm_settings').select('*')
      .order('updated_at', { ascending: false }).limit(1).maybeSingle();
    const target = settings?.farm_cancel_charge_target;
    const replacement = settingsError ? null : settings?.farm_makeup_is_billable ??
      (target === 'makeup_lesson' ? true : target === 'cancelled_lesson' ? false : null);
    for (let i = 0; i < ids.length && dates.length; i += 80) {
      let offset = 0;
      for (;;) {
        const { data, error, count } = await db.from('lesson_occurrence_exceptions')
          .select('lesson_id,occur_date,is_billable,is_makeup_allowed', { count: 'exact' })
          .eq('status', 'בוטל').in('lesson_id', ids.slice(i, i + 80))
          .gte('occur_date', dates[0]).lte('occur_date', dates[dates.length - 1])
          .order('id').range(offset, offset + 499);
        if (error) throw error;
        for (const item of data ?? []) {
          const id = key(item);
          if (wanted.has(id)) messages.set(id, messages.has(id) ? unknown : cancellationText(item, replacement));
        }
        offset += data?.length ?? 0;
        if (!data?.length || count == null || offset >= count) break;
      }
    }
  } catch {
    console.warn('Could not confirm all cancellation decisions for notification');
  }
  return (row: Row) => messages.get(key(row)) ?? unknown;
}
