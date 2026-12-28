import { Component, CUSTOM_ELEMENTS_SCHEMA, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupabaseTenantService } from '../../../services/supabase-tenant.service';
import { SecretaryScheduleComponent } from './secretary-schedule';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { environment } from '../../../../environments/environment';

@Component({
  imports: [SecretaryScheduleComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styleUrl: '../../../layout/layout.scss',
  template: '<main class="main-content"><div class="content-area"><router-outlet></router-outlet><app-schedule-host><app-secretary-schedule /></app-schedule-host></div></main>',
})
class ScheduleTestShell {
  @ViewChild(SecretaryScheduleComponent) page!: SecretaryScheduleComponent;
}

describe('SecretarySchedule', () => {
  let component: SecretaryScheduleComponent;
  let fixture: ComponentFixture<SecretaryScheduleComponent>;

  beforeEach(async () => {
  await TestBed.configureTestingModule({
    providers: [
      provideFirebaseApp(() => initializeApp(environment.firebase)),
      provideAuth(() => getAuth()),
    ],
  }).compileComponents();

    fixture = TestBed.createComponent(SecretaryScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('keeps automatic weekly selection distinct from a chosen instructor and clears back to summary', async () => {
    Object.assign(component.session, { context: { uid:'u', role:'secretary', farm:'farm-a', schema:'schema-a' } });
    Object.assign(component, { initialized:true, isRestoringScheduleState:false, instructors: ['a','b','c'].map(id_number =>
      ({ id_number, first_name: id_number, status:'Active' })), selectedInstructorIds: ['a'] });
    spyOn<any>(component, 'loadFarmDaysOffForRange').and.resolveTo();
    spyOn<any>(component, 'loadRequestsForRange').and.resolveTo();
    const read = spyOn<any>(component, 'loadLessons').and.resolveTo();
    const week = { start: '2026-12-13', end:'2026-12-19', viewType:'timeGridWeek' };
    await component.onViewRange(week);
    expect(component.session.weekMode).toBe('summary');
    expect(component.selectedInstructorIds).toEqual([]);
    expect(component.instructorResources.length).toBe(3);
    component.toggleInstructor('b');
    expect(component.session.weekMode).toBe('detail');
    expect(component.instructorResources.map(i => i.id)).toEqual(['b']);
    component.toggleInstructor('a');
    expect(component.instructorResources.map(i => i.id)).toEqual(['a','b']);
    expect(read).toHaveBeenCalledTimes(1);
    await component.onViewRange({ start:'2026-12-01', end:'2026-12-31', viewType:'dayGridMonth' });
    expect(component.instructorResources.map(i => i.id)).toEqual(['a','b']);
    const go = spyOn(component.scheduleCmp, 'goToDay');
    component.openStaffDay({ date:'2026-12-16' });
    expect(go).toHaveBeenCalledWith('2026-12-16');
    expect(component.session.instructors).toEqual(['b','a']);
    await component.onViewRange(week);
    component.clearInstructors();
    expect(component.session.weekMode).toBe('summary');
    expect(component.instructorResources.length).toBe(3);
    component.toggleInstructor('a');
    component.toggleInstructor('a');
    expect(component.session.instructors).toBeNull();
  });

  it('pages through short responses and reads only the fields needed by each period', async () => {
    const fields: string[] = [];
    const offsets: number[] = [];
    const query = {
      select(columns: string) { fields.push(columns); return this; },
      gte() { return this; }, lte() { return this; }, order() { return this; },
      range(offset: number) {
        offsets.push(offset);
        return Promise.resolve({ data:[{ lesson_id:String(offset) }], count:offset ? null : 2 });
      },
    };
    spyOn(SupabaseTenantService.prototype,'db').and.returnValue({ from: (table: string) => {
      expect(table).toBe('lessons_occurrences');
      return query;
    } });
    for (const viewType of ['dayGridMonth','timeGridWeek'] as const) {
      component.currentViewType = viewType;
      await component['loadLessons']({start:'2026-12-01',end:'2026-12-07',viewType});
      expect(component.periodLessons.length).toBe(2);
    }
    expect(offsets).toEqual([0,1,0,1]);
    expect(fields[0]).toContain('original_occur_date');
    expect(fields[0]).not.toContain('start_time');
    expect(fields[2]).toContain('start_time,end_time');
    expect(fields.join(',')).not.toMatch(/name|attendance|billable|price/);
  });

  function mockDay() {
    Object.assign(component.session, { context: { uid:'u', role:'secretary', farm:'farm-a', schema:'schema-a' } });
    Object.assign(component, { initialized:true, isRestoringScheduleState:false,
      instructors: ['a','b','c','d','e','f','g','h'].map(id_number =>
        ({ id_number, first_name: id_number, status:'Active' })),
      instructorWeeklyAvailability: ['a','b','c','d','e','f'].map(instructor_id_number =>
        ({ instructor_id_number, day_of_week: 0, start_time:'09:00', end_time:'13:00',
          valid_until: instructor_id_number === 'f' ? '2026-12-12' : null })),
    });
    for (const method of ['loadFarmDaysOffForRange','loadRequestsForRange','loadBreakOccurrences',
      'loadInstructorWeeklyAvailability']) spyOn<any>(component, method).and.resolveTo();
    return spyOn<any>(component, 'loadLessons').and.resolveTo();
  }

  const day = (start = '2026-12-13') => ({start, end:start, viewType:'timeGridDay'});

  it('uses current placements and only excludes fully covered shifts without lessons', async () => {
    const read = mockDay();
    const absence = {request_date:day().start, status:'approved', all_day:true};
    Object.assign(component, { dayRequests:[
      {...absence,instructor_id:'b'}, {...absence,instructor_id:'c',status:'pending'},
      {...absence,instructor_id:'d',all_day:false,start_time:'09:00',end_time:'11:00'},
      {...absence,instructor_id:'d',all_day:false,start_time:'11:00',end_time:'14:00'},
      {...absence,instructor_id:'e',all_day:false,start_time:'09:00',end_time:'11:00'},
      {...absence,instructor_id:'h'},
    ] });
    read.and.callFake(async () => {
      Object.assign(component, {lessons:['g','h'].map(id => ({
        id, child_id:'child', instructor_id:id, occur_date:day().start, start_time:'06:00', end_time:'06:30',
        original_instructor_id:'f', status:id === 'h' ? 'בוטל' : 'אושר', is_cancellation:id === 'h',
        lesson_type:'מילוי מקום',
      }))});
    });
    await component.onViewRange(day());
    expect(component.session.load.failed).toBeFalse();
    expect(component.selectedInstructorIds).toEqual(['a','c','e','g','h']);
    expect(component.filteredLessons.length).toBe(2);
    component.setDayScope('all');
    expect(component.instructorResources.length).toBe(8);
    component.setDayScope('working');
    expect(component.dayChips.length).toBe(5);
    expect(read).toHaveBeenCalledTimes(1);
    component.farmDaysOff = [{start_date:day().start,end_date:day().end,day_type:'FULL_DAY'}];
    await component.onViewRange(day(), true);
    expect(component.selectedInstructorIds).toEqual(['g','h']);
  });

  it('resets all on navigation, preserves manual selection, hides stale columns during loading', async () => {
    const read = mockDay();
    await component.onViewRange(day());
    component.setDayScope('all');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.day-resource-header').length).toBe(8);
    let complete!: () => void;
    read.and.returnValue(new Promise<void>(resolve => complete = resolve));
    const pending = component.onViewRange(day('2026-12-14'));
    await Promise.resolve();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.day-resource-header, .chips-strip button')).toBeNull();
    complete();
    await pending;
    expect(component.dayScope).toBe('working');
    expect(component.instructorResources).toEqual([]);
    component.setDayScope('all');
    component.toggleInstructor('a');
    await component.onViewRange(day());
    expect(component.dayScope).toBe('manual');
    expect(component.selectedInstructorIds).toContain('g');
    expect(component.selectedInstructorIds).not.toContain('a');
    component.setDayScope('working');
    expect(component.session.instructors).toBeNull();
    expect(component.selectedInstructorIds).toEqual(['a','b','c','d','e']);
  });

  it('keeps a weekly drill-down on the selected instructor and restores the weekly group', async () => {
    mockDay();
    const week = { start:day().start, end:'2026-12-19', viewType:'timeGridWeek' };
    await component.onViewRange(week);
    component.toggleInstructor('a');
    component.toggleInstructor('b');
    spyOn(component.scheduleCmp, 'goToDay');
    component.openStaffDay({date:day().start,id:'b'});
    await component.onViewRange(day());
    expect(component.selectedInstructorIds).toEqual(['b']);
    await component.onViewRange(day('2026-12-14'));
    expect(component.selectedInstructorIds).toEqual(['b']);
    await component.onViewRange(week);
    expect(component.selectedInstructorIds).toEqual(['a','b']);
  });

  it('keeps both axes aligned in the routed layout at desktop and phone widths', async () => {
    const shell = TestBed.createComponent(ScheduleTestShell);
    shell.detectChanges();
    const root = shell.nativeElement as HTMLElement;
    const el = (selector:string) => root.querySelector<HTMLElement>(selector)!;
    const rect = (selector:string) => el(selector).getBoundingClientRect();
    component = shell.componentInstance.page;
    mockDay();
    await component.onViewRange(day());
    component.setDayScope('all');
    shell.detectChanges();
    for (const width of [1000, 320]) {
      el('.content-area').style.cssText = 'width:'+width+'px;height:650px';
      const scroller = el('.custom-day-host');
      scroller.scrollTo(0,0);
      const top = rect('.day-resource-header').top;
      const axis = rect('.day-time-cell').right;
      const toolbar = rect('.calendar-toolbar');
      expect(el('.content-area').scrollHeight).withContext(['.content-area','app-schedule-host','app-secretary-schedule',
        '.schedule-page','.schedule-main-card','app-schedule','.schedule-wrap','.custom-day-host'].map(s =>
        s+' '+getComputedStyle(el(s)).display+' '+rect(s).height).join(', ')).toBeLessThanOrEqual(651);
      expect(el('.schedule-wrap').scrollWidth).toBeLessThanOrEqual(el('.schedule-wrap').clientWidth+1);
      expect(top).toBeGreaterThanOrEqual(toolbar.bottom);
      expect(scroller.clientHeight).toBeGreaterThan(100);
      scroller.scrollTop = scroller.scrollHeight;
      scroller.scrollLeft = -400;
      expect(scroller.scrollTop).toBeGreaterThan(0);
      expect(scroller.scrollLeft).toBeLessThan(0);
      expect(rect('.day-resource-header').top).toBeCloseTo(top,0);
      expect(rect('.day-time-cell').right).toBeCloseTo(axis,0);
      expect(rect('.day-corner').right).toBeCloseTo(axis,0);
      expect(rect('.day-corner').top).toBeCloseTo(top,0);
      expect(rect('.day-resource-header').right).toBeCloseTo(rect('.day-bg-cell').right,0);
      expect(rect('.calendar-toolbar').top).toBe(toolbar.top);
    }
    component.toggleInstructor('a');
    component.scheduleCmp.currentView = 'timeGridWeek';
    await component.onViewRange({start:day().start,end:'2026-12-19',viewType:'timeGridWeek'});
    shell.detectChanges();
    const week = el('.staff-period');
    const before = [rect('.day').top, rect('.person').top, rect('.axis').right];
    week.scrollTop = 280;
    week.scrollLeft = -350;
    expect(week.scrollTop).toBeGreaterThan(0);
    expect(week.scrollLeft).toBeLessThan(0);
    expect([rect('.day').top, rect('.person').top, rect('.axis').right]).toEqual(before);
    expect(rect('.person').right).toBeCloseTo(rect('.slots').right,0);
  });

  it('keeps the month controls together, batches changes and preserves the filter on a day', async () => {
    const read = mockDay();
    Object.assign(component.instructors[1], {first_name:'שירה', last_name:'שלום'});
    Object.assign(component.instructors[2], {first_name:'שירה', last_name:'כהן'});
    const month = {start:'2026-12-01', end:'2026-12-31', viewType:'dayGridMonth'};
    component.scheduleCmp.currentView = 'dayGridMonth';
    component.scheduleCmp.currentDate = 'דצמבר 2026';
    await component.onViewRange(month);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const trigger = root.querySelector<HTMLButtonElement>('.calendar-toolbar .staff-trigger')!;
    expect(root.querySelector('.chips-strip')).toBeNull();
    expect(trigger.textContent).toContain('8/8');
    const panel = () => document.querySelector<HTMLElement>('.staff-picker')!;
    const click = (button: HTMLElement) => { button.click(); fixture.detectChanges(); };
    click(trigger);
    expect(panel().querySelectorAll('input:checked').length).toBe(8);
    click(panel().querySelector<HTMLButtonElement>('.selection button:last-of-type')!);
    expect(panel().querySelector<HTMLButtonElement>('.apply')!.disabled).toBeTrue();
    const search = panel().querySelector<HTMLInputElement>('input[type=search]')!;
    for (const term of [' שלום   שירה ', 'g']) {
      search.value = term;
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(panel().querySelectorAll('input[type=checkbox]').length).toBe(1);
      click(panel().querySelector<HTMLInputElement>('input[type=checkbox]')!);
    }
    expect(component.session.instructors).toBeNull();
    click(panel().querySelector<HTMLButtonElement>('.apply')!);
    expect(component.session.instructors).toEqual(['b','g']);
    expect(trigger.textContent).toContain('2/8');
    expect(component.instructorResources.map(i => i.id)).toEqual(['b','g']);
    click(trigger);
    click(panel().querySelector<HTMLButtonElement>('.selection button')!);
    click(panel().querySelector<HTMLButtonElement>('footer button:last-child')!);
    expect(component.session.instructors).toEqual(['b','g']);
    expect(read).toHaveBeenCalledTimes(1);
    await component.onViewRange(day());
    expect(component.selectedInstructorIds).toEqual(['b','g']);
    await component.onViewRange(month);
    fixture.detectChanges();
    click(trigger);
    click(panel().querySelector<HTMLButtonElement>('.selection button')!);
    click(panel().querySelector<HTMLButtonElement>('.apply')!);
    expect(component.session.instructors).toBeNull();
    await component.onViewRange(day());
    expect(component.dayScope).toBe('working');
    expect(component.selectedInstructorIds).toEqual(['a','b','c','d','e']);
  });

  it('fits a six-week RTL month with a sticky toolbar and no horizontal scroll', async () => {
    const shell = TestBed.createComponent(ScheduleTestShell);
    shell.detectChanges();
    component = shell.componentInstance.page;
    mockDay();
    component.scheduleCmp.currentView = 'dayGridMonth';
    component.scheduleCmp.currentDate = 'אוגוסט 2026';
    await component.onViewRange({start:'2026-08-01', end:'2026-08-31', viewType:'dayGridMonth'});
    shell.detectChanges();
    const root: HTMLElement = shell.nativeElement;
    const el = (selector: string) => root.querySelector<HTMLElement>(selector)!;
    expect(el('.dates').querySelectorAll('button').length).toBe(31);
    expect(el('.dates').querySelectorAll('.outside').length).toBe(11);
    expect(getComputedStyle(el('.calendar-toolbar')).position).toBe('sticky');
    const area = el('.content-area');
    for (const width of [1070, 850, 600, 425, 360, 320]) {
      area.style.cssText = 'width:'+width+'px;height:688px';
      for (const selector of ['.calendar-toolbar', '.staff-period', '.month', '.dates']) {
        const item = el(selector);
        expect(item.scrollWidth).withContext(selector+' at '+width).toBeLessThanOrEqual(item.clientWidth + 1);
        expect(item.scrollHeight).withContext(selector+' at '+width).toBeLessThanOrEqual(item.clientHeight + 1);
      }
      if (width === 1070) expect(el('.calendar-toolbar').clientHeight).toBeLessThan(62);
      expect(el('.dates button').getBoundingClientRect().left)
        .toBeLessThan(el('[data-date="2026-08-02"]').getBoundingClientRect().left);
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
