import { MatTooltip } from '@angular/material/tooltip';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { ScheduleComponent } from '../../../custom-widget/schedule/schedule';
import { absenceDays, staffPeriod } from '../../../custom-widget/schedule/schedule-dates';
import { ScheduleItem } from '../../../models/schedule-item.model';
import { buildWeek } from './weekly-detail';
import { StaffOverviewComponent, buildOverview } from './staff-overview';

describe('Staff schedule', () => {
  const staff = [{ id: 'a', title: 'דנה' }, { id: 'b', title: 'רון' }];
  const period = staffPeriod(new Date(2026, 11, 15), true);
  const occurrence = { lesson_id: 'one', child_id: 'c', instructor_id: 'a', occur_date: '2026-12-01', status: 'אושר' };

  it('counts only active lessons within the selected staff and month', () => {
    const model = buildOverview(period, staff, [
      occurrence, { ...occurrence, lesson_id: 'two', status: 'מבוטל' }, { ...occurrence, lesson_id: 'three', status: 'PENDING' },
      { ...occurrence, lesson_id: 'four', is_cancellation: true }, { ...occurrence, lesson_id: 'five', instructor_id: 'c' },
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
    root.querySelectorAll<HTMLButtonElement>('tbody tr')[1].querySelector<HTMLButtonElement>('td button')!.click();
    expect(emit).toHaveBeenCalledWith({ date: '2026-12-01', id: 'b' });
    fixture.componentRef.setInput('staff', []);
    fixture.detectChanges();
    expect(root.querySelector('table')).toBeNull();
  });

  const week = staffPeriod(new Date(2026, 11, 1), false);

  it('uses source identity, effective placement, and the same totals across weeks and months', () => {
    const moved = { ...occurrence, instructor_id: 'b', original_occur_date: '2026-11-26',
      start_time: '10:05', end_time: '10:50' };
    const lessons = [moved, { ...moved }, { ...moved, child_id: 'second', status: 'הושלם' },
      { ...moved, lesson_id: 'other', status: 'בוטל', is_cancellation: true },
      { ...moved, lesson_id: 'wait', status: 'ממתין לאישור' },
      { ...moved, lesson_id: 'unknown', status: 'לא מוכר' }];
    for (const range of [week, period]) {
      const model = buildOverview(range, staff, lessons, [], []);
      expect(model.total).toBe(2);
      expect(model.cancelled).toBe(1);
      expect(model.review).toBe(1);
      expect(model.rows[0].total).toBe(0);
      expect(model.rows[1].pending).toBe(1);
      expect(model.days.find(d => d.date === moved.occur_date)?.total).toBe(2);
    }
    const conflict = buildOverview(week, staff, [moved, { ...moved, instructor_id: 'a' }], [], []);
    expect(conflict.review).toBe(1);
    expect(conflict.total).toBe(0);
    const filtered = buildOverview(week, [staff[0]], [moved, { ...moved, instructor_id: 'a' }], [], [], true);
    expect(filtered.total).toBe(0);
    expect(filtered.review).toBe(1);
  });

  it('separates simultaneous children and partial overlaps without rounding actual lesson times', () => {
    const lessons = [['10:05','10:50'],['10:05','10:35'],['10:20','11:00'],['11:00','11:45']]
      .map(([start_time, end_time], i) => ({ ...occurrence, child_id: String(i), start_time, end_time }));
    const model = buildOverview(week, staff, lessons, [], []);
    const grid = buildWeek(model, [{ is_open: true, farm_start: '11:00', farm_end: '18:00' }], new Map());
    const column = grid.columns.find(c => c.events.length)!;
    expect(grid.first).toBe(600);
    expect(column.events[0].time).toBe('10:05–10:50');
    expect(column.events.map(e => e.lane)).toEqual([0,1,2,0]);
    expect(column.events.map(e => e.lanes)).toEqual([3,3,3,1]);
    expect(column.width).toBe(3);
  });

  it('shows a summary without cards, drills down by name and keeps RTL headers fixed at scale', () => {
    const f = TestBed.createComponent(StaffOverviewComponent);
    const c = f.componentInstance;
    const root: HTMLElement = f.nativeElement;
    root.style.cssText = 'width: 910px; height: 390px; overflow: auto;';
    const people = Array.from({length:40}, (_, i) => ({ id: String(i), title: 'מדריך ' + i }));
    f.componentRef.setInput('range', week);
    f.componentRef.setInput('staff', people);
    f.componentRef.setInput('lessons', [{ ...occurrence, instructor_id: '0', start_time: '10:05', end_time: '10:50' }]);
    const select = spyOn(c.selectStaff, 'emit');
    const open = spyOn(c.openDay, 'emit');
    const menu = spyOn(c.menu, 'emit');
    f.detectChanges();
    expect(root.querySelector('article')).toBeNull();
    expect(root.querySelectorAll('tbody tr').length).toBe(40);
    expect(root.querySelector('tfoot td:last-child')!.textContent!.trim()).toBe('1');
    root.querySelector<HTMLButtonElement>('.staff-name')!.click();
    expect(select).toHaveBeenCalledWith('0');
    f.componentRef.setInput('filtered', true);
    for (const count of [1, 3, 40]) {
      f.componentRef.setInput('staff', people.slice(0, count));
      f.detectChanges();
      expect(root.querySelectorAll('.day').length).toBe(7);
      expect(root.querySelectorAll('.person').length).toBe(7 * count);
      expect(root.querySelectorAll('.lesson').length).toBe(1);
    }
    const rect = (sel: string) => root.querySelector(sel)!.getBoundingClientRect();
    const right = rect('.axis').right;
    const top = rect('.day').top;
    const person = rect('.person').top;
    root.scrollTop = 290;
    root.scrollLeft = -670;
    expect(root.scrollLeft).toBeLessThan(0);
    expect(root.scrollTop).toBeGreaterThan(0);
    expect(rect('.axis').right).toBe(right);
    expect(rect('.day').top).toBe(top);
    expect(rect('.person').top).toBe(person);
    root.querySelector<HTMLButtonElement>('.lesson')!.click();
    expect(open).toHaveBeenCalledWith({ date: occurrence.occur_date, id: '0' });
    root.querySelector('.slots')!.dispatchEvent(new MouseEvent('contextmenu'));
    expect(menu).toHaveBeenCalled();
  });

  it('fits four, five and six week months, counts distinct approved absences and opens the effective day', () => {
    const f = TestBed.createComponent(StaffOverviewComponent);
    const c = f.componentInstance;
    const root: HTMLElement = f.nativeElement;
    root.style.cssText = 'width: 1000px; height: 405px; overflow: auto;';
    f.componentRef.setInput('month', true);
    f.componentRef.setInput('staff', staff);
    const open = spyOn(c.openDay, 'emit');
    for (const [year, month, length, weeks] of [[2026,1,28,4],[2026,11,31,5],[2026,7,31,6],[2028,1,29,5]]) {
      const range = staffPeriod(new Date(year, month, 10), true);
      const absence = { instructor_id:'a', request_date:range.start, request_type:'holiday', status:'approved' };
      f.componentRef.setInput('range', range);
      f.componentRef.setInput('lessons', [{ ...occurrence, occur_date: range.start },
        { ...occurrence, occur_date: range.start, lesson_id:'other', status:'בוטל' }]);
      f.componentRef.setInput('absences', [absence, absence, { ...absence, instructor_id:'b', request_type:'sick' },
        { ...absence, instructor_id:'b', status:'pending' }]);
      f.componentRef.setInput('closures', [{ start_date: range.start, end_date: range.start, day_type:'FULL_DAY' }]);
      f.detectChanges();
      const buttons = root.querySelectorAll<HTMLButtonElement>('.dates button');
      expect(buttons.length).toBe(length);
      expect(c.model.weeks.length).toBe(weeks);
      expect(buttons[0].ariaLabel).toContain('שיעור אחד, ביטול אחד, מדריך אחד בחופש, מדריך אחד במחלה, חופשת חווה');
      expect(root.textContent).not.toContain('דנה');
      expect(root.scrollHeight).toBeLessThanOrEqual(root.clientHeight + 1);
      expect(buttons[length - 1].getBoundingClientRect().bottom).toBeLessThanOrEqual(root.getBoundingClientRect().bottom);
      buttons[length - 1].click();
      expect(open).toHaveBeenCalledWith({ date: range.end });
    }
  });

  it('shows only activity in cells and exposes the complete day details without navigating', () => {
    const f = TestBed.createComponent(StaffOverviewComponent);
    f.componentRef.setInput('range', period);
    f.componentRef.setInput('month', true);
    f.componentRef.setInput('staff', staff);
    f.componentRef.setInput('lessons', [occurrence, {...occurrence, lesson_id:'waiting', status:'ממתין'}]);
    f.componentRef.setInput('closures', [{start_date:period.start, end_date:period.start,
      day_type:'PARTIAL', start_time:'12:00', end_time:'13:00', reason:'תחזוקה'}]);
    const open = spyOn(f.componentInstance.openDay, 'emit');
    f.detectChanges();
    const root: HTMLElement = f.nativeElement;
    const days = root.querySelectorAll<HTMLButtonElement>('.dates button');
    expect(days[0].querySelector('.count')!.textContent).toBe('1');
    expect(days[0].querySelectorAll('.metrics > span').length).toBe(1);
    expect(days[0].ariaLabel).toContain('תחזוקה 12:00–13:00');
    expect(days[0].ariaLabel).toContain('שיעור אחד בהמתנה');
    const tooltip = f.debugElement.query(By.css('.dates button')).injector.get(MatTooltip);
    expect(tooltip.message).toBe(days[0].ariaLabel!);
    expect(days[1].querySelector('.count, .metrics, .ui-icon')).toBeNull();
    expect(days[1].ariaLabel).toContain('אין פעילות');
    root.querySelector<HTMLButtonElement>('.show-details')!.click();
    const dialog = root.querySelector('dialog')!;
    expect(dialog.open).toBeTrue();
    expect(open).not.toHaveBeenCalled();
    const first = dialog.querySelector<HTMLButtonElement>('.detail-row')!;
    expect(first.textContent).toContain('תחזוקה 12:00–13:00');
    first.click();
    expect(dialog.open).toBeFalse();
    expect(open).toHaveBeenCalledOnceWith({date:period.start});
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

  it('keeps hour-view actions inside each group card without overlapping the next lesson', () => {
    const f = TestBed.createComponent(ScheduleComponent);
    const c = f.componentInstance;
    c.agenda = false;
    const day = '2024-03-10';
    const items: ScheduleItem[] = ['a','b','c'].map((id,index)=>({
      id,title:id,status:'אושר',start:day+(index===2?'T11:00':'T10:30'),end:day+(index===2?'T11:30':'T11:00'),
      meta:{lesson_id:'lesson',child_id:id,child_name:'שם תלמיד לדוגמה',horse_name:'ענן',arena_name:'מגרש גדול'},
    }));
    f.componentRef.setInput('viewerMode','instructor');
    f.componentRef.setInput('items',items);
    f.detectChanges();
    c.goToDay(day);
    f.detectChanges();
    const root: HTMLElement=f.nativeElement;
    const cards=root.querySelectorAll<HTMLElement>('.hour-card');
    expect(cards.length).toBe(3);
    const jump=root.querySelector<HTMLButtonElement>('.lesson-jump')!;
    expect(jump.textContent).toContain('10:30');
    jump.click();
    expect(document.activeElement).toBe(cards[0].querySelector('.details'));
    const emit=spyOn(c.attendance,'emit');
    const details=spyOn(c.eventClick,'emit');
    const buttons=cards[1].querySelectorAll<HTMLButtonElement>('.day-marks button');
    expect(buttons.length).toBe(2);
    buttons[0].click();
    expect(emit).toHaveBeenCalledOnceWith({item:items[1],status:'present'});
    expect(details).not.toHaveBeenCalled();
    for(const width of [320,390,960]) {
      root.querySelector<HTMLElement>('.staff-calendar')!.style.width=width+'px';
      const box=cards[1].getBoundingClientRect();
      expect(box.bottom).withContext('next card at '+width).toBeLessThanOrEqual(cards[2].getBoundingClientRect().top);
      for(const button of Array.from(buttons)){
        const rect=button.getBoundingClientRect();
        expect(rect.height).toBeGreaterThanOrEqual(44);
        expect(rect.bottom).toBeLessThanOrEqual(box.bottom);
        expect(rect.left).toBeGreaterThanOrEqual(box.left);
        expect(rect.right).toBeLessThanOrEqual(box.right);
      }
    }
    f.destroy();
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
    root.querySelector<HTMLButtonElement>('.hours-toggle')!.click();
    f.detectChanges();
    expect(root.querySelector('.custom-day-grid')).toBeTruthy();
  });
});
