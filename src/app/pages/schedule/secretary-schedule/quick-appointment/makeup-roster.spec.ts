import { ComponentFixture, fakeAsync, flushMicrotasks, TestBed } from '@angular/core/testing';
import { ScheduleComponent } from '../../../../custom-widget/schedule/schedule';
import { resetDbForTests, setDbTenantForTests } from '../../../../services/supabaseClient.service';
import { QuickAppointmentComponent } from './quick-appointment.component';

describe('Secretary makeup roster', () => {
  const first = {
    lesson_occ_exception_id: 'exception-1', lesson_id: 'series', occur_date: '2026-12-03',
    start_time: '10:00', end_time: '10:30', status: 'בוטל', instructor_id: 'i', instructor_name: 'דנה',
  };
  const second = { ...first, occur_date: '2026-12-10', lesson_occ_exception_id: 'exception-2' };
  const slot = {
    ok: true, max_participants: 2, current_participants: 1, remaining_capacity: 1,
    existing_participants: [{ child_uuid: 'booked' }], riding_type_id: 'riding',
  };
  let fixture: ComponentFixture<QuickAppointmentComponent>;
  let c: QuickAppointmentComponent;
  let root: HTMLElement;
  let rpc: jasmine.Spy;
  let sources: typeof first[];
  let available: number;
  let failed: boolean;

  beforeEach(() => {
    sources = [second, first, first];
    available = 1;
    failed = false;
    const tables: Record<string, unknown[]> = {
      lesson_occurrence_exceptions: [
        { lesson_id: 'series', status: 'בוטל' }, { lesson_id: 'other', status: 'בוטל' },
        { lesson_id: 'pending', status: 'נשלחה בקשה להשלמה' }, { lesson_id: 'taken', status: 'בוטל' },
      ],
      children: ['a', 'b', 'pending', 'booked', 'none'].map((child_uuid, i) => ({
        child_uuid, first_name: ['טל', 'אור', 'גל', 'שי', 'אייל'][i], last_name: 'בדיקה',
      })),
      instructors: [{ id_number: 'i', uid: 'uid-i', first_name: 'דנה' }],
      payment_plans: [], riding_types: [{ id: 'riding', is_active: true, spacial_duration: 30 }],
    };
    rpc = jasmine.createSpy('rpc').and.callFake(async (name: string, args: any) => {
      if (name === 'get_quick_booking_slot_info') return { data: { ...slot, remaining_capacity: available } };
      if (name === 'get_quick_makeup_candidates') {
        if (args.p_child_id === 'b') return failed ? { error: { code: 'offline' } } : {
          data: [{ ...first, instructor_id: 'other', lesson_id: 'other', lesson_occ_exception_id: 'exception-3' }],
        };
        return { data: sources };
      }
      if (name === 'book_quick_makeup_lesson_with_override') return { data: 'new-lesson' };
      throw new Error(name);
    });
    const db = {
      rpc,
      from: (name: string) => ({
        data: tables[name],
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        range() { return this; },
        single() { return { data: { lesson_duration_minutes: 45 } }; },
        in(field: string, ids: string[]) {
          if (name === 'lessons') {
            this.data = [
              { id: 'series', child_id: 'a' }, { id: 'other', child_id: 'b' },
              { id: 'pending', child_id: 'pending' }, { id: 'taken', child_id: 'booked' },
            ].filter(l => ids.includes(l.id));
          }
          return this;
        },
      }),
    };
    setDbTenantForTests(() => db);
  });

  afterEach(() => resetDbForTests());

  function render() {
    fixture.detectChanges();
    flushMicrotasks();
    fixture.detectChanges();
  }

  function open(direct = true) {
    fixture = TestBed.createComponent(QuickAppointmentComponent);
    c = fixture.componentInstance;
    root = fixture.nativeElement;
    spyOn<any>(c, 'showSuccess');
    for (const [name, value] of Object.entries({
      date: '2026-12-24', startTime: '14:15', endTime: '15:15', instructorId: 'i', startWithMakeups: direct,
    })) fixture.componentRef.setInput(name, value);
    render();
    render();
  }

  function click(selector: string) {
    root.querySelector<HTMLElement>(selector)!.click();
    render();
  }

  function writes() {
    return rpc.calls.allArgs().filter(args => args[0] === 'book_quick_makeup_lesson_with_override');
  }

  it('opens only available staff cells with the clicked date, time and instructor', () => {
    const calendar = TestBed.createComponent(ScheduleComponent).componentInstance;
    calendar.staffOverview = true;
    calendar.viewerMode = 'secretary';
    const send = spyOn(calendar.freeSlot, 'emit');
    calendar.availableDayCells = [{
      date: '2026-12-24', resourceId: 'i', startTime: '14:00', endTime: '16:00', color: '#123456',
    }];
    const who = { id: 'i', title: 'דנה' };
    calendar.onCustomDateCellClick('2026-12-24T13:00:00', who);
    calendar.onCustomDateCellClick('2026-12-24T14:15:00', who);
    calendar.blockedDayCells = [{ date: '2026-12-24', resourceId: 'i', startTime: '14:00', endTime: '16:00' }];
    calendar.onCustomDateCellClick('2026-12-24T14:15:00', who);
    expect(send).toHaveBeenCalledOnceWith({ date: '2026-12-24', time: '14:15', instructorId: 'i', instructorName: 'דנה' });
  });

  it('loads only on demand and filters by name or original instructor', fakeAsync(() => {
    open(false);
    expect(rpc.calls.count()).toBe(1);
    click('.qa-modes button:last-child');
    expect(root.querySelectorAll('.person').length).toBe(2);
    expect(rpc.calls.allArgs().filter(a => a[0] === 'get_quick_makeup_candidates').length).toBe(2);
    click('.filters button');
    expect(root.querySelectorAll('.person').length).toBe(1);
    expect(root.querySelector('.person')!.textContent).toContain('טל');
    click('.filters button');
    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'אור';
    search.dispatchEvent(new Event('input'));
    render();
    expect(root.querySelectorAll('.person').length).toBe(1);
    click('.person');
    expect(c.selectedChildId).toBe('b');
    expect(c.selectedMakeupCandidate?.lesson_occ_exception_id).toBe('exception-3');
    expect(writes().length).toBe(0);
    click('.source-header button');
    expect(root.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('אור');
    expect(rpc.calls.allArgs().filter(a => a[0] === 'get_quick_makeup_candidates').length).toBe(2);
  }));

  it('keeps the original child-first path and clears the selection on mode change', fakeAsync(() => {
    open(false);
    c.selectChild(c.children[0]);
    c.bookingMode = 'makeup';
    void c.onBookingModeChange();
    render();
    expect(c.makeupCandidates.length).toBe(2);
    expect(root.querySelector('app-makeup-roster')).toBeNull();
    click('.source-row:last-child input');
    expect(c.makeupReady).toBeTrue();
    click('.qa-modes button:first-child');
    expect(c.selectedMakeupCandidate).toBeNull();
    expect(c.bookingMode).toBe('single');
    expect(writes().length).toBe(0);
  }));

  it('requires an explicit choice for two dates and books exactly that exception once', fakeAsync(() => {
    open();
    const saved = spyOn(c.saved, 'emit');
    click('.filters button');
    click('.person');
    expect(c.selectedMakeupCandidate).toBeNull();
    expect(c.makeupCandidates.length).toBe(2);
    expect(root.querySelector<HTMLButtonElement>('.qa-actions .primary')!.disabled).toBeTrue();
    click('.source-row:last-child input');
    void c.save();
    void c.save();
    render();
    expect(writes().length).toBe(1);
    expect(writes()[0][1]).toEqual(jasmine.objectContaining({
      p_child_id: 'a', p_instructor_id_number: 'i', p_instructor_uid: 'uid-i',
      p_occur_date: '2026-12-24', p_start_time: '14:15:00', p_end_time: '14:45:00',
      p_base_lesson_uid: 'exception-2', p_riding_type_id: 'riding',
    }));
    expect(saved).toHaveBeenCalledTimes(1);
  }));

  it('does not book when eligibility disappeared after selection', fakeAsync(() => {
    sources = [first];
    open();
    click('.filters button');
    click('.person');
    sources = [];
    click('.qa-actions .primary');
    expect(writes().length).toBe(0);
    expect(c.selectedMakeupCandidate).toBeNull();
    expect(root.textContent).toContain('כבר אינו זמין');
  }));

  it('does not book a spot that filled after selection', fakeAsync(() => {
    sources = [first];
    open();
    click('.filters button');
    click('.person');
    available = 0;
    click('.qa-actions .primary');
    expect(writes().length).toBe(0);
    expect(root.textContent).toContain('לא נותר מקום');
  }));

  it('marks partial results and retries a failed eligibility lookup', fakeAsync(() => {
    failed = true;
    open();
    expect(root.textContent).toContain('הרשימה חלקית');
    failed = false;
    click('[role="alert"] button');
    expect(root.querySelectorAll('.person').length).toBe(2);
    expect(root.textContent).not.toContain('הרשימה חלקית');
  }));
});
