import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { InstructorScheduleComponent } from './instructor-schedule';
import { LessonNoteLibrary } from '../../Notes/note-suggestions.component';
import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectorRef } from '@angular/core';
import { CurrentUserService } from '../../../core/auth/current-user.service';
import { ScheduleComponent } from '../../../custom-widget/schedule/schedule';
import { resetDbForTests, setDbTenantForTests } from '../../../services/supabaseClient.service';

/* ---------- MOCKS ---------- */

class MockCurrentUserService {
  async loadUserDetails() {
    return {
      uid: 'u1',
      id_number: '123456',
      farm_id: 42,
      role: 'מדריך',
      role_in_tenant: 'instructor',
      first_name: '',
      last_name: '',
    };
  }
}

describe('InstructorScheduleComponent', () => {
  let component: InstructorScheduleComponent;
  let fixture: ComponentFixture<InstructorScheduleComponent>;

  beforeEach(async () => {
    spyOn(InstructorScheduleComponent.prototype, 'ngOnInit').and.stub();
    await TestBed.configureTestingModule({
      imports: [InstructorScheduleComponent],
      providers: [
        { provide: CurrentUserService, useClass: MockCurrentUserService },
        ChangeDetectorRef,
      ],
    }).overrideComponent(InstructorScheduleComponent, {
      remove: { imports: [ScheduleComponent] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    }).compileComponents();

    fixture = TestBed.createComponent(InstructorScheduleComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    // מונע cleanup errors
    fixture.destroy();
  });

  /* ---------- BASIC ---------- */

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  /* ---------- FILE SELECT ---------- */

  it('should set selected sick file on file select', () => {
    const file = new File(['test'], 'sick.png', { type: 'image/png' });

    const event = {
      target: {
        files: [file],
      },
    } as any;

    component.onSickFileSelected(event);

    expect(component.selectedSickFile).toBe(file);
    expect((component as any).pendingSickFile).toBe(file);
  });

  /* ---------- LABEL MAPPING ---------- */

  it('should map request type to label correctly', () => {
    expect(component.getRequestLabel('holiday')).toBe('יום חופש');
    expect(component.getRequestLabel('sick')).toBe('יום מחלה');
    expect(component.getRequestLabel('personal')).toBe('יום אישי');
    expect(component.getRequestLabel('other')).toBe('בקשה אחרת');
  });

  /* ---------- NOTE CLOSE ---------- */

  it('should clear selected note on close', () => {
    component.selectedChild = {} as any;
    component.selectedOccurrence = {} as any;
    component.attendanceStatus = 'present';

    component.onCloseNote();

    expect(component.selectedChild).toBeNull();
    expect(component.selectedOccurrence).toBeNull();
    expect(component.attendanceStatus).toBeNull();
  });

  describe('group attendance', () => {
    const date = '2024-03-10';
    const key = { lesson_id: 'group', occur_date: date };
    let attendance: jasmine.Spy;
    let insert: jasmine.Spy;
    let match: jasmine.Spy;

    beforeEach(() => {
      attendance = jasmine.createSpy('attendance.upsert').and.resolveTo({ error: null });
      insert = jasmine.createSpy('notes.insert').and.resolveTo({ error: null });
      match = jasmine.createSpy('notes.match');
      const tables = {
        lesson_attendance: {
          select() { return this; },
          in() { return this; },
          data: [{ ...key, child_id: 'a', attendance_status: 'absent' }],
          upsert: attendance,
        },
        lesson_notes_simple: { insert, select() { return this; }, match,
          in() { return this; }, eq() { return this; }, order() { return this; },
          data: [{ child_id: 'a', note: 'לבדוק ציוד', created_at: date }],
        },
      };
      setDbTenantForTests(() => ({ from: (table: keyof typeof tables) => tables[table] }));
      component.instructorId = '123456';
      component['scheduleFarmId'] = '42';
      component.items = ['a', 'b'].map(child => ({
        id: 'group-' + child, title: child, status: 'אושר',
        start: date + 'T10:00:00', end: date + 'T10:30:00',
        meta: { ...key, child_id: child, instructor_id: component.instructorId },
      }));
    });

    afterEach(() => resetDbForTests());

    function openGroup() {
      const first = component.items[0];
      component.onEventClick({ event: {
        id: first.id, start: new Date(first.start), extendedProps: { meta: first.meta },
      } } as any);
      flushMicrotasks();
      expect(component.slotLoadError).toBe('');
      expect(component.slotRows.length).toBe(2);
      return component.slotRows;
    }

    it('shows suggestions only for the active child and keeps each draft separate', fakeAsync(() => {
      const [a,b] = openGroup();
      fixture.debugElement.injector.get(LessonNoteLibrary).texts.set(['תרגול הליכה']);
      a.report = 'טיוטה';
      b.saved = true;
      fixture.detectChanges();
      flushMicrotasks();
      const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.slot-attendance-row'));
      rows[0].querySelector('textarea')!.dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      expect(rows[0].querySelector('.suggestion')).toBeTruthy();
      rows[1].querySelector('textarea')!.click();
      fixture.detectChanges();
      expect(rows[0].querySelector('.suggestion')).toBeNull();
      rows[1].querySelector<HTMLButtonElement>('.suggestion')!.click();
      fixture.detectChanges();
      flushMicrotasks();
      expect(a.report).toBe('טיוטה');
      expect(b.report).toBe('תרגול הליכה');
      expect(b.saved).toBeFalse();
      expect(insert).not.toHaveBeenCalled();
    }));

    it('saves present and absent with separate reports from the two rows in the dialog', fakeAsync(() => {
      const [a, b] = openGroup();
      expect(a.savedStatus).toBe('absent');
      expect(b.savedStatus).toBeNull();
      fixture.detectChanges();
      flushMicrotasks();
      const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.slot-attendance-row'));
      expect(rows.length).toBe(2);
      rows.forEach((row, i) => {
        row.querySelectorAll<HTMLButtonElement>('[aria-pressed]')[i].click();
        const input = row.querySelector('textarea')!;
        input.value = i ? 'הודיע על היעדרות' : 'דיווח שיעור';
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        row.querySelector<HTMLButtonElement>('button.confirm')!.click();
      });
      flushMicrotasks();
      fixture.detectChanges();

      expect(attendance).toHaveBeenCalledTimes(2);
      expect(insert).toHaveBeenCalledTimes(2);
      for (const [i, child_id] of ['a', 'b'].entries()) {
        const status = i ? 'absent' : 'present';
        expect(attendance.calls.argsFor(i)[0]).toEqual(jasmine.objectContaining({
          ...key, child_id, attendance_status: status, marked_by_id: 'u1', marked_by_role: 'instructor',
        }));
        expect(attendance.calls.argsFor(i)[1].onConflict).toBe('lesson_id,child_id,occur_date');
        expect(insert.calls.argsFor(i)[0]).toEqual(jasmine.objectContaining({
          ...key, child_id, note: i ? 'הודיע על היעדרות' : 'דיווח שיעור', category: 'general',
        }));
        expect(component.items[i].meta?.['attendance_status']).toBe(status);
        expect(rows[i].querySelector('[role="status"]')?.textContent).toContain('נשמר');
      }
      expect(insert.calls.argsFor(0)[0].id).not.toBe(insert.calls.argsFor(1)[0].id);
    }));

    it('opens an individual report with the chosen mark and office notes before committing', fakeAsync(() => {
      component.items = component.items.slice(0,1);
      component.quickAttendance({item:component.items[0],status:'present'});
      flushMicrotasks();
      fixture.detectChanges();
      expect(component.slotRows.length).toBe(1);
      const row = component.slotRows[0];
      expect(row.savedStatus).toBe('absent');
      expect(row.status).toBe('present');
      expect(fixture.nativeElement.querySelector('.office').textContent).toContain('לבדוק ציוד');
      expect(attendance).not.toHaveBeenCalled();
      row.report = 'דיווח';
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(attendance).toHaveBeenCalledTimes(1);
      expect(insert.calls.first().args[0].category).toBe('general');
      expect(row.saved).toBeTrue();
    }));

    it('keeps marks and office notes separate for simultaneous children', fakeAsync(() => {
      component.quickAttendance({item:component.items[1],status:'present'});
      flushMicrotasks();
      expect(component.slotRows.map(r => r.status)).toEqual(['present','absent']);
      expect(component.slotRows.map(r => r.savedStatus)).toEqual([null,'absent']);
      expect(attendance).not.toHaveBeenCalled();
      expect(component.slotRows.map(r => r.office.length)).toEqual([0,1]);
    }));

    it('preselects absence for the tapped child on retry and saves only that child', fakeAsync(() => {
      component.quickAttendance({item:component.items[1],status:'absent'});
      flushMicrotasks();
      component.retrySlotAttendance();
      flushMicrotasks();
      fixture.detectChanges();
      const row = component.slotRows[0];
      expect(row.childId).toBe('b');
      expect(row.savedStatus).toBeNull();
      expect(row.status).toBe('absent');
      expect(fixture.nativeElement.querySelector('.slot-attendance-row [aria-pressed="true"]').textContent).toContain('לא הגיע');
      expect(attendance).not.toHaveBeenCalled();
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(attendance).toHaveBeenCalledTimes(1);
      expect(attendance.calls.first().args[0].child_id).toBe('b');
      expect(insert).not.toHaveBeenCalled();
    }));

    it('allows presence without a report only when the farm opted out', fakeAsync(() => {
      component.requireInstructorNote = false;
      component.quickAttendance({item:component.items[1],status:'present'});
      flushMicrotasks();
      const row=component.slotRows[0];
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.slot-attendance-row textarea').required).toBeFalse();
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(attendance).toHaveBeenCalledTimes(1);
      expect(insert).not.toHaveBeenCalled();
      expect(component.closeSlotAttendance()).toBeTrue();
    }));

    it('retains a required report after a partial save until the retry succeeds', fakeAsync(() => {
      const [, row]=openGroup();
      component.chooseSlotStatus(row,'present');
      row.report='תרגול';
      insert.and.resolveTo({error:{code:'42501'}});
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(component.closeSlotAttendance()).toBeFalse();
      expect(component.needsReport(row)).toBeTrue();
      insert.and.resolveTo({error:null});
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(attendance).toHaveBeenCalledTimes(1);
      expect(component.closeSlotAttendance()).toBeTrue();
    }));

    it('blocks an early, cancelled, pending or foreign assignment', fakeAsync(() => {
      const item = component.items[0];
      component.items = [item];
      for (const status of ['בוטל','ממתין לאישור'] as const) {
        item.status = status;
        component.quickAttendance({item,status:'absent'});
        expect(component.slotRows).toEqual([]);
      }
      item.status = 'אושר';
      item.meta!.instructor_id = 'other';
      component.quickAttendance({item,status:'absent'});
      expect(component.slotRows).toEqual([]);
      item.meta!.instructor_id = component.instructorId;
      item.start = '2099-01-01T08:00:00';
      component.quickAttendance({item,status:'absent'});
      expect(component.slotRows).toEqual([]);
    }));

    it('opens the selected group child card with its own saved status', fakeAsync(() => {
      const [row] = openGroup();
      component.children = [{child_uuid:'a',first_name:'דנה'}] as any;
      component.openSlotChildDetails(row);
      expect(component.slotRows.length).toBe(0);
      expect(component.selectedChild?.child_uuid).toBe('a');
      expect(component.selectedOccurrence).toEqual(jasmine.objectContaining({
        ...key,child_id:'a',attendance_status:'absent',
      }));
      expect(component.attendanceStatus).toBe('absent');
    }));

    it('keeps the draft and does not write a note when attendance fails', fakeAsync(() => {
      const [row, other] = openGroup();
      attendance.and.resolveTo({ error: { code: '42501', message: 'private details' } });
      component.chooseSlotStatus(row, 'present');
      row.report = 'תרגול';
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(row.error).toContain('נוכחות');
      expect(row.error).toContain('42501');
      expect(row.error).not.toContain('private details');
      expect(row.report).toBe('תרגול');
      expect(row.savedStatus).toBe('absent');
      expect(other.savedStatus).toBeNull();
      expect(insert).not.toHaveBeenCalled();
    }));

    it('retries only the report after a lost reply and verifies the exact saved note', fakeAsync(() => {
      const [, row] = openGroup();
      component.chooseSlotStatus(row, 'absent');
      row.report = 'חולה';
      insert.and.returnValues(Promise.resolve({ error: { code: '' } }), Promise.resolve({ error: { code: '23505' } }));
      match.and.returnValue({ maybeSingle: async () => ({ data: { note: 'חולה' } }) });
      void component.saveSlotRow(row);
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(row.error).toContain('הנוכחות נשמרה');
      expect(row.report).toBe('חולה');
      const id = row.reportId;
      expect(id).toBeTruthy();
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(attendance).toHaveBeenCalledTimes(1);
      expect(insert).toHaveBeenCalledTimes(2);
      expect(insert.calls.argsFor(1)[0].id).toBe(id);
      expect(match).toHaveBeenCalledWith({ ...key, id, child_id: 'b', category: 'general' });
      expect(row.saved).toBeTrue();
      expect(row.report).toBe('');
    }));

    it('keeps an edited draft when the previous note is different', fakeAsync(() => {
      const [row] = openGroup();
      row.report = 'דיווח מתוקן';
      insert.and.resolveTo({ error: { code: '23505' } });
      match.and.returnValue({ maybeSingle: async () => ({ data: { note: 'דיווח קודם' } }) });
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(attendance).not.toHaveBeenCalled();
      expect(row.saved).toBeFalse();
      expect(row.report).toBe('דיווח מתוקן');
      expect(row.error).toContain('כרטיס הילד');
    }));

    it('uses each child’s own lesson when two series share a time slot', fakeAsync(() => {
      component.items[1].meta!['lesson_id'] = 'another-lesson';
      const [a, b] = openGroup();
      component.chooseSlotStatus(b, 'present');
      void component.saveSlotRow(b);
      flushMicrotasks();
      expect(b.error).toContain('דיווח');
      expect(attendance).not.toHaveBeenCalled();
      b.report = 'תרגול';
      void component.saveSlotRow(b);
      flushMicrotasks();
      expect(attendance.calls.argsFor(0)[0].lesson_id).toBe('another-lesson');
      expect(insert.calls.argsFor(0)[0].lesson_id).toBe('another-lesson');
      expect(a.savedStatus).toBe('absent');
      expect(a.saved).toBeFalse();
    }));

    it('rejects a different active role even when the display name is instructor', fakeAsync(() => {
      const [, row] = openGroup();
      spyOn(TestBed.inject(CurrentUserService), 'loadUserDetails').and.resolveTo({
        uid: 'u1', id_number: '123456', farm_id: 42, first_name: '', last_name: '',
        role: 'instructor', role_in_tenant: 'parent',
      });
      component.chooseSlotStatus(row, 'absent');
      void component.saveSlotRow(row);
      flushMicrotasks();
      expect(row.saved).toBeFalse();
      expect(attendance).not.toHaveBeenCalled();
      expect(insert).not.toHaveBeenCalled();
    }));

    it('blocks writes after switching farms, including a note-only change', fakeAsync(() => {
      const [a, b] = openGroup();
      component['scheduleFarmId'] = 'other';
      a.report = 'הערה';
      component.chooseSlotStatus(b, 'absent');
      void component.saveSlotRow(a);
      void component.saveSlotRow(b);
      flushMicrotasks();
      expect(a.error).toContain('החווה');
      expect(b.error).toContain('החווה');
      expect(attendance).not.toHaveBeenCalled();
      expect(insert).not.toHaveBeenCalled();
    }));
  });
});
