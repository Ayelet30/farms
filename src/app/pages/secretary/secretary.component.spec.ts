import { fakeAsync, flushMicrotasks, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SecretaryComponent } from './secretary.component';
import { DASHBOARD_SESSION, farmTime, LessonRow, todaySummary } from './secretary-dashboard';

describe('Secretary dashboard', () => {
  const lesson: LessonRow = {
    lesson_id: 'one', child_id: 'a', child_name: 'שקד', instructor_name: 'דנה',
    status: 'אושר', lesson_type: 'רגיל', start_time: '09:00:00', end_time: '09:45:00', is_cancellation: false,
  };

  it('uses the farm date and a zero-padded local time across midnight and DST', () => {
    expect(farmTime(new Date('2026-12-15T22:05:00Z'))).toEqual(jasmine.objectContaining({ date: '2026-12-16', time: '00:05' }));
    expect(farmTime(new Date('2026-07-01T06:00:00Z')).time).toBe('09:00');
  });

  it('counts only completed active occurrences for attendance, separately for each child', () => {
    const summary = todaySummary([
      lesson, lesson, { ...lesson, child_id: 'b' }, { ...lesson, child_id: 'c' },
      { ...lesson, lesson_id: 'pending', status: 'ממתין לאישור' },
      { ...lesson, lesson_id: 'cancel', is_cancellation: true },
      { ...lesson, lesson_id: 'future', start_time: '10:00', end_time: '11:00' },
      { ...lesson, lesson_id: 'live', start_time: '09:45', end_time: '10:15' },
    ], [
      { lesson_id: 'one', child_id: 'a', attendance_status: 'present' },
      { lesson_id: 'one', child_id: 'b', attendance_status: 'לא הגיע' },
    ], '09:45');
    expect(summary.active).toBe(5);
    expect(summary.finished).toBe(3);
    expect(summary.present).toBe(1);
    expect(summary.absent).toBe(1);
    expect(summary.markedPercent).toBe(67);
    expect(summary.missing.map(x => x.child_id)).toEqual(['c']);
    expect(summary.upcoming.map(x => x.state)).toEqual(['live', 'upcoming']);
    expect(summary.cancelled).toBe(1);
    expect(summary.pending).toBe(1);
  });

  it('does not count a failed attendance load as unmarked lessons', () => {
    const day = todaySummary([lesson], null, '14:00');
    expect(day.hasAttendance).toBeFalse();
    expect(day.missing.length).toBe(0);
    expect(day.all[0].result).toBe('unknown');
  });

  function setup(enabled = ['therapeutic_core']) {
    let change!: (ctx: unknown) => void;
    const pages: Record<string, unknown[]> = {};
    const cutoff = jasmine.createSpy('cutoff');
    const failures = new Set<string>();
    const db = {
      from: jasmine.createSpy('from').and.callFake((table: string) => {
        const q = {
          select: () => q, order: () => q, eq: () => q,
          gt: () => q, neq: () => q, or: () => q, not: () => q,
          lt: (col: string, value: string) => { cutoff(col, value); return q; },
          limit: () => Promise.resolve({ data: [{
            id: 'request', request_type: 'MAKEUP_LESSON', child_name: 'שקד', created_at: '2026-12-01T11:00Z',
          }], count: 12 }),
          range: (start: number, end: number) => Promise.resolve({
            error: failures.has(table) ? new Error('failed') : null,
            data: (pages[table] ?? (table === 'lessons_schedule_view' ? [lesson] : [])).slice(start, end + 1),
          }),
        };
        return q;
      }),
    };
    const features = jasmine.createSpy('features').and.resolveTo({ data: enabled.map(feature_key => ({ feature_key })) });
    const tenant = {
      ensureTenantContextReady: async () => {},
      dbTenant: () => db, dbPublic: () => ({ rpc: features }), requireTenant: () => ({ schema: 'farm' }),
      onTenantChange: (callback: typeof change) => { change = callback; return () => {}; },
    };
    TestBed.configureTestingModule({ imports: [SecretaryComponent], providers: [
      provideRouter([]), { provide: DASHBOARD_SESSION, useValue: tenant },
    ] });
    const f = TestBed.createComponent(SecretaryComponent);
    return { f, db, features, pages, failures, cutoff, changeTenant: () => change({ schema: 'other' }) };
  }

  it('counts all pages of open charges and labels a failed balance separately from zero', fakeAsync(() => {
    const { f, pages, failures } = setup(['billing']);
    pages['v_parent_charges'] = Array(501).fill({ remaining_agorot: 103 });
    failures.add('rider_charges_with_rider');
    f.detectChanges();
    flushMicrotasks();
    f.detectChanges();
    expect(f.componentInstance.balances()).toEqual({ parents: { count: 501, agorot: 51603 }, riders: null });
    const root: HTMLElement = f.nativeElement;
    expect(root.querySelector('.balance')!.getAttribute('href')).toBe('/secretary/billing');
    expect(root.textContent).toContain('הטעינה נכשלה');
    expect(root.querySelector('.heading strong')).toBeNull();
    expect(root.querySelector('.months')).toBeNull();
    f.destroy();
  }));

  it('groups unsubmitted claims before this month without counting duplicate, cancelled or reported lessons', fakeAsync(() => {
    const { f, pages, cutoff } = setup(['claims']);
    const claim = { lesson_id: 'a', child_id: '1', occur_date: '2025-09-20', chargeable: true, claim_status: 'NONE' };
    pages['lessons_occurrences'] = [{ ...claim, child_id: '2', is_billable: false }];
    pages['claims_lessons_clalit_v'] = [
      claim, claim, { ...claim, child_id: '2' }, { ...claim, child_id: '3', manually_submitted_at: '2025-10-01' },
      { ...claim, child_id: '4' }, { ...claim, child_id: '5', claim_status: 'OPENED_NOT_SUBMITTED' },
    ];
    pages['automation_jobs'] = [{ id: 'job', status: 'done', lessons: [{ ...claim, child_id: '4' }],
      checkpoints: { 'a__2025-09-20__4': { phase: 'payment_sent' } } }];
    pages['claims_lessons_maccabi_v'] = [
      { ...claim, display_status: 'DONE' }, { ...claim, child_id: '6', display_status: 'RUNNING' },
      { ...claim, occur_date: '2025-08-04', display_status: 'FAILED' },
    ];
    f.detectChanges();
    flushMicrotasks();
    f.detectChanges();
    expect(cutoff).toHaveBeenCalledWith('occur_date', f.componentInstance.now().date.slice(0, 7) + '-01');
    const backlog = f.componentInstance.backlog()!;
    expect(backlog.total).toBe(3);
    expect(backlog.rows.map(r => [r.month, r.provider, r.count])).toEqual([
      ['2025-08', 'MACCABI', 1], ['2025-09', 'CLALIT', 2],
    ]);
    expect(f.nativeElement.querySelector('.months a').getAttribute('href')).toBe('/secretary/claims');
    f.destroy();
  }));

  it('links to the existing screens and lets the secretary filter without overflowing narrow screens', fakeAsync(() => {
    const { f } = setup();
    f.detectChanges();
    flushMicrotasks();
    f.detectChanges();
    const root: HTMLElement = f.nativeElement;
    expect(root.querySelector('.requests')!.textContent).toContain('שיעור השלמה');
    expect(root.querySelector('a[href="/secretary/requests"] strong')!.textContent).toBe('12');
    expect(root.querySelector('.request')!.getAttribute('href')).toContain('/secretary/requests');
    Array.from(root.querySelectorAll<HTMLButtonElement>('button[uiTab]'))
      .find(button => button.textContent?.trim() === 'כל היום')!.click();
    f.detectChanges();
    expect(root.querySelector('.entry')!.textContent).toContain('09:00–09:45');
    expect(root.querySelector('.entry')!.getAttribute('href')).toContain('/secretary/schedule');
    for (const width of [320, 390, 768, 920, 1220]) {
      root.style.width = width + 'px';
      expect(root.scrollWidth).withContext(String(width)).toBeLessThanOrEqual(width + 1);
    }
    f.destroy();
  }));

  it('clears data on farm changes and skips queries for disabled features', fakeAsync(() => {
    const { f, db, features, changeTenant } = setup();
    f.detectChanges();
    flushMicrotasks();
    expect(f.componentInstance.day()?.active).toBe(1);
    db.from.calls.reset();
    features.and.resolveTo({ data: [] });
    changeTenant();
    expect(f.componentInstance.day()).toBeNull();
    expect(f.componentInstance.pending()).toBeNull();
    flushMicrotasks();
    expect(f.componentInstance.access()).toBe('disabled');
    expect(db.from).not.toHaveBeenCalled();
    f.destroy();
  }));
});
