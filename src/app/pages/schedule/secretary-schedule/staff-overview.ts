import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { dateKey, offsetDate } from '../../../custom-widget/schedule/schedule-dates';

type Staff = { id: string; title: string };
export type OverviewLesson = {
  instructor_id: string; occur_date?: string; status: string; is_cancellation?: boolean;
};
type Absence = {
  instructor_id: string; request_date: string; request_type: string; status: string;
  all_day?: boolean; start_time?: string | null; end_time?: string | null;
};
type Closure = {
  start_date: string; end_date: string; day_type: string; reason?: string;
  start_time?: string; end_time?: string;
};

const labels: Record<string, string> = { holiday: 'חופש', sick: 'מחלה', personal: 'יום אישי', other: 'היעדרות' };

function hours(entry: Absence | Closure) {
  return entry.start_time && entry.end_time
    ? ' ' + entry.start_time.slice(0, 5) + '–' + entry.end_time.slice(0, 5) : '';
}

export function buildOverview(range: {start: string; end: string}, staff: Staff[], lessons: OverviewLesson[],
                              absences: Absence[], closures: Closure[]) {
  const today = dateKey(new Date());
  const days: Array<{
    date: string; dow: number; label: string; today: boolean; closed: string[]; total: number;
  }> = [];
  for (let d = new Date(range.start + 'T00:00:00'); dateKey(d) <= range.end; d = offsetDate(d, 1)) {
    const date = dateKey(d);
    const closed = closures.filter(c => date >= c.start_date && date <= c.end_date)
      .map(c => 'חופשת חווה' + (c.reason?.trim() ? ' · ' + c.reason.trim() : '') +
        (c.day_type === 'FULL_DAY' ? '' : hours(c)));
    days.push({ date, dow: d.getDay(), label: d.getDate() + '/' + (d.getMonth() + 1),
      today: date === today, closed, total: 0 });
  }

  const rows = staff.map(person => ({
    person, total: 0, cancelled: 0, pending: 0, off: 0,
    cells: days.map(day => ({ day, active: 0, cancelled: 0, pending: 0, off: false,
      approved: [] as string[], requested: [] as string[] })),
  }));
  const byId = new Map(rows.map(r => [r.person.id, r]));
  const byDate = new Map(days.map((d, i) => [d.date, i]));
  for (const l of lessons) {
    const row = byId.get(String(l.instructor_id));
    const i = byDate.get(l.occur_date ?? '');
    if (!row || i === undefined) continue;
    const cell = row.cells[i];
    if (l.is_cancellation || /cancel|בוטל/i.test(l.status)) {
      row.cancelled++;
      cell.cancelled++;
    } else if (/pending|ממתין/i.test(l.status)) {
      row.pending++;
      cell.pending++;
    } else {
      row.total++;
      cell.active++;
      cell.day.total++;
    }
  }

  for (const a of absences) {
    const row = byId.get(String(a.instructor_id));
    const i = byDate.get(a.request_date);
    if (!row || i === undefined) continue;
    const cell = row.cells[i];
    const label = (labels[a.request_type] || 'היעדרות') + (a.all_day ? '' : hours(a));
    if (a.status === 'approved') {
      cell.approved.push(label);
      if (a.all_day && !cell.off) {
        cell.off = true;
        row.off++;
      }
    } else if (a.status === 'pending') cell.requested.push(label);
  }

  const weeks = [];
  for (let i = 0; i < days.length;) {
    const end = i + 7 - days[i].dow;
    weeks.push({ days: days.slice(i, end), rows: rows.map(r => ({
      person: r.person, cells: r.cells.slice(i, end),
    })) });
    i = end;
  }
  return { weeks, rows, total: days.reduce((n, day) => n + day.total, 0) };
}

@Component({
  selector: 'app-staff-overview',
  standalone: true,
  templateUrl: './staff-overview.html',
  styleUrl: './staff-overview.scss',
})
export class StaffOverviewComponent implements OnChanges {
  @Input({ required: true }) range!: { start: string; end: string };
  @Input() staff: Staff[] = [];
  @Input() colors = new Map<string, string>();
  @Input() lessons: OverviewLesson[] = [];
  @Input() absences: Absence[] = [];
  @Input() closures: Closure[] = [];
  @Output() openDay = new EventEmitter<{ date: string; id?: string }>();
  @Output() menu = new EventEmitter<{ jsEvent: MouseEvent; dateStr: string; resourceId: string; resourceTitle: string }>();
  readonly weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  model!: ReturnType<typeof buildOverview>;

  ngOnChanges() {
    this.model = buildOverview(this.range, this.staff, this.lessons, this.absences, this.closures);
  }
}
