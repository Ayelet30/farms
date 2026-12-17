import { TestBed } from '@angular/core/testing';
import { ScheduleComponent } from '../../../custom-widget/schedule/schedule';
import { absenceDays, staffPeriod } from '../../../custom-widget/schedule/schedule-dates';
import { ScheduleItem } from '../../../models/schedule-item.model';
import { StaffOverviewComponent, buildOverview } from './staff-overview';

describe('Staff schedule', () => {
  const staff = [{ id: 'a', title: 'דנה' }, { id: 'b', title: 'רון' }];
  const period = staffPeriod(new Date(2026, 11, 15), true);
  const occurrence = { instructor_id: 'a', occur_date: '2026-12-01', status: 'אושר' };

  it('counts only active lessons within the selected staff and month', () => {
    const model = buildOverview(period, staff, [
      occurrence, { ...occurrence, status: 'מבוטל' }, { ...occurrence, status: 'PENDING' },
      { ...occurrence, is_cancellation: true }, { ...occurrence, instructor_id: 'c' },
      { ...occurrence, occur_date: '2026-11-30' }, { ...occurrence, occur_date: '2026-12-31' },
    ], [], []);
    expect(model.total).toBe(2);
    expect(model.rows[0].cancelled).toBe(2);
    expect(model.rows[0].pending).toBe(1);
    expect(model.rows[1].total).toBe(0);
    expect(model.weeks.flatMap(w => w.days).length).toBe(31);
    expect(model.weeks[0].days[0].dow).toBe(2);
  });

  it('clips approved absences across months and separates partial days from requests and farm closures', () => {
    const days = absenceDays('2026-11-29T00:00', '2026-12-02T23:59', true, period.start, period.end);
    const requests = days.map(day => ({ ...day, instructor_id: 'a', request_type: 'holiday', status: 'approved' }));
    const model = buildOverview(period, staff, [], [...requests, requests[0],
      { ...requests[1], request_date: '2026-12-03', status: 'pending' },
      { ...requests[1], request_date: '2026-12-04', all_day: false, start_time: '09:00', end_time: '12:00' },
    ], [{ start_date: '2026-12-03', end_date: '2026-12-04', day_type: 'FULL_DAY', reason: 'חג' }]);
    expect(model.rows[0].off).toBe(2);
    expect(model.rows[0].cells[2].requested).toEqual(['חופש']);
    expect(model.rows[0].cells[3].approved).toEqual(['חופש 09:00–12:00']);
    expect(model.rows[1].off).toBe(0);
    expect(model.rows[1].cells[3].day.closed).toEqual(['חופשת חווה · חג']);
  });

  it('drills into a specific instructor, including one with no lessons', () => {
    const fixture = TestBed.createComponent(StaffOverviewComponent);
    const c = fixture.componentInstance;
    fixture.componentRef.setInput('range', period);
    fixture.componentRef.setInput('staff', staff);
    fixture.componentRef.setInput('lessons', [occurrence]);
    const emit = spyOn(c.openDay, 'emit');
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    root.querySelectorAll<HTMLButtonElement>('tbody tr')[1].querySelector('button')!.click();
    expect(emit).toHaveBeenCalledWith({ date: '2026-12-01', id: 'b' });
    fixture.componentRef.setInput('staff', []);
    fixture.detectChanges();
    expect(root.querySelector('table')).toBeNull();
  });

  it('navigates through a year boundary, reloads the same period and returns to the day', () => {
    const f = TestBed.createComponent(ScheduleComponent);
    const c = f.componentInstance;
    f.componentRef.setInput('staffOverview', true);
    f.detectChanges();
    const view = spyOn(c.viewRange, 'emit');
    const reload = spyOn(c.reloadRequested, 'emit');
    c.restoreStaffView('timeGridWeek', '2026-12-31');
    expect(view).toHaveBeenCalledWith({ start: '2026-12-27', end: '2027-01-02', viewType: 'timeGridWeek' });
    c.changeView('dayGridMonth');
    c.next();
    c.reloadCurrentView();
    expect(reload).toHaveBeenCalledWith({ start: '2027-01-01', end: '2027-01-31', viewType: 'dayGridMonth' });
    c.goToDay('2027-01-09');
    expect(view).toHaveBeenCalledWith({ start: '2027-01-09', end: '2027-01-09', viewType: 'timeGridDay' });
  });

  it('keeps instructor headers and the right time column visible while scrolling the secretary day', () => {
    const f = TestBed.createComponent(ScheduleComponent);
    const day = '2026-12-15';
    f.componentRef.setInput('staffOverview', true);
    f.componentRef.setInput('enableAutoAssign', true);
    f.componentRef.setInput('resources', staff);
    f.componentRef.setInput('blockedDayCells', [{ date: day, resourceId: 'a', startTime: '08:00' }]);
    f.componentRef.setInput('items', [{
      id: 'lesson', title: 'שקד', start: day + 'T10:05', end: day + 'T10:50', status: 'אושר',
      meta: { instructor_id: 'b', occurrence_change_type: 'MOVE', original_start_time: '09:00' },
    }]);
    f.detectChanges();
    f.componentInstance.goToDay(day);
    const root: HTMLElement = f.nativeElement;
    const element = (selector: string) => root.querySelector<HTMLElement>(selector)!;
    const rect = (selector: string) => element(selector).getBoundingClientRect();
    element('.schedule-wrap').style.cssText = 'width: 1300px; height: 500px';
    expect(rect('.view-buttons').right).toBeLessThan(rect('.actions').left);
    expect(rect('.day-time-cell').left).toBeGreaterThanOrEqual(rect('.day-resource-header').right);
    expect(rect('.day-blocked-overlay').left).toBe(rect('.day-resource-header').left);
    expect(rect('.day-cluster').left).toBe(rect('.day-resource-header + .day-resource-header').left);
    const title = element('.day-lesson-card').title;
    expect(title).toContain('10:05–10:50');
    expect(title).toContain('שקד');
    expect(title).toContain('09:00');
    expect(element('.single-move-badge').hasAttribute('title')).toBeFalse();

    element('.schedule-wrap').style.width = '260px';
    const host = element('.custom-day-host');
    const top = rect('.day-resource-header').top;
    const right = rect('.day-time-cell').right;
    host.scrollTop = 200;
    host.scrollLeft = -80;
    expect(host.scrollTop).toBeGreaterThan(0);
    expect(host.scrollLeft).toBeLessThan(0);
    expect(rect('.day-resource-header').top).toBe(top);
    expect(rect('.day-time-cell').right).toBe(right);
    expect(rect('.day-corner-time').top).toBe(top);
    expect(rect('.day-corner-time').right).toBe(right);
    expect(getComputedStyle(element('.day-resource-header')).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('fits narrow phones and opens the existing attendance action from the sorted agenda', () => {
    const f = TestBed.createComponent(ScheduleComponent);
    const c = f.componentInstance;
    c.agenda = true;
    const day = '2026-12-15';
    const item: ScheduleItem = {
      id: 'a', title: 'בדיקה', start: day + 'T10:30', end: day + 'T11:00', status: 'אושר',
      meta: { child_name: 'שקד', child_id: 'test', lesson_id: 'L', lesson_type: 'שיעור רגיל',
        horse_name: 'ענן', arena_name: 'המגרש המערבי', attendance_status: 'present' },
    };
    f.componentRef.setInput('viewerMode', 'instructor');
    f.componentRef.setInput('items', [item,
      { ...item, id: 'b', status: 'בוטל', start: day + 'T09:00' },
      { ...item, id: 'pause', start: day + 'T10:00', meta: { is_break: 'true' } },
      { ...item, id: 'later', start: '2026-12-16T07:00' },
    ]);
    f.detectChanges();
    c.goToDay(day);
    const root: HTMLElement = f.nativeElement;
    const wrap = root.querySelector<HTMLElement>('.staff-calendar')!;
    for (const width of [320, 360, 390, 430]) {
      wrap.style.width = width + 'px';
      expect(wrap.scrollWidth).withContext('width ' + width).toBeLessThanOrEqual(width + 1);
    }
    expect(root.querySelector('h3')!.textContent).toContain('שיעור פעיל אחד');
    const entries = root.querySelectorAll<HTMLElement>('.entry');
    expect(entries.length).toBe(3);
    expect(entries[0].textContent).toContain('בוטל');
    expect(entries[1].textContent).toContain('הפסקה');
    expect(entries[2].textContent).toContain('ענן');
    const click = spyOn(c.eventClick, 'emit');
    entries[2].querySelector('button')!.click();
    expect(click.calls.mostRecent().args[0]?.event.extendedProps['child_id']).toBe('test');
    root.querySelector<HTMLButtonElement>('.agenda-toggle')!.click();
    f.detectChanges();
    expect(root.querySelector('.custom-day-grid')).toBeTruthy();
  });
});
