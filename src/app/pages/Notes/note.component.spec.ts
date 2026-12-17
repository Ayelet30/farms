import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { SecretaryScheduleComponent } from '../schedule/secretary-schedule/secretary-schedule';
import { NoteComponent } from './note.component';

describe('NoteComponent cancellation flags', () => {
  const date = '2026-03-10';
  const original = '2026-03-03';
  const lesson = { lesson_id: 'series', child_id: 'a', occur_date: date, status: 'בוטל' };
  const cancellation = {
    id: 'record', lesson_id: lesson.lesson_id, occur_date: date, status: 'בוטל',
    is_makeup_allowed: false, is_billable: true, note: 'reason', canceller_role: 'parent',
  };

  let fixture: ComponentFixture<NoteComponent>;
  let card: NoteComponent;
  let rows: Record<string, any>[];
  let writes: Record<string, any>[];
  let currentStatus: string;
  let denied: boolean;
  let closure: boolean;
  let emitted: jasmine.Spy;

  function from(table: string) {
    const filters: Record<string, unknown> = {};
    let dates: string[] = [];
    let patch: Record<string, unknown> | undefined;
    let insert = false;
    return {
      select() { return this; },
      eq(key: string, value: unknown) { filters[key] = value; return this; },
      is(key: string, value: null) { return this.eq(key, value); },
      in(key: string, values: string[]) { expect(key).toBe('occur_date'); dates = values; return this; },
      lte() { return this; },
      gte() { return { data: closure ? [{ day_type: 'FULL_DAY' }] : [] }; },
      update(value: Record<string, unknown>) { patch = value; return this; },
      insert(value: Record<string, unknown>) { patch = value; insert = true; return this; },
      async maybeSingle() {
        if (table === 'lesson_occurrence_metadata') return { data: null };
        if (table === 'lessons') return { data: { id: 'series', status: 'אושר' } };
        if (table === 'lessons_occurrences') return { data: { status: currentStatus, is_billable: false } };
        if (table !== 'lesson_occurrence_exceptions') throw new Error(table);
        const matches = rows.filter(row =>
          (!dates.length || dates.includes(row['occur_date'])) &&
          Object.entries(filters).every(([field, value]) => row[field] === value));
        if (matches.length > 1) return { error: { code: 'PGRST116' } };
        let row = matches[0];
        if (patch) {
          writes.push(patch);
          if (denied) return { error: { code: '42501' } };
          if (insert) {
            row = { id: 'new', ...patch };
            rows.push(row);
          } else if (row) Object.assign(row, patch);
        }
        return { data: row ? { ...row } : null };
      },
    };
  }

  beforeEach(async () => {
    rows = [{ ...cancellation }];
    writes = [];
    currentStatus = 'בוטל';
    denied = closure = false;
    spyOn(SupabaseTenantService.prototype, 'db').and.returnValue({ from });
    await TestBed.configureTestingModule({
      imports: [NoteComponent],
      providers: [provideRouter([]), { provide: CurrentUserService, useValue: { current: { role: 'secretary' } } }],
    }).compileComponents();
  });

  function render() {
    fixture.detectChanges();
    flushMicrotasks();
    fixture.detectChanges();
  }

  function open(extra = {}) {
    fixture = TestBed.createComponent(NoteComponent);
    card = fixture.componentInstance;
    for (const name of ['loadChildDetails', 'loadIntakeDocument', 'loadHorses', 'loadArenas',
      'loadReadyNotes', 'loadAttendance', 'loadNotes'] as const) {
      spyOn(card, name).and.resolveTo();
    }
    emitted = jasmine.createSpy('cancellationChange');
    card.cancellationChange.subscribe(emitted);
    fixture.componentRef.setInput('child', { child_uuid: 'a' });
    fixture.componentRef.setInput('occurrence', { ...lesson, ...extra });
    render();
    return fixture.nativeElement.querySelectorAll('.st-actions input') as NodeListOf<HTMLInputElement>;
  }

  it('persists the check on reopen, then unchecks it without changing billing or attribution', fakeAsync(() => {
    const [makeup, billable] = Array.from(open());
    makeup.click();
    fixture.detectChanges();
    expect(makeup.disabled && billable.disabled).toBeTrue();
    expect(makeup.checked).toBeFalse();
    render();
    expect(makeup.checked).toBeTrue();
    expect(writes).toEqual([{ is_makeup_allowed: true }]);
    expect(emitted).toHaveBeenCalledOnceWith({ is_makeup_allowed: true, is_billable: true });
    expect(rows[0]).toEqual({ ...cancellation, is_makeup_allowed: true });

    fixture.destroy();
    const reopened = open();
    expect(reopened[0].checked).toBeTrue();
    reopened[0].click();
    render();
    expect(reopened[0].checked).toBeFalse();
    expect(rows[0]).toEqual(cancellation);
  }));

  it('refreshes only the matching child and date in the secretary calendar', fakeAsync(() => {
    const [makeup] = Array.from(open());
    const entries = [lesson, { ...lesson, child_id: 'b' }, { ...lesson, occur_date: original }]
      .map(entry => ({ ...entry, is_makeup_allowed: false, attendance_status: 'absent' }));
    const schedule: SecretaryScheduleComponent = Object.assign(
      Object.create(SecretaryScheduleComponent.prototype), {
        selectedOccurrence: card.occurrence, selectedChild: card.child,
        lessons: entries, filteredLessons: entries, items: entries.map(meta => ({ meta })),
        cdr: { detectChanges() {} },
      });
    card.cancellationChange.subscribe(flags => schedule.onCancellationChangedFromNote(flags));
    makeup.click();
    render();

    expect(schedule.selectedOccurrence.is_makeup_allowed).toBeTrue();
    const expected = [true, false, false];
    expect(schedule.lessons.map(row => row['is_makeup_allowed'])).toEqual(expected);
    expect(schedule.filteredLessons.map(row => row['is_makeup_allowed'])).toEqual(expected);
    expect(schedule.items.map(item => Boolean(item.meta?.['is_makeup_allowed']))).toEqual(expected);
    expect(schedule.items[0].meta?.['attendance_status']).toBe('absent');
  }));

  it('updates the original cancellation of a moved session and preserves a parallel billing edit', fakeAsync(() => {
    rows[0]['occur_date'] = original;
    const [makeup, billing] = Array.from(open({ original_occur_date: original }));
    rows[0]['is_billable'] = false;
    makeup.click();
    render();
    expect(rows.length).toBe(1);
    expect(rows[0]['is_makeup_allowed']).toBeTrue();
    expect(billing.checked).toBeFalse();
    billing.click();
    render();
    expect(writes[1]).toEqual({ is_billable: true });
    expect(rows[0]['is_makeup_allowed']).toBeTrue();
  }));

  it('does not confirm a denied write and lets the secretary retry', fakeAsync(() => {
    const [makeup] = Array.from(open());
    denied = true;
    makeup.click();
    render();
    expect(makeup.checked).toBeFalse();
    expect(fixture.nativeElement.querySelector('.status-card [role="alert"]').textContent).toContain('הרשאה');
    expect(emitted).not.toHaveBeenCalled();
    denied = false;
    makeup.click();
    render();
    expect(makeup.checked).toBeTrue();
    expect(card.flagsError).toBe('');
  }));

  it('does not re-enable a cancellation that was already used for a makeup', fakeAsync(() => {
    const [makeup] = Array.from(open());
    rows[0]['status'] = 'הושלם';
    makeup.click();
    render();
    expect(makeup.checked).toBeFalse();
    expect(card.flagsError).toBeTruthy();
    expect(emitted).not.toHaveBeenCalled();
    expect(rows[0]['status']).toBe('הושלם');
  }));

  it('creates a missing exception only for a confirmed cancellation and reuses it', fakeAsync(() => {
    rows = [];
    const [makeup] = Array.from(open());
    currentStatus = 'אושר';
    makeup.click();
    render();
    expect(writes).toEqual([]);
    currentStatus = 'בוטל';
    makeup.click();
    render();
    expect(writes[0]).toEqual({
      lesson_id: 'series', occur_date: date, status: 'בוטל', is_makeup_allowed: true, is_billable: false,
    });
    makeup.click();
    render();
    expect(rows.length).toBe(1);
    expect(rows[0]['is_makeup_allowed']).toBeFalse();
  }));

  it('does not guess when both moved dates have an exception', fakeAsync(() => {
    rows.push({ ...cancellation, id: 'other', occur_date: original });
    const [makeup] = Array.from(open({ original_occur_date: original }));
    expect(makeup.disabled).toBeTrue();
    expect(card.flagsError).toBeTruthy();
  }));

  it('explains a farm closure instead of giving a false success', fakeAsync(() => {
    closure = true;
    const [makeup] = Array.from(open());
    makeup.click();
    render();
    expect(writes).toEqual([]);
    expect(card.flagsError).toContain('חופשת חווה');
    expect(emitted).not.toHaveBeenCalled();
  }));
});
