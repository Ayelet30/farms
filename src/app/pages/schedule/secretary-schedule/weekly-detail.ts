import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, inject, Input, OnChanges, Output } from '@angular/core';
import { lessonState, OpenDay, StaffMenu, StaffPeriod, weekdays } from './staff-period';

export type FarmHours = { is_open: boolean; farm_start: string | null; farm_end: string | null };

function minutes(time?: string | null): number | null {
  if (!time || !/^([01]\d|2[0-3]):[0-5]\d/.test(time)) return null;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

export function buildWeek(model: StaffPeriod, hours: FarmHours[], names: Map<string, string>) {
  const open = hours.filter(h => h.is_open);
  const starts = open.map(h => minutes(h.farm_start)).filter(n => n !== null);
  const ends = open.map(h => minutes(h.farm_end)).filter(n => n !== null);
  let first = starts.length ? Math.min(...starts) : 420;
  let last = ends.length ? Math.max(...ends) : 1260;

  const columns = model.days.flatMap((day, dayIndex) => model.rows.map(({ person, cells }, i) => {
    const cell = cells[dayIndex];
    const missing: string[] = [];
    const events = cell.lessons.flatMap(lesson => {
      const start = minutes(lesson.start_time);
      const end = minutes(lesson.end_time);
      const name = names.get(lesson.child_id) || 'שיעור';
      if (start === null || end === null || end <= start) {
        missing.push(name);
        return [];
      }
      first = Math.min(first, start);
      last = Math.max(last, end);
      const state = lessonState(lesson);
      const label = state === 'cancelled' ? 'בוטל' : state === 'pending' ? 'בהמתנה' : '';
      const time = lesson.start_time!.slice(0, 5) + '–' + lesson.end_time!.slice(0, 5);
      return [{ name, time, start, end, label, state, lane: 0, lanes: 1,
        title: [person.title, day.label, name, time, label].filter(Boolean).join(' · ') }];
    }).sort((a, b) => a.start - b.start || b.end - a.end);
    // Size each overlap group independently. Touching intervals use the same lane.
    const ends: number[] = [];
    let groupStart = 0, groupEnd = 0, width = 1;
    events.forEach((event, index) => {
      if (event.start >= groupEnd) {
        groupStart = index;
        ends.length = 0;
      }
      const free = ends.findIndex(end => end <= event.start);
      event.lane = free < 0 ? ends.length : free;
      ends[event.lane] = event.end;
      groupEnd = Math.max(groupEnd, event.end);
      width = Math.max(width, ends.length);
      if (index === events.length - 1 || events[index + 1].start >= groupEnd) {
        for (let j = groupStart; j <= index; j++) events[j].lanes = ends.length;
      }
    });
    const notes = [...cell.approved, ...cell.requested.map(a => a + ' בהמתנה')];
    if (missing.length) notes.push(missing.length + ' ללא שעות תקינות');
    return { day, person, cell, events, width, notes: notes.join(' · '), first: i === 0 };
  }));
  first = Math.floor(first / 60) * 60;
  const length = Math.max(1, Math.ceil((last - first) / 60));
  return {
    first, columns, ticks: Array.from({ length }, (_, i) => String(first / 60 + i).padStart(2, '0') + ':00'),
    tracks: '62px ' + columns.map(c => 'minmax(' + ((model.rows.length === 1 ? 124 : 132) * c.width) + 'px, 1fr)').join(' '),
  };
}

@Component({
  selector: 'app-weekly-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  templateUrl: './weekly-detail.html',
  styleUrl: './weekly-detail.scss',
})
export class WeeklyDetailComponent implements OnChanges {
  @Input({ required: true }) model!: StaffPeriod;
  @Input() colors = new Map<string, string>();
  @Input() names = new Map<string, string>();
  @Input() hours: FarmHours[] = [];
  @Output() openDay = new EventEmitter<OpenDay>();
  @Output() menu = new EventEmitter<StaffMenu>();
  readonly weekdays = weekdays;
  week!: ReturnType<typeof buildWeek>;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  scrollColumns(direction: number) {
    const host = this.element.nativeElement.closest('.staff-period');
    if (host) host.scrollBy({ left: direction * Math.max(130, host.clientWidth - 160) });
  }

  ngOnChanges() {
    const el = this.element.nativeElement;
    const host = el.closest('.staff-period');
    const previous = this.week?.columns;
    this.week = buildWeek(this.model, this.hours, this.names);
    if (!host || !previous || !host.scrollLeft) return;

    // Anchor to the first visible instructor when the number of columns changes.
    const edge = host.getBoundingClientRect().right - 62;
    const headers = el.querySelectorAll<HTMLElement>('.person');
    const index = Array.from(headers).findIndex(h => h.getBoundingClientRect().left < edge);
    const anchor = previous[index];
    if (!anchor) return;
    const next = this.week.columns;
    let target = next.findIndex(c => c.day.date === anchor.day.date && c.person.id === anchor.person.id);
    if (target < 0) target = next.findIndex(c => c.day.date === anchor.day.date);
    if (target < 0) return;
    const offset = headers[index].getBoundingClientRect().right - edge;
    requestAnimationFrame(() => {
      if (!el.isConnected || this.week.columns !== next) return;
      const header = el.querySelectorAll('.person')[target];
      if (header) host.scrollLeft += header.getBoundingClientRect().right - edge - offset;
    });
  }
}
