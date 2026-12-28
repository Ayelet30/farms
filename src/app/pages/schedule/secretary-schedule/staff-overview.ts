import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { UiTipDirective } from '../../../shared/directives/ui-tip.directive';
import { Absence, buildOverview, Closure, OpenDay, OverviewLesson, Staff, StaffMenu, StaffPeriod, weekdays } from './staff-period';
import { WeeklyDetailComponent, FarmHours } from './weekly-detail';

export { buildOverview, type OverviewLesson } from './staff-period';

@Component({
  selector: 'app-staff-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [WeeklyDetailComponent, UiTipDirective],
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
  @Input() month = false;
  @Input() filtered = false;
  @Input() names = new Map<string, string>();
  @Input() hours: FarmHours[] = [];
  @Output() openDay = new EventEmitter<OpenDay>();
  @Output() selectStaff = new EventEmitter<string>();
  @Output() menu = new EventEmitter<StaffMenu>();
  readonly weekdays = weekdays;
  model!: StaffPeriod;

  monthCells: Array<StaffPeriod['days'][number] | null> = [];
  details = new Map<string, string>();
  readonly shortDays = ['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','שבת'];

  ngOnChanges() {
    this.model = buildOverview(this.range, this.staff, this.lessons, this.absences, this.closures, this.filtered);
    if (!this.month) return;

    // Only pad the displayed grid. No neighbouring dates enter the summary.
    const {days, weeks} = this.model;
    const offset = days[0]?.dow ?? 0;
    this.monthCells = Array.from({length: weeks.length * 7}, (_, i) => days[i - offset] ?? null);
    this.details.clear();
    for (const day of days) {
      const values = [
        day.total === 1 ? 'שיעור אחד' : day.total && day.total + ' שיעורים',
        day.cancelled === 1 ? 'ביטול אחד' : day.cancelled && day.cancelled + ' ביטולים',
        day.holiday === 1 ? 'מדריך אחד בחופש' : day.holiday && day.holiday + ' מדריכים בחופש',
        day.sick === 1 ? 'מדריך אחד במחלה' : day.sick && day.sick + ' מדריכים במחלה',
        ...day.closed,
        day.pending === 1 ? 'שיעור אחד בהמתנה' : day.pending && day.pending + ' שיעורים בהמתנה',
      ].filter(Boolean);
      this.details.set(day.date, values.join(', ') || 'אין פעילות');
    }
  }
}
