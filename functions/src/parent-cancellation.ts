// Shared by Angular (preview) and Firebase (decision). No server-only imports.
import type { SupabaseClient } from '@supabase/supabase-js';

export interface ParentCancellationSettings {
  timezone?: string | null;
  cancel_before_hours?: number | null;
  parent_cancel_charge_before_deadline?: boolean | null;
  parent_cancel_charge_after_deadline?: boolean | null;
  parent_cancel_charge_timing?: 'at_cancel' | 'at_makeup' | null;
  parent_cancel_makeup_allowed?: boolean | null;
  parent_makeup_is_billable?: boolean | null;
  suggest_makeup_on_cancel?: boolean | null;
  max_makeups_in_period?: number | null;
  makeups_period_days?: number | null;
}

export function addCalendarDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z');
  if (!Number.isInteger(days) || !Number.isFinite(+d) || d.toISOString().slice(0, 10) !== date)
    throw new Error('תאריך או טווח לא תקינים');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function localTime(ms: number, timeZone: string) {
  const clock = new Intl.DateTimeFormat('sv-SE', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(clock.formatToParts(ms).map(x => [x.type, x.value]));
  return `${p['year']}-${p['month']}-${p['day']}T${p['hour']}:${p['minute']}:${p['second']}`;
}

// Probe offsets on both sides of the date. Reject nonexistent and ambiguous
// local times instead of silently moving a cancellation across the deadline.
export function lessonInstant(date: string, time: string, zone = 'Asia/Jerusalem') {
  const match = /^(\d{1,2}):(\d\d)(?::(\d\d)(?:\.\d+)?)?$/.exec(time);
  if (!match) throw new Error('שעת שיעור לא תקינה');
  const wall = date + 'T' + match[1].padStart(2, '0') + ':' + match[2] + ':' + (match[3] ?? '00');
  const utc = Date.parse(wall + 'Z');
  const choices = new Set<number>();
  for (const probe of [utc - 86400000, utc + 86400000]) {
    const offset = Date.parse(localTime(probe, zone) + 'Z') - probe;
    if (localTime(utc - offset, zone) === wall) choices.add(utc - offset);
  }
  if (choices.size !== 1) throw new Error('יש לבדוק את שעת השיעור במעבר שעון');
  return [...choices][0];
}

export function parentDefaults(s: ParentCancellationSettings, date: string, time: string, at: Date) {
  const hours = Number(s.cancel_before_hours ?? 0);
  const timing = s.parent_cancel_charge_timing ?? 'at_cancel';
  if (!Number.isFinite(+at) || !Number.isFinite(hours) || hours < 0 ||
      !['at_makeup', 'at_cancel'].includes(timing)) throw new Error('הגדרות ביטול או מועד ביטול לא תקינים');
  const gap = lessonInstant(date, time, s.timezone || 'Asia/Jerusalem') - +at;
  const late = gap < hours * 3600000;
  const charge = late ? s.parent_cancel_charge_after_deadline ?? true : s.parent_cancel_charge_before_deadline ?? false;
  return {
    late, past: gap < 0, deferred: charge && timing === 'at_makeup',
    billable: charge && timing === 'at_cancel',
    allowed: !late && (s.parent_cancel_makeup_allowed ?? (s.suggest_makeup_on_cancel === true)),
    cancelledAt: at.toISOString(),
  };
}

export async function loadParentDecision(
  db: Pick<SupabaseClient<any, string>, 'from'>, child: string, date: string, time: string, at: Date,
) {
  if (!child) throw new Error('חסר מזהה ילד');
  const { data, error } = await db.from('farm_settings').select('*')
    .order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('חסרות הגדרות חווה');
  const settings: ParentCancellationSettings = data;
  const decision = parentDefaults(settings, date, time, at);
  const limit = Number(settings.max_makeups_in_period);
  const days = Number(settings.makeups_period_days);
  let quotaReached = false;
  // Compatibility for older farms: retain the diary's positive quota at
  // creation only. Zero has no confirmed SQL semantics. Never re-evaluate a saved flag.
  if (decision.allowed && settings.parent_cancel_makeup_allowed == null && limit > 0 && days > 0) {
    const { count, error: countError } = await db.from('lessons_occurrences')
      .select('lesson_id', { count: 'exact', head: true })
      .eq('child_id', child).eq('lesson_type', 'השלמה').eq('is_cancellation', false)
      .gte('occur_date', addCalendarDays(localTime(+at, settings.timezone || 'Asia/Jerusalem').slice(0, 10), -days));
    if (countError) throw countError;
    if (count == null) throw new Error('לא התקבלה ספירת השלמות');
    quotaReached = count >= limit;
  }
  return { ...decision, allowed: decision.allowed && !quotaReached, settings, quotaReached };
}
