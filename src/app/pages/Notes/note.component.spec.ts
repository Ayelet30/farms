import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { SecretaryScheduleComponent } from '../schedule/secretary-schedule/secretary-schedule';
import { NoteComponent } from './note.component';
import { SecretaryChildrenComponent } from '../secretary-children/secretary-children.component';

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
  let movedFrom: string | null;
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
      gte() { return this; },
      update(value: Record<string, unknown>) { patch = value; return this; },
      insert(value: Record<string, unknown>) { patch = value; insert = true; return this; },
      async maybeSingle() {
        if (table === 'lesson_occurrence_metadata') return { data: null };
        if (table === 'lessons') return { data: { id: 'series', status: 'אושר' } };
        if (table === 'lessons_occurrences') return { data: {
          status: currentStatus, original_occur_date: movedFrom, is_billable: false, is_makeup_allowed: true,
        } };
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
    denied = false;
    movedFrom = null;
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
      'loadAttendance', 'loadNotes'] as const) {
      spyOn(card, name).and.resolveTo();
    }
    emitted = jasmine.createSpy('cancellationChange');
    card.cancellationChange.subscribe(emitted);
    fixture.componentRef.setInput('child', { child_uuid: 'a' });
    fixture.componentRef.setInput('occurrence', { ...lesson, ...extra });
    render();
    return fixture.nativeElement.querySelectorAll('.st-actions input') as NodeListOf<HTMLInputElement>;
  }

  it('keeps attendance mandatory even when the instructor may close without a new note', fakeAsync(() => {
    open({isCancelled:false});
    fixture.componentRef.setInput('role','instructor');
    render();
    spyOn(card,'canMarkAttendanceNow').and.returnValue(true);
    const close=spyOn(card.close,'emit');
    card.tryClose();
    expect(card.mustChooseAttendance).toBeTrue();
    card.attendanceStatus='present';
    card['presentMarkedNow']=true;
    card.tryClose();
    expect(card.mustFillNoteForPresent).toBeTrue();
    expect(close).not.toHaveBeenCalled();
    fixture.componentRef.setInput('enforceNoteForPresence',false);
    render();
    card.tryClose();
    expect(close).toHaveBeenCalledTimes(1);
  }));

  it('keeps child details first for the secretary and puts reporting first for instructors', fakeAsync(() => {
    open();
    card.childDetails = { parent_name: 'הורה' } as any;
    render();
    const host: HTMLElement = fixture.nativeElement;
    const first = () => host.querySelector('.sheet-body .block-title')?.textContent;
    expect(first()).toContain('פרטי ילד');
    expect(host.classList.contains('instructor')).toBeFalse();
    expect(host.querySelectorAll('textarea').length).toBe(2);
    fixture.componentRef.setInput('role', 'instructor');
    render();
    expect(host.classList.contains('instructor')).toBeTrue();
    expect(first()).toContain('הוספת הערת מדריך');
    expect(host.querySelectorAll('textarea').length).toBe(1);
  }));

  it('loads suggestions on demand, filters all words and appends to the draft', fakeAsync(() => {
    open();
    fixture.componentRef.setInput('role', 'instructor');
    card.newNote = 'התחלה';
    const select = jasmine.createSpy().and.resolveTo({ data: [
      { note: 'תרגול שיווי משקל על הסוס' }, { note: 'תרגול הליכה' }, { note: 'רכיבה' },
      { note: 'היכרות עם הסוס' }, { note: '  ' },
    ] });
    (SupabaseTenantService.prototype.db as jasmine.Spy).and.returnValue({ from: () => ({ select }) });
    render();
    const host: HTMLElement = fixture.nativeElement;
    const choices = () => host.querySelectorAll<HTMLButtonElement>('.suggestion');
    expect(select).not.toHaveBeenCalled();
    expect(choices().length).toBe(0);
    host.querySelector('textarea')!.click();
    render();
    expect(choices().length).toBe(3);
    host.querySelectorAll<HTMLButtonElement>('nav button')[1].click();
    render();
    expect(choices().length).toBe(1);
    const input = host.querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = 'סוס   משקל';
    input.dispatchEvent(new Event('input'));
    render();
    expect(choices().length).toBe(1);
    choices()[0].click();
    render();
    expect(card.newNote).toBe('התחלה\nתרגול שיווי משקל על הסוס');
    expect(choices().length).toBe(0);
    expect(select).toHaveBeenCalledTimes(1);
  }));

  it('keeps parent cancellation defaults for an ordinary secretary cancellation', async () => {
    const query = { select() { return this; }, order() { return this; }, limit() { return this; },
      async maybeSingle() { return { data: {
        farm_cancel_is_billable: false, farm_max_makeups_in_period: 3,
        parent_cancel_charge_before_deadline: true, suggest_makeup_on_cancel: false,
      } }; } };
    (SupabaseTenantService.prototype.db as jasmine.Spy).and.returnValue({ from: () => query });
    const schedule = Object.assign(Object.create(SecretaryScheduleComponent.prototype), {
      cancellationSchema: () => 'farm',
      cancelLessonModal: { open: true, schema: 'farm', occurDate: '2099-01-01', startTime: '15:00', childId: 'a' },
      cdr: { detectChanges() {} },
    });
    await schedule.loadSecretaryCancelDefaults();
    expect(schedule.cancelLessonModal.ready).toBeTrue();
    expect(schedule.cancelLessonModal.isBillable).toBeTrue();
    expect(schedule.cancelLessonModal.isMakeupAllowed).toBeFalse();
  });

  it('blocks submit while loading and ignores a response for a replaced dialog', async () => {
    let resolve!: (s: any) => void;
    const pending = new Promise(r => resolve = r);
    const query = { select() { return this; }, order() { return this; }, limit() { return this; },
      maybeSingle: () => pending };
    (SupabaseTenantService.prototype.db as jasmine.Spy).and.returnValue({ from: () => query });
    const modal = { open: true, ready: false, schema: 'farm', childId: 'a', lessonId: 'lesson',
      occurDate: '2099-01-01', startTime: '12:00', isBillable: false, isMakeupAllowed: true };
    const screen = Object.assign(Object.create(SecretaryScheduleComponent.prototype), {
      cancellationSchema: () => 'farm', cancelLessonModal: modal,
    });
    const loading = screen.loadSecretaryCancelDefaults();
    await screen.confirmCancelLesson();
    expect(screen.cancelLessonModal.saving).toBeFalsy();
    screen.cancelLessonModal = { ...modal, childId: 'b' };
    resolve({ data: { parent_cancel_charge_before_deadline: true, parent_cancel_makeup_allowed: false } });
    await loading;
    expect(screen.cancelLessonModal).toEqual({ ...modal, childId: 'b' });
    Object.assign(screen.cancelLessonModal, { manualBilling: true, manualMakeup: true });
    await screen.loadSecretaryCancelDefaults();
    expect(screen.cancelLessonModal.ready).toBeTrue();
    expect(screen.cancelLessonModal.isBillable).toBeFalse();
    expect(screen.cancelLessonModal.isMakeupAllowed).toBeTrue();
  });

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
    movedFrom = original;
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

  it('saves a farm closure override and reloads it even if the view keeps returning its defaults', fakeAsync(() => {
    rows = [];
    const [, billing] = Array.from(open({ is_cancellation: true, is_billable: false, is_makeup_allowed: true }));
    billing.click();
    render();
    expect(writes).toEqual([{ lesson_id: 'series', occur_date: date, status: 'בוטל',
      is_billable: true, is_makeup_allowed: true }]);
    fixture.destroy();
    const [makeup, reopened] = Array.from(open({ is_cancellation: true, is_billable: false }));
    expect(reopened.checked).toBeTrue();
    makeup.click();
    render();
    expect(writes[1]).toEqual({ is_makeup_allowed: false });
    expect(rows[0]['is_billable']).toBeTrue();
  }));

  it('refuses a stale cancellation when the same field was changed concurrently', fakeAsync(() => {
    const [, billing] = Array.from(open());
    rows[0]['is_billable'] = false;
    billing.click();
    render();
    expect(writes).toEqual([]);
    expect(card.flagsError).toBeTruthy();
  }));

  it('refuses an occurrence whose original date changed since opening', fakeAsync(() => {
    const [makeup] = Array.from(open());
    movedFrom = original;
    makeup.click();
    render();
    expect(writes).toEqual([]);
    expect(card.flagsError).toBeTruthy();
  }));

  it('saves history edits against the displayed snapshot and preserves a concurrent edit of the other flag', async () => {
    const row = {
      lessonId: 'series', childId: 'a', occurDate: date, exceptionDate: date,
      isCancellation: true, rawStatus: 'בוטל', isBillable: true, isMakeupAllowed: false,
      cancellation: { ...cancellation },
    };
    const history = Object.assign(Object.create(SecretaryChildrenComponent.prototype), {
      historyBusy: {}, lessonsHistory: [row], dbc: async () => ({ from }),
    });
    history.toggleHistoryRowEdit(row);
    rows[0]['is_makeup_allowed'] = true;
    await history.saveHistoryFlag(row, 'is_billable', false);
    expect(writes).toEqual([{ is_billable: false }]);
    expect(row.isMakeupAllowed).toBeTrue();
    await history.saveHistoryFlag(row, 'is_makeup_allowed', false);
    expect(writes[1]).toEqual({ is_makeup_allowed: false });
    expect(row.isBillable).toBeFalse();
    rows[0]['status'] = 'הושלם';
    await history.saveHistoryFlag(row, 'is_makeup_allowed', true);
    expect(history.historyEditError).toBeTruthy();
    expect(rows[0]['is_makeup_allowed']).toBeFalse();
  });
});
