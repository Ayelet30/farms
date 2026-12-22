import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { ScheduleItem } from '../../models/schedule-item.model';
import { dateKey, offsetDate } from './schedule-dates';

type Selection = { item: ScheduleItem; event: MouseEvent };
export type AttendanceChoice = { item: ScheduleItem; status: 'present' | 'absent' | null };

export function canMarkLesson(item: ScheduleItem, now: Date): boolean {
  const start = new Date(item.start);
  return !!item.meta?.['child_id'] && !!item.meta?.['lesson_id'] &&
    !/pending|ממתין|cancel|בוטל|מבוטל/i.test([item.status, item.meta?.['status']].join(' ')) &&
    dateKey(start) <= dateKey(now) && start.getTime() <= now.getTime() + 3600000;
}

function agendaRow(item: ScheduleItem) {
  const meta = item.meta;
  const pause = !!meta?.['is_break'];
  const closure = !!(meta?.['isFarmDayOff'] || meta?.['isInstructorDayOff'] ||
    meta?.['isPendingInstructorDayOff'] || meta?.['isDirectInstructorUnavailability']);
  const cancelled = /cancel|בוטל|מבוטל/i.test(item.status);
  const pending = !!meta?.['isPendingInstructorDayOff'] || /pending|ממתין/i.test(item.status);
  const attendance = meta?.['attendance_status'];
  const status = cancelled ? 'בוטל' : pending ? 'ממתין לאישור'
    : attendance === 'present' || attendance === 'הגיע' ? 'הגיע'
    : attendance === 'absent' || attendance === 'לא הגיע' ? 'לא הגיע' : '';
  // Match the time grid for both offset timestamps and local lesson times.
  const start = item.start.length > 10 ? new Date(item.start).toTimeString().slice(0,5) : '';
  const end = item.end.length > 10 ? new Date(item.end).toTimeString().slice(0,5) : '';
  const fullDay = closure && (!start || (start === '00:00' && end === '23:59'));
  const active = !pause && !closure && !cancelled && !pending;
  return { item, pause, closure, active, cancelled, pending, status, start, end, fullDay,
    moved: !!meta?.['is_single_occurrence_move'] || meta?.['occurrence_change_type'] === 'MOVE',
    horse: meta?.['horse_name'], arena: meta?.['arena_name'] };
}

@Component({
  selector: 'app-instructor-lesson-card',
  standalone: true,
  templateUrl: './instructor-lesson-card.html',
  styleUrl: './instructor-lesson-card.scss',
})
export class InstructorLessonCardComponent {
  @Input({ required:true }) set item(value: ScheduleItem) { this.row = agendaRow(value); }
  @Input() displayName = '';
  @Input() tooltip = '';
  @Input() hourly = false;
  @Input() highlight = false;
  @Input() groupAction = false;
  @Input({ required:true }) now!: Date;
  @Output() lesson = new EventEmitter<Selection>();
  @Output() attendance = new EventEmitter<AttendanceChoice>();
  @Output() itemActions = new EventEmitter<Selection>();
  row!: ReturnType<typeof agendaRow>;
  canMark = canMarkLesson;
}

@Component({
  selector: 'app-instructor-agenda',
  imports: [InstructorLessonCardComponent, LoadingPanelComponent],
  standalone: true,
  templateUrl: './instructor-agenda.html',
  styleUrl: './instructor-agenda.scss',
})
export class InstructorAgendaComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) day!: Date;
  @Input() items: ScheduleItem[] = [];
  @Input() loading = false;
  @Output() pickDate = new EventEmitter<Date>();
  @Output() lesson = new EventEmitter<Selection>();
  @Output() attendance = new EventEmitter<AttendanceChoice>();
  @Output() itemActions = new EventEmitter<Selection>();
  @Output() dayActions = new EventEmitter<{ jsEvent: MouseEvent; dateStr: string }>();

  date = '';
  days: { day: Date; name: string; key: string; label: string }[] = [];
  rows: ReturnType<typeof agendaRow>[] = [];
  count = 0;
  groups = new Set<string>();
  unmarked: typeof this.rows = [];
  eligible = 0;
  onlyUnmarked = false;
  next?: ReturnType<typeof agendaRow>;
  now = new Date();
  private timer = setInterval(() => this.updateClock(), 60000);

  ngOnChanges() {
    if (this.date !== dateKey(this.day)) this.onlyUnmarked = false;
    this.date = dateKey(this.day);
    this.days = Array.from('אבגדהוש', (name, i) => {
      const day = offsetDate(this.day, i - this.day.getDay());
      return { day, name, key: dateKey(day), label: day.toLocaleDateString('he-IL', { dateStyle: 'full' }) };
    });
    this.rows = this.items.filter(item => {
      const key = item.start.slice(0, 10);
      if (item.meta?.['isFarmDayOff'] && item.start.length === 10) {
        return key <= this.date && this.date < item.end.slice(0, 10);
      }
      return (item.meta?.['occur_date'] || dateKey(new Date(item.start))) === this.date;
    }).map(agendaRow).sort((a, b) => a.start.localeCompare(b.start));
    const firstAt = new Map<string,string>();
    this.groups.clear();
    for (const row of this.rows.filter(r => r.active)) {
      const first = firstAt.get(row.start);
      if (first) this.groups.add(first);
      else firstAt.set(row.start,row.item.id);
    }
    this.count = firstAt.size;
    this.updateClock();
  }

  private updateClock() {
    this.now = new Date();
    const eligible = this.rows.filter(r => r.active && canMarkLesson(r.item,this.now));
    this.eligible = eligible.length;
    this.unmarked = eligible.filter(r => !r.status);
    if (!this.unmarked.length) this.onlyUnmarked = false;
    this.next = this.date === dateKey(this.now)
      ? this.rows.find(r => r.active && new Date(r.item.end) > this.now) : undefined;
  }

  ngOnDestroy() { clearInterval(this.timer); }
}
