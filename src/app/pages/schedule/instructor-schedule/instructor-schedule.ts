/* -------------  IMPORTS ------------- */
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  inject,
  HostListener,
} from '@angular/core';


import { instructorNoteRequired } from '../../../services/farm-settings.service';
import { AttendanceChoice, canMarkLesson } from '../../../custom-widget/schedule/instructor-agenda';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';

import { dbTenant as lessonDb, supabase } from '../../../services/supabaseClient.service';

import { ScheduleComponent } from '../../../custom-widget/schedule/schedule';
import { absenceDays, dateKey } from '../../../custom-widget/schedule/schedule-dates';
import { ScheduleRange, ScheduleSession, AttendanceRead } from '../../../custom-widget/schedule/schedule-state';
import { checked } from '../../../custom-widget/schedule/schedule-load';
import type { EventClickArg } from '@fullcalendar/core';

import { ScheduleItem } from '../../../models/schedule-item.model';
import { Lesson } from '../../../models/lesson-schedule.model';
import { NoteSuggestionsComponent, LessonNoteLibrary } from '../../Notes/note-suggestions.component';
import { NoteComponent } from '../../Notes/note.component';

import { CurrentUserService } from '../../../core/auth/current-user.service';
import { dbTenant, ensureTenantContextReady } from '../../../services/legacy-compat';
import { UiTipDirective } from '../../../shared/directives/ui-tip.directive';


/* ------------ TYPES ------------ */
type UUID = string;
type CalendarView = 'timeGridDay' | 'timeGridWeek' | 'dayGridMonth';
type RequestType = 'holiday' | 'sick' | 'personal' | 'other';
type RequestStatus = 'pending' | 'approved' | 'rejected';

/** תפקיד במערכת – למדריך/מזכירה */
type RoleInTenant =
  | 'parent'
  | 'instructor'
  | 'secretary'
  | 'manager'
  | 'admin'
  | 'coordinator';

interface Parent {
  uid: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
}

interface Child {
  child_uuid: UUID;
  first_name?: string;
  last_name?: string;
  birth_date?: string;
  status?: string;
  parent_uid?: string;
  medical_notes?: string | null;
  age?: number;
  parent?: Parent | null;
}

/** ייצוג יומי של בקשה */
interface DayRequestRow {
  id: string;
  instructor_id: string;
  request_date: string;
  request_type: RequestType;
  status: RequestStatus;
  note?: string | null;

  all_day?: boolean;
  start_time?: string | null;
  end_time?: string | null;

  sick_note_file_path?: string | null;
}

type InstructorBreakOccurrence = {
  occurrence_key: string;
  source_type: 'WEEKLY' | 'ADDED';
  weekly_availability_id: string | null;
  exception_id: string | null;
  instructor_id_number: string;
  break_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  override_action: string;
  is_overridden: boolean;
};

type SlotAttendanceStatus = 'present' | 'absent' | null;

interface SlotAttendanceRow {
  item: ScheduleItem;
  lessonId: string;
  childId: string;
  occurDate: string;
  childName: string;
  savedStatus: SlotAttendanceStatus;
  status: SlotAttendanceStatus;
  report: string;
  reportId: string | null;
  pendingRequiredReport: boolean;
  office: {note:string; created_at:string}[];
  saving: boolean;
  error: string;
  saved: boolean;
}

/* ------------ COMPONENT ------------ */
@Component({
  selector: 'app-instructor-schedule',
  standalone: true,
  providers: [LessonNoteLibrary],
  imports: [UiTipDirective, PageHeaderComponent, CommonModule, FormsModule, A11yModule, ScheduleComponent, NoteComponent, NoteSuggestionsComponent],
  templateUrl: './instructor-schedule.html',
  styleUrls: ['./instructor-schedule.scss'],
})
export class InstructorScheduleComponent implements OnInit {
  @ViewChild(ScheduleComponent) scheduleComp!: ScheduleComponent;
  @HostListener('document:keydown.escape')
  onEscapeModal(): void {
    if (this.rangeModal.open) {
      this.closeRangeModal();
    }
  }
  private cdr = inject(ChangeDetectorRef);
  private cu = inject(CurrentUserService);
  private snackBar = inject(MatSnackBar);
  instructorId = '';
  private scheduleFarmId = '';
  readonly session = inject(ScheduleSession, { optional: true }) ?? new ScheduleSession();
  get loading() { return this.session.load.busy; }
  error: string | null = null;

  currentView: CalendarView = 'timeGridDay';
  private initialized = false;
  currentDate = '';

  selectedSickFile: File | null = null;

  // 🔒 קובץ מחלה שנשמר בלי קשר ל-UI / פופאפים
  private pendingSickFile: File | null = null;

  isFullscreen = false;

  lessons: Lesson[] = [];
  children: Child[] = [];
  items: ScheduleItem[] = [];
  breakOccurrences: InstructorBreakOccurrence[] = [];
  dayRequests: DayRequestRow[] = [];
  farmDaysOff: any[] = [];
  farmWorkingHours: any[] = [];
  instructorWorkingHours: any[] = [];
  instructorAvailableDayCells: Array<{
    date: string;
    resourceId: string;
    startTime: string;
    endTime: string;
    color: string;
  }> = [];

  slotRows: SlotAttendanceRow[] = [];
  officeError = false;
  requireInstructorNote = true;
  private choice: AttendanceChoice | null = null;
slotLoading = false;
slotLoadError = '';
slotStart: Date | null = null;

private slotLoadVersion = 0;

get slotSaving(): boolean {
  return this.slotRows.some(row => row.saving);
}

trackSlotRow(_index: number, row: SlotAttendanceRow): string {
  return row.item.id;
}

private slotIsCancelled(status: unknown): boolean {
  return /cancel|בוטל|מבוטל/i.test(String(status ?? ''));
}

quickAttendance({item, status}: AttendanceChoice): void {
  if (!canMarkLesson(item, new Date())) return;
  const start = new Date(item.start);
  const rows = this.getSlotRows(start, item.meta);
  const index = rows.findIndex(row => row.item.id === item.id);
  if (index < 0) return;
  if (index > 0) rows.unshift(...rows.splice(index,1));
  void this.openSlotAttendance(rows, start, {item, status});
}

private getSlotRows(date: Date | null, meta: any): SlotAttendanceRow[] {
  const start = date?.getTime();
  const instructorId = meta?.new_instructor_id || meta?.instructor_id;

  if (
    start == null ||
    !instructorId || String(instructorId) !== this.instructorId ||
    !meta.child_id ||
    this.slotIsCancelled(meta.status)
  ) {
    return [];
  }

  const rows = new Map<string, SlotAttendanceRow>();

 for (const item of this.items) {
  const participant = item.meta;
  if (!participant) continue;

  const lessonId = String(participant['lesson_id'] ?? '').trim();
  const childId = String(participant['child_id'] ?? '').trim();
  const occurDate = String(participant['occur_date'] ?? '').slice(0, 10);
  const assignedInstructor =
    participant['new_instructor_id'] || participant['instructor_id'];

  if (
    !lessonId ||
    !childId ||
    !occurDate ||
    assignedInstructor !== instructorId ||
    new Date(item.start).getTime() !== start ||
    this.slotIsCancelled(participant['status'] ?? item.status) ||
    /pending|ממתין/i.test(item.status)
  ) {
    continue;
  }

  const key = `${lessonId}|${childId}|${occurDate}`;

  rows.set(key, {
    item,
    lessonId,
    childId,
    occurDate,
    childName: String(participant['child_name'] || item.title),
    savedStatus: null,
    status: null,
    report: '',
    reportId: null,
    pendingRequiredReport: false,
    office: [],
    saving: false,
    error: '',
    saved: false,
  });
}

  return [...rows.values()];
}

private async openSlotAttendance(
  rows: SlotAttendanceRow[],
  start: Date | null,
  choice: AttendanceChoice | null = null,
): Promise<void> {
  this.choice = choice;
  this.officeError = false;
  const version = ++this.slotLoadVersion;

  this.onCloseNote();
  this.slotStart = start;
  this.slotRows = rows;
  this.slotLoading = true;
  this.slotLoadError = '';

  try {
    const db = lessonDb();
    const children = [...new Set(rows.map(row => row.childId))];
    const [marks, notes] = await Promise.all([
      db.from('lesson_attendance')
        .select('lesson_id, child_id, occur_date, attendance_status')
        .in('lesson_id', [...new Set(rows.map(row => row.lessonId))])
        .in('child_id', children)
        .in('occur_date', [...new Set(rows.map(row => row.occurDate))]),
      db.from('lesson_notes_simple').select('child_id,note,created_at')
        .eq('category', 'office').in('child_id', children)
        .order('created_at', { ascending: false }),
    ]);
    const {data, error} = marks;

    if (error) throw error;
    if (version !== this.slotLoadVersion) return;

    this.officeError = !!notes.error;
    const attendance = new Map(
      (data ?? []).map((record: { lesson_id: any; child_id: any; occur_date: any; attendance_status: any; }) => [
        `${record.lesson_id}|${record.child_id}|${record.occur_date}`,
        String(record.attendance_status ?? '').trim().toLowerCase(),
      ]),
    );

    for (const row of rows) {
      const raw = attendance.get(
        `${row.lessonId}|${row.childId}|${row.occurDate}`,
      );

      row.status = null;
      if (raw === 'present' || raw === 'הגיע') {
        row.status = 'present';
      } else if (raw === 'absent' || raw === 'לא הגיע') {
        row.status = 'absent';
      }

      row.office = (notes.data ?? []).filter((n: {child_id:string}) => n.child_id === row.childId);
      row.savedStatus = row.status;
      if (choice?.status && choice.item.id === row.item.id) this.chooseSlotStatus(row, choice.status);
    }
  } catch {
    if (version === this.slotLoadVersion) {
      this.slotLoadError = 'טעינת הנוכחות נכשלה. אפשר לנסות שוב.';
    }
  } finally {
    if (version === this.slotLoadVersion) {
      this.slotLoading = false;
    }
  }
}

retrySlotAttendance(): void {
  void this.openSlotAttendance(this.slotRows, this.slotStart, this.choice);
}

closeSlotAttendance(): boolean {
  if (this.slotSaving) return false;

  const pending = this.slotRows.find(row => row.pendingRequiredReport);
  if (pending) {
    pending.error = 'ההגעה נשמרה. יש להשלים את שמירת הדיווח לפני הסגירה.';
    return false;
  }

  const hasUnsavedChanges = this.slotRows.some(
    row => row.status !== row.savedStatus || !!row.report.trim(),
  );

  if (
    hasUnsavedChanges &&
    !window.confirm('יש שינויים שלא נשמרו. לסגור את החלון?')
  ) {
    return false;
  }

  ++this.slotLoadVersion;
  this.choice = null;
  this.slotRows = [];
  this.slotStart = null;
  this.slotLoading = false;
  this.slotLoadError = '';
  return true;
}

canEditSlotAttendance(row: SlotAttendanceRow): boolean {
  return this.currentUserRole === 'instructor' && canMarkLesson(row.item, new Date());
}

chooseSlotStatus(row: SlotAttendanceRow, status: 'present' | 'absent'): void {
  if (row.saving || !this.canEditSlotAttendance(row)) return;

  row.status = status;
  row.saved = false;
  row.error = '';
}

needsReport(row: SlotAttendanceRow): boolean {
  return this.requireInstructorNote && row.status === 'present' &&
    (row.savedStatus !== 'present' || row.pendingRequiredReport);
}

async saveSlotRow(row: SlotAttendanceRow): Promise<void> {
  if (
    this.slotLoading ||
    this.slotLoadError ||
    row.saving ||
    !row.status ||
    !this.canEditSlotAttendance(row)
  ) {
    return;
  }

  const status = row.status;
  const report = row.report.trim();
  const attendanceChanged = status !== row.savedStatus;

  row.error = '';
  row.saved = false;

  if (this.needsReport(row) && !report) {
    row.error = 'יש להוסיף דיווח לפני שמירת הגעה.';
    return;
  }

  if (!attendanceChanged && !report) return;

  row.saving = true;
  let stage: 'user' | 'attendance' | 'report' = 'user';

  try {
    // Keep both writes on the same farm even if the active membership changes mid-save.
    const dbc = lessonDb();
    const user = await this.cu.loadUserDetails();
    if (this.session.closed) return;
    const active = this.cu.current;
    const role = user?.role_in_tenant ?? active?.role;
    if (
      !user?.uid || role !== 'instructor' ||
      !this.scheduleFarmId || String(user.farm_id) !== this.scheduleFarmId ||
      (active?.selectedTenantId && active.selectedTenantId !== this.scheduleFarmId) ||
      String(user.id_number ?? '').trim() !== this.instructorId
    ) {
      row.error = 'פרטי המדריך או החווה אינם תואמים ללוח. יש לרענן את העמוד לפני השמירה.';
      return;
    }

    const occurrence = {
      lesson_id: row.lessonId,
      child_id: row.childId,
      occur_date: row.occurDate,
    };

    if (attendanceChanged) {
      stage = 'attendance';
      const { error } = await dbc.from('lesson_attendance').upsert(
        {
          ...occurrence,
          attendance_status: status,
          marked_by_uid: null,
          marked_by_id: user.uid,
          marked_by_role: role,
          marked_at: new Date().toISOString(),
        },
        { onConflict: 'lesson_id,child_id,occur_date' },
      );
      if (error) throw error;

      row.pendingRequiredReport = this.needsReport(row);
      row.savedStatus = status;
      this.updateSlotAttendanceInCalendar(row, status);
    }

    if (report) {
      stage = 'report';
      row.reportId ??= crypto.randomUUID();
      const noteKey = { ...occurrence, id: row.reportId, category: 'general' };
      const { error } = await dbc.from('lesson_notes_simple')
        .insert({ ...noteKey, note: report });

      if (error?.code === '23505') {
        // A previous attempt may have committed before the connection dropped.
        // Only confirm the same child's exact report, never discard an edited draft.
        const existing = await dbc.from('lesson_notes_simple')
          .select('note').match(noteKey).maybeSingle();
        if (existing.error) throw existing.error;
        if (existing.data?.note !== report) {
          row.error = 'הנוכחות נשמרה. יש לבדוק את ההערה בכרטיס הילד לפני שמירה נוספת.';
          return;
        }
      } else if (error) {
        throw error;
      }

      row.report = '';
      row.reportId = null;
      row.pendingRequiredReport = false;
    }

    row.saved = true;
  } catch (error: unknown) {
    const code = error && typeof error === 'object' && 'code' in error
      ? String(error.code) : '';
    const message = stage === 'user'
      ? 'לא ניתן לאמת את פרטי המדריך.'
      : stage === 'attendance'
        ? 'שמירת הנוכחות נכשלה.'
        : 'הנוכחות נשמרה, אך שמירת ההערה לא אושרה.';
    const action = code === '42501'
      ? 'יש לבדוק את הרשאות המדריך בחווה.'
      : 'אפשר לנסות שוב.';
    const reference = /^(?:[0-9A-Z]{5}|PGRST[0-9A-Z]{3})$/.test(code) ? ` (${code})` : '';
    row.error = `${message} ${action}${reference}`;
  } finally {
    row.saving = false;
  }
}

private updateSlotAttendanceInCalendar(
  row: SlotAttendanceRow,
  status: 'present' | 'absent',
): void {
  this.items = this.items.map(item =>
    item.id === row.item.id
      ? { ...item, meta: { ...item.meta, attendance_status: status } }
      : item,
  );

  this.lessons = this.lessons.map(lesson =>
    String(lesson.lesson_id) === row.lessonId &&
    String(lesson.child_id) === row.childId &&
    String(lesson.occur_date).slice(0, 10) === row.occurDate
      ? { ...lesson, attendance_status: status }
      : lesson,
  );
}

openSlotChildDetails(row: SlotAttendanceRow): void {
  const child = this.children.find(candidate => candidate.child_uuid === row.childId);
  if (!child || !this.closeSlotAttendance()) return;

  this.selectedChild = child;
  this.attendanceStatus = row.savedStatus;
  this.selectedOccurrence = {
    ...row.item.meta,
    lesson_id: row.lessonId,
    child_id: row.childId,
    occur_date: row.occurDate,
    start: new Date(row.item.start),
    end: new Date(row.item.end),
    start_datetime: row.item.start,
    end_datetime: row.item.end,
    attendance_status: row.savedStatus,
    isCancelled: false,
  };
}

  farmAvailabilityError: string | null = null;

  /** ילד שנבחר – לכרטיסיית ההערות */
  selectedChild: Child | null = null;

  /** אוקורנס/שיעור שנבחר – נשלח לכרטיסיית ההערות */
  selectedOccurrence: any = null;

  /** סטטוס נוכחות לשיעור שנבחר (present/absent/null) */
  attendanceStatus: 'present' | 'absent' | null = null;

  /** תפקיד המשתמש – למדריך/מזכירה יש הרשאות עריכה */
  currentUserRole: RoleInTenant = 'instructor';

  private lastRange: { start: string; end: string } | null = null;
  timeOptions: string[] = Array.from({ length: 24 * 4 }, (_, i) => {
    const hours = Math.floor(i / 4).toString().padStart(2, '0');
    const minutes = ((i % 4) * 15).toString().padStart(2, '0');

    return `${hours}:${minutes}`;
  });
  /* ------- תפריט קליק ימני ------- */
  contextMenu = {
    visible: false,
    x: 0,
    y: 0,
    date: '' as string,
    time: '' as string,
    hasEvent: false,
    lessonStatus: '' as string,
    breakOccurrence: null as InstructorBreakOccurrence | null,
  };

  breakModal = {
    open: false,
    saving: false,
    error: '',
    mode: 'add' as 'add' | 'shorten' | 'cancel',
    occurrence: null as InstructorBreakOccurrence | null,
    date: '',
    startTime: '',
    endTime: '',
    maxEndTime: '',
  };
  // 🔔 הורים שנפגעים מהחופש
  affectedChildren: Child[] = [];
  impactReviewMode = false;
  impactLoading = false;
  isSubmitting = false;

  /* ------- מודאל לטווח תאריכים ------- */
  rangeModal = {
    open: false,
    from: '',
    to: '',
    allDay: false,
    fromTime: '',
    toTime: '',
    type: 'holiday' as RequestType,
    text: '',
    reviewedImpact: false,
  };
  private lastAllDayPref: boolean = true;

  /* ------- תפריט אישור/דחייה ------- */
  approvalMenu = {
    open: false,
    x: 0,
    y: 0,
    request: null as DayRequestRow | null,
  };
  instructorColor: any;

  /* ------------ INIT ------------ */
  assignedIntakes: string[] = [];

  async ngOnInit(): Promise<void> {
    if (!this.session.context) return;
    if (this.session.view === 'timeGridDay') await this.onViewRangeChange(this.session.range);
  }

  ngOnDestroy() {
    this.session.close();
    ++this.slotLoadVersion;
    this.selectedSickFile = null;
    this.pendingSickFile = null;
    this.affectedChildren = [];
    this.rangeModal.text = '';
    this.choice = null;
    this.slotRows = [];
    this.slotStart = null;
    this.items = [];
    this.children = [];
    this.lessons = [];
  }

  private async initialize(signal: AbortSignal) {
    await checked(ensureTenantContextReady(), signal);
    const user = await checked(this.cu.loadUserDetails(), signal);
    if (!this.session.matches(user)) throw { status: 403 };
    this.instructorId = String(user?.id_number || '').trim();
    this.scheduleFarmId = String(user?.farm_id ?? '');
    if (!this.instructorId) throw new Error('לא נמצא מזהה מדריך');
    const { data: instructor, error } = await checked(dbTenant().from('instructors')
      .select('color_hex').eq('id_number', this.instructorId).single(), signal);
    if (error) throw error;
    this.instructorColor = instructor?.color_hex ?? null;
    await checked(Promise.all([this.loadFarmWorkingHours(), this.loadInstructorWorkingHours()]), signal);
    this.initialized = true;
    void checked(dbTenant().rpc('my_pending_intake_names'), this.session.lifetime.signal)
      .then(({ data, error }) => { if (!error && !this.session.closed) this.assignedIntakes = data ?? []; })
      .catch(() => { /* Optional labels. The calendar remains usable without them. */ });
  }


  /* ------------ LOADERS ------------ */

  private async loadBreakOccurrences(
    start: string,
    end: string
  ): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const { data, error } = await checked(dbTenant()
      .from('instructor_break_occurrences')
      .select(`
        occurrence_key,
        source_type,
        weekly_availability_id,
        exception_id,
        instructor_id_number,
        break_date,
        start_time,
        end_time,
        duration_minutes,
        override_action,
        is_overridden
      `)
      .eq('instructor_id_number', this.instructorId)
      .gte('break_date', String(start).slice(0, 10))
      .lte('break_date', String(end).slice(0, 10))
      .order('break_date')
      .order('start_time'), signal);

    if (error) throw error;

    this.breakOccurrences =
      (data ?? []) as InstructorBreakOccurrence[];
  }

  private findBreakOccurrence(
    date: string,
    time: string
  ): InstructorBreakOccurrence | null {
    if (!date || !time) return null;

    const requested = String(time).slice(0, 5);

    return this.breakOccurrences.find(occurrence =>
      String(occurrence.break_date).slice(0, 10) === date &&
      requested >= String(occurrence.start_time).slice(0, 5) &&
      requested < String(occurrence.end_time).slice(0, 5)
    ) ?? null;
  }

  private addBreakMinutes(time: string, minutes: number): string {
    const [hours, mins] = String(time).slice(0, 5).split(':').map(Number);
    const total = hours * 60 + mins + minutes;

    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  private makeBreakScheduleItems(): ScheduleItem[] {
    return this.breakOccurrences.map(
      (occurrence): ScheduleItem => ({
        id: occurrence.occurrence_key,
        title: 'הפסקה',

        start: `${occurrence.break_date}T${String(
          occurrence.start_time
        ).slice(0, 8)}`,

        end: `${occurrence.break_date}T${String(
          occurrence.end_time
        ).slice(0, 8)}`,

        color: '#9da77d',

        status: 'אושר',

        meta: {
          is_break: 'true',
          child_name: 'הפסקה',
          instructor_id: String(this.instructorId),
          instructor_name: '',
          instructor_color: '#9da77d',
          lesson_type: 'BREAK',
          occur_date: String(occurrence.break_date),
          start_time: String(occurrence.start_time),
          end_time: String(occurrence.end_time),
        },
      })
    );
  }

  private async loadLessonsForRange(startYmd: string, endYmd: string): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();

    const dbc = lessonDb();

    const { data, error } = await checked(dbc
      .from('lessons_occurrences')
      .select(`
  lesson_id,
  child_id,
  instructor_id,
  lesson_type,
  status,
  is_cancellation,

  start_datetime,
  end_datetime,
  occur_date,
  start_time,
  end_time,

  occurrence_change_id,
  occurrence_change_type,
  is_single_occurrence_move,

  original_occur_date,
  original_instructor_id,
  original_instructor_name,

  new_instructor_id,
  new_instructor_name,

  original_start_time,
  original_end_time,
  new_start_time,
  new_end_time,

  original_day_of_week,
  new_day_of_week,

  original_start_datetime,
  new_start_datetime,
  new_end_datetime,

  occurrence_change_note,
  occurrence_change_created_at
`)
      .eq('instructor_id', this.instructorId)
      .gte('occur_date', startYmd)
      .lte('occur_date', endYmd), signal);
    if (error) throw error;

    const lessons = data ?? [];
    if (!lessons.length) {
      this.lessons = [];
      return;
    }

    const { data: attendance, error: attendanceError } = await checked(dbc
      .from('lesson_attendance')
      .select('lesson_id, child_id, occur_date, attendance_status')
      .in('lesson_id', [...new Set(lessons.map((lesson: { lesson_id: any; }) => lesson.lesson_id))])
      .gte('occur_date', startYmd)
      .lte('occur_date', endYmd), signal);

    if (attendanceError) throw attendanceError;

    const attendanceByLesson = new Map(
      (attendance ?? []).map((row: AttendanceRead & { attendance_status: unknown }) => {
        const raw = String(row.attendance_status ?? '').trim().toLowerCase();
        const status =
          raw === 'present' || raw === 'הגיע' ? 'present' :
          raw === 'absent' || raw === 'לא הגיע' ? 'absent' :
          null;

        return [
          `${row.lesson_id}|${row.child_id}|${String(row.occur_date).slice(0, 10)}`,
          status,
        ] as const;
      }),
    );

    this.lessons = lessons.map((lesson: { lesson_id: any; child_id: any; occur_date: any; }) => ({
      ...lesson,
      attendance_status: attendanceByLesson.get(
        `${lesson.lesson_id}|${lesson.child_id}|${String(lesson.occur_date).slice(0, 10)}`,
      ) ?? null,
    }));
  }

  /**
   * ✅ חדש: טעינת horse_name + arena_name מתוך view שעובד אצל המזכירה:
   * lessons_with_children (רק עמודות קיימות!)
   *
   * חשוב:
   * - לא מבקשים child_name / start_datetime וכו' כדי לא לקבל 42703
   * - ממפים לפי (lesson_id + occur_date)
   */
  private async loadLessonResourcesForRange(startYmd: string, endYmd: string): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();

    if (!this.lessons.length) return;

    const dbc = lessonDb();

    const lessonIds = [...new Set(this.lessons.map((l: any) => l.lesson_id))];
    if (!lessonIds.length) return;


    const { data, error } = await checked(dbc
      .from('lessons_with_children')
      .select('lesson_id, occur_date, horse_name, arena_name')
      .in('lesson_id', lessonIds)
      .gte('occur_date', startYmd)
      .lte('occur_date', endYmd), signal);

    if (error) throw error;

    const map = new Map<string, any>();
    for (const r of data ?? []) {
      map.set(`${r.lesson_id}_${r.occur_date}`, r);
    }

    this.lessons = this.lessons.map((l: any) => {
      const key = `${l.lesson_id}_${l.occur_date}`;
      const res = map.get(key);

      return {
        ...l,
        horse_name: res?.horse_name ?? null,
        arena_name: res?.arena_name ?? null,
      };
    });

  }


  private async loadChildrenAndRefs(ids: string[]): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const dbc = lessonDb();

    const { data: kids, error } = await checked(dbc
      .from('children')
      .select(
        `
        child_uuid,
        first_name,
        last_name,
        birth_date,
        status,
        parent_uid,
        medical_notes
      `,
      )
      .in('child_uuid', ids), signal);

    if (error) throw error;

    const list = (kids ?? []) as Child[];

    const parentIds = Array.from(
      new Set(list.map((c) => c.parent_uid).filter(Boolean)),
    ) as string[];

    let map = new Map<string, Parent>();

    if (parentIds.length) {
      const { data: parentsData, error: parentsError } = await checked(dbc
        .from('parents')
        .select('uid, first_name, last_name, email, phone')
        .in('uid', parentIds), signal);
      if (parentsError) throw parentsError;
      const parents = (parentsData ?? []) as Parent[];
      map = new Map<string, Parent>(parents.map((p) => [p.uid, p]));
    }

    this.children = list.map((c) => ({
      ...c,
      age: c.birth_date ? calcAge(c.birth_date) : undefined,
      parent: c.parent_uid ? map.get(c.parent_uid) ?? null : null,
    }));
  }


  private async loadFarmDaysOffForRange(startYmd: string, endYmd: string): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const dbc = dbTenant();

    const { data, error } = await checked(dbc
      .from('farm_days_off')
      .select(`
      id,
      reason,
      start_date,
      end_date,
      day_type,
      start_time,
      end_time,
      is_active
    `)
      .eq('is_active', true)
      // טווח חופף
      .lte('start_date', endYmd)
      .gte('end_date', startYmd), signal);

    if (error) throw error;

    this.farmDaysOff = data ?? [];
  }

  onAttendanceChangedFromNote(
    status: 'present' | 'absent' | null
  ): void {
    this.attendanceStatus = status;

    const lessonId = String(
      this.selectedOccurrence?.lesson_id ?? ''
    );

    const occurDate = String(
      this.selectedOccurrence?.occur_date ?? ''
    ).slice(0, 10);

    const childId = String(
      this.selectedChild?.child_uuid ?? ''
    );

    if (!lessonId || !occurDate || !childId) {
      this.cdr.detectChanges();
      return;
    }

    const normalized =
      status === 'present'
        ? 'present'
        : status === 'absent'
          ? 'absent'
          : null;

    const isSame = (obj: any): boolean => {
      const objLessonId = String(
        obj?.meta?.lesson_id ??
        obj?.lesson_id ??
        ''
      );

      const objChildId = String(
        obj?.meta?.child_id ??
        obj?.child_id ??
        ''
      );

      const objOccurDate = String(
        obj?.meta?.occur_date ??
        obj?.occur_date ??
        ''
      ).slice(0, 10);

      return (
        objLessonId === lessonId &&
        objChildId === childId &&
        objOccurDate === occurDate
      );
    };

    this.lessons = this.lessons.map((lesson: any) =>
      isSame(lesson)
        ? {
          ...lesson,
          attendance_status: normalized,
        }
        : lesson
    ) as any;

    this.items = this.items.map((item: any) =>
      isSame(item)
        ? {
          ...item,
          meta: {
            ...(item.meta ?? {}),
            attendance_status: normalized,
          },
        }
        : item
    );

    /*
     * חשוב:
     * לא ליצור selectedOccurrence חדש.
     * יצירת אובייקט חדש מפעילה ngOnChanges ב־NoteComponent,
     * שטוען מהמסד לפני שהשמירה הסתיימה ומחזיר null.
     */
    if (this.selectedOccurrence) {
      this.selectedOccurrence.attendance_status = normalized;
    }

    this.cdr.detectChanges();
  }
  private async loadRequestsForRange(startYmd: string, endYmd: string): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const dbc = dbTenant();

    // בקשות קיימות
    const { data: requests, error: requestsError } = await checked(dbc
      .from('secretarial_requests')
      .select(`
      id,
      instructor_id,
      request_type,
      status,
      from_date,
      to_date,
      payload,
      decision_note
    `)
      .eq('instructor_id', this.instructorId)
      .eq('request_type', 'INSTRUCTOR_DAY_OFF')
      .lte('from_date', endYmd)
      .gte('to_date', startYmd), signal);

    if (requestsError) throw requestsError;

    const requestRows = (requests ?? []).flatMap((row: any) =>
      this.expandRequestRow(row)
    );

    // היעדרויות שאושרו בפועל (גם כאלה שנוצרו ע"י מזכירה)
    const { data: unavailabilityRows, error: unavailabilityError } = await checked(dbc
      .from('instructor_unavailability')
      .select(`
      id,
      instructor_id_number,
      from_ts,
      to_ts,
      reason,
      all_day,
      category,
      sick_note_file_path
    `)
      .eq('instructor_id_number', this.instructorId)
      .lte('from_ts', `${endYmd}T23:59:59`)
      .gte('to_ts', `${startYmd}T00:00:00`), signal);

    if (unavailabilityError) throw unavailabilityError;

    const approvedRows: DayRequestRow[] = (unavailabilityRows ?? []).flatMap((row: any) =>
      absenceDays(row.from_ts, row.to_ts, row.all_day === true, startYmd, endYmd)
        .map(day => ({
          ...day, id: `unavailability_${row.id}`, instructor_id: String(row.instructor_id_number),
          request_type: this.mapUnavailabilityCategory(row.category), status: 'approved' as const,
          note: row.reason || 'זמן לא זמין', sick_note_file_path: row.sick_note_file_path ?? null,
        }))
    );

    const filteredRequestRows = requestRows.filter((req: DayRequestRow) => {
      if (req.status !== 'approved') {
        return true;
      }

      return !approvedRows.some((app: DayRequestRow) =>
        app.instructor_id === req.instructor_id &&
        app.request_date === req.request_date &&
        app.request_type === req.request_type &&
        (app.start_time ?? '').slice(0, 5) === (req.start_time ?? '').slice(0, 5) &&
        (app.end_time ?? '').slice(0, 5) === (req.end_time ?? '').slice(0, 5)
      );
    });

    this.dayRequests = [...filteredRequestRows, ...approvedRows];
  }
  private mapUnavailabilityCategory(category: string): RequestType {
    switch ((category ?? '').toLowerCase()) {
      case 'holiday':
        return 'holiday';
      case 'sick':
        return 'sick';
      case 'personal':
        return 'personal';
      default:
        return 'other';
    }
  }
  private expandRequestRow(row: any): DayRequestRow[] {
    const res: DayRequestRow[] = [];

    if (row.request_type !== 'INSTRUCTOR_DAY_OFF') {
      return res;
    }


    if (!row.from_date) return res;
    if (typeof row.payload?.category !== 'string') return res;

    let current = row.from_date.slice(0, 10);
    const end = (row.to_date || row.from_date).slice(0, 10);

    const type: RequestType = this.mapDbRequestType(row.payload?.category);
    const status: RequestStatus = this.mapDbStatus(row.status);
    const note: string | null = row.payload?.note ?? row.decision_note ?? null;

    let guard = 0;
    while (current <= end) {



      res.push({
        id: row.id,
        instructor_id: row.instructor_id,
        request_date: current,
        request_type: type,
        status,
        note,

        all_day:
          row.payload?.all_day === true ||
          row.payload?.all_day === 'true',
        start_time: row.payload?.requested_start_time ?? null,
        end_time: row.payload?.requested_end_time ?? null,
      });

      const next = this.addOneDayYmd(current);
      if (next <= current) {
        console.error('[expandRequestRow] date did not advance', { current, next, row });
        break;
      }

      current = next;
      if (++guard > 400) {
        console.error('[expandRequestRow] guard break', { row, current, end });
        break;
      }
    }

    return res;
  }


  private isCancelledLesson(lesson: any): boolean {
    const rawStatus = String(lesson?.status ?? '').trim();
    const upperStatus = rawStatus.toUpperCase();

    return (
      upperStatus.includes('CANCEL') ||
      rawStatus.includes('בוטל') ||
      rawStatus.includes('מבוטל')
    );
  }
  /* ------------ ITEM MAPPING ------------ */
  private setScheduleItems(): void {

    // 🔑 שיעורים תקינים (לא חופפים לחופשת חווה)
 
    const lessonsForDisplay = this.lessons.map(lesson => {
  const isMoved =
    lesson['is_single_occurrence_move'] === true ||
    String(lesson['occurrence_change_type'] ?? '').trim().toUpperCase() === 'MOVE';

  if (!isMoved) return lesson;

  const occurDate = String(lesson['occur_date'] ?? '').slice(0, 10);
  const startTime = String(lesson['new_start_time'] ?? '').trim();
  const endTime = String(lesson['new_end_time'] ?? '').trim();

  if (!occurDate || !startTime || !endTime) return lesson;

  return {
    ...lesson,
    start_time: startTime,
    end_time: endTime,
    start_datetime: this.ensureLocalIso(startTime, occurDate),
    end_datetime: this.ensureLocalIso(endTime, occurDate),
  };
});

const validLessons = lessonsForDisplay.filter((l: any) => {
      const baseDate = String(l.occur_date).slice(0, 10);

      const startISO = l.start_datetime
        ? l.start_datetime
        : this.ensureLocalIso(l.start_time, baseDate);

      const endISO = l.end_datetime
        ? l.end_datetime
        : this.ensureLocalIso(l.end_time, baseDate);

      // ⛔ חופשת חווה
      if (this.isLessonBlockedByFarmOff(new Date(startISO), new Date(endISO))) {
        return false;
      }

      // ⛔ חופשת מדריך
      const startDate = new Date(startISO);
      const endDate = new Date(endISO);

      return true;
    });


    // תצוגה חודשית – סיכום יומי
    if (this.currentView === 'dayGridMonth') {
      const grouped: Record<string, Lesson[]> = {};
     for (const l of lessonsForDisplay) {
        const day = (l as any).occur_date?.slice(0, 10);
        if (!day) continue;

        // קודם מגדירים ISO
        const startISO = l.start_datetime
          ? l.start_datetime
          : this.ensureLocalIso(l.start_time, day);

        const endISO = l.end_datetime
          ? l.end_datetime
          : this.ensureLocalIso(l.end_time, day);

        const startDate = new Date(startISO);
        const endDate = new Date(endISO);

        // ⛔ חופשת חווה
        if (this.isLessonBlockedByFarmOff(startDate, endDate)) continue;

        if (!grouped[day]) grouped[day] = [];
        grouped[day].push(l);
      }

      this.items = Object.entries(grouped).map(([day, arr]) => {
        const req = this.dayRequests.find(
          r => r.request_date === day && r.status === 'approved'
        );

        const parts: string[] = [];
        const count = arr.length;
        parts.push(`${count} שיעור${count > 1 ? 'ים' : ''}`);

        if (req) {
          parts.push(this.getRequestLabel(req.request_type));
        }

        const item: ScheduleItem = {
          id: `summary_${day}`,
          title: parts.join('\n'),
          start: day,
          end: day,
          color: 'transparent',
          status: 'summary',
          meta: {
            isSummaryDay: 'true',
          },
        };

        return item;
      });
      const farmOffItems = this.farmDaysOffToItems();
      const instructorOffItems = this.instructorDaysOffToItems();

      this.items = [...this.items, ...farmOffItems, ...instructorOffItems];

      return;
    }

    // תצוגת שבוע / יום – אירוע לכל שיעור
    const srcForDayWeek = validLessons;


    this.items = srcForDayWeek
      .filter((l: any) => {
        const baseDate = String(l.occur_date).slice(0, 10);

        const startISO = l.start_datetime
          ? l.start_datetime
          : this.ensureLocalIso(l.start_time, baseDate);

        const endISO = l.end_datetime
          ? l.end_datetime
          : this.ensureLocalIso(l.end_time, baseDate);

        const start = new Date(startISO);
        const end = new Date(endISO);

        // ❌ אם השיעור חופף לחופשת חווה – לא להציג אותו
        // ⛔ חופשת חווה
        if (this.isLessonBlockedByFarmOff(start, end)) {
          return false;
        }

        return true;

      })
      .map((l: any) => {


        const rawStatus = String(l.status ?? '').trim();
        const upperStatus = rawStatus.toUpperCase();

        // תופס כל צורה של ביטול
        const isCancelled =
          l.is_cancellation === true || upperStatus.includes('CANCEL') ||
          rawStatus.includes('בוטל') ||
          rawStatus.includes('מבוטל');


        const baseDate = String(l.occur_date).slice(0, 10);

        const startISO = l.start_datetime
          ? l.start_datetime
          : this.ensureLocalIso(l.start_time, baseDate);

        const endISO = isCancelled
          ? this.ensureLocalIso(this.addMinutes(l.start_time ?? '00:00', 30), baseDate)
          : l.end_datetime
            ? l.end_datetime
            : this.ensureLocalIso(l.end_time, baseDate);



        const child = this.children.find((c) => c.child_uuid === l.child_id);
        const name = `${child?.first_name || ''} ${child?.last_name || ''}`.trim();
        const agePart = child?.age != null ? ` (${child.age})` : '';

        const lessonTypeLabel = this.formatLessonType(l.lesson_type);

        let color = '#b5ead7';
        if (isCancelled) color = '#ffcdd2';
        else if (new Date(endISO) < new Date()) color = '#e0e0e0';


        // ✅ חדש: טקסט סוס+מגרש (לא חובה – אבל עוזר לראות בלוז)
        const title = `${name}${agePart} — ${lessonTypeLabel}`.trim();


        const item: ScheduleItem = {
          id: `${l.lesson_id}_${l.child_id}_${l.occur_date}`,
          title,
          start: startISO,
          end: endISO,

          color,


          meta: {
            child_id: l.child_id,
            child_name: name,

            instructor_id: l.instructor_id,
            instructor_name: l.new_instructor_name ?? '',

            status: isCancelled ? 'בוטל' : l.status,
            lesson_type: lessonTypeLabel,

            horse_name: l.horse_name ?? null,
            arena_name: l.arena_name ?? null,

            occur_date:
              String(l.occur_date ?? '').slice(0, 10),

            lesson_id: l.lesson_id,

            start_time: l.start_time ?? null,
            end_time: l.end_time ?? null,
            start_datetime: l.start_datetime ?? null,
            end_datetime: l.end_datetime ?? null,

            attendance_status:
              l.attendance_status ?? null,

            is_single_occurrence_move:
              l.is_single_occurrence_move === true,

            occurrence_change_id:
              l.occurrence_change_id ?? null,

            occurrence_change_type:
              l.occurrence_change_type ?? null,

            original_occur_date:
              l.original_occur_date ?? null,

            original_instructor_id:
              l.original_instructor_id ?? null,

            original_instructor_name:
              l.original_instructor_name ?? null,

            new_instructor_id:
              l.new_instructor_id ?? null,

            new_instructor_name:
              l.new_instructor_name ?? null,

            original_start_time:
              l.original_start_time ?? null,

            original_end_time:
              l.original_end_time ?? null,

            new_start_time:
              l.new_start_time ?? null,

            new_end_time:
              l.new_end_time ?? null,

            original_day_of_week:
              l.original_day_of_week ?? null,

            new_day_of_week:
              l.new_day_of_week ?? null,

            original_start_datetime:
              l.original_start_datetime ?? null,

            new_start_datetime:
              l.new_start_datetime ?? null,

            new_end_datetime:
              l.new_end_datetime ?? null,

            occurrence_change_note:
              l.occurrence_change_note ?? null,

            occurrence_change_created_at:
              l.occurrence_change_created_at ?? null,

            instructor_color:
              this.instructorColor,
          } as any,
          status: isCancelled ? 'בוטל' : l.status as any,
        };

        return item;
      });
    const farmOffItems = this.farmDaysOffToItems();
    const instructorOffItems = this.instructorDaysOffToItems();

    this.items = [
      ...this.items,
      ...this.makeBreakScheduleItems(),
      ...farmOffItems,
      ...instructorOffItems,
    ];

  }


  private ensureIso(
    datetime?: string | null,
    time?: string | null,
    baseDate?: string | Date | null,
  ): string {
    if (datetime) return datetime;
    const base =
      typeof baseDate === 'string'
        ? new Date(baseDate)
        : baseDate ?? new Date();
    const d = new Date(base);
    if (time) {
      const [hh, mm] = String(time).split(':');
      d.setHours(Number(hh) || 0, Number(mm) || 0, 0, 0);
    }
    return d.toISOString();
  }

  /* ------------ EVENTS ------------ */
  onEventClick(arg: EventClickArg): void {
    const evAny: any = arg.event;
    const eventId = String(evAny?.id || '');
    const eventProps: any = evAny?.extendedProps || {};

    if (eventProps?.meta?.is_break || eventProps?.is_break) {
      return;
    }

    // 🔒 חופשת חווה – לא פותחים כרטסת
    if (eventId.startsWith('farm_off_')) {
      return;
    }

    // ✅ 1) לחיצה על סיכום חודשי → לעבור ליום הזה (כמו לחיצה על הרקע) + לטעון שיעורים
    if (eventId.startsWith('summary_')) {
      const day = eventId.replace('summary_', '').slice(0, 10);

      // ניקוי כרטיסייה פתוחה (אם יש)
      this.selectedChild = null;
      this.selectedOccurrence = null;
      this.attendanceStatus = null;

      // קריטי: להשתמש ב-goToDay כדי ש-FullCalendar יפעיל datesSet → viewRange → loadLessons
      this.currentView = 'timeGridDay';
      this.scheduleComp?.goToDay(day);

      this.cdr.detectChanges();
      return;
    }

    const slotRows = this.getSlotRows(arg.event.start, eventProps.meta ?? eventProps);

if (slotRows.length > 1) {
  void this.openSlotAttendance(slotRows, arg.event.start);
  return;
}

    // ✅ 2) לחיצה על שיעור רגיל → לפתוח כרטסת ילד (כמו בקוד המקורי)
    const extProps: any = evAny?.extendedProps || {};
    const metaProps: any = extProps['meta'] || extProps;

    const childId: string | undefined =
      metaProps.child_id || extProps.child_id || metaProps.child_uuid;

    if (!childId) {
      console.warn('[EVENT CLICK] no child_id found, aborting', { extProps, metaProps });
      return;
    }

    // lesson_id אמיתי: מה-meta או חילוץ מה-id
    let lessonId: string | null = metaProps.lesson_id ?? extProps.lesson_id ?? null;
    if (!lessonId && eventId.includes('_')) {
      lessonId = eventId.split('_')[0] || null;
    }

    const lessonTypeLabel =
      metaProps.lesson_type ||
      extProps.lesson_type ||
      this.formatLessonType(metaProps.lesson_type);

    // הילד לכרטיסייה
    this.selectedChild =
      this.children.find((c) => c.child_uuid === childId) ?? null;
    // ===== זיהוי אם השיעור מבוטל =====
    const rawStatus = String(
      metaProps.status ?? extProps.status ?? ''
    ).toLowerCase();

    const isCancelled =
      rawStatus.includes('בוטל') ||
      rawStatus.includes('מבוטל') ||
      rawStatus.includes('cancel');

    // occurrence ל-NoteComponent
    const attendanceRaw = String(
      metaProps.attendance_status ??
      extProps.attendance_status ??
      '',
    ).toLowerCase();

    let normalizedAttendance: 'present' | 'absent' | null = null;

    if (attendanceRaw === 'present' || attendanceRaw === 'הגיע') {
      normalizedAttendance = 'present';
    } else if (
      attendanceRaw === 'absent' ||
      attendanceRaw === 'לא הגיע'
    ) {
      normalizedAttendance = 'absent';
    }

    this.attendanceStatus = normalizedAttendance;

    const props = arg.event.extendedProps || {};

    this.selectedOccurrence = {
      ...metaProps,
      ...extProps,

      lesson_id:
        lessonId,

      child_id:
        childId,

      occur_date:
        metaProps.occur_date ??
        extProps.occur_date ??
        (
          arg.event.start
            ? arg.event.start.toLocaleDateString('sv-SE')
            : null
        ),

      status:
        metaProps.status ??
        extProps.status ??
        null,

      lesson_type:
        lessonTypeLabel,

      start:
        arg.event.start,

      end:
        arg.event.end,

      /*
       * זמן האוקורנס בפועל.
       */
      start_datetime:
        metaProps.start_datetime ??
        extProps.start_datetime ??
        arg.event.startStr ??
        null,

      end_datetime:
        metaProps.end_datetime ??
        extProps.end_datetime ??
        arg.event.endStr ??
        null,

      start_time:
        metaProps.start_time ??
        extProps.start_time ??
        (
          arg.event.start
            ? `${String(arg.event.start.getHours()).padStart(2, '0')}:${String(
              arg.event.start.getMinutes()
            ).padStart(2, '0')}`
            : null
        ),

      end_time:
        metaProps.end_time ??
        extProps.end_time ??
        (
          arg.event.end
            ? `${String(arg.event.end.getHours()).padStart(2, '0')}:${String(
              arg.event.end.getMinutes()
            ).padStart(2, '0')}`
            : null
        ),

      isCancelled,

      attendance_status:
        normalizedAttendance,

      horse_name:
        metaProps.horse_name ??
        extProps.horse_name ??
        null,

      arena_name:
        metaProps.arena_name ??
        extProps.arena_name ??
        null,

      instructor_id:
        metaProps.instructor_id ??
        extProps.instructor_id ??
        this.instructorId,

      instructor_name:
        metaProps.instructor_name ??
        extProps.instructor_name ??
        null,

      occurrence_change_id:
        metaProps.occurrence_change_id ??
        extProps.occurrence_change_id ??
        null,

      occurrence_change_type:
        metaProps.occurrence_change_type ??
        extProps.occurrence_change_type ??
        null,

      is_single_occurrence_move:
        metaProps.is_single_occurrence_move === true ||
        metaProps.is_single_occurrence_move === 'true' ||
        extProps.is_single_occurrence_move === true ||
        extProps.is_single_occurrence_move === 'true' ||
        metaProps.occurrence_change_type === 'MOVE' ||
        extProps.occurrence_change_type === 'MOVE',

      original_occur_date:
        metaProps.original_occur_date ??
        extProps.original_occur_date ??
        null,

      original_instructor_id:
        metaProps.original_instructor_id ??
        extProps.original_instructor_id ??
        null,

      original_instructor_name:
        metaProps.original_instructor_name ??
        extProps.original_instructor_name ??
        null,

      new_instructor_id:
        metaProps.new_instructor_id ??
        extProps.new_instructor_id ??
        null,

      new_instructor_name:
        metaProps.new_instructor_name ??
        extProps.new_instructor_name ??
        null,

      original_start_time:
        metaProps.original_start_time ??
        extProps.original_start_time ??
        null,

      original_end_time:
        metaProps.original_end_time ??
        extProps.original_end_time ??
        null,

      new_start_time:
        metaProps.new_start_time ??
        extProps.new_start_time ??
        null,

      new_end_time:
        metaProps.new_end_time ??
        extProps.new_end_time ??
        null,

      original_day_of_week:
        metaProps.original_day_of_week ??
        extProps.original_day_of_week ??
        null,

      new_day_of_week:
        metaProps.new_day_of_week ??
        extProps.new_day_of_week ??
        null,

      original_start_datetime:
        metaProps.original_start_datetime ??
        extProps.original_start_datetime ??
        null,

      new_start_datetime:
        metaProps.new_start_datetime ??
        extProps.new_start_datetime ??
        null,

      new_end_datetime:
        metaProps.new_end_datetime ??
        extProps.new_end_datetime ??
        null,

      occurrence_change_note:
        metaProps.occurrence_change_note ??
        extProps.occurrence_change_note ??
        null,
    };

    this.cdr.detectChanges();
  }


  onDateClick(event: any): void {
    const api = this.scheduleComp?.calendarApi;
    if (!api) return;
    if (api.view.type === 'dayGridMonth') {
      api.changeView('timeGridDay', event.dateStr);
      this.currentView = 'timeGridDay';
      this.updateCurrentDateFromCalendar();
    }
  }

  onRightClickDay(e: any): void {
    if (!e?.jsEvent) return;

    e.jsEvent.preventDefault();
    e.jsEvent.stopPropagation();

    const localYmd = typeof e.dateStr === 'string'
      ? e.dateStr.slice(0, 10)
      : (e.date ? new Date(e.date).toLocaleDateString('sv-SE') : null);

    if (!localYmd) return;

    const MENU_WIDTH = 220;
    const MENU_HEIGHT = 200;
    const EDGE_GAP = 12;

    let x = e.jsEvent.clientX;
    let y = e.jsEvent.clientY;

    const maxX = window.innerWidth - MENU_WIDTH - EDGE_GAP;
    const maxY = window.innerHeight - MENU_HEIGHT - EDGE_GAP;

    x = Math.max(EDGE_GAP, Math.min(x, maxX));
    y = Math.max(EDGE_GAP, Math.min(y, maxY));

    this.contextMenu.visible = true;
    this.contextMenu.x = x;
    this.contextMenu.y = y;
    this.contextMenu.date = localYmd;
    this.contextMenu.time =
      typeof e.dateStr === 'string' && e.dateStr.includes('T')
        ? e.dateStr.slice(11, 16)
        : '';
    this.contextMenu.hasEvent = false;
    this.contextMenu.lessonStatus = '';
    this.contextMenu.breakOccurrence = this.findBreakOccurrence(
      localYmd,
      this.contextMenu.time
    );

    this.cdr.detectChanges();
  }

  onRightClickEvent(event: any): void {
    if (!event?.jsEvent || !event?.dateStr) return;

    this.onRightClickDay(event);
    this.contextMenu.hasEvent = true;
    this.contextMenu.lessonStatus = String(event.status || '');
    this.contextMenu.breakOccurrence = this.findBreakOccurrence(
      this.contextMenu.date,
      this.contextMenu.time
    );
    this.cdr.detectChanges();
  }

  canAddBreakFromContext(): boolean {
    const status = this.contextMenu.lessonStatus.toUpperCase();
    const isCanceled =
      status.includes('CANCEL') ||
      status.includes('בוטל') ||
      status.includes('מבוטל');

    return (
      !!this.contextMenu.date &&
      !!this.contextMenu.time &&
      !this.contextMenu.breakOccurrence &&
      (!this.contextMenu.hasEvent || isCanceled)
    );
  }

  openAddBreakModal(): void {
    if (!this.canAddBreakFromContext()) return;

    const startTime = this.contextMenu.time;
    const maxEndTime = this.addBreakMinutes(startTime, 30);

    this.breakModal = {
      open: true,
      saving: false,
      error: '',
      mode: 'add',
      occurrence: null,
      date: this.contextMenu.date,
      startTime,
      endTime: maxEndTime,
      maxEndTime,
    };

    this.closeContextMenu();
  }

  openShortenBreakModal(): void {
    const occurrence = this.contextMenu.breakOccurrence;
    if (!occurrence || occurrence.source_type !== 'WEEKLY') return;

    const startTime = String(occurrence.start_time).slice(0, 5);
    const maxEndTime = String(occurrence.end_time).slice(0, 5);
    const suggestedEnd = this.addBreakMinutes(startTime, 15);

    this.breakModal = {
      open: true,
      saving: false,
      error: '',
      mode: 'shorten',
      occurrence,
      date: String(occurrence.break_date).slice(0, 10),
      startTime,
      endTime: suggestedEnd < maxEndTime ? suggestedEnd : maxEndTime,
      maxEndTime,
    };

    this.closeContextMenu();
  }

  openCancelBreakModal(): void {
    const occurrence = this.contextMenu.breakOccurrence;
    if (!occurrence) return;

    this.breakModal = {
      open: true,
      saving: false,
      error: '',
      mode: 'cancel',
      occurrence,
      date: String(occurrence.break_date).slice(0, 10),
      startTime: String(occurrence.start_time).slice(0, 5),
      endTime: String(occurrence.end_time).slice(0, 5),
      maxEndTime: String(occurrence.end_time).slice(0, 5),
    };

    this.closeContextMenu();
  }

  closeBreakModal(): void {
    if (this.breakModal.saving) return;
    this.breakModal.open = false;
    this.breakModal.error = '';
  }

  async saveBreakModal(): Promise<void> {
    if (this.breakModal.saving) return;

    this.breakModal.error = '';

    if (this.breakModal.mode !== 'cancel') {
      if (
        !this.breakModal.endTime ||
        this.breakModal.endTime <= this.breakModal.startTime ||
        this.breakModal.endTime > this.breakModal.maxEndTime
      ) {
        this.breakModal.error = 'ניתן לקצר את ההפסקה בלבד, ולא להאריך אותה.';
        return;
      }

      if (
        this.breakModal.mode === 'shorten' &&
        this.breakModal.endTime === this.breakModal.maxEndTime
      ) {
        this.breakModal.error = 'יש לבחור שעת סיום מוקדמת יותר.';
        return;
      }
    }

    this.breakModal.saving = true;

    try {
      const user = await this.cu.loadUserDetails();
      if (this.session.closed) return;
      const userId = String(user?.uid || '') || null;
      const occurrence = this.breakModal.occurrence;
      let response: any;

      if (this.breakModal.mode === 'add') {
        response = await dbTenant().rpc('add_one_time_instructor_break', {
          p_instructor_id_number: this.instructorId,
          p_break_date: this.breakModal.date,
          p_start_time: this.breakModal.startTime,
          p_end_time: this.breakModal.endTime,
          p_created_by_uid: userId,
          p_created_by_role: 'instructor',
        });
      } else if (this.breakModal.mode === 'shorten') {
        response = await dbTenant().rpc('shorten_weekly_break_occurrence', {
          p_weekly_availability_id: occurrence?.weekly_availability_id,
          p_break_date: this.breakModal.date,
          p_new_start_time: this.breakModal.startTime,
          p_new_end_time: this.breakModal.endTime,
          p_created_by_uid: userId,
          p_created_by_role: 'instructor',
        });
      } else if (occurrence?.source_type === 'ADDED') {
        response = await dbTenant().rpc('cancel_break_exception', {
          p_exception_id: occurrence.exception_id,
          p_canceled_by_uid: userId,
          p_canceled_by_role: 'instructor',
          p_cancel_reason: 'ביטול הפסקה חד־פעמית',
        });
      } else {
        response = await dbTenant().rpc('cancel_weekly_break_occurrence', {
          p_weekly_availability_id: occurrence?.weekly_availability_id,
          p_break_date: this.breakModal.date,
          p_created_by_uid: userId,
          p_created_by_role: 'instructor',
        });
      }

      if (response?.error) throw response.error;

      this.breakModal.open = false;

      if (this.session.closed) return;
      this.session.load.invalidate();
      await this.onViewRangeChange(this.lastRange
        ? { ...this.lastRange, viewType: this.currentView }
        : this.session.range, true);
    } catch (error: any) {
      this.breakModal.error =
        error?.message || 'לא ניתן היה לעדכן את ההפסקה.';
    } finally {
      this.breakModal.saving = false;
      this.cdr.detectChanges();
    }
  }

  /* ------------ שינוי טווח תצוגה ------------ */
  async onViewRangeChange(range: ScheduleRange, force = false): Promise<void> {
    if (!this.session.context || this.session.closed || !range.start || !range.end) return;
    const { start: startYmd, end: endYmd, viewType } = range;
    const key = JSON.stringify([viewType, startYmd, endYmd]);
    if (!force && !this.loading && !this.session.load.failed && this.currentView === viewType &&
        this.lastRange?.start === startYmd && this.lastRange.end === endYmd) return;
    await this.session.load.run(key, async signal => {
      const first = !this.initialized;
      this.items = [];
      this.lastRange = null;
      this.currentView = viewType === 'dayGridMonth' || viewType === 'timeGridWeek' ? viewType : 'timeGridDay';
      if (first) await checked(this.initialize(signal), signal);
      const [, requireNote] = await checked(Promise.all([
        this.loadLessonsForRange(startYmd, endYmd),
        instructorNoteRequired(lessonDb()),
      ]), signal);
      this.requireInstructorNote = requireNote;

      const ids = Array.from(
        new Set(this.lessons.map((l: any) => l.child_id).filter(Boolean)),
      ) as string[];

      if (!ids.length) this.children = [];
      await checked(Promise.all([
        this.loadBreakOccurrences(startYmd, endYmd),
        this.loadLessonResourcesForRange(startYmd, endYmd),
        ids.length ? this.loadChildrenAndRefs(ids) : undefined,
        this.loadRequestsForRange(startYmd, endYmd),
        this.loadFarmDaysOffForRange(startYmd, endYmd),
      ]), signal);
      if (!first && !this.instructorWorkingHours.length) await checked(this.loadInstructorWorkingHours(), signal);
      this.buildInstructorAvailableDayCells(startYmd, endYmd);
      this.lastRange = { start: startYmd, end: endYmd };
      this.setScheduleItems();
      this.updateCurrentDateFromCalendar();
      const link = first && this.session.dashboard;
      if (link && link.lessonId) {
        const item = this.items.find(i => i.meta?.['lesson_id'] === link.lessonId &&
          i.meta?.child_id === link.childId && i.meta?.['occur_date'] === link.date);
        if (item) this.quickAttendance({ item, status: null });
      }
      return this.lessons.length;
    });
    if (!this.session.closed) this.cdr.markForCheck();
  }

  /* ------------ ניווט טולבר ------------ */
  onToolbarChangeView(view: CalendarView): void {
    this.currentView = view;
    if (this.scheduleComp?.calendarApi) {
      this.scheduleComp.changeView(view);
      this.updateCurrentDateFromCalendar();
    }
  }

  onToolbarPrev(): void {
    if (!this.scheduleComp) return;
    this.scheduleComp.prev();
    this.updateCurrentDateFromCalendar();
  }

  onToolbarNext(): void {
    if (!this.scheduleComp) return;
    this.scheduleComp.next();
    this.updateCurrentDateFromCalendar();
  }



  onToolbarToday(): void {
    if (!this.scheduleComp) return;
    this.scheduleComp.today();
    this.updateCurrentDateFromCalendar();
  }

  toggleMainFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.scheduleComp.toggleFullscreen();
  }

  /* ------------ REQUEST UI ------------ */
  async submitRange(): Promise<void> {
    // 🔒 מונע כמה שליחות במקביל
    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.error = null;

    try {
      const {
        from,
        to,
        allDay,
        fromTime,
        toTime,
        type,
        text
      } = this.rangeModal;

      this.lastAllDayPref = !!allDay;

      if (!from || !to) {
        this.error = 'חובה לבחור מתאריך ועד תאריך';
        return;
      }

      if (!allDay) {
        if (!fromTime || !toTime) {
          this.error = 'חובה לבחור שעות התחלה וסיום';
          return;
        }

        if (fromTime >= toTime) {
          this.error = 'שעת הסיום חייבת להיות אחרי שעת ההתחלה';
          return;
        }
      }

      const farmError = this.validateFarmAvailability(
        from,
        to,
        allDay,
        allDay ? null : fromTime,
        allDay ? null : toTime
      );

      if (farmError) {
        this.error = farmError;
        this.cdr.detectChanges();
        return;
      }

      const instructorAvailabilityError =
        await this.validateInstructorAvailability(
          from,
          to,
          allDay,
          allDay ? null : fromTime,
          allDay ? null : toTime
        );

      if (instructorAvailabilityError) {
        this.error = instructorAvailabilityError;
        this.cdr.detectChanges();
        return;
      }

      const hasOverlap =
        await this.hasAnyOverlappingInstructorAbsence(
          from,
          to,
          allDay,
          allDay ? null : fromTime,
          allDay ? null : toTime
        );

      if (this.session.closed) return;
      if (hasOverlap) {
        this.error =
          'כבר קיימת בקשת היעדרות או יום חופש בטווח שבחרת. יש לבחור תאריך או שעות אחרות.';
        this.cdr.detectChanges();
        return;
      }

      await this.saveRangeRequest(
        from,
        to,
        allDay,
        allDay ? null : fromTime,
        allDay ? null : toTime,
        type,
        text?.trim() || null
      );

      this.rangeModal.open = false;
      this.rangeModal.reviewedImpact = false;
      this.impactReviewMode = false;
      this.impactLoading = false;
      this.affectedChildren = [];
      this.selectedSickFile = null;
      this.pendingSickFile = null;
      if (this.session.closed) return;
      this.snackBar.open(
        'הבקשה נשלחה בהצלחה וממתינה לאישור המזכירות',
        'סגירה',
        {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'top',
          direction: 'rtl',
        }
      );
    } catch (err: any) {
      console.error('submitRange save error', err);
      this.error = err?.message || 'שגיאה בשמירת הבקשה';

    } finally {
      // 🔓 רק לאחר שכל התהליך הסתיים
      this.isSubmitting = false;
      this.cdr.detectChanges();
    }
  }

  closeContextMenu(): void {
    this.contextMenu.visible = false;
  }

  onSickFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedSickFile = file;   // לצורך UI
    this.pendingSickFile = file;    // 🔒 לשמירה אמיתית
  }

  async openRequest(type: RequestType): Promise<void> {
    const date = this.contextMenu.date;
    this.closeContextMenu();
    if (!date) return;

    const allDay = this.lastAllDayPref;

    this.affectedChildren = [];
    this.impactReviewMode = false;
    this.impactLoading = false;
    this.error = null;

    this.rangeModal = {
      open: true,
      from: date,
      to: date,
      allDay,
      fromTime: allDay ? '' : '08:00',
      toTime: allDay ? '' : '12:00',
      type,
      text: '',
      reviewedImpact: false,
    };

    this.selectedSickFile = null;
    this.pendingSickFile = null;

    this.cdr.detectChanges();

    // ✅ מיד אחרי פתיחת החלון — לבצע בדיקת השפעה
    await this.refreshAffectedChildrenPreview();

    this.cdr.detectChanges();
  }

  closeRangeModal(): void {
    this.rangeModal.open = false;
    this.rangeModal.reviewedImpact = false;
    this.impactReviewMode = false;
    this.impactLoading = false;
    this.affectedChildren = [];
    this.selectedSickFile = null;
    this.pendingSickFile = null;
  }
  private hasLessonsInRange(from: string, to: string): boolean {
    return this.lessons.some(l => {
      const d = l.occur_date?.slice(0, 10);
      return d && d >= from && d <= to;
    });
  }

  private async hasLessonsInRangeFromDb(from: string, to: string): Promise<boolean> {
    const dbc = dbTenant();

    const { data, error } = await dbc
      .from('lessons_occurrences')
      .select('lesson_id')

      .eq('instructor_id', this.instructorId)
      .gte('occur_date', from)
      .lte('occur_date', to)
      .limit(1);

    if (error) {
      console.error('hasLessonsInRangeFromDb error', error);
      return false;
    }

    return (data?.length ?? 0) > 0;
  }
  private async loadAffectedChildrenFromDb(
    from: string,
    to: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null,
  ): Promise<void> {
    const relevantLessons = (this.lessons ?? []).filter((l: any) => {
      const rawStatus = String(l.status ?? '').toLowerCase();
      const isCancelled =
        rawStatus.includes('cancel') ||
        rawStatus.includes('בוטל') ||
        rawStatus.includes('מבוטל');

      if (isCancelled) return false;

      const lessonDate = String(l.occur_date ?? '').slice(0, 10);
      if (!lessonDate) return false;

      if (lessonDate < from || lessonDate > to) return false;

      if (allDay) return true;

      if (!fromTime || !toTime) return false;

      const lessonStartIso = l.start_datetime
        ? l.start_datetime
        : this.ensureLocalIso(
          String(l.start_time ?? '00:00').slice(0, 5),
          lessonDate
        );

      const lessonEndIso = l.end_datetime
        ? l.end_datetime
        : this.ensureLocalIso(
          this.addMinutes(String(l.start_time ?? '00:00').slice(0, 5), 30),
          lessonDate
        );

      const reqStart = new Date(`${lessonDate}T${fromTime}:00`);
      const reqEnd = new Date(`${lessonDate}T${toTime}:00`);
      const lessonStart = new Date(lessonStartIso);
      const lessonEnd = new Date(lessonEndIso);

      return lessonStart < reqEnd && lessonEnd > reqStart;
    });


    if (!relevantLessons.length) {
      this.affectedChildren = [];
      return;
    }

    const childIds = [
      ...new Set(relevantLessons.map((l: any) => l.child_id).filter(Boolean)),
    ];

    if (!childIds.length) {
      this.affectedChildren = [];
      return;
    }

    const childrenMap = new Map(
      (this.children ?? []).map((c) => [c.child_uuid, c])
    );

    this.affectedChildren = childIds
      .map((id) => childrenMap.get(id))
      .filter(Boolean) as Child[];
  }
  onImpactButtonClick(): void {

    this.submitRange();
  }
  async onAllDayToggle(allDay: boolean): Promise<void> {
    this.error = null;
    this.rangeModal.allDay = allDay;

    if (!allDay) {
      if (!this.rangeModal.fromTime) {
        this.rangeModal.fromTime = '08:00';
      }

      if (!this.rangeModal.toTime) {
        this.rangeModal.toTime = '12:00';
      }
    } else {
      this.rangeModal.fromTime = '';
      this.rangeModal.toTime = '';
    }

    // מאפסים מצב review קודם
    this.rangeModal.reviewedImpact = false;
    this.impactReviewMode = false;
    this.affectedChildren = [];

    // אם יש תאריכים, טוענים מחדש את ההשפעה
    if (this.rangeModal.from && this.rangeModal.to) {
      await this.refreshAffectedChildrenPreview();
    }

    this.cdr.detectChanges();
  }
  private async refreshAffectedChildrenPreview(): Promise<void> {
    const { from, to, allDay, fromTime, toTime } = this.rangeModal;

    if (!from || !to) return;

    if (!allDay) {
      if (!fromTime || !toTime) {
        return;
      }

      if (fromTime >= toTime) {
        return;
      }
    }

    try {
      this.impactLoading = true;
      this.affectedChildren = [];

      const hasLessons = await this.hasLessonsInRangeFromDb(from, to);

      if (hasLessons) {
        await this.loadAffectedChildrenFromDb(
          from,
          to,
          allDay,
          allDay ? null : fromTime,
          allDay ? null : toTime
        );
      }

      this.impactReviewMode = true;
    } catch (err: any) {
      console.error('refreshAffectedChildrenPreview error', err);
      this.error = err?.message || 'שגיאה בטעינת ההשפעה';
    } finally {
      this.impactLoading = false;
      this.cdr.detectChanges();
    }
  }
  async onTimeChanged(): Promise<void> {
    this.error = null;

    this.rangeModal.reviewedImpact = false;
    this.affectedChildren = [];
    this.impactReviewMode = false;

    if (!this.rangeModal.allDay) {
      await this.refreshAffectedChildrenPreview();
    }
    this.error = this.validateFarmAvailability(
      this.rangeModal.from,
      this.rangeModal.to,
      this.rangeModal.allDay,
      this.rangeModal.allDay ? null : this.rangeModal.fromTime,
      this.rangeModal.allDay ? null : this.rangeModal.toTime
    );
    this.cdr.detectChanges();
  }
  async onDateRangeChanged(): Promise<void> {
    this.error = null;
    this.rangeModal.reviewedImpact = false;
    this.affectedChildren = [];
    this.impactReviewMode = false;

    await this.refreshAffectedChildrenPreview();
    this.error = this.validateFarmAvailability(
      this.rangeModal.from,
      this.rangeModal.to,
      this.rangeModal.allDay,
      this.rangeModal.allDay ? null : this.rangeModal.fromTime,
      this.rangeModal.allDay ? null : this.rangeModal.toTime
    );
    this.cdr.detectChanges();
  }
  private async uploadSickFile(
    file: File,
    requestId: string
  ): Promise<string> {

    if (!supabase) {
      throw new Error('Supabase client is not initialized');
    }

    const ext = file.name.split('.').pop();
    if (!ext) {
      throw new Error('Invalid file extension');
    }

    const path = `instructor_${this.instructorId}/request_${requestId}.${ext}`;

    const { error } = await supabase.storage
      .from('sick_notes')
      .upload(path, file, { upsert: true });

    if (error) {
      console.error('UPLOAD SICK FILE ERROR', error);
      throw error;
    }

    return path;
  }
  private timeRangesOverlap(
    startA: string,
    endA: string,
    startB: string,
    endB: string
  ): boolean {
    return startA < endB && endA > startB;
  }

  private datesOverlap(
    fromA: string,
    toA: string,
    fromB: string,
    toB: string
  ): boolean {
    return fromA <= toB && toA >= fromB;
  }

  private async hasOverlappingDayOffRequest(
    fromDate: string,
    toDate: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null
  ): Promise<boolean> {
    const dbc = dbTenant();

    const reqStartTime = allDay ? '00:00' : String(fromTime ?? '').slice(0, 5);
    const reqEndTime = allDay ? '23:59' : String(toTime ?? '').slice(0, 5);

    const { data, error } = await dbc
      .from('secretarial_requests')
      .select('id, from_date, to_date, status, payload')
      .eq('instructor_id', this.instructorId)
      .eq('request_type', 'INSTRUCTOR_DAY_OFF')
      .in('status', ['PENDING', 'APPROVED'])
      .lte('from_date', toDate)
      .gte('to_date', fromDate);

    if (error) throw error;

    for (const r of data ?? []) {
      const existingFrom = String(r.from_date).slice(0, 10);
      const existingTo = String(r.to_date || r.from_date).slice(0, 10);

      let current = fromDate;

      while (current <= toDate) {
        if (current >= existingFrom && current <= existingTo) {
          const existingAllDay =
            r.payload?.all_day === true || r.payload?.all_day === 'true';

          const existingStart = existingAllDay
            ? '00:00'
            : String(r.payload?.requested_start_time ?? '').slice(0, 5);

          const existingEnd = existingAllDay
            ? '23:59'
            : String(r.payload?.requested_end_time ?? '').slice(0, 5);

          // אם בקשה קיימת בלי שעות — רק אם היא באמת יום מלא
          if (!existingStart || !existingEnd) {
            if (existingAllDay || allDay) return true;
            current = this.addOneDayYmd(current);
            continue;
          }

          if (this.timeRangesOverlap(reqStartTime, reqEndTime, existingStart, existingEnd)) {
            return true;
          }
        }

        current = this.addOneDayYmd(current);
      }
    }

    return false;
  }
  private async hasOverlappingInstructorUnavailability(
    fromDate: string,
    toDate: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null
  ): Promise<boolean> {
    const dbc = dbTenant();

    const fromTs = allDay
      ? `${fromDate}T00:00:00`
      : `${fromDate}T${fromTime}:00`;

    const toTs = allDay
      ? `${toDate}T23:59:59`
      : `${toDate}T${toTime}:00`;

    const { data, error } = await dbc
      .from('instructor_unavailability')
      .select('id, from_ts, to_ts, all_day')
      .eq('instructor_id_number', this.instructorId)
      .lt('from_ts', toTs)
      .gt('to_ts', fromTs)
      .limit(1);

    if (error) throw error;

    return (data?.length ?? 0) > 0;
  }

  private async hasAnyOverlappingInstructorAbsence(
    fromDate: string,
    toDate: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null
  ): Promise<boolean> {
    const hasRequestOverlap = await this.hasOverlappingDayOffRequest(
      fromDate,
      toDate,
      allDay,
      fromTime,
      toTime
    );

    if (hasRequestOverlap) return true;

    return await this.hasOverlappingInstructorUnavailability(
      fromDate,
      toDate,
      allDay,
      fromTime,
      toTime
    );
  }

  private async saveRangeRequest(

    fromDate: string,
    toDate: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null,
    type: RequestType,
    note: string | null,
  ): Promise<void> {
    if (!this.instructorId) return;

    const dbc = dbTenant();
    const user = await this.cu.loadUserDetails();
    if (this.session.closed) return;

    if (!user?.uid) {
      throw new Error('missing user uid');
    }

    const payload: any = {
      category: this.mapRequestTypeToDb(type),
      note: note ?? null,

      all_day: !!allDay,

      requested_start_time: allDay
        ? null
        : (fromTime ? fromTime.slice(0, 5) : null),

      requested_end_time: allDay
        ? null
        : (toTime ? toTime.slice(0, 5) : null),
    };


    const { data, error } = await dbc
      .from('secretarial_requests')
      .insert({
        request_type: 'INSTRUCTOR_DAY_OFF',
        status: 'PENDING',
        requested_by_uid: user.uid,
        requested_by_role: 'instructor',
        instructor_id: this.instructorId,
        from_date: fromDate,
        to_date: toDate,
        payload,
      })
      .select()
      .single();

    if (error) {
      console.error('SAVE REQUEST ERROR', error);
      throw error;
    }
    // 🩺 אם זו בקשת מחלה ויש קובץ – מעלים אותו
    if (this.pendingSickFile) {

      const path = await this.uploadSickFile(
        this.pendingSickFile,
        data.id
      );

      const updatedPayload = {
        ...(data.payload ?? payload),
        medical_certificate_url: path,
      };

      await dbc
        .from('secretarial_requests')
        .update({
          sick_note_file_path: path,
          payload: updatedPayload,
        })
        .eq('id', data.id);
    }
    this.dayRequests.push(...this.expandRequestRow(data));
    this.setScheduleItems();
    this.cdr.detectChanges();
  }

  /* ------------ APPROVAL MENU ------------ */
  onClickRequest(dateStr: string, ev: MouseEvent): void {
    ev.preventDefault();
    ev.stopPropagation();

    const req = this.getRequestForDate(dateStr);
    if (!req) return;

    this.approvalMenu.open = true;
    this.approvalMenu.x = ev.clientX;
    this.approvalMenu.y = ev.clientY;
    this.approvalMenu.request = req;
  }

  closeApprovalMenu(): void {
    this.approvalMenu.open = false;
    this.approvalMenu.request = null;
  }

  async approveRequest(): Promise<void> {
    await this.setRequestStatus('approved');
  }

  async rejectRequest(): Promise<void> {
    await this.setRequestStatus('rejected');
  }

  private async setRequestStatus(status: RequestStatus): Promise<void> {
    const req = this.approvalMenu.request;
    if (!req) return;

    try {
      const dbc = dbTenant();
      const user = await this.cu.loadUserDetails();
      if (this.session.closed) return;

      const dbStatus =
        status === 'approved'
          ? 'APPROVED'
          : status === 'rejected'
            ? 'REJECTED'
            : 'PENDING';

      const { data, error } = await dbc
        .from('secretarial_requests')
        .update({
          status: dbStatus,
          decided_at: new Date().toISOString(),
          decided_by_uid: user?.uid ?? null,
        })
        .eq('id', req.id)
        .select()
        .single();

      if (error) throw error;

      const updated: any = data;

      this.dayRequests = this.dayRequests.map((r) =>
        r.id === updated.id
          ? {
            ...r,
            status: this.mapDbStatus(updated.status),
            note:
              updated.payload?.note ??
              updated.decision_note ??
              r.note ??
              null,
          }
          : r,
      );

      this.setScheduleItems();
      this.closeApprovalMenu();
    } catch (err) {
      console.error('setRequestStatus error', err);
      this.error = 'שגיאה בעדכון סטטוס הבקשה';
      this.cdr.detectChanges();
    }
  }

  /* ------------ HELPERS ------------ */
  private isLessonBlockedByFarmOff(
    lessonStart: Date,
    lessonEnd: Date
  ): boolean {
    return (this.farmDaysOff ?? []).some((off: any) => {

      // יום מלא – חוסם הכל
      if (off.day_type === 'FULL_DAY') {
        const lessonDay = lessonStart.toLocaleDateString('sv-SE');

        return (
          lessonDay >= off.start_date &&
          lessonDay <= off.end_date
        );
      }

      // ⏰ חופשה לפי שעות – רק באותו יום!
      const offStart = new Date(
        `${off.start_date}T${off.start_time}`
      );
      const offEnd = new Date(
        `${off.start_date}T${off.end_time}`
      );

      return lessonStart < offEnd && lessonEnd > offStart;
    });
  }
  private isLessonBlockedByInstructorOff(

    lessonDate: string,
    lessonStart?: Date,
    lessonEnd?: Date
  ): boolean {

    return (this.dayRequests ?? []).some(r => {

      if (r.status !== 'approved') return false;
      if (r.request_date !== lessonDate) return false;

      // יום מלא
      if (r.all_day === true) return true;

      // אם אין שעות – לא לחסום
      if (!r.start_time || !r.end_time) return false;

      if (!lessonStart || !lessonEnd) return false;

      const offStart = new Date(`${lessonDate}T${r.start_time}`);
      const offEnd = new Date(`${lessonDate}T${r.end_time}`);

      return lessonStart < offEnd && lessonEnd > offStart;
    });
  }

  private addOneDayYmd(dateYmd: string): string {
    const [y, m, d] = dateYmd.split('-').map(Number);
    const dt = new Date(y, m - 1, d); // local date
    dt.setDate(dt.getDate() + 1);

    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  private instructorDaysOffToItems(): ScheduleItem[] {
    return (this.dayRequests ?? [])
      .filter(r => {
        const isFarmFullDay = this.farmDaysOff.some((f: any) =>
          String(f.day_type).toUpperCase() === 'FULL_DAY' &&
          r.request_date >= String(f.start_date).slice(0, 10) &&
          r.request_date <= String(f.end_date).slice(0, 10)
        );

        return (r.status === 'approved' || r.status === 'pending') && !isFarmFullDay;
      })
      .map(r => {
        const isPending = r.status === 'pending';
        const isDirectUnavailability = String(r.id).startsWith('unavailability_');

        let bg = '#e5e7eb';
        let text = '#374151';

        if (isDirectUnavailability) {
          switch (r.request_type) {
            case 'holiday':
              bg = '#dcfce7';
              text = '#166534';
              break;
            case 'sick':
              bg = '#ffe4e6';
              text = '#9f1239';
              break;
            case 'personal':
              bg = '#ede9fe';
              text = '#5b21b6';
              break;
            default:
              bg = '#e5e7eb';
              text = '#374151';
          }
        } else {
          switch (r.request_type) {
            case 'holiday':
              bg = isPending ? '#fff8e7' : '#fef3c7';
              text = '#92400e';
              break;
            case 'sick':
              bg = isPending ? '#fff4e5' : '#ffe4e6';
              text = isPending ? '#9a6700' : '#9f1239';
              break;
            case 'personal':
              bg = isPending ? '#fff7e8' : '#ede9fe';
              text = isPending ? '#9a6700' : '#5b21b6';
              break;
            default:
              bg = isPending ? '#fff8e7' : '#e5e7eb';
              text = isPending ? '#9a6700' : '#374151';
          }
        }

        const start =
          r.all_day || !r.start_time
            ? `${r.request_date}T00:00:00`
            : `${r.request_date}T${r.start_time}:00`;

        const end =
          r.all_day || !r.end_time
            ? `${r.request_date}T23:59:59`
            : `${r.request_date}T${r.end_time}:00`;

        return {
          id: `instructor_off_${r.id}_${r.request_date}`,
          title: `${this.getRequestLabel(r.request_type)}`,
          start,
          end,
          allDay: false,
          display:
            isPending || isDirectUnavailability
              ? 'block'
              : 'background',

          overlap: true,
          color: bg,
          textColor: text,
          classNames: [
            isDirectUnavailability
              ? 'direct-instructor-unavailability'
              : isPending
                ? 'pending-instructor-day-off'
                : 'instructor-day-off'
          ],
          status: isDirectUnavailability
            ? 'UNAVAILABLE' as any
            : isPending
              ? 'PENDING' as any
              : 'APPROVED' as any,
          meta: {
            isInstructorDayOff: !isPending && !isDirectUnavailability ? 'true' : undefined,
            isPendingInstructorDayOff: isPending ? 'true' : undefined,
            isDirectInstructorUnavailability: isDirectUnavailability ? 'true' : undefined,
            request_type: r.request_type,
            note: r.note ?? null,
            instructor_id: this.instructorId,
          } as any,
        } as ScheduleItem;
      });
  }
  private farmDaysOffToItems(): ScheduleItem[] {
    return (this.farmDaysOff ?? []).map((d: any) => {
      const isFullDay = String(d.day_type || '').toUpperCase() === 'FULL_DAY';

      const start = isFullDay
        ? String(d.start_date).slice(0, 10)
        : this.ensureLocalIso(
          String(d.start_time).slice(0, 5),
          String(d.start_date).slice(0, 10)
        );

      const end = isFullDay
        ? this.addOneDayYmd(String(d.end_date).slice(0, 10))
        : this.ensureLocalIso(
          String(d.end_time).slice(0, 5),
          String(d.start_date).slice(0, 10)
        );

      // ⭐ כאן הקסם
      const title =
        d.reason?.trim()
          ? `${d.reason}`
          : isFullDay
            ? ' חופשת חווה\nיום מלא'
            : ' חופשת חווה\nלפי שעות';


      return {
        id: `farm_off_${d.id}`,
        title,
        start,
        end,
        allDay: isFullDay,

        display: 'block',
        classNames: ['farm-day-off-event'],
        color: 'rgba(255, 183, 77, 0.35)',
        textColor: '#1f2a1f',

        status: 'farm_day_off' as any,
        meta: {
          isFarmDayOff: 'true',
          reason: d.reason ?? null,
          day_type: d.day_type,
        } as any,
      };
    });
  }


  private getRequestForDate(date: string): DayRequestRow | undefined {
    return this.dayRequests.find((r) => r.request_date === date);
  }

  getRequestLabel(type: RequestType): string {
    switch (type) {
      case 'holiday':
        return 'יום חופש';
      case 'sick':
        return 'יום מחלה';
      case 'personal':
        return 'יום אישי';
      case 'other':
      default:
        return 'בקשה אחרת';
    }
  }

  private mapDbRequestType(x: string | null | undefined): RequestType {
    const val = String(x ?? '').toUpperCase().trim();

    switch (val) {
      case 'HOLIDAY':
        return 'holiday';
      case 'SICK':
        return 'sick';
      case 'PERSONAL':
        return 'personal';
      case 'OTHER':
        return 'other';
      default:
        return 'other';
    }
  }
  private mapDbStatus(x: string | null | undefined): RequestStatus {
    const map: Record<string, RequestStatus> = {
      APPROVED: 'approved',
      REJECTED: 'rejected',
      REJECTED_BY_SYSTEM: 'rejected',   // ← להוסיף
      PENDING: 'pending',
    };
    const key = String(x ?? '').toUpperCase();
    return map[key] ?? 'pending';
  }

  private mapRequestTypeToDb(t: RequestType): string {
    const map: Record<RequestType, string> = {
      holiday: 'HOLIDAY',
      sick: 'SICK',
      personal: 'PERSONAL',
      other: 'OTHER',
    };
    return map[t];
  }

  private formatLessonType(val: any, lesson?: any): string {
    if (!val) return 'ניסיון';

    const v = String(val).toUpperCase();

    switch (v) {
      case 'REGULAR':
        if (lesson?.repeat_weeks && lesson?.week_index >= 0) {
          const part = lesson.week_index + 1;
          const total = lesson.repeat_weeks;
          return `רגיל (חלק ${part} מתוך ${total})`;
        }
        return 'שיעור רגיל';

      case 'MAKEUP':
        return 'השלמה';

      case 'NISAYON':
        return 'ניסיון';

      case 'SERIES':
        if (lesson?.repeat_weeks && lesson?.week_index >= 0) {
          const part = lesson.week_index + 1;
          const total = lesson.repeat_weeks;
          return `רגיל (חלק ${part} מתוך ${total})`;
        }
        return 'רגיל';

      default:
        return val;
    }
  }

  private updateCurrentDateFromCalendar(): void {
    const api = this.scheduleComp?.calendarApi;
    if (!api) return;
    this.currentDate = api.view?.title || '';
    this.cdr.detectChanges();
  }
  private ensureLocalIso(
    time?: string | null,
    baseDate?: string | Date | null,
  ): string {
    const dateStr =
      typeof baseDate === 'string'
        ? baseDate.slice(0, 10)
        : (baseDate ?? new Date()).toISOString().slice(0, 10);

    const t = (time ?? '00:00').toString().slice(0, 5); // "HH:MM"
    return `${dateStr}T${t}:00`; // ✅ ISO מקומי בלי UTC
  }

  private addMinutes(time: string, mins: number): string {
    const [h, m] = time.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m + mins, 0, 0);
    return d.toTimeString().slice(0, 5);
  }


  /* ------------ NOTE CLOSE ------------ */
  onCloseNote(): void {
    this.selectedChild = null;
    this.selectedOccurrence = null;
    this.attendanceStatus = null;
  }
  private async loadFarmWorkingHours(): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const { data, error } = await checked(dbTenant()
      .from('farm_working_hours')
      .select('day_of_week, is_open, farm_start, farm_end'), signal);

    if (error) throw error;

    this.farmWorkingHours = data ?? [];
  }
  private validateFarmAvailability(
    fromDate: string,
    toDate: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null
  ): string | null {
    if (!fromDate || !toDate) return null;

    if (!allDay && (!fromTime || !toTime)) return null;

    let current = fromDate;

    while (current <= toDate) {
      const dayNum = this.getFarmDayOfWeek(current);

      const wh = this.farmWorkingHours.find(
        x => Number(x.day_of_week) === dayNum
      );

      if (!wh || wh.is_open !== true || !wh.farm_start || !wh.farm_end) {
        return `לא ניתן להגיש בקשת היעדרות בתאריך ${this.formatDateForMsg(current)} כי החווה סגורה.`;
      }

      const farmStart = String(wh.farm_start).slice(0, 5);
      const farmEnd = String(wh.farm_end).slice(0, 5);

      if (!allDay) {
        const reqStart = String(fromTime).slice(0, 5);
        const reqEnd = String(toTime).slice(0, 5);

        if (reqStart < farmStart || reqEnd > farmEnd) {
          return `לא ניתן להגיש בקשה מחוץ לשעות פעילות החווה בתאריך ${this.formatDateForMsg(current)}. שעות החווה: ${farmEnd}–${farmStart}.`;

        }
      }

      const farmOffError = this.getFarmDayOffBlockingMessage(
        current,
        allDay,
        allDay ? farmStart : String(fromTime).slice(0, 5),
        allDay ? farmEnd : String(toTime).slice(0, 5)
      );

      if (farmOffError) return farmOffError;

      current = this.addOneDayYmd(current);
    }

    return null;
  }

  private getFarmDayOfWeek(dateYmd: string): number {
    const [y, m, d] = dateYmd.split('-').map(Number);
    const jsDay = new Date(y, m - 1, d).getDay(); // ראשון=0
    return jsDay + 1; // לפי הטבלה שלך: ראשון=1 ... שבת=7
  }

  private getFarmDayOffBlockingMessage(
    dateYmd: string,
    allDay: boolean,
    fromTime: string,
    toTime: string
  ): string | null {
    const relevant = (this.farmDaysOff ?? []).filter((off: any) =>
      off.is_active !== false &&
      dateYmd >= String(off.start_date).slice(0, 10) &&
      dateYmd <= String(off.end_date).slice(0, 10)
    );

    for (const off of relevant) {
      const dayType = String(off.day_type).toUpperCase();

      if (dayType === 'FULL_DAY') {
        return `לא ניתן להגיש בקשת היעדרות בתאריך ${this.formatDateForMsg(dateYmd)} כי החווה בחופש מלא.`;
      }

      const offStart = String(off.start_time ?? '').slice(0, 5);
      const offEnd = String(off.end_time ?? '').slice(0, 5);

      if (!offStart || !offEnd) continue;

      if (allDay || this.timeRangesOverlap(fromTime, toTime, offStart, offEnd)) {
        return `לא ניתן להגיש בקשה בתאריך ${this.formatDateForMsg(dateYmd)} בשעות חופשת חווה ${offStart}–${offEnd}.`;
      }
    }

    return null;
  }

  private formatDateForMsg(dateYmd: string): string {
    const [y, m, d] = dateYmd.split('-');
    return `${d}/${m}/${y}`;
  }
  private async validateInstructorAvailability(
    fromDate: string,
    toDate: string,
    allDay: boolean,
    fromTime: string | null,
    toTime: string | null
  ): Promise<string | null> {

    const { data, error } = await dbTenant()
      .from('instructor_weekly_availability')
      .select('day_of_week, start_time, end_time')
      .eq('instructor_id_number', this.instructorId);

    if (error) throw error;

    let current = fromDate;

    while (current <= toDate) {

      const dayNum = new Date(current).getDay(); // 0-6

      const rowsForDay = (data ?? []).filter(
        (r: any) => Number(r.day_of_week) === dayNum
      );

      // אין בכלל שעות עבודה ביום הזה
      if (!rowsForDay.length) {
        return `לא ניתן להגיש בקשת היעדרות עבור התאריך ${this.formatDateForMsg(current)} מאחר שלפי הגדרות זמינות אינך עובד ביום זה.`;
      }

      if (!allDay) {
        const reqStart = String(fromTime).slice(0, 5);
        const reqEnd = String(toTime).slice(0, 5);

        const insideWorkingHours = rowsForDay.some((r: any) => {
          const start = String(r.start_time).slice(0, 5);
          const end = String(r.end_time).slice(0, 5);

          return reqStart >= start && reqEnd <= end;
        });

        if (!insideWorkingHours) {
          return `לא ניתן להגיש בקשה מחוץ לשעות העבודה של המדריך בתאריך ${this.formatDateForMsg(current)}.`;
        }
      }

      current = this.addOneDayYmd(current);
    }

    return null;
  }
  private async loadInstructorWorkingHours(): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    if (!this.instructorId) {
      this.instructorWorkingHours = [];
      return;
    }

    const { data, error } = await checked(dbTenant()
      .from('instructor_weekly_availability')
      .select('day_of_week, start_time, end_time')
      .eq('instructor_id_number', this.instructorId)
      .order('day_of_week')
      .order('start_time'), signal);

    if (error) {
      console.error('[loadInstructorWorkingHours]', error);
      throw error;
    }

    this.instructorWorkingHours = data ?? [];
  }
  private buildInstructorAvailableDayCells(
    startYmd: string,
    endYmd: string
  ): void {

    const cells: Array<{
      date: string;
      resourceId: string;
      startTime: string;
      endTime: string;
      color: string;
    }> = [];

    let current = startYmd;

    while (current <= endYmd) {

      // 0 = ראשון ... 5 = שישי ... 6 = שבת
      const dayOfWeek =
        new Date(`${current}T12:00:00`).getDay();

      const rowsForDay =
        (this.instructorWorkingHours ?? []).filter(
          (row: any) =>
            Number(row.day_of_week) === dayOfWeek &&
            row.start_time &&
            row.end_time
        );

      for (const row of rowsForDay) {
        cells.push({
          date: current,

          /*
           * חשוב מאוד:
           * בתצוגת מדריך יומית ScheduleComponent
           * משתמש בעמודה הזאת ולא ב-instructorId.
           */
          resourceId: 'single-day-column',

          startTime: String(row.start_time).slice(0, 5),
          endTime: String(row.end_time).slice(0, 5),

          color: this.instructorColor || '#748c40',
        });
      }

      current = this.addOneDayYmd(current);
    }

    this.instructorAvailableDayCells = cells;

    console.log(
      '[INSTRUCTOR AVAILABLE CELLS]',
      this.instructorAvailableDayCells
    );
  }
}

/* ------------ UTILITIES ------------ */
function calcAge(isoDate: string): number {
  const b = new Date(isoDate);
  const t = new Date();
  let age = t.getFullYear() - b.getFullYear();
  const m = t.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age--;
  return age;
}
