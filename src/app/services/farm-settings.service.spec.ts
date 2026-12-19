import { AppointmentSchedulerComponent } from '../appointment-scheduler/appointment-scheduler.component';
import { FarmSettingsService } from './farm-settings.service';
import { resetDbForTests, setDbTenantForTests } from './supabaseClient.service';
import { loadCancellationOverrides } from './occurrence-flags';
import { AvailabilityTabComponent } from '../pages/availability-tab/availability-tab';

describe('FarmSettingsService per-tenant cache', () => {
  function tenant() {
    const load = jasmine.createSpy('load');
    return { load, from() { return {
      select() { return this; }, order() { return this; }, limit() { return this; }, maybeSingle: load,
    }; } };
  }
  afterEach(() => resetDbForTests());

  it('isolates in-flight requests and cached settings, including a late result after switching', async () => {
    const a = tenant(), b = tenant();
    let active = a;
    setDbTenantForTests(() => active);
    const service = new FarmSettingsService();
    let finish!: (result: unknown) => void;
    a.load.and.returnValue(new Promise(resolve => finish = resolve));
    const first = service.loadSettings();
    const second = service.loadSettings();
    expect(a.load).toHaveBeenCalledTimes(1);
    active = b;
    b.load.and.resolveTo({ data: { farm_cancel_is_billable: true } });
    expect((await service.loadSettings())?.farm_cancel_is_billable).toBeTrue();
    const rejected = Promise.all([first, second].map(p => expectAsync(p).toBeRejected()));
    finish({ data: { farm_cancel_is_billable: false } });
    await rejected;
    expect((await service.loadSettings())?.farm_cancel_is_billable).toBeTrue();
    expect(b.load).toHaveBeenCalledTimes(1);
    active = a;
    a.load.and.resolveTo({ data: { farm_cancel_is_billable: false } });
    expect((await service.loadSettings())?.farm_cancel_is_billable).toBeFalse();
    active = b;
    expect((await service.loadSettings())?.farm_cancel_is_billable).toBeTrue();
  });

  it('retries after errors and ignores an older response after force reload', async () => {
    const db = tenant();
    setDbTenantForTests(() => db);
    const service = new FarmSettingsService();
    db.load.and.resolveTo({ error: new Error('network') });
    await expectAsync(service.loadSettings()).toBeRejected();
    let finish!: (result: unknown) => void;
    db.load.and.returnValue(new Promise(resolve => finish = resolve));
    const first = service.loadSettings();
    db.load.and.resolveTo({ data: { farm_cancel_is_billable: false } });
    await service.loadSettings(true);
    finish({ data: { farm_cancel_is_billable: true } });
    await expectAsync(first).toBeRejected();
    expect((await service.loadSettings())?.farm_cancel_is_billable).toBeFalse();
    expect(db.load).toHaveBeenCalledTimes(3);
  });
});

describe('Schedule and child history after refresh', () => {
  it('prefers a stored decision over a changed closure default and never guesses between two dates', async () => {
    const view = { lesson_id: 's', occur_date: '2026-12-17', original_occur_date: '2026-12-10',
      status: 'בוטל', is_billable: true, is_makeup_allowed: false };
    const saved = [{ ...view, id: '1', occur_date: '2026-12-10', is_billable: false, is_makeup_allowed: true }];
    const db = { from() { return {
      select() { return this; }, in() { return this; }, gte() { return this; }, lte() { return this; },
      order() { return this; }, range() { return { data: saved, count: saved.length }; },
    }; } };
    const fresh = { ...view };
    const matches = await loadCancellationOverrides(db, [fresh]);
    expect(matches.get(fresh)?.id).toBe('1');
    expect(fresh.is_billable).toBeFalse();
    expect(fresh.is_makeup_allowed).toBeTrue();
    saved.push({ ...view, id: '2' });
    expect((await loadCancellationOverrides(db, [view])).size).toBe(0);
  });
});

describe('Availability changes', () => {
  afterEach(() => resetDbForTests());

  it('drops old scheduler settings even when the first farm responds last', async () => {
    let finish!: (response: unknown) => void;
    const pending = new Promise(resolve => finish = resolve);
    const query = { select() { return this; }, order() { return this; }, limit() { return this; },
      single: jasmine.createSpy('single').and.returnValues(pending, Promise.resolve({
        data: { allow_online_booking: false, time_range_occupancy_rate_days: 0, cancel_before_hours: 0 },
      })) };
    setDbTenantForTests(() => ({ from: () => query }));
    const screen = Object.assign(Object.create(AppointmentSchedulerComponent.prototype), { tenantVersion: 1 });
    const first = screen.loadFarmSettings(1);
    screen.tenantVersion = 2;
    await screen.loadFarmSettings(2);
    finish({ data: { allow_online_booking: true, time_range_occupancy_rate_days: 30, cancel_before_hours: 24 } });
    expect(await first).toBeFalse();
    expect(screen.allowOnlineBooking).toBeFalse();
    expect(screen.timeRangeOccupancyRateDays).toBe(0);
    expect(screen.cancelbeforehours).toBe(0);
  });

  it('keeps the manual candidate when a slot search returns no matches', async () => {
    const candidate = Object.freeze({ lesson_occ_exception_id: 'original', is_makeup_allowed: true });
    const screen = Object.assign(Object.create(AppointmentSchedulerComponent.prototype), {
      slotVersion: 0, selectedMakeupCandidate: candidate, selectedChildId: 'a', children: [],
      makeupSearchFromDate: '2026-12-01', makeupSearchToDate: '2027-02-01',
    });
    const rpc = jasmine.createSpy('rpc').and.resolveTo({ data: [] });
    setDbTenantForTests(() => ({ rpc }));
    await screen.loadCandidateSlots();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(screen.candidateSlots).toEqual([]);
    expect(screen.selectedMakeupCandidate).toBe(candidate);
    expect(screen.candidateSlotsError).toBeTruthy();
  });

  it('uses the active farm and only notifies for newly inserted cancellations', async () => {
    const date = '2026-12-17';
    const row = { lesson_id: 's', child_id: 'c', instructor_id: 'i', occur_date: date, status: 'אושר' };
    const notify = jasmine.createSpy('notify');
    const screen = Object.assign(Object.create(AvailabilityTabComponent.prototype), {
      instructorIdNumber: 'i', isBusy: () => false, setBusy() {}, toast() {},
      cdr: { detectChanges() {} }, notifyAvailabilityLessonAction: notify,
    });
    let exists = false;
    const db = { from(table: string) {
      const filters: Record<string, string> = {};
      return {
        select() {
          if (table === 'lesson_occurrence_exceptions') {
            const data = exists ? [] : [row];
            exists = true;
            return { data };
          }
          return this;
        },
        order() { return this; }, limit() { return this; },
        maybeSingle() { return { data: { farm_cancel_is_billable: false,
          farm_cancel_charge_target: 'cancelled_lesson', farm_max_makeups_in_period: 0, farm_cancel_makeup_allowed: false } }; },
        eq(key: string, value: string) { filters[key] = value; return this; },
        gte() { return this; }, lte() { return this; },
        range() {
          expect(filters).toEqual({ instructor_id: 'i', child_id: 'c', lesson_id: 's' });
          return { data: [row], count: 1 };
        },
        upsert(batch: unknown[], options: any) {
          expect(options.ignoreDuplicates).toBeTrue();
          expect(batch[0]).toEqual(jasmine.objectContaining({ is_billable: false, is_makeup_allowed: false }));
          return this;
        },
      };
    } };
    setDbTenantForTests(() => db);
    const lesson = { lessonId: 's', childId: 'c', occurDate: date, handled: false };
    const retry = { ...lesson };
    await screen.cancelImpactLessonWithMakeup(lesson);
    await screen.cancelImpactLessonWithMakeup(retry);
    expect(lesson.handled).toBeTrue();
    expect(retry.handled).toBeFalse();
    expect(notify).toHaveBeenCalledTimes(1);
  });
});
