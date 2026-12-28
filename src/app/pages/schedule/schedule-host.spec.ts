import { TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { BehaviorSubject } from 'rxjs';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { ScheduleContext, ScheduleSession } from '../../custom-widget/schedule/schedule-state';
import { resetDbForTests, setDbTenantForTests } from '../../services/supabaseClient.service';
import { InstructorScheduleComponent } from './instructor-schedule/instructor-schedule';
import { ParentScheduleComponent } from './parent-schedule/parent-schedule';
import { SecretaryScheduleComponent } from './secretary-schedule/secretary-schedule';
import { resolveContext, ScheduleHostComponent } from './schedule-host';

describe('Schedule route isolation', () => {
  const tenant = { id: 'a', schema: 'schema_a' };
  const user = { uid: 'test-user', selectedTenantId: 'a', role: 'instructor' };
  const scope: ScheduleContext = { uid: user.uid, role: 'instructor', farm: 'a', schema: tenant.schema };

  it('requires the active role of a dual instructor and parent account, with no admin fallback', () => {
    expect(resolveContext('instructor', user, user.uid, tenant, 'instructor')).toEqual(scope);
    expect(resolveContext('parent', user, user.uid, tenant, 'instructor')).toBe('forbidden');
    const parent = { ...user, role: 'parent' };
    expect(resolveContext('instructor', parent, user.uid, tenant, 'parent')).toBe('forbidden');
    expect(resolveContext('parent', parent, user.uid, tenant, 'parent')).toEqual({ ...scope, role: 'parent' });
    expect(resolveContext('secretary', { ...user, role: 'admin' }, user.uid, tenant, 'admin')).toBe('forbidden');
    expect(resolveContext('secretary', { ...user, role: 'manager' }, user.uid, tenant, 'manager')).toBe('forbidden');
    expect(resolveContext('parent', parent, 'other', tenant, 'parent')).toBe('unready');
    expect(resolveContext('parent', parent, user.uid, { ...tenant, id: 'b' }, 'parent')).toBe('unready');
  });

  function host(role: ScheduleContext['role']) {
    const queryParamMap = convertToParamMap({ day: '2027-01-01', lesson: 'l', child: 'c' });
    const dashboardDay = { date: '2027-01-02', lessonId: 'l', childId: 'c' };
    TestBed.configureTestingModule({ providers: [
      { provide: Auth, useValue: { currentUser: null, onAuthStateChanged: () => () => {} } },
      { provide: CurrentUserService, useValue: { current: null, user$: new BehaviorSubject(null) } },
      { provide: ActivatedRoute, useValue: { snapshot: { data: { scheduleRole: role }, queryParamMap } } },
      { provide: Router, useValue: { getCurrentNavigation: () => ({ extras: { state: { dashboardDay } } }) } },
    ] });
    const f = TestBed.createComponent(ScheduleHostComponent);
    f.detectChanges();
    return f;
  }

  it('keeps the instructor deep link and immediately removes drafts on role change', async () => {
    spyOn(InstructorScheduleComponent.prototype, 'ngOnInit').and.stub();
    spyOn(InstructorScheduleComponent.prototype, 'onViewRangeChange').and.stub();
    const f = host('instructor');
    const h = f.componentInstance;
    await h['switchTo'](scope);
    f.detectChanges();
    const page: InstructorScheduleComponent = f.debugElement.query(By.directive(InstructorScheduleComponent)).componentInstance;
    expect(page.session.dashboard).toEqual({ date: '2027-01-01', lessonId: 'l', childId: 'c' });
    page.slotRows = [{ note: 'test draft' } as unknown as typeof page.slotRows[number]];
    void h['switchTo']('forbidden');
    expect(page.slotRows).toEqual([]);
    expect(page.session.closed).toBeTrue();
    expect(f.nativeElement.querySelector('app-instructor-schedule')).toBeNull();
  });

  it('removes the parent dialog and recreates a clean page on a farm switch', async () => {
    spyOn(ParentScheduleComponent.prototype, 'onViewRange').and.stub();
    const f = host('parent');
    const h = f.componentInstance;
    const parent = { ...scope, role: 'parent' as const };
    await h['switchTo'](parent);
    f.detectChanges();
    const page: ParentScheduleComponent = f.debugElement.query(By.directive(ParentScheduleComponent)).componentInstance;
    const close = jasmine.createSpy('close');
    Object.assign(page, { cancelDialog: { close } });
    page.session.selectChildren(['a'], ['a']);
    const changed = h['switchTo']({ ...parent, farm: 'b', schema: 'schema_b' });
    expect(close).toHaveBeenCalled();
    expect(page.session.closed).toBeTrue();
    expect(f.nativeElement.querySelector('app-parent-schedule')).toBeNull();
    await changed;
    f.detectChanges();
    const next: ParentScheduleComponent = f.debugElement.query(By.directive(ParentScheduleComponent)).componentInstance;
    expect(next.session.children).toEqual([]);
    expect(next.session.dashboard).toBeUndefined();
    expect(next.session.context?.farm).toBe('b');
  });

  it('retains secretary dashboard navigation, compact RTL scrolling, focus and overlay disposal', async () => {
    spyOn(SecretaryScheduleComponent.prototype, 'ngOnInit').and.stub();
    const f = host('secretary');
    const h = f.componentInstance;
    await h['switchTo']({ ...scope, role: 'secretary' });
    f.detectChanges();
    const page: SecretaryScheduleComponent = f.debugElement.query(By.directive(SecretaryScheduleComponent)).componentInstance;
    expect(page.session.anchor).toBe('2027-01-02');
    page.isRestoringScheduleState = false;
    Object.assign(page, { instructors: Array.from({ length: 40 }, (_, i) =>
      ({ id_number: String(i), first_name: 'מדריך', last_name: String(i), status: 'Active' })) });
    page.toggleInstructor('0');
    expect(page.session.instructors).toEqual(['0']);
    f.detectChanges();
    const strip: HTMLElement = f.nativeElement.querySelector('.chips-strip');
    strip.style.maxWidth = '260px';
    const chip = strip.querySelector('button')!;
    expect(getComputedStyle(strip).overflowX).toBe('auto');
    expect(getComputedStyle(strip).flexWrap).toBe('nowrap');
    expect(strip.scrollWidth).toBeGreaterThan(strip.clientWidth);
    strip.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true }));
    expect(strip.scrollLeft).toBeLessThan(0);
    spyOn(chip, 'matches').and.returnValue(true);
    const reveal = spyOn(chip, 'scrollIntoView');
    chip.dispatchEvent(new FocusEvent('focus'));
    expect(reveal).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    const grid: HTMLElement = f.nativeElement.querySelector('.custom-day-grid');
    expect(getComputedStyle(grid).minHeight).toBe('min-content');
    const dispose = jasmine.createSpy('dispose');
    Object.assign(page, { quickBookingOverlayRef: { dispose } });
    void h['switchTo']('unready');
    expect(dispose).toHaveBeenCalled();
    expect(page.session.closed).toBeTrue();
  });

  it('reads an out-of-window parent day, retries a failure and filters locally', async () => {
    const state = new ScheduleSession({ ...scope, role: 'parent' });
    TestBed.configureTestingModule({ providers: [{ provide: ScheduleSession, useValue: state }] });
    const f = TestBed.createComponent(ParentScheduleComponent);
    const page = f.componentInstance;
    Object.assign(page, { initialized: true, children: [{ child_uuid: 'allowed' }] });
    const or = jasmine.createSpy().and.callFake(() => builder);
    const order = jasmine.createSpy().and.returnValues(
      Promise.resolve({ error: new Error('offline') }), Promise.resolve({ data: [] }));
    const builder = {
      select() { return this; }, in() { return this; }, or, order,
      eq() { return this; },
    };
    const db = spyOn(SupabaseTenantService.prototype, 'db').and.returnValue({ from: () => builder });
    await page.onViewRange({ start: '2040-01-01', end: '2040-01-01', viewType: 'timeGridDay' });
    expect(or).toHaveBeenCalledWith(jasmine.stringContaining('occur_date.gte.2040-01-01'));
    expect(state.load.status).toBe('error');
    await page.refresh();
    expect(state.load.status).toBe('empty');
    const before = db.calls.count();
    page.selectChild('allowed');
    expect(state.children).toEqual(['allowed']);
    page.selectChild('other');
    expect(state.children).toEqual([]);
    expect(db.calls.count()).toBe(before);
  });

  it('does not mount a page whose import completed after the role changed', async () => {
    const f = host('parent');
    const h = f.componentInstance;
    const init = spyOn(ParentScheduleComponent.prototype, 'ngOnInit').and.stub();
    const pending = h['switchTo']({ ...scope, role: 'parent' });
    await h['switchTo']('forbidden');
    await pending;
    expect(init).not.toHaveBeenCalled();
    expect(h.outlet.length).toBe(0);
  });

  it('propagates an attendance failure rather than publishing unreported lessons', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: CurrentUserService, useValue: { current: null } }] });
    const f = TestBed.createComponent(InstructorScheduleComponent);
    const page = f.componentInstance;
    const error = new Error('attendance unavailable');
    setDbTenantForTests(() => ({
      from(name: string) {
        return {
          select() { return this; }, in() { return this; }, eq() { return this; }, gte() { return this; },
          lte() {
            return Promise.resolve(name === 'lesson_attendance' ? { error } :
              { data: [{ lesson_id: 'lesson', child_id: 'child', occur_date: '2026-12-15' }] });
          },
        };
      },
    }));
    try {
      await expectAsync(page['loadLessonsForRange']('2026-12-15', '2026-12-15')).toBeRejectedWith(error);
      expect(page.lessons.length).toBe(0);
    } finally { resetDbForTests(); }
  });
});
