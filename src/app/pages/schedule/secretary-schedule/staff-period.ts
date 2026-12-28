import { dateKey, offsetDate } from '../../../custom-widget/schedule/schedule-dates';
import type { ScheduleOccurrence } from '../../../custom-widget/schedule/schedule-state';

export type Staff = { id: string; title: string };
export type OverviewLesson = ScheduleOccurrence & {
  status: string; is_cancellation?: boolean;
  start_time?: string; end_time?: string;
};
export type Absence = {
  instructor_id: string; request_date: string; request_type: string; status: string;
  all_day?: boolean; start_time?: string | null; end_time?: string | null;
};
export type Closure = {
  start_date: string; end_date: string; day_type: string; reason?: string;
  start_time?: string; end_time?: string;
};
export type OpenDay = { date: string; id?: string };
export type StaffMenu = { jsEvent: MouseEvent; dateStr: string; resourceId: string; resourceTitle: string };
export const weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const labels: Record<string, string> = { holiday: 'חופש', sick: 'מחלה', personal: 'יום אישי', other: 'היעדרות' };

function hours(entry: Absence | Closure) {
  return entry.start_time && entry.end_time
    ? ' ' + entry.start_time.slice(0, 5) + '–' + entry.end_time.slice(0, 5) : '';
}

// Display only. Never use this classification to infer attendance, payment or eligibility.
export function lessonState(lesson: OverviewLesson) {
  const status = (lesson.status ?? '').trim().toLowerCase();
  if (lesson.is_cancellation || ['בוטל', 'מבוטל', 'cancelled', 'canceled'].includes(status)) return 'cancelled';
  if (['ממתין לאישור', 'ממתין', 'pending'].includes(status)) return 'pending';
  if (['אושר', 'בוצע', 'הושלם'].includes(status)) return 'active';
  return 'review';
}

function uniqueLessons(lessons: OverviewLesson[], selected?: Set<string>) {
  // Detect conflicts before applying the staff filter, even if only one side is selected.
  const visible = (lesson: OverviewLesson) => !selected || selected.has(String(lesson.instructor_id));
  const visibleKeys = new Set<string>();
  const bySource = new Map<string, OverviewLesson | null>();
  let review = 0;
  for (const lesson of lessons) {
    const source = lesson.original_occur_date ?? lesson.occur_date;
    if (!source || !lesson.lesson_id || !lesson.child_id) {
      if (visible(lesson)) review++;
      continue;
    }
    const key = JSON.stringify([lesson.lesson_id, lesson.child_id, source]);
    if (selected && visible(lesson)) visibleKeys.add(key);
    const existing = bySource.get(key);
    if (existing === undefined) bySource.set(key, lesson);
    else if (existing && (existing.instructor_id !== lesson.instructor_id ||
      existing.occur_date !== lesson.occur_date || existing.start_time !== lesson.start_time ||
      existing.end_time !== lesson.end_time || lessonState(existing) !== lessonState(lesson))) {
      // Do not place a conflicting source on an arbitrary day or instructor.
      bySource.set(key, null);
    }
  }
  for (const [key, lesson] of bySource) {
    if (selected && !visibleKeys.has(key)) bySource.delete(key);
    else if (!lesson) review++;
  }
  return { bySource, review };
}

export function buildOverview(range: {start: string; end: string}, staff: Staff[], lessons: OverviewLesson[],
                              absences: Absence[], closures: Closure[], filtered = false) {
  const today = dateKey(new Date());
  const days: Array<{
    date: string; dow: number; number: number; label: string; today: boolean; closed: string[];
    total: number; cancelled: number; pending: number; holiday: number; sick: number;
  }> = [];
  for (let d = new Date(range.start + 'T00:00:00'); dateKey(d) <= range.end; d = offsetDate(d, 1)) {
    const date = dateKey(d);
    const closed = closures.filter(c => date >= c.start_date && date <= c.end_date)
      .map(c => 'חופשת חווה' + (c.reason?.trim() ? ' · ' + c.reason.trim() : '') +
        (c.day_type === 'FULL_DAY' ? '' : hours(c)));
    days.push({ date, dow: d.getDay(), number: d.getDate(), label: d.getDate() + '/' + (d.getMonth() + 1),
      today: date === today, closed, total: 0, cancelled: 0, pending: 0, holiday: 0, sick: 0 });
  }
  const rows = staff.map(person => ({
    person, total: 0, cancelled: 0, pending: 0, off: 0,
    cells: days.map(day => ({ day, active: 0, cancelled: 0, pending: 0, off: false,
      lessons: [] as OverviewLesson[], holiday: false, sick: false,
      approved: [] as string[], requested: [] as string[] })),
  }));
  const byId = new Map(rows.map(r => [r.person.id, r]));
  const byDate = new Map(days.map((d, i) => [d.date, i]));
  const unique = uniqueLessons(lessons.filter(l => byDate.has(l.occur_date)),
    filtered ? new Set(byId.keys()) : undefined);
  let review = unique.review;
  for (const lesson of unique.bySource.values()) {
    if (!lesson) continue;
    const row = byId.get(String(lesson.instructor_id));
    const state = lessonState(lesson);
    if (!row || state === 'review') {
      review++;
      continue;
    }
    const cell = row.cells[byDate.get(lesson.occur_date)!];
    cell.lessons.push(lesson);
    cell[state]++;
    const field = state === 'active' ? 'total' : state;
    row[field]++;
    cell.day[field]++;
  }
  for (const a of absences) {
    const row = byId.get(String(a.instructor_id));
    const i = byDate.get(a.request_date);
    if (!row || i === undefined) continue;
    const cell = row.cells[i];
    const label = (labels[a.request_type] || 'היעדרות') + (a.all_day ? '' : hours(a));
    if (a.status === 'approved') {
      if (!cell.approved.includes(label)) cell.approved.push(label);
      const category = a.request_type;
      if ((category === 'holiday' || category === 'sick') && !cell[category]) {
        cell[category] = true;
        cell.day[category]++;
      }
      if (a.all_day && !cell.off) {
        cell.off = true;
        row.off++;
      }
    } else if (a.status === 'pending' && !cell.requested.includes(label)) cell.requested.push(label);
  }
  const weeks = [];
  for (let i = 0; i < days.length;) {
    const end = i + 7 - days[i].dow;
    weeks.push({ days: days.slice(i, end) });
    i = end;
  }
  return { weeks, days, rows, review, total: days.reduce((n, day) => n + day.total, 0),
    cancelled: days.reduce((n, day) => n + day.cancelled, 0) };
}
export type StaffPeriod = ReturnType<typeof buildOverview>;
