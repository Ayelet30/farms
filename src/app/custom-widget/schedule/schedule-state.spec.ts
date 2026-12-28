import { TestBed } from '@angular/core/testing';
import { ScheduleComponent } from './schedule';
import { dateKey, localDay, shiftMonth } from './schedule-dates';
import { checked, ScheduleLoad } from './schedule-load';
import { ScheduleContext, preferenceKey, ScheduleSession } from './schedule-state';

const context: ScheduleContext = { uid: 'test-user', farm: 'test-farm', schema: 'test-schema', role: 'instructor' };

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (error: unknown) => void;
  const result = new Promise<T>((ok, fail) => { resolve = ok; reject = fail; });
  return { result, resolve, reject };
}

describe('Schedule preferences', () => {
  for (const change of [{ uid: 'second' }, { farm: 'other' }, { schema: 'other' }, { role: 'parent' as const }]) {
    it('isolates ' + Object.keys(change)[0] + ' and does not persist identifiers', async () => {
      const key = (await preferenceKey(context))!;
      const other = (await preferenceKey({ ...context, ...change }))!;
      expect(key).toMatch(/^schedule\.v2\.[0-9a-f]{64}$/);
      expect(other).not.toBe(key);
      try {
        const state = new ScheduleSession(context, key);
        state.selectChildren(['test-child'], ['test-child']);
        state.selectInstructors(['test-id'], ['test-id']);
        state.navigate('2028-02-29', 'timeGridWeek', true);
        expect(JSON.parse(sessionStorage.getItem(key)!)).toEqual({
          anchor: '2028-02-29', view: 'timeGridWeek', agenda: true,
        });
        expect(new ScheduleSession(context, key).anchor).toBe('2028-02-29');
        expect(new ScheduleSession({ ...context, ...change }, other).view).toBe('timeGridDay');
      } finally { sessionStorage.removeItem(key); }
    });
  }

  it('prioritizes a linked lesson and date over a saved month', () => {
    const key = 'schedule.spec.link';
    try {
      new ScheduleSession(context, key).navigate('2026-12-10', 'dayGridMonth');
      const link = { date: '2027-01-01', lessonId: 'test-lesson', childId: 'test-child' };
      const s = new ScheduleSession(context, key, link);
      expect(s.dashboard).toEqual(link);
      expect(s.range).toEqual({ start: link.date, end: link.date, viewType: 'timeGridDay' });
    } finally { sessionStorage.removeItem(key); }
  });

  it('keeps automatic workers separate from explicit filters and removes invalid ids', () => {
    const state = new ScheduleSession(context);
    state.navigate('2026-12-31', 'timeGridWeek');
    expect(state.range).toEqual({ start: '2026-12-27', end: '2027-01-02', viewType: 'timeGridWeek' });
    expect(state.instructors).toBeNull();
    expect(state.weekMode).toBe('summary');
    state.selectInstructors(['a', 'b', 'a'], ['a']);
    state.selectChildren(['x', 'y'], ['x']);
    expect(state.instructors).toEqual(['a']);
    expect(state.children).toEqual(['x']);
    expect(state.weekMode).toBe('detail');
    state.selectInstructors([], ['a']);
    expect(state.instructors).toEqual([]);
    expect(state.weekMode).toBe('summary');
  });

  it('ignores unowned preferences and refuses mismatched user details', () => {
    const key = 'schedule.spec.corrupt';
    try {
      sessionStorage.setItem(key, JSON.stringify({ currentViewType: 'dayGridMonth', selectedInstructorIds: ['other'] }));
      const state = new ScheduleSession(context, key);
      expect(state.view).toBe('timeGridDay');
      expect(state.instructors).toBeNull();
      const details = { uid: context.uid, farm_id: context.farm, role_in_tenant: context.role };
      expect(state.matches(details)).toBeTrue();
      expect(state.matches({ ...details, farm_id: 'other' })).toBeFalse();
      expect(state.matches({ ...details, role_in_tenant: 'parent' })).toBeFalse();
      state.close();
      expect(state.matches(details)).toBeFalse();
    } finally { sessionStorage.removeItem(key); }
  });

  it('clamps short months, keeps local dates and rejects rollover', () => {
    expect(dateKey(shiftMonth(localDay('2028-01-31')!, 1))).toBe('2028-02-29');
    expect(dateKey(shiftMonth(localDay('2027-01-03')!, -1))).toBe('2026-12-03');
    expect(localDay('2027-02-29')).toBeUndefined();
  });
});

describe('Schedule reads', () => {
  it('coalesces pending requests and allows an explicit refresh after settling', async () => {
    const load = new ScheduleLoad();
    const read = jasmine.createSpy().and.resolveTo(3);
    const first = load.run('day', read);
    expect(load.run('day', read)).toBe(first);
    await first;
    expect(read).toHaveBeenCalledTimes(1);
    await load.run('day', read);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('discards a slow response after a newer date has rendered', async () => {
    const load = new ScheduleLoad();
    const slow = deferred<string>();
    let rendered = '';
    const old = load.run('old', async signal => {
      rendered = await checked(slow.result, signal);
      return 0;
    });
    await Promise.resolve();
    await load.run('new', async () => { rendered = 'new'; return 2; });
    slow.resolve('old');
    await old;
    expect(rendered).toBe('new');
    expect(load.status).toBe('ready');
  });

  for (const change of [{ farm: 'second' }, { role: 'parent' as const }]) {
    it('cancels and ignores late failures on ' + Object.keys(change)[0] + ' switch', async () => {
      const old = new ScheduleSession(context);
      const next = new ScheduleSession({ ...context, ...change });
      const a = deferred<number>();
      const b = deferred<number>();
      const read = old.load.run('x', () => a.result);
      await Promise.resolve();
      const signal = old.readSignal;
      old.close();
      const active = next.load.run('x', () => b.result);
      a.reject({ status: 403 });
      await read;
      expect(signal.aborted).toBeTrue();
      expect(old.load.status).toBe('unready');
      expect(next.load.status).toBe('loading');
      b.resolve(0);
      await active;
      expect(next.load.status).toBe('empty');
    });
  }

  it('keeps a stale error from settling a newer request in the same page', async () => {
    const load = new ScheduleLoad();
    const a = deferred<number>();
    const b = deferred<number>();
    const old = load.run('old', () => a.result);
    await Promise.resolve();
    const next = load.run('new', () => b.result);
    a.reject(new Error('old'));
    await old;
    expect(load.busy).toBeTrue();
    b.resolve(1);
    await next;
    expect(load.status).toBe('ready');
  });

  it('separates permission, failure and successful empty reads', async () => {
    const load = new ScheduleLoad();
    expect(load.status).toBe('unready');
    await load.run('day', async () => { throw { code: '42501' }; });
    expect(load.status).toBe('forbidden');
    await load.run('day', async () => { throw new Error('offline'); });
    expect(load.status).toBe('error');
    await load.run('day', async () => 0);
    expect(load.status).toBe('empty');
  });
});

describe('Shared schedule controls', () => {
  function mount(role: 'instructor' | 'secretary' | 'parent') {
    const f = TestBed.createComponent(ScheduleComponent);
    const session = new ScheduleSession({ ...context, role });
    session.navigate('2026-12-15', 'timeGridDay');
    f.componentRef.setInput('viewerMode', role);
    f.componentRef.setInput('session', session);
    f.componentRef.setInput('staffOverview', role === 'secretary');
    f.detectChanges();
    return f;
  }

  it('keeps the exact day across week, month and a year boundary, then drills into one day', () => {
    const f = mount('secretary');
    const c = f.componentInstance;
    c.changeView('timeGridWeek');
    c.changeView('dayGridMonth');
    c.next();
    expect(c.session!.anchor).toBe('2027-01-15');
    c.changeView('timeGridDay');
    expect(c.anchor).toBe('2027-01-15');
    c.changeView('dayGridMonth');
    c.goToDay('2027-01-21');
    expect(c.session!.range.start).toBe('2027-01-21');
    expect(c.currentView).toBe('timeGridDay');
  });

  it('wires the RTL date picker, reload and fullscreen without an unimplemented assignment button', () => {
    const f = mount('parent');
    const root = f.nativeElement as HTMLElement;
    const toolbar = root.querySelector<HTMLElement>('.calendar-toolbar')!;
    expect(toolbar.dir).toBe('rtl');
    expect(toolbar.querySelector('.assign-btn')).toBeNull();
    const input = toolbar.querySelector('input')!;
    input.value = '2027-01-02';
    input.dispatchEvent(new Event('change'));
    const emit = spyOn(f.componentInstance.reloadRequested, 'emit');
    toolbar.querySelector<HTMLButtonElement>('.reload-btn')!.click();
    expect(emit).toHaveBeenCalledWith({ start: input.value, end: input.value, viewType: 'timeGridDay' });
    toolbar.querySelector<HTMLButtonElement>('.fullscreen-btn')!.click();
    expect(f.componentInstance.isFullscreen).toBeTrue();
  });

  it('keeps scroll positions in memory and clears them on exit', () => {
    const f = mount('parent');
    const c = f.componentInstance;
    const el = f.nativeElement.querySelector('.custom-day-host') as HTMLElement;
    el.style.height = '100px';
    el.scrollTop = 100;
    el.dispatchEvent(new Event('scroll'));
    expect(c.session!.scroll.get('timeGridDay')?.top).toBe(100);
    c.session!.close();
    expect(c.session!.scroll.size).toBe(0);
  });

  it('keeps the instructor list and hours controls at mobile width', () => {
    const f = mount('instructor');
    const root = f.nativeElement as HTMLElement;
    root.style.cssText = 'display:block;width:360px';
    root.querySelector<HTMLButtonElement>('.agenda-toggle')!.click();
    f.detectChanges();
    expect(root.querySelector('app-instructor-agenda')).toBeTruthy();
    root.querySelector<HTMLButtonElement>('.hours-toggle')!.click();
    f.detectChanges();
    expect(root.querySelector('.custom-day-host')).toBeTruthy();
    expect(f.componentInstance.session!.agenda).toBeFalse();
  });
});
