import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  SimpleChanges,
  ViewChild,
  ElementRef,
  inject,

} from '@angular/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatListModule } from '@angular/material/list';
import { MatChipsModule } from '@angular/material/chips';
import {
  DomSanitizer,
  SafeResourceUrl,
} from '@angular/platform-browser';

import { dbTenant, getCurrentUserDetails } from '../../services/legacy-compat';
import { CurrentUserService } from '../../core/auth/current-user.service';

import { Router } from '@angular/router';

/* ===================== TYPES ===================== */

type AttendanceStatus = 'present' | 'absent' | null;

type RoleInTenant =
  | 'parent'
  | 'instructor'
  | 'secretary'
  | 'manager'
  | 'admin'
  | 'coordinator';

type Category = 'general' | 'medical' | 'behavioral' | 'office';


interface NoteVM {
  id: string;
  display_text: string;
  created_at: string;
  instructor_uid: string | null;
  instructor_name: string | null;
  category: Category;
  isEditing?: boolean;
  occur_date?: string | null;
}

interface ReadyNote {
  id: string;
  content: string;
}

export interface CancellationFlags {
  is_makeup_allowed: boolean;
  is_billable: boolean;
}

interface CancellationRecord {
  id: string;
  occur_date: string;
  status: string;
  is_makeup_allowed: boolean | null;
  is_billable: boolean | null;
}

const CANCELLATION_COLUMNS = 'id,occur_date,status,is_makeup_allowed,is_billable';

interface LessonDetails {
  lesson_id: string;
  start_time?: string | null;
  end_time?: string | null;
  lesson_type?: string | null;
  status?: string | null;
  horse_id?: string | null;
  horse_name?: string | null;
  arena_id?: string | null;
  arena_name?: string | null;

  is_makeup_allowed?: boolean | null;
  is_billable?: boolean | null;
  cancellation?: CancellationRecord | null;
  isCancelled?: boolean;

    appointment_kind?: string | null;
  repeat_weeks?: number | null;
  is_open_ended?: boolean | null;
  series_position?: number | null;
  series_total?: number | null;
}


interface HorseOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface ArenaOption {
  id: string;
  name: string;
  isActive: boolean;
}
interface ChildDetails {
  child_uuid: string;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  parent_name: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  medical_notes: string | null;
  behavior_notes: string | null;
}

/* ===================== COMPONENT ===================== */

@Component({
  selector: 'app-note',
  standalone: true,
  templateUrl: './note.component.html',
  styleUrls: ['./note.component.scss'],
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatListModule,
    MatChipsModule,
     MatSlideToggleModule,
  ],
})
export class NoteComponent implements OnInit, OnChanges {
  /* ===================== INPUT / OUTPUT ===================== */

 @Input() child!: { child_uuid: string };

childDetails: ChildDetails | null = null;

  @Input() occurrence: any;

  /** אם מועבר מבחוץ (לא חובה) */
  @Input() role: RoleInTenant | null = null;

  /** אם true – אוכפים חובת נוכחות + חובת הערה לפי הכללים */
  @Input() enforceNoteForPresence = true;

private _attendanceStatus: AttendanceStatus = null;
 private presentMarkedNow: boolean = false;
private noteAddedThisSession = false;

private attendanceClickTimer: ReturnType<typeof setTimeout> | null = null;

isDeletingAttendance = false;
private sanitizer = inject(DomSanitizer);

intakeSafeUrl: SafeResourceUrl | null = null;
intakeIsImage = false;
intakeError = '';

get canDeleteAttendance(): boolean {
  return this.effectiveRole() === 'secretary';
}

showIntakeModal = false;

// ⚠️ אזהרה – ניסיון סימון נוכחות מוקדם מדי
showEarlyAttendanceWarning = false;
private earlyAttendanceTimer: any = null;


@Input()
set attendanceStatus(v: AttendanceStatus) {

  // ⛔ לא לדרוס ערך שכבר נטען מה־DB ע"י null מההורה
  if (v === null && this._attendanceStatus !== null) {
    return;
  }

  if (v !== undefined) {
    this._attendanceStatus = v;
    this.recalcPresenceFlags();
  }
}

get attendanceStatus(): AttendanceStatus {
  return this._attendanceStatus;
}

  @Output() attendanceChange = new EventEmitter<AttendanceStatus>();
  @Output() cancellationChange = new EventEmitter<CancellationFlags>();
  @Output() close = new EventEmitter<void>();

  savingFlags = false;
  flagsSaved = false;
  flagsUnavailable = false;
  flagsError = '';

  @ViewChild('scrollable') scrollable!: ElementRef<HTMLDivElement>;

  /* ===================== STATE ===================== */

isInitializing = true;   // ⏳ חסימת אזהרות בזמן טעינה

private dbc = dbTenant();
private cu = inject(CurrentUserService);
private router = inject(Router);


  notesGeneral: NoteVM[] = [];
  notesMedical: NoteVM[] = [];
  notesBehavioral: NoteVM[] = [];

notesOffice: NoteVM[] = [];

newOfficeNote = '';


  readyNotes: ReadyNote[] = [];

  newNote = '';

  intakeUrl: string | null = null;
intakeLoading = false;

lessonDetails: LessonDetails = {
  lesson_id: '',
  start_time: null,
  end_time: null,
  lesson_type: null,
  status: null,
  horse_id: null,
  horse_name: null,
  arena_id: null,
  arena_name: null,
};


  horses: HorseOption[] = [];
  arenas: ArenaOption[] = [];

  /** UI flags */
  mustChooseAttendance = false;
  mustFillNoteForPresent = false;

  /**
   * ⚠️ דגל “נדרש להוסיף הערה חדשה בגלל שסומן הגיע”
   * - רק אם attendanceStatus === 'present'
   * - מתאפס אחרי addNote()
   */

showCloseWarning: any;

  /* ===================== PERMISSIONS ===================== */
// ✅ האם כבר נוספה הערה אחרי סימון "הגיע" (בסשן הנוכחי)


  private effectiveRole(): RoleInTenant | null {
    if (this.role) return this.role;
    const raw = this.cu.current?.role as string | undefined;
    const allowed: RoleInTenant[] = [
      'parent',
      'instructor',
      'secretary',
      'manager',
      'admin',
      'coordinator',
    ];
    return allowed.includes(raw as RoleInTenant) ? (raw as RoleInTenant) : null;
  }

  get isSecretaryView(): boolean {
  return this.effectiveRole() === 'secretary';
}

get canEditMakeupAllowed(): boolean {
  const r = this.effectiveRole();
  return r === 'secretary' || r === 'manager' || r === 'admin';
}
get canEditBillingFlag(): boolean {
  const r = this.effectiveRole();
  return r === 'secretary' || r === 'manager' || r === 'admin';
}

  get canEditNotes(): boolean {
    const r = this.effectiveRole();
    return r === 'instructor' || r === 'secretary';
  }
get canSeeOfficeNotes(): boolean {
  const r = this.effectiveRole();
  return r === 'secretary' || r === 'manager' || r === 'admin';
}

getSeriesLabel(): string | null {
  const d = this.lessonDetails;

  if (!d?.series_position) return null;

  if (d.is_open_ended) {
    return `${d.series_position}/~`;
  }

  if (d.series_total) {
    return `${d.series_position}/${d.series_total}`;
  }

  return null;
}

get canEditOfficeNotes(): boolean {
  return this.canSeeOfficeNotes;
}

  get canEditLessonResources(): boolean {
    const r = this.effectiveRole();
    return r === 'instructor' || r === 'secretary';
  }

  /* ===================== LIFECYCLE ===================== */

async ngOnInit() {
  this.isInitializing = true;

  await this.loadChildDetails();
  await this.loadIntakeDocument();
  await this.loadHorses();
  await this.loadArenas();
  await this.loadReadyNotes();
  await this.loadLessonDetails();
  await this.loadAttendance();
  await this.loadNotes();

  this.resetCloseWarnings();
  this.noteAddedThisSession = false;

  queueMicrotask(() => {
    if (this.scrollable?.nativeElement) {
      this.scrollable.nativeElement.scrollTo({ top: 0 });
    }
  });

  queueMicrotask(() => {
    this.isInitializing = false;
  });
}
async ngOnChanges(changes: SimpleChanges) {
  const shouldReload =
    (changes['occurrence'] && !changes['occurrence'].firstChange) ||
    (changes['child'] && !changes['child'].firstChange);

  if (shouldReload) {
    this.isInitializing = true;

    if (changes['child']) {
      await this.loadChildDetails();
      await this.loadIntakeDocument();
    }

    await this.loadLessonDetails();
    await this.loadAttendance();
    await this.loadNotes();

    this.isInitializing = false;
  }

  if (changes['attendanceStatus'] && !changes['attendanceStatus'].firstChange) {
    this.resetCloseWarnings();
  }
}




  /* ===================== HELPERS ===================== */
  private isInstructor(): boolean {
  return this.effectiveRole() === 'instructor';
}

get isCancelledLesson(): boolean {
  // מקור אמת: occurrence.isCancelled (כמו שאת כבר משתמשת)
  if (this.occurrence?.isCancelled === true) return true;

  // גיבוי: status מגיע לפעמים מ-lessons או occurrence
  const st = (this.lessonDetails?.status ?? this.occurrence?.status ?? '').toString().trim();
  return st === 'בוטל' || st === 'מבוטל';
}

  get childName(): string {
  return (
    this.occurrence?.child_full_name ||
    `${this.childDetails?.first_name ?? ''} ${this.childDetails?.last_name ?? ''}`.trim() ||
    '—'
  );
}
getChildAge(birthDate: string | null): number | null {
  if (!birthDate) return null;

  const birth = new Date(birthDate);
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();

  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age;
}

private hasAnyNote(): boolean {
  return (
    this.notesGeneral.length +
      this.notesMedical.length +
      this.notesBehavioral.length >
    0
  );
}

onAttendanceClick(
  event: MouseEvent,
  status: 'present' | 'absent'
): void {
  event.stopPropagation();

  if (!this.canEditNotes || this.isDeletingAttendance) {
    return;
  }

  if (!this.canMarkAttendanceNow()) {
    this.onAttendanceAttempt();
    return;
  }

  /*
   * עבור מדריך אין מחיקה בדאבל קליק,
   * ולכן שומרים מיד.
   */
  if (!this.canDeleteAttendance) {
    void this.setAttendance(status);
    return;
  }

  /*
   * עבור מזכירה מחכים מעט כדי להבדיל
   * בין לחיצה רגילה ללחיצה כפולה.
   */
  if (this.attendanceClickTimer) {
    clearTimeout(this.attendanceClickTimer);
  }

  this.attendanceClickTimer = setTimeout(() => {
    this.attendanceClickTimer = null;
    void this.setAttendance(status);
  }, 250);
}

async onAttendanceDoubleClick(
  event: MouseEvent,
  status?: 'present' | 'absent'
): Promise<void> {
  event.preventDefault();
  event.stopPropagation();

  if (this.attendanceClickTimer) {
    clearTimeout(this.attendanceClickTimer);
    this.attendanceClickTimer = null;
  }

  if (!this.canDeleteAttendance || this.isDeletingAttendance) {
    return;
  }

  /*
   * מחיקה אפשרית רק כשכבר קיימת נוכחות.
   */
  if (!this.attendanceStatus) {
    return;
  }

  /*
   * אם הלחיצה הייתה על אחד הכפתורים,
   * מוחקים רק כשהוא הכפתור המסומן.
   */
  if (status && this.attendanceStatus !== status) {
    return;
  }

  const confirmed = window.confirm(
    'האם להסיר לחלוטין את סימון הנוכחות של השיעור?'
  );

  if (!confirmed) {
    return;
  }

  await this.deleteAttendance();
}

private async deleteAttendance(): Promise<void> {
  /*
   * בדיקת הרשאה גם בפונקציית המחיקה עצמה,
   * ולא רק ברמת התצוגה.
   */
  if (!this.canDeleteAttendance) {
    console.warn(
      '[ATTENDANCE] delete blocked: only a secretary may delete attendance'
    );
    return;
  }

  const lessonId = this.occurrence?.lesson_id;
  const occurDate = this.getOccurDateForDb();
  const childId = this.child?.child_uuid;

  if (!lessonId || !occurDate || !childId) {
    console.error('[ATTENDANCE] missing identifiers for deletion', {
      lessonId,
      occurDate,
      childId,
    });
    return;
  }

  this.isDeletingAttendance = true;

  try {
    const { data, error } = await this.dbc
      .from('lesson_attendance')
      .delete()
      .eq('lesson_id', lessonId)
      .eq('occur_date', occurDate)
      .eq('child_id', childId)
      .select('lesson_id');

    if (error) {
      console.error('[ATTENDANCE] delete error', error);

      window.alert('לא ניתן למחוק את סימון הנוכחות.');

      return;
    }

    if (!data?.length) {
      console.warn(
        '[ATTENDANCE] no attendance row was deleted',
        {
          lessonId,
          occurDate,
          childId,
        }
      );

      window.alert(
        'סימון הנוכחות לא נמחק. ייתכן שאין הרשאת מחיקה במסד הנתונים.'
      );

      return;
    }

    /*
     * משתמשים ישירות בשדה הפנימי מכיוון שה-setter
     * הנוכחי מתעלם מ-null כשכבר קיים ערך קודם.
     */
  this._attendanceStatus = null;

this.presentMarkedNow = false;
this.noteAddedThisSession = false;

this.resetCloseWarnings();
this.recalcPresenceFlags();

this.attendanceChange.emit(null);

  } finally {
    this.isDeletingAttendance = false;
  }
}


  // אם יש "הגיע" מה-DB:
  // אם כבר יש לפחות הערה אחת לילד -> לא לדרוש שוב


private recalcPresenceFlags() {
  // ✅ רק מדריך מקבל אזהרות/חסימות
  if (!this.isInstructor()) {
    this.mustChooseAttendance = false;
    this.mustFillNoteForPresent = false;
    return;
  }

  if (this.occurrence?.isCancelled) {
    this.mustChooseAttendance = false;
    this.mustFillNoteForPresent = false;
    return;
  }

  if (!this.canMarkAttendanceNow()) {
    this.mustChooseAttendance = false;
    this.mustFillNoteForPresent = false;
    return;
  }

  this.mustChooseAttendance =
    this.enforceNoteForPresence && !this.attendanceStatus;

  this.mustFillNoteForPresent =
    this.enforceNoteForPresence &&
    this.attendanceStatus === 'present' &&
    this.presentMarkedNow &&
    !this.noteAddedThisSession;
}

  getTimeString(v?: string | null): string {
    return v ? String(v).substring(0, 5) : '';
  }

  private extractDate(raw: any): string | null {
    if (!raw) return null;

    if (typeof raw === 'string') {
      // אם כבר YYYY-MM-DD
      if (raw.length >= 10) return raw.substring(0, 10);
      // אם ISO עם זמן
      const d = new Date(raw);
      if (!isNaN(d.getTime())) return d.toISOString().substring(0, 10);
      return null;
    }

    const d = new Date(raw);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().substring(0, 10);
  }

 private getOccurDateForDb(): string | null {
  const d = this.occurrence?.occur_date;
  if (!d) return null;

  // אם כבר YYYY-MM-DD
  if (typeof d === 'string' && d.length >= 10) {
    return d.substring(0, 10);
  }

  const dt = new Date(d);
  if (isNaN(dt.getTime())) return null;

  return dt.toISOString().slice(0, 10);
}

canMarkAttendanceNow(): boolean {
  if (!this.occurrence?.lesson_id) return false;
  if (this.occurrence?.isCancelled) return false;

  const occurDate = this.getOccurDateForDb();
  if (!occurDate) return false;

  const now = new Date();

  // 🟡 בניית תאריך מהיום בלבד (00:00)
  const [y, m, d] = occurDate.split('-').map(Number);
  const lessonDay = new Date(y, m - 1, d, 0, 0, 0, 0);

  // ❌ יום עתידי (בלי קשר לשעה)
  if (lessonDay.getTime() > now.getTime()) {
    return false;
  }

  // 🟢 יום עבר → מותר
  if (lessonDay.toDateString() !== now.toDateString()) {
    return true;
  }

  // 🟢 אותו יום – עכשיו נבדוק שעה (אם יש)
  const startTime =
    this.occurrence?.start_time ??
    this.occurrence?.meta?.start_time ??
    this.lessonDetails?.start_time;

  // ❌ אותו יום אבל אין שעה → לא מאפשרים נוכחות
  if (!startTime) {
    return false;
  }

  const [h, min] = startTime.split(':').map(Number);
  const lessonDate = new Date(y, m - 1, d, h, min, 0, 0);

  // 🟢 מותר רק אם השיעור לא יותר משעה קדימה
  return lessonDate.getTime() - now.getTime() <= 60 * 60 * 1000;
}


onAttendanceAttempt(): void {
  // ❗ אין lesson_id → זה לא שיעור → אין בדיקת זמן
  if (!this.occurrence?.lesson_id) {
    this.showEarlyAttendanceWarning = false;
    return;
  }

  if (this.canMarkAttendanceNow()) {
    this.showEarlyAttendanceWarning = false;
    return;
  }

  this.showEarlyAttendanceWarning = true;

  if (this.earlyAttendanceTimer) {
    clearTimeout(this.earlyAttendanceTimer);
  }

  this.earlyAttendanceTimer = setTimeout(() => {
    this.showEarlyAttendanceWarning = false;
  }, 3000);



  if (this.earlyAttendanceTimer) {
    clearTimeout(this.earlyAttendanceTimer);
  }

  this.earlyAttendanceTimer = setTimeout(() => {
    this.showEarlyAttendanceWarning = false;
  }, 3000);
}

  /* ===================== LESSON DETAILS ===================== */
async loadChildDetails() {
  const childUuid = this.child?.child_uuid;
  if (!childUuid) return;

  // 1) הילד (לפי child_uuid, לא id)
  const { data: childData, error } = await this.dbc
    .from('children')
    .select('child_uuid, first_name, last_name, birth_date, parent_uid, medical_notes, behavior_notes')    .eq('child_uuid', childUuid)
    .maybeSingle();

  if (error || !childData) {
    console.error('[NOTE] failed loading child', error);
    return;
  }

  // 2) הורה (אם יש parent_uid)
  let parentName: string | null = null;
  let parentPhone: string | null = null;
  let parentEmail: string | null = null;

  if (childData.parent_uid) {
    const { data: parent, error: pErr } = await this.dbc
      .from('parents')
      .select('uid, first_name, last_name, email, phone')
      .eq('uid', childData.parent_uid)
      .maybeSingle();

    if (!pErr && parent) {
      parentName = `${parent.first_name ?? ''} ${parent.last_name ?? ''}`.trim() || null;
      parentPhone = parent.phone ?? null;
      parentEmail = parent.email ?? null;
    }
  }

  this.childDetails = {
    child_uuid: childUuid,
    first_name: childData.first_name ?? null,
    last_name: childData.last_name ?? null,
    birth_date: childData.birth_date ?? null,
    parent_name: parentName,
    parent_phone: parentPhone,
    parent_email: parentEmail,
    medical_notes: childData.medical_notes ?? null,
    behavior_notes: childData.behavior_notes ?? null,
  };
}
async loadAttendance() {
  const lessonId = this.occurrence?.lesson_id;
  const occurDate = this.getOccurDateForDb();
  const childId = this.child?.child_uuid;

  if (!lessonId || !occurDate || !childId) return;

  const { data } = await this.dbc
    .from('lesson_attendance')
    .select('attendance_status')
    .eq('lesson_id', lessonId)
    .eq('occur_date', occurDate)
    .eq('child_id', childId)
    .maybeSingle();

  const raw = (data?.attendance_status ?? '').toString().trim();

  const mapped: AttendanceStatus =
    raw === 'הגיע' || raw === 'present'
      ? 'present'
      : raw === 'לא הגיע' || raw === 'absent'
      ? 'absent'
      : null;

  this._attendanceStatus = mapped;

  // ✅ זה לא סימון חדש → אין חובת הערה
this.presentMarkedNow = false;

  this.recalcPresenceFlags();
}

private intakeLessonKey: string | null = null;

get isIntakeLesson(): boolean {
  const lessonId = this.occurrence?.lesson_id;
  const occurDate = this.getOccurDateForDb();
  return !!lessonId && !!occurDate &&
    this.intakeLessonKey === `${lessonId}_${occurDate}`;
}

private async loadLessonIntakeType(lessonId: string, occurDate: string): Promise<void> {
  const { data, error } = await this.dbc
    .from('lesson_occurrence_metadata')
    .select('intake_type')
    .eq('lesson_id', lessonId)
    .eq('occur_date', occurDate)
    .maybeSingle();

  if (this.occurrence?.lesson_id !== lessonId || this.getOccurDateForDb() !== occurDate) {
    return;
  }

  if (error) {
    console.error('[NOTE] load lesson intake type error', error);
    return;
  }

  if (data?.intake_type === 'INTAKE' || data?.intake_type === 'INTAKE_ZERO') {
    this.intakeLessonKey = `${lessonId}_${occurDate}`;
  }
}

async loadLessonDetails() {
  const lessonId = this.occurrence?.lesson_id;
  const occurDate = this.getOccurDateForDb();
  this.intakeLessonKey = null;
  this.flagsSaved = false;
  this.flagsError = '';
  this.flagsUnavailable = true;
  if (!lessonId || !occurDate) return;

  await this.loadLessonIntakeType(lessonId, occurDate);

  /** 1️⃣ נתוני שיעור */
  const { data: lesson, error: lessonError } = await this.dbc
    .from('lessons')
    .select('id, start_time, end_time, lesson_type, status, appointment_kind, repeat_weeks, is_open_ended')
    .eq('id', lessonId)
    .maybeSingle();

  if (lessonError || !lesson) {
    console.error('[loadLessonDetails] lesson error', lessonError);
    return;
  }
  /*
 * זמן האוקורנס בפועל קודם לזמן הבסיסי של הסדרה.
 */
const actualStartTime =
  this.occurrence?.new_start_time ??
  this.occurrence?.start_time ??
  this.extractOccurrenceTime(
    this.occurrence?.new_start_datetime
  ) ??
  this.extractOccurrenceTime(
    this.occurrence?.start_datetime
  ) ??
  lesson.start_time;

const actualEndTime =
  this.occurrence?.new_end_time ??
  this.occurrence?.end_time ??
  this.extractOccurrenceTime(
    this.occurrence?.new_end_datetime
  ) ??
  this.extractOccurrenceTime(
    this.occurrence?.end_datetime
  ) ??
  lesson.end_time;

  const isCancelled = this.occurrence?.isCancelled === true ||
    ['בוטל', 'מבוטל'].includes(this.occurrence?.status ?? lesson.status);

  // A moved session may have its cancellation on the original series date.
  // Never choose arbitrarily if both dates have a record.
  const originalDate = this.extractDate(this.occurrence?.original_occur_date);
  const dates = originalDate && originalDate !== occurDate ? [originalDate, occurDate] : [occurDate];
  const { data: exception, error: excError } = await this.dbc
    .from('lesson_occurrence_exceptions')
    .select(CANCELLATION_COLUMNS)
    .eq('lesson_id', lessonId)
    .in('occur_date', dates)
    .maybeSingle();

  let seriesPosition: number | null = null;

const isSeries =
  lesson.appointment_kind === 'therapy_series' ||
  lesson.is_open_ended === true ||
  Number(lesson.repeat_weeks ?? 1) > 1;

if (isSeries) {
  const { count, error: countError } = await this.dbc
    .from('lessons_occurrences')
    .select('lesson_id', { count: 'exact', head: true })
    .eq('lesson_id', lessonId)
    .lte('occur_date', occurDate)
    .not('status', 'eq', 'בוטל');

  if (!countError) {
    seriesPosition = count ?? null;
  }
}

if (this.occurrence?.lesson_id !== lessonId || this.getOccurDateForDb() !== occurDate) return;
if (isCancelled) {
  this.flagsUnavailable = !!excError || (!!exception && exception.status !== 'בוטל');
  if (this.flagsUnavailable) {
    this.flagsError = 'לא ניתן לזהות את רשומת הביטול בוודאות. יש לרענן את הלוח.';
  }
  this.lessonDetails = {
    lesson_id: lesson.id,
    start_time: actualStartTime,
    end_time: actualEndTime,
    lesson_type: lesson.lesson_type,
    status: this.occurrence?.status ?? lesson.status,
    isCancelled: true,
    horse_id: null,
    horse_name: null,
    arena_id: null,
    arena_name: null,
    cancellation: exception,
    is_makeup_allowed: exception?.is_makeup_allowed ?? this.occurrence?.is_makeup_allowed ?? false,
    is_billable: exception?.is_billable ?? this.occurrence?.is_billable ?? true,
    appointment_kind: lesson.appointment_kind,
repeat_weeks: lesson.repeat_weeks,
is_open_ended: lesson.is_open_ended,
series_position: seriesPosition,
series_total: lesson.is_open_ended ? null : lesson.repeat_weeks,
  };
  return;
}

  /** 2️⃣ סוס + מגרש */
  const { data: resources } = await this.dbc
    .from('lesson_resources')
    .select('horse_id, arena_id')
    .eq('lesson_id', lessonId)
    .eq('occur_date', occurDate)
    .maybeSingle();

  let horseName: string | null = null;
  let arenaName: string | null = null;

  if (resources?.horse_id) {
    horseName =
      this.horses.find(h => h.id === resources.horse_id)?.name ?? null;
  }

  if (resources?.arena_id) {
    arenaName =
      this.arenas.find(a => a.id === resources.arena_id)?.name ?? null;
  }

  this.lessonDetails = {
  lesson_id: lesson.id,
  start_time: actualStartTime,
  end_time: actualEndTime,
  lesson_type: lesson.lesson_type,
  status: this.occurrence?.status ?? lesson.status,
  isCancelled: this.occurrence?.isCancelled === true,
  horse_id: resources?.horse_id ?? null,
  horse_name: horseName,
  arena_id: resources?.arena_id ?? null,
  arena_name: arenaName,
  is_makeup_allowed: exception?.is_makeup_allowed ?? false,
  is_billable: exception?.is_billable ?? true,
  appointment_kind: lesson.appointment_kind,
  repeat_weeks: lesson.repeat_weeks,
  is_open_ended: lesson.is_open_ended,
  series_position: seriesPosition,
  series_total: lesson.is_open_ended ? null : lesson.repeat_weeks,
};
}

private extractOccurrenceTime(
  value: string | Date | null | undefined
): string | null {
  if (!value) return null;

  /*
   * timestamp ללא timezone:
   * 2026-07-20T11:45:00
   */
  if (typeof value === 'string') {
    const match = value.match(/[T ](\d{2}):(\d{2})/);

    if (match) {
      return `${match[1]}:${match[2]}`;
    }
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return [
    String(parsed.getHours()).padStart(2, '0'),
    String(parsed.getMinutes()).padStart(2, '0'),
  ].join(':');
}

async changeCancellationFlag(field: keyof CancellationFlags, event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const value = input.checked;
  const details = this.lessonDetails;
  // Keep the checkbox and label at their last confirmed values until the write returns.
  input.checked = !!details[field];
  const permitted = field === 'is_makeup_allowed' ? this.canEditMakeupAllowed : this.canEditBillingFlag;
  const lessonId = this.occurrence?.lesson_id;
  const date = this.getOccurDateForDb();
  const childId = this.child?.child_uuid;
  if (!permitted || this.savingFlags || this.flagsUnavailable || !details.isCancelled ||
      !date || !childId || !lessonId || details.lesson_id !== lessonId || value === details[field]) return;

  this.savingFlags = true;
  this.flagsError = '';
  this.flagsSaved = false;

  try {
    // Farm closures take precedence over individual overrides in lessons_occurrences.
    const off = await this.dbc.from('farm_days_off')
      .select('day_type,start_time,end_time').eq('is_active', true)
      .lte('start_date', date).gte('end_date', date);
    if (off.error) throw off.error;
    if (details !== this.lessonDetails) return;
    if (off.data?.some((day: { day_type: string; start_time: string; end_time: string }) =>
      day.day_type === 'FULL_DAY' || (['HALF_DAY', 'HOURS'].includes(day.day_type) &&
        details.start_time && details.end_time &&
        details.start_time < day.end_time && details.end_time > day.start_time))) {
      this.flagsError = 'השיעור חל בחופשת חווה. הזכאות והחיוב נקבעים לפי הגדרות החופשה.';
      this.flagsUnavailable = true;
      return;
    }

    const previous = details.cancellation;
    const table = this.dbc.from('lesson_occurrence_exceptions');
    let write;
    if (previous) {
      // Do not overwrite the other flag, the cancellation reason or its author.
      const update = table.update({ [field]: value })
        .eq('id', previous.id).eq('lesson_id', lessonId)
        .eq('occur_date', previous.occur_date).eq('status', 'בוטל');
      write = previous[field] == null ? update.is(field, null) : update.eq(field, previous[field]);
    } else {
      // A cancelled base lesson can have no per-date exception yet. Recheck it
      // before inserting so a stale card cannot cancel a restored lesson.
      const current = await this.dbc.from('lessons_occurrences')
        .select('status,original_occur_date,is_makeup_allowed,is_billable')
        .eq('lesson_id', lessonId).eq('child_id', childId).eq('occur_date', date).maybeSingle();
      if (current.error) throw current.error;
      if (details !== this.lessonDetails) return;
      if (current.data?.status !== 'בוטל') {
        this.flagsError = 'לא נמצא ביטול פעיל לשיעור. יש לרענן את הלוח.';
        return;
      }
      write = table.insert({
        lesson_id: lessonId,
        occur_date: this.extractDate(current.data.original_occur_date) ?? date,
        status: 'בוטל',
        is_makeup_allowed: current.data.is_makeup_allowed ?? details.is_makeup_allowed,
        is_billable: current.data.is_billable ?? details.is_billable,
        [field]: value,
      });
    }

    const { data, error } = await write.select(CANCELLATION_COLUMNS).maybeSingle();
    if (error) throw error;
    if (details !== this.lessonDetails) return;
    if (!data || data[field] !== value || data.status !== 'בוטל') {
      this.flagsError = 'השינוי לא אושר. יש לפתוח מחדש את הכרטיס ולבדוק את מצב הביטול.';
      return;
    }

    const flags: CancellationFlags = {
      is_makeup_allowed: data.is_makeup_allowed ?? false,
      is_billable: data.is_billable ?? true,
    };
    Object.assign(details, flags, { cancellation: data });
    this.flagsSaved = true;
    this.cancellationChange.emit(flags);
  } catch (error: unknown) {
    if (details !== this.lessonDetails) return;
    const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
    this.flagsError = code === '42501' ? 'אין הרשאה לשנות את פרטי הביטול.'
      : code === '23505' ? 'פרטי הביטול השתנו. יש לפתוח מחדש את הכרטיס.'
      : 'שמירת השינוי לא אושרה. אפשר לנסות שוב.';
  } finally {
    this.savingFlags = false;
  }
}

  /* ===================== HORSES / ARENAS ===================== */

  async loadHorses() {
    const { data } = await this.dbc.from('horses').select('id,name,is_active');
    this.horses =
      data?.map((h: any) => ({
        id: String(h.id),
        name: String(h.name),
        isActive: !!h.is_active,
      })) ?? [];
  }

  async loadArenas() {
    const { data } = await this.dbc.from('arenas').select('id,name,is_active');
    this.arenas =
      data?.map((a: any) => ({
        id: String(a.id),
        name: String(a.name),
        isActive: !!a.is_active,
      })) ?? [];
  }

  async onHorseChange(newHorseId: string | null) {
    if (!this.canEditLessonResources || !this.lessonDetails) return;

    const occurDate = this.getOccurDateForDb();
    if (!occurDate) return;

    await this.dbc.from('lesson_resources').upsert(
      {
        lesson_id: this.lessonDetails.lesson_id,
        occur_date: occurDate,
        horse_id: newHorseId,
        arena_id: this.lessonDetails.arena_id ?? null,
      },
      { onConflict: 'lesson_id,occur_date' }
    );

    const horse = this.horses.find(h => h.id === newHorseId);
    this.lessonDetails.horse_id = newHorseId;
    this.lessonDetails.horse_name = horse?.name ?? null;
  }

  async onArenaChange(newArenaId: string | null) {
    if (!this.canEditLessonResources || !this.lessonDetails) return;

    const occurDate = this.getOccurDateForDb();
    if (!occurDate) return;

    await this.dbc.from('lesson_resources').upsert(
      {
        lesson_id: this.lessonDetails.lesson_id,
        occur_date: occurDate,
        horse_id: this.lessonDetails.horse_id ?? null,
        arena_id: newArenaId,
      },
      { onConflict: 'lesson_id,occur_date' }
    );

    const arena = this.arenas.find(a => a.id === newArenaId);
    this.lessonDetails.arena_id = newArenaId;
    this.lessonDetails.arena_name = arena?.name ?? null;
  }



  /* ===================== ATTENDANCE ===================== */
private async saveAttendance(status: AttendanceStatus | null) {
  const lessonId = this.occurrence?.lesson_id;
  const occurDate = this.getOccurDateForDb();
  const childId = this.child?.child_uuid;



  if (!lessonId || !occurDate || !childId) {
    console.error('[ATTENDANCE] missing PK', {
      lessonId,
      occurDate,
      childId,
    });
    return;
  }

  const user = await getCurrentUserDetails('uid, role');

  /** ניקוי נוכחות */
  if (!status) {

    const { error } = await this.dbc
      .from('lesson_attendance')
      .delete()
      .eq('lesson_id', lessonId)
      .eq('occur_date', occurDate)
      .eq('child_id', childId);

    if (error) {
      console.error('[ATTENDANCE] delete error', error);
    }

    this.attendanceChange.emit(status);
    return;
  }

  /** שמירה */
  const payload = {
    lesson_id: lessonId,
    child_id: childId,
    occur_date: occurDate,

attendance_status: status,



    // ❗❗❗ כאן היה הבאג
    marked_by_uid: null,              // UUID בלבד → NULL
    marked_by_id: user?.uid ?? null,  // Firebase UID → TEXT

    marked_by_role: user?.role ?? null,
    marked_at: new Date().toISOString(),
    note: null,
  };


  const { error } = await this.dbc
    .from('lesson_attendance')
    .upsert(payload, {
      onConflict: 'lesson_id,child_id,occur_date',
    });

  if (error) {
    console.error('[ATTENDANCE] upsert error', error);
  } else {
  }
}



async setAttendance(status: AttendanceStatus) {
  if (!this.canEditNotes) return;
  if (!this.canMarkAttendanceNow()) return;

  const prev = this._attendanceStatus;

  this.attendanceStatus = status;
  this.attendanceChange.emit(status);

  // ✅ רק מעבר ל־present עכשיו
  if (status === 'present' && prev !== 'present') {
    this.presentMarkedNow = true;
  }

  // ❌ לא הגיע – אין חובת הערה
  if (status !== 'present') {
    this.presentMarkedNow = false;
  }

  await this.saveAttendance(status);
  this.recalcPresenceFlags();
}

getMoveOfficeNote(): string {
  const occurrence = this.occurrence;

  const isMoved =
    occurrence?.is_single_occurrence_move === true ||
    occurrence?.is_single_occurrence_move === 'true' ||
    occurrence?.occurrence_change_type === 'MOVE';

  if (!isMoved) {
    return '';
  }

  const oldInstructor =
    String(
      occurrence?.original_instructor_name || ''
    ).trim() || 'מדריך לא ידוע';

  const newInstructor =
    String(
      occurrence?.new_instructor_name ||
      occurrence?.instructor_name ||
      ''
    ).trim() || 'מדריך לא ידוע';

  const oldDate = this.formatOccurrenceDate(
    occurrence?.original_occur_date ||
    occurrence?.original_start_datetime
  );

  /*
   * occur_date הוא כבר המועד החדש בפועל בלוח.
   * עדיף אותו על המרה מחדש של timestamptz.
   */
  const newDate = this.formatOccurrenceDate(
    occurrence?.occur_date ||
    occurrence?.new_start_datetime
  );

  const oldStart = this.getTimeString(
    occurrence?.original_start_time
  );

  const oldEnd = this.getTimeString(
    occurrence?.original_end_time
  );

  const newStart = this.getTimeString(
    occurrence?.new_start_time ||
    occurrence?.start_time
  );

  const newEnd = this.getTimeString(
    occurrence?.new_end_time ||
    occurrence?.end_time
  );

  const oldTime = oldStart
    ? `${oldStart}${oldEnd ? `–${oldEnd}` : ''}`
    : '';

  const newTime = newStart
    ? `${newStart}${newEnd ? `–${newEnd}` : ''}`
    : '';

  return [
    `הועבר מ־${oldInstructor}`,
    oldDate ? `ביום ${oldDate}` : '',
    oldTime ? `בשעה ${oldTime}` : '',

    `אל ${newInstructor}`,
    newDate ? `ביום ${newDate}` : '',
    newTime ? `בשעה ${newTime}` : '',
  ]
    .filter(Boolean)
    .join(' ');

}

private formatOccurrenceDate(value: any): string {
  const raw = String(value || '').slice(0, 10);
  const [year, month, day] = raw.split('-');

  if (!year || !month || !day) {
    return raw;
  }

  return `${day}/${month}/${year}`;
}

  /* ===================== NOTES ===================== */
async addOfficeNote() {
  if (!this.canEditOfficeNotes) return;

  const content = this.newOfficeNote.trim();
  if (!content) return;

  const childId = this.child?.child_uuid;
  if (!childId) return;

  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  const u = await getCurrentUserDetails('uid,first_name,last_name');

const lessonId = this.occurrence?.lesson_id;
const occurDate = this.getOccurDateForDb();

if (!lessonId || !occurDate || !childId) return;

const { data } = await this.dbc
  .from('lesson_notes_simple')
  .insert({
    lesson_id: lessonId,
    child_id: childId,
    occur_date: occurDate,
    note: content,
    category: 'office',
  })
  .select()
  .single();

this.notesOffice.unshift({
  id: data.id,
  display_text: data.note,
  created_at: data.created_at,
  instructor_uid: null,
  instructor_name: null,
  category: 'office',
});

  this.newOfficeNote = '';
}

 async loadNotes() {
  const childId = this.child?.child_uuid;
  if (!childId) return;

  const { data, error } = await this.dbc
    .from('lesson_notes_simple')
    .select('id, note, created_at, category, occur_date, lesson_id')
    .eq('child_id', childId)
    .order('occur_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[loadNotes] error', error);
    return;
  }

  this.notesGeneral = [];
  this.notesMedical = [];
  this.notesBehavioral = [];
  this.notesOffice = [];
  if (this.childDetails?.medical_notes?.trim()) {
  this.notesMedical.push({
    id: `child-medical-${childId}`,
    display_text: this.childDetails.medical_notes.trim(),
    created_at: '',
    instructor_uid: null,
    instructor_name: null,
    category: 'medical',
  });
}

if (this.childDetails?.behavior_notes?.trim()) {
  this.notesBehavioral.push({
    id: `child-behavior-${childId}`,
    display_text: this.childDetails.behavior_notes.trim(),
    created_at: '',
    instructor_uid: null,
    instructor_name: null,
    category: 'behavioral',
  });
}

  (data ?? []).forEach((n: any) => {
    const cat: Category = (n.category ?? 'general') as Category;

    const vm: NoteVM = {
      id: n.id,
      display_text: n.note,
      created_at: n.created_at,
      occur_date: n.occur_date ?? null,
      instructor_uid: null,
      instructor_name: null,
      category: cat,
    };

    switch (cat) {
      case 'office':
        this.notesOffice.push(vm);
        break;
      case 'medical':
        this.notesMedical.push(vm);
        break;
      case 'behavioral':
        this.notesBehavioral.push(vm);
        break;
      default:
        this.notesGeneral.push(vm);
    }
  });
}

  async loadReadyNotes() {
    const { data } = await this.dbc.from('list_notes').select('id,note');
    this.readyNotes =
      (data ?? []).map((n: any) => ({
        id: String(n.id),
        content: String(n.note ?? ''),
      })) ?? [];
  }

  addReadyNote(content: string) {
    if (!this.canEditNotes) return;

    const noteToAdd = content.trim();
    if (!noteToAdd) return;

    const currentText = this.newNote.trimEnd();
    this.newNote = currentText
      ? `${currentText}\n${noteToAdd}`
      : noteToAdd;
  }

  async addNote() {

  if (!this.canEditNotes) return;

  const content = this.newNote.trim();
  if (!content) return;

  const childId = this.child?.child_uuid;
  if (!childId) return;

  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  const u = await getCurrentUserDetails('uid,first_name,last_name');

const { error } = await this.dbc
  .from('lesson_notes_simple')
  .insert([{
    id,
    lesson_id: this.occurrence.lesson_id,
    child_id: childId,
    occur_date: this.getOccurDateForDb(),
    note: content,
     category: 'general',
  }]);

if (error) {
  console.error('SAVE NOTE ERROR', error);
  return;
}



  this.notesGeneral.unshift({
    id,
    display_text: content,
    created_at: now,
    instructor_uid: u?.uid ?? null,
    instructor_name: `${u?.first_name ?? ''} ${u?.last_name ?? ''}`.trim(),
    category: 'general',
  });

  this.newNote = '';

  // ✅ הערה נוספה → אפשר לסגור
  this.presentMarkedNow = false;
  this.resetCloseWarnings();
  this.noteAddedThisSession = true;
this.recalcPresenceFlags();

}


  startEdit(note: NoteVM) {
    if (!this.canEditNotes) return;
    note.isEditing = true;
  }

  async saveEdit(note: NoteVM) {
    if (!this.canEditNotes) return;
    this.dbc.from('lesson_notes_simple')
.update({ content: note.display_text }).eq('id', note.id);
    note.isEditing = false;
  }

  async deleteNote(id: string) {
    if (!this.canEditNotes) return;

    this.dbc.from('lesson_notes_simple')
.delete().eq('id', id);

    this.notesGeneral = this.notesGeneral.filter(n => n.id !== id);
    this.notesMedical = this.notesMedical.filter(n => n.id !== id);
    this.notesBehavioral = this.notesBehavioral.filter(n => n.id !== id);
  }

  /* ===================== TRACK BY ===================== */

  trackByReady(_: number, item: ReadyNote) {
    return item.id;
  }
  trackByNote(_: number, item: NoteVM) {
    return item.id;
  }
  trackByHorse(_: number, item: HorseOption) {
    return item.id;
  }
  trackByArena(_: number, item: ArenaOption) {
    return item.id;
  }

  /* ===================== CLOSE / WARNINGS ===================== */


private canCloseNow(): boolean {
  // ✅ מזכירה / מנהל / אדמין / הורה – תמיד יכולים לסגור
  // רק מדריך חייב נוכחות/הערה
  if (!this.isInstructor()) {
    this.resetCloseWarnings();
    return true;
  }

  if (!this.enforceNoteForPresence) {
    this.resetCloseWarnings();
    return true;
  }

  if (!this.canMarkAttendanceNow()) {
    this.resetCloseWarnings();
    return true;
  }

  if (!this.attendanceStatus) {
    this.mustChooseAttendance = true;
    this.mustFillNoteForPresent = false;
    return false;
  }

  if (
    this.attendanceStatus === 'present' &&
    this.presentMarkedNow &&
    !this.noteAddedThisSession
  ) {
    this.mustChooseAttendance = false;
    this.mustFillNoteForPresent = true;
    return false;
  }

  this.resetCloseWarnings();
  return true;
}

  private resetCloseWarnings() {
    this.mustChooseAttendance = false;
    this.mustFillNoteForPresent = false;
  }

  onBackdropClick(event: MouseEvent) {
  if (event.target !== event.currentTarget) return;
  this.tryClose();
}

tryClose() {

  if (this.savingFlags || !this.canCloseNow()) {
    return;
  }

  this.close.emit();
}

async loadIntakeDocument(): Promise<void> {
  const childId = this.child?.child_uuid;

  this.intakeUrl = null;
  this.intakeSafeUrl = null;
  this.intakeIsImage = false;
  this.intakeError = '';
  this.showIntakeModal = false;

  if (!childId) return;

  this.intakeLoading = true;

  try {
    const { data, error } = await this.dbc
      .from('child_documents')
      .select('file_url, mime_type, created_at')
      .eq('child_id', childId)
      .eq('document_type', 'INTAKE')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    // התעלמות מתוצאה אם בינתיים נבחר ילד אחר
    if (this.child?.child_uuid !== childId) return;

    if (!data) return;

    const rawUrl = String(data.file_url ?? '').trim();
    if (!rawUrl) {
      throw new Error('למסמך האינטק אין כתובת קובץ.');
    }

    const url = new URL(rawUrl);

    if (url.protocol !== 'https:') {
      throw new Error('כתובת מסמך האינטק אינה תקינה.');
    }

    this.intakeIsImage =
      String(data.mime_type ?? '').toLowerCase().startsWith('image/') ||
      /\.(png|jpe?g|webp|gif)$/i.test(url.pathname);

    this.intakeUrl = url.href;
    this.intakeSafeUrl =
      this.sanitizer.bypassSecurityTrustResourceUrl(url.href);
  } catch (error: any) {
    if (this.child?.child_uuid !== childId) return;

    console.error('[NOTE] load intake document error', error);
    this.intakeError =
      error?.message ?? 'טעינת מסמך האינטק נכשלה.';
  } finally {
    if (this.child?.child_uuid === childId) {
      this.intakeLoading = false;
    }
  }
}

goToChildCard() {
  const childId = this.child?.child_uuid;
  if (!childId) return;

  this.close.emit();

  this.router.navigate(['/secretary/children'], {
    queryParams: { childId }
  });
}

openIntake() {
  if (!this.intakeUrl) return;
  this.showIntakeModal = true;
}

closeIntakeModal() {
  this.showIntakeModal = false;
}

}
