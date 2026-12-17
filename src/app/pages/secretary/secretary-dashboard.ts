import { InjectionToken } from '@angular/core';
import {
  dbPublic, dbTenant, ensureTenantContextReady, onTenantChange, requireTenant,
} from '../../services/supabaseClient.service';

// Follow the same session that CurrentUserService updates during membership switches.
const session = { dbPublic, dbTenant, ensureTenantContextReady, onTenantChange, requireTenant };
export const DASHBOARD_SESSION = new InjectionToken<typeof session>('Secretary dashboard session', {
  factory: () => session,
});

export interface LessonRow {
  lesson_id: string;
  child_id: string;
  child_name: string | null;
  instructor_name: string | null;
  start_time: string;
  end_time: string;
  status: string | null;
  lesson_type: string | null;
  is_cancellation: boolean;
}

export interface AttendanceRow {
  lesson_id: string;
  child_id: string;
  attendance_status: string | null;
}

interface PendingRequest {
  id: string;
  request_type: string;
  child_name: string | null;
  instructor_name: string | null;
  requested_by_name: string | null;
  created_at: string;
}

const zone = 'Asia/Jerusalem';
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
const clock = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone });
const fullDate = new Intl.DateTimeFormat('he-IL', { dateStyle: 'full', timeZone: zone });
const shortDate = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric', timeZone: zone });

export function farmTime(now: Date) {
  return { date: day.format(now), time: clock.format(now), label: fullDate.format(now) };
}

// Both inputs are already scoped to the same farm and date.
function key(row: LessonRow | AttendanceRow) {
  return row.lesson_id + '/' + row.child_id;
}

function mark(value?: string | null) {
  switch (value?.trim().toLowerCase()) {
    case 'present': case 'הגיע': return 'present';
    case 'absent': case 'לא הגיע': return 'absent';
    default: return 'missing';
  }
}

export function todaySummary(lessons: LessonRow[], attendance: AttendanceRow[] | null, now: string) {
  const marks = new Map(attendance?.map(a => [key(a), mark(a.attendance_status)]));
  const unique = new Map(lessons.map(row => [key(row), row]));
  const all = [...unique.values()].map(row => {
    const start = row.start_time.slice(0, 5);
    const end = row.end_time.slice(0, 5);
    const status = row.status?.trim() ?? '';
    const cancelled = row.is_cancellation || /cancel|בוטל/i.test(status);
    const active = !cancelled && /^(אושר|הושלם|approved|completed)$/i.test(status);
    const state = !active ? (cancelled ? 'cancelled' : 'pending') :
      start > now ? 'upcoming' : end > now ? 'live' : 'finished';
    const result = attendance ? marks.get(key(row)) ?? 'missing' : 'unknown';
    return { ...row, key: key(row), start, end, active, state, result };
  }).sort((a,b) => a.start.localeCompare(b.start) || (a.child_name ?? '').localeCompare(b.child_name ?? '', 'he'));

  const active = all.filter(row => row.active);
  const finished = active.filter(row => row.state === 'finished');
  const missing = finished.filter(row => row.result === 'missing');
  const present = finished.filter(row => row.result === 'present').length;
  const absent = finished.filter(row => row.result === 'absent').length;
  return {
    all, active: active.length, finished: finished.length, present, absent, missing,
    live: active.filter(row => row.state === 'live').length,
    upcoming: active.filter(row => row.state !== 'finished'),
    cancelled: all.filter(row => row.state === 'cancelled').length,
    pending: all.filter(row => row.state === 'pending').length,
    hasAttendance: attendance !== null,
    markedPercent: finished.length ? Math.round((present + absent) * 100 / finished.length) : 0,
  };
}

type Db = ReturnType<typeof dbTenant>;

export async function openBalance(db: Db, view: 'v_parent_charges' | 'rider_charges_with_rider') {
  let count = 0;
  let agorot = 0;
  for (let start = 0; ; start += 500) {
    const { data, error } = await db.from(view).select('remaining_agorot')
      .gt('remaining_agorot', 0).neq('status', 'cancelled').order('id').range(start, start + 499);
    if (error) throw error;
    for (const row of data) {
      count++;
      agorot += Number(row.remaining_agorot);
    }
    if (data.length < 500) return { count, agorot };
  }
}

async function dailyRows<T>(db: Db, table: string, columns: string, dateColumn: string, date: string) {
  const result: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db.from(table).select(columns).eq(dateColumn, date)
      .order('lesson_id').order('child_id').range(offset, offset + 499);
    if (error) throw error;
    result.push(...data);
    if (data.length < 500) return result;
  }
}

export async function loadDay(db: Db, date: string, time: string) {
  const [lessons, attendance] = await Promise.all([
    dailyRows<LessonRow>(db, 'lessons_schedule_view',
      'lesson_id,child_id,child_name,instructor_name,start_time,end_time,lesson_type,status,is_cancellation',
      'lesson_date', date),
    dailyRows<AttendanceRow>(db, 'lesson_attendance',
      'lesson_id,child_id,attendance_status', 'occur_date', date).catch(() => null),
  ]);
  return todaySummary(lessons, attendance, time);
}

export async function loadPending(db: Db, date: string) {
  const { data, error, count } = await db.from('v_secretarial_requests')
    .select('id,request_type,child_name,instructor_name,requested_by_name,created_at', { count: 'exact' })
    .eq('status', 'PENDING').order('created_at').order('id').limit(5);
  if (error) throw error;
  const rows = (data as PendingRequest[]).map(row => {
    const created = new Date(row.created_at);
    return {
      id: row.id, type: row.request_type, name: row.child_name || row.requested_by_name || row.instructor_name,
      received: day.format(created) === date ? 'היום ' + clock.format(created) : shortDate.format(created),
    };
  });
  return { rows, total: count ?? rows.length };
}
