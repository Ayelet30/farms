import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { SegmentedComponent, SegmentOption } from '../../shared/components/segmented/segmented.component';
import { ScheduleView } from './schedule-state';

@Component({
  selector: 'app-schedule-toolbar',
  imports: [NgIf, SegmentedComponent],
  host: { class: 'card calendar-toolbar', dir: 'rtl' },
  templateUrl: './schedule-toolbar.html',
  styles: [
    '.current-date { position: relative; display: inline-flex; justify-content: center; align-items: center; gap: 4px }',
    '.current-date .ui-icon { font-size: 16px }',
    '.current-date input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer }',
    '.current-date:focus-within { outline: 2px solid currentColor; outline-offset: 2px }',
  ],
})
export class ScheduleToolbarComponent {
  @Input() currentView: ScheduleView = 'timeGridDay';
  @Input() currentDate = '';
  @Input() anchor = '';
  @Input() isInstructorView = false;
  @Input() agenda = false;
  @Input() rangeLoading = false;
  @Input() reloadLoading = false;
  @Input() isFullscreen = false;
  @Input() enableAutoAssign = false;
  @Output() view = new EventEmitter<ScheduleView>();
  @Output() move = new EventEmitter<number>();
  @Output() pick = new EventEmitter<string>();
  @Output() dayMode = new EventEmitter<boolean>();
  @Output() reload = new EventEmitter<void>();
  @Output() fullscreen = new EventEmitter<void>();
  @Output() assign = new EventEmitter<void>();

  get showAgenda() { return this.agenda && this.currentView === 'timeGridDay'; }

  showPicker(event: Event) {
    const field = event.target as HTMLInputElement;
    if (field.showPicker) {
      try { field.showPicker(); event.preventDefault(); } catch { /* native input fallback */ }
    }
  }

  readonly viewOptions: SegmentOption<ScheduleView>[] = [
    { value: 'timeGridDay', label: 'יומי', icon: 'calendar_view_day' },
    { value: 'timeGridWeek', label: 'שבועי', icon: 'calendar_view_week' },
    { value: 'dayGridMonth', label: 'חודשי', icon: 'calendar_view_month' },
  ];
}
