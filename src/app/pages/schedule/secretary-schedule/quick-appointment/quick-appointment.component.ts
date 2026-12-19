import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { dbTenant, supabase } from '../../../../services/supabaseClient.service';
import { childMakeups, MakeupCandidate, MakeupChoice, MakeupRosterComponent } from './makeup-roster';
import { UiDialogService } from '../../../../services/ui-dialog.service';
import type {
  WeeklyMatchingCandidate
} from '../../../../services/matching.service';


type BookingMode = 'series' | 'single' | 'makeup' | 'occupancy' | 'special';
type SeriesMode = 'fixed' | 'open';

type ChildRow = {
  child_uuid: string;
  first_name: string | null;
  last_name: string | null;
  birth_date?: string | null;
  gender?: string | null;
  scheduled_deletion_at?: string | null;
  status?: string | null;
  funding_source_id?: string | null;
};

type InstructorRow = {
  id_number: string;
  uid: string | null;
  first_name: string | null;
  last_name: string | null;
  gender?: string | null;
  about?: string | null;
  certificate?: string | null;
  min_age_years_male?: number | null;
  max_age_years_male?: number | null;
  min_age_years_female?: number | null;
  max_age_years_female?: number | null;
  taught_child_genders?: string[] | null;
};

type PaymentPlan = {
  id: string;
  name: string;
  lesson_price: number | null;
  subsidy_amount: number | null;
  customer_amount: number | null;
  require_docs_at_booking: boolean;
  required_docs: string[] | null;
  funding_source_id: string | null;
  funding_sources?: {
    id: string;
    name: string;
    is_system: boolean;
  } | null;
};

type ExistingParticipant = {
  child_uuid: string;
  first_name: string | null;
  last_name: string | null;
  gender?: string | null;
  birth_date?: string | null;
  medical_notes?: string | null;
  behavior_notes?: string | null;
  together_from?: string | null;
  together_to?: string | null;
  overlap_count?: number | null;
};
type QuickSlotInfo = {
  ok: boolean;
  reason: string | null;

  riding_type_id: string | null;
  riding_type_name: string | null;
  lesson_type_mode: string | null;

  min_participants: number | null;
  max_participants: number;

  current_participants: number;
  remaining_capacity: number;

  availability_start_time?: string | null;
  availability_end_time?: string | null;

  calculated_start_time?: string | null;
  calculated_end_time?: string | null;

  farm_days_off?: any[];
  instructor_unavailability?: any[];

  existing_participants: ExistingParticipant[];

  warnings?: {
    type: string;
    message: string;

    items?: any[];

    current_participants?: number;
    max_participants?: number;
    min_participants?: number;

    riding_type_name?: string;

    availability_start_time?: string;
    availability_end_time?: string;

    requested_start_time?: string;
    requested_end_time?: string;
  }[];
};
type RidingTypeRow = {
  id: string;
  name: string;
  code?: string | null;
  is_active: boolean;
  min_participants?: number | null;
  max_participants?: number | null;
  spacial_duration?: number | null;

};

type OccupancyCandidate = {
  lesson_occ_exception_id: string;
  lesson_id: string;
  occur_date: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  instructor_id: string | null;
  instructor_name?: string | null;
  status: string;
};

type CreateSeriesWithValidationResult = {
  ok: boolean;
  deny_reason: string | null;
  lesson_id: string | null;
  approval_id: string | null;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  skipped_farm_days_off: string[] | null;
  skipped_instructor_unavailability?: string[] | null;
};

@Component({
  selector: 'app-quick-appointment',
  standalone: true,
  imports: [CommonModule, FormsModule, MatSnackBarModule, MakeupRosterComponent],
  templateUrl: './quick-appointment.component.html',
  styleUrls: ['./quick-appointment.component.scss'],
})
export class QuickAppointmentComponent implements OnInit, OnDestroy {
  @Input({ required: true }) date = '';
  @Input({ required: true }) startTime = '';
  @Input({ required: true }) endTime = '';
  @Input({ required: true }) instructorId = '';
  @Input() instructorName = '';
  @Input() startWithMakeups = false;
  @Input() matchingPrefill: {
    requestId: string;
    childId: string;
    ridingTypeId: string;
    ridingTypeName: string;
    slotKind: 'existing_group' | 'new_slot';
    offerId?: string;
    confirmedEarlierRequestIds?: string[];
    replaceOfferStartDate?: (
      newDate: string
    ) => Promise<void>;
    originalStartDate?: string;
    existingSeriesEndDate?: string | null;
    minStartDate?: string | null;
    requiresStartDateChange?: boolean;
    confirmPriorityForDate?: (
      newDate: string
    ) => Promise<boolean>;
    validateOfferStartDate?: (
      newDate: string
    ) => Promise<{
      ok: boolean;
      message: string | null;
      confirmedEarlierRequestIds: string[];
      candidate?: WeeklyMatchingCandidate;
    }>;
  } | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  private snack = inject(MatSnackBar);

  referralFile: File | null = null;
  referralUrl: string | null = null;
  referralUploadError: string | null = null;
  farmLessonDurationMinutes: number | null = null;
  loading = false;
  saveCompleted = false;
  loadingSlotInfo = true;
  slotInfoError: string | null = null;
  matchingStartDate = '';
  earliestMatchingStartDate = '';
  matchingStartDateValidated = false;
  replacingOffer = false;
  confirmingOffer = false;

  matchingReady = false;

  private readonly offerUi = inject(UiDialogService);

  plannedSkips: {
    date: string;
    reason: string;
  }[] = [];


  private setPlannedSkips(
    candidate: WeeklyMatchingCandidate
  ): void {

        const reasons: Record<string, string> = {
      warning_temporary_capacity:
        'מגבלת קיבולת נקודתית',

      warning_child_temporary_conflict:
        'התנגשות עם שיעור אחר של הילד/ה',

      warning_temporary_lesson:
        'התנגשות עם שיעור חד־פעמי',

      skipped_farm_day_off:
        'יום חופשה בחווה',

      skipped_instructor_unavailable:
        'אי־זמינות המדריך/ה'
    };

    const dates = new Map<string, Set<string>>();

    for (const warning of candidate.warnings ?? []) {

      const reason = reasons[warning.reason];

      if (
        !reason ||
        !warning.date ||
        warning.date < candidate.series_start_date ||
        warning.date > candidate.forecast_end_date
      ) {
        continue;
      }

      const labels =
        dates.get(warning.date) ?? new Set<string>();

      labels.add(reason);

      dates.set(warning.date, labels);
    }

    this.plannedSkips = [...dates.keys()]
      .sort()
      .map(date => ({
        date,
        reason: [...dates.get(date)!].join(' · ')
      }));
  }


  private async loadMatchingPreview(): Promise<void> {

    const prefill = this.matchingPrefill;

    if (!prefill) {
      return;
    }

    const { data, error } = await dbTenant().rpc(
      'matching_weekly_series_candidates',
      {
        p_from_date: this.date,
        p_initial_search_days: 1,
        p_request_id: prefill.requestId
      }
    );

    if (error) {
      throw error;
    }

    const candidate = (
      data as WeeklyMatchingCandidate[] | null
    )?.find(candidate =>

      candidate.request_source === 'internal' &&

      candidate.request_id === prefill.requestId &&

      candidate.series_start_date === this.date &&

      candidate.instructor_id === this.instructorId &&

      candidate.start_time === this.startTime &&

      candidate.end_time === this.endTime &&

      candidate.riding_type_id === prefill.ridingTypeId &&

      candidate.initial_slot_kind === prefill.slotKind &&

      candidate.is_viable_candidate
    );

    if (!candidate) {
      throw new Error('Missing matching candidate');
    }

    this.setPlannedSkips(candidate);
  }

  validatingMatchingStartDate = false;
  matchingStartDateError: string | null = null;

  children: ChildRow[] = [];
  instructors: InstructorRow[] = [];
  paymentPlans: PaymentPlan[] = [];
  slotInfo: QuickSlotInfo | null = null;

  activeRidingTypes: RidingTypeRow[] = [];
  inactiveRidingTypes: RidingTypeRow[] = [];

  bookingMode: BookingMode = 'single';
  singleIntakeType: 'REGULAR' | 'INTAKE' = 'REGULAR';
  pendingIntake: { lessonId: string; occurDate: string } | null = null;
  seriesMode: SeriesMode = 'fixed';
  repeatWeeks: number | null = 8;

  selectedChildId: string | null = null;
  selectedPaymentPlanId: string | null = null;
  selectedSpecialRidingTypeId: string | null = null;

  makeupCandidates: MakeupCandidate[] = [];
  selectedMakeupCandidate: MakeupCandidate | null = null;
  loadingMakeup = false;
  makeupError: string | null = null;
  pickedFromRoster = false;
  childrenError = false;
  private makeupRequest = 0;
  private destroyed = false;

  occupancyCandidates: OccupancyCandidate[] = [];
  selectedOccupancyCandidate: OccupancyCandidate | null = null;
  loadingOccupancy = false;
  occupancyError: string | null = null;

  get selectedChild(): ChildRow | undefined {
    return this.children.find(c => c.child_uuid === this.selectedChildId);
  }

  get selectedInstructor(): InstructorRow | undefined {
    return this.instructors.find(i => String(i.id_number) === String(this.instructorId));
  }

  get selectedPaymentPlan(): PaymentPlan | null {
    return this.paymentPlans.find(p => p.id === this.selectedPaymentPlanId) ?? null;
  }

  get selectedSpecialRidingType(): RidingTypeRow | undefined {
    return this.inactiveRidingTypes.find(r => r.id === this.selectedSpecialRidingTypeId);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.makeupRequest++;
  }

  async onMatchingStartDateChange(
    newDate: string,
    continueToBooking = false
  ): Promise<void> {

    if (
      !this.matchingPrefill?.requiresStartDateChange
      || this.validatingMatchingStartDate
      || this.loadingSlotInfo
      || this.loading
      || this.replacingOffer
    ) {
      return;
    }

    this.plannedSkips = [];

    this.matchingStartDate = newDate;
    this.matchingStartDateValidated = false;
    this.matchingStartDateError = null;

    const originalDate =
      this.matchingPrefill.originalStartDate
      ?? this.date;

    // בדיקת תאריך מינימלי
    if (
      !newDate ||
      newDate < this.earliestMatchingStartDate
    ) {
      this.matchingStartDateError =
        'יש לבחור תאריך לאחר סיום הסדרה הקיימת.';
      return;
    }

    // בדיקת יום השבוע
    const originalWeekday = new Date(
      `${originalDate}T00:00:00Z`
    ).getUTCDay();

    const selectedWeekday = new Date(
      `${newDate}T00:00:00Z`
    ).getUTCDay();

    if (originalWeekday !== selectedWeekday) {
      const weekdays = [
        'ראשון',
        'שני',
        'שלישי',
        'רביעי',
        'חמישי',
        'שישי',
        'שבת'
      ];

      this.matchingStartDateError =
        `יש לבחור תאריך שחל ביום ${weekdays[originalWeekday]}.`;

      return;
    }

    // בכל המסלולים ממתינים לבחירת הפעולה
    // לפני הפעלת בדיקת ההתאמה והקדימות.

    if (!continueToBooking) {
      this.matchingPrefill.confirmedEarlierRequestIds = [];
      return;
    }

    this.validatingMatchingStartDate = true;

    try {

      let preview: WeeklyMatchingCandidate | undefined;

      if (this.matchingPrefill.offerId) {

        // שיבוץ מתוך ניהול הצעות
        const validateOffer =
          this.matchingPrefill.validateOfferStartDate;

        if (!validateOffer) {
          throw new Error(
            'Missing parent offer validation'
          );
        }

        this.matchingPrefill.confirmedEarlierRequestIds = [];

        const result = await validateOffer(newDate);

        if (!result.ok) {
          this.matchingStartDateError =
            result.message ||
            'לא נמצאה התאמה בתאריך שנבחר.';

          return;
        }

        this.matchingPrefill.confirmedEarlierRequestIds =
          result.confirmedEarlierRequestIds;
        preview = result.candidate;

      } else {

        // שיבוץ מתוך חיפוש אישי או כללי
        const { data, error } = await dbTenant()
          .rpc('matching_validate_booking_start_date', {
            p_entry_id:
              this.matchingPrefill.requestId,

            p_original_start_date:
              originalDate,

            p_series_start_date:
              newDate,

            p_instructor_id:
              this.instructorId,

            p_start_time:
              this.startTime,

            p_end_time:
              this.endTime,

            p_riding_type_id:
              this.matchingPrefill.ridingTypeId,

            p_slot_kind:
              this.matchingPrefill.slotKind
          });

        if (error) throw error;

        const result = data as {
          ok: boolean;
          candidate?: WeeklyMatchingCandidate;
          reason: string | null;
          message: string | null;
        };

        if (!result?.ok) {

          this.matchingStartDateError =
            result?.message ||
            'לא נמצאה התאמה בתאריך שנבחר.';

          return;
        }

        preview = result.candidate;
        const confirmPriority =
          this.matchingPrefill.confirmPriorityForDate;

        if (!confirmPriority) {
          throw new Error(
            'Missing queue priority validation'
          );
        }

        const priorityConfirmed =
          await confirmPriority(newDate);

        if (!priorityConfirmed) {

          this.matchingStartDateError =
            'בדיקת הקדימות בתור לא אושרה.';

          return;
        }
      }

      // עדכון התאריך וטעינת פרטי המשבצת החדשה
      this.date = newDate;

      this.slotInfo = null;
      this.slotInfoError = null;

      await this.loadSlotInfo();

      if (this.isSlotUnavailable) {
        this.matchingStartDateError =
          this.slotUnavailableMessage;

        return;
      }

      if (preview) {
        this.setPlannedSkips(preview);
      } else {
        await this.loadMatchingPreview();
      }

      this.matchingStartDateValidated = true;

    } catch (error) {

      console.error(
        'Failed to validate matching start date:',
        error
      );

      this.matchingStartDateError =
        'לא ניתן לבדוק כרגע את ההתאמה. יש לנסות שוב.';

    } finally {

      this.validatingMatchingStartDate = false;

    }
  }
  get canChooseOfferDateAction(): boolean {

    return !!(
      this.matchingReady &&

      !this.confirmingOffer &&

      this.matchingPrefill?.requiresStartDateChange &&

      this.matchingStartDate &&

      this.matchingStartDate >=
      this.earliestMatchingStartDate &&

      new Date(
        this.matchingStartDate + 'T00:00:00Z'
      ).getUTCDay() ===

      new Date(
        this.earliestMatchingStartDate + 'T00:00:00Z'
      ).getUTCDay() &&

      !this.matchingStartDateValidated &&

      !this.validatingMatchingStartDate &&

      !this.replacingOffer &&

      !this.loading &&

      !this.loadingSlotInfo
    );
  }

  async continueOfferBooking(): Promise<void> {
    if (!this.canChooseOfferDateAction) {
      return;
    }

    await this.onMatchingStartDateChange(
      this.matchingStartDate,
      true
    );
  }

  async replaceOfferWithNewDate(): Promise<void> {

    if (!this.canChooseOfferDateAction) {
      return;
    }

    const replaceOffer =
      this.matchingPrefill?.replaceOfferStartDate;

    if (!replaceOffer) {
      this.matchingStartDateError =
        'לא ניתן להחליף את ההצעה כרגע.';
      return;
    }

    const date = this.matchingStartDate;

    const format = (value: string) =>
      value.split('-').reverse().join('.');

    this.confirmingOffer = true;

    try {

      const confirmed = await this.offerUi.confirm({

        title: 'החלפת הצעה להורה',

        message: [
          'ההצעה הנוכחית תיסגר. גם אם כבר אושרה, ההצעה החדשה תדרוש אישור מההורה.',

          'ילד/ה: ' + this.childSearchTerm,

          'תאריך מקורי: ' + format(
            this.matchingPrefill?.originalStartDate
            ?? this.date
          ),

          'תאריך חדש: ' + format(date),

          'שעה: ' +
          this.startTime.slice(0, 5) +
          '–' +
          this.endTime.slice(0, 5),

          'מדריך/ה: ' + this.instructorName,

          'ההצעה תוצג במערכת ומייל יישלח בהתאם להגדרות ההורה.'

        ].join('\n'),

        question:
          'להחליף את ההצעה ולשלוח את התאריך החדש?',

        okText: 'החלפת הצעה',

        cancelText: 'ביטול',

        showCancel: true
      });

      if (
        !confirmed ||
        date !== this.matchingStartDate
      ) {
        return;
      }

    } catch (error) {

      console.error(
        'Failed opening replacement confirmation:',
        error
      );

      this.matchingStartDateError =
        'לא ניתן לפתוח את חלון האישור.';

      return;

    } finally {

      this.confirmingOffer = false;

    }

    this.replacingOffer = true;
    this.matchingStartDateError = null;

    try {

      await replaceOffer(date);

      this.close.emit();

    } catch (error: any) {

      console.error(
        'Failed replacing parent offer:',
        error
      );

      this.matchingStartDateError =
        error?.message ||
        'לא ניתן להחליף את ההצעה. נסי שוב.';

    } finally {

      this.replacingOffer = false;

    }
  }
  private getEarliestMatchingStartDate(
    originalDate: string,
    minStartDate: string
  ): string {
    const original = new Date(
      `${originalDate}T00:00:00Z`
    );

    const minimum = new Date(
      `${minStartDate}T00:00:00Z`
    );

    if (minimum <= original) {
      return originalDate;
    }

    const daysDifference = Math.ceil(
      (minimum.getTime() - original.getTime())
      / 86400000
    );

    const weeksToAdd = Math.ceil(
      daysDifference / 7
    );

    original.setUTCDate(
      original.getUTCDate() + weeksToAdd * 7
    );

    return original.toISOString().slice(0, 10);
  }

  async ngOnInit(): Promise<void> {

    if (this.matchingPrefill) {

      this.bookingMode = 'series';

      this.seriesMode = 'open';

      const originalDate =
        this.matchingPrefill.originalStartDate
        ?? this.date;

      this.earliestMatchingStartDate =
        this.getEarliestMatchingStartDate(
          originalDate,
          this.matchingPrefill.minStartDate
          ?? originalDate
        );

      this.matchingStartDate =
        this.matchingPrefill.requiresStartDateChange
          ? this.earliestMatchingStartDate
          : originalDate;

      this.matchingStartDateValidated =
        !this.matchingPrefill.requiresStartDateChange;
    } else if (this.startWithMakeups) {
      this.bookingMode = 'makeup';
    }


    await Promise.all([
      this.loadChildren(),
      this.loadInstructors(),
      this.loadPaymentPlans(),
      this.loadRidingTypes(),
      this.loadFarmSettings(),
    ]);
    if (this.destroyed) return;


    if (this.matchingPrefill) {

      const child = this.children.find(
        row =>
          row.child_uuid === this.matchingPrefill?.childId
      );

      if (!child) {
        this.loadingSlotInfo = false;
        this.slotInfoError = 'לא ניתן לטעון את הילד/ה שנבחר/ה להתאמה.';
        return;
      }

      this.selectChild(child);
    }


    this.buildTimeOptions();


    // אם נדרש שינוי תאריך, ממתינים לבחירת הפעולה

    if (this.matchingPrefill?.requiresStartDateChange) {

      this.loadingSlotInfo = false;
      this.matchingReady = true;

      return;
    }


    if (this.matchingPrefill) {

      this.loadingSlotInfo = true;
      this.plannedSkips = [];

      try {

        // בדיקת התאמה עדכנית לפני הצגת השיבוץ,
        // גם אם תוצאות החיפוש טרם רועננו.

        await this.loadMatchingPreview();

      } catch (error) {

        console.error(
          'Failed loading current matching preview:',
          error
        );

        this.slotInfo = null;

        this.slotInfoError =
          'לא ניתן לאמת את ההתאמה העדכנית. יש לרענן את ההתאמות ולנסות שוב.';

        return;

      } finally {

        this.loadingSlotInfo = false;

      }
    }

    await this.loadSlotInfo();
  }

  childSearchTerm = '';
  childDropdownOpen = false;

  get filteredChildren(): ChildRow[] {
    const term = this.childSearchTerm.trim().toLowerCase();

    if (!term) {
      return this.children;
    }

    return this.children.filter(child => {
      const fullName = `${child.first_name ?? ''} ${child.last_name ?? ''}`.trim().toLowerCase();
      return fullName.includes(term);
    });
  }

  selectChild(child: ChildRow): void {
    this.selectedChildId = child.child_uuid;
    this.childSearchTerm = `${child.first_name ?? ''} ${child.last_name ?? ''}`.trim();
    this.childDropdownOpen = false;
    void this.onChildChange();
  }


  clearChildSelection(): void {
    this.makeupRequest++;
    this.selectedMakeupCandidate = null;
    this.makeupCandidates = [];
    this.loadingMakeup = false;
    this.selectedPaymentPlanId = null;
    this.selectedChildId = null;
    this.childSearchTerm = '';
    this.childDropdownOpen = false;
  }

  private showError(msg: string): void {
    this.snack.open(msg, 'סגור', { duration: 4500 });
  }

  private showSuccess(msg: string): void {
    this.snack.open(msg, 'סגור', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
      panelClass: ['quick-booking-success']
    });
  }
  onChildSearchChange(): void {
    const selectedName = this.selectedChild
      ? `${this.selectedChild.first_name ?? ''} ${this.selectedChild.last_name ?? ''}`.trim()
      : '';

    if (this.childSearchTerm !== selectedName) {
      this.makeupRequest++;
      this.loadingMakeup = false;
      this.selectedChildId = null;
      this.selectedPaymentPlanId = null;
      this.selectedMakeupCandidate = null;
      this.selectedOccupancyCandidate = null;
      this.makeupCandidates = [];
      this.occupancyCandidates = [];
      this.makeupError = null;
      this.occupancyError = null;
    }
  }
  calcAge(birthDate?: string | null): string {
    if (!birthDate) return '';
    const d = new Date(birthDate);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    let years = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) years--;
    return years > 0 ? String(years) : '';
  }

  private isChildDeletedSoon(child?: ChildRow): boolean {
    if (!child?.scheduled_deletion_at) return false;
    const d = new Date(child.scheduled_deletion_at);
    return !isNaN(d.getTime()) && d.getTime() <= Date.now();
  }

  private isEligibleForInstructor(
    child?: ChildRow,
    instructor?: InstructorRow
  ): { ok: boolean; reason?: string } {
    if (!child || !instructor) {
      return { ok: false, reason: 'חסרים נתוני ילד או מדריך' };
    }

    const age = child.birth_date ? Number(this.calcAge(child.birth_date)) : null;
    const gender = String(child.gender ?? '').trim();

    if (age != null && !Number.isNaN(age)) {
      if (gender === 'זכר') {
        if (instructor.min_age_years_male != null && age < instructor.min_age_years_male) {
          return {
            ok: false,
            reason: 'גיל הילד/ה אינו תואם לטווח הגילאים שהמדריך מוגדר ללמד.'
          };
        }
        if (instructor.max_age_years_male != null && age > instructor.max_age_years_male) {
          return {
            ok: false,
            reason: 'גיל הילד/ה אינו תואם לטווח הגילאים שהמדריך מוגדר ללמד.'
          };
        }
      }

      if (gender === 'נקבה') {
        if (instructor.min_age_years_female != null && age < instructor.min_age_years_female) {
          return {
            ok: false,
            reason: 'גיל הילד/ה אינו תואם לטווח הגילאים שהמדריך מוגדר ללמד.'
          };
        }
        if (instructor.max_age_years_female != null && age > instructor.max_age_years_female) {
          return {
            ok: false,
            reason: 'גיל הילד/ה אינו תואם לטווח הגילאים שהמדריך מוגדר ללמד.'
          };
        }
      }
    }

    if (
      Array.isArray(instructor.taught_child_genders) &&
      instructor.taught_child_genders.length &&
      gender
    ) {
      if (!instructor.taught_child_genders.includes(gender as any)) {
        return { ok: false, reason: 'המדריך אינו מתאים למין הילד/ה לפי ההגדרות' };
      }
    }

    return { ok: true };
  }

  async loadChildren(): Promise<void> {
    this.childrenError = false;
    const db = dbTenant();
    const children: ChildRow[] = [];
    const size = 500;
    try {
      for (let offset = 0; !this.destroyed; offset += size) {
        const { data, error } = await db.from('children')
          .select('child_uuid,first_name,last_name,birth_date,gender,scheduled_deletion_at,status,funding_source_id')
          .in('status', ['Active', 'Deletion Scheduled', 'Pending Deletion Approval'])
          .order('first_name').order('last_name').order('child_uuid')
          .range(offset, offset + size - 1);
        if (error) throw error;
        children.push(...(data ?? []));
        if (!data || data.length < size) break;
      }
      this.children = children;
    } catch {
      this.childrenError = true;
      this.showError('שגיאה בטעינת ילדים');
    }
  }

  async loadInstructors(): Promise<void> {
    const { data, error } = await dbTenant()
      .from('instructors')
      .select(`
        id_number,
        uid,
        first_name,
        last_name,
        gender,
        about,
        certificate,
        min_age_years_male,
        max_age_years_male,
        min_age_years_female,
        max_age_years_female,
        taught_child_genders
      `)
      .eq('status', 'Active');

    if (error) {
      console.error(error);
      this.showError('שגיאה בטעינת מדריכים');
      return;
    }

    this.instructors = (data ?? []) as InstructorRow[];
  }

  async loadPaymentPlans(): Promise<void> {
    const { data, error } = await dbTenant()
      .from('payment_plans')
      .select(`
        id,
        name,
        lesson_price,
        subsidy_amount,
        customer_amount,
        require_docs_at_booking,
        required_docs,
        funding_source_id,
         funding_sources:funding_source_id (
    id,
    name,
    is_system
  )
      `)
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      console.error(error);
      this.showError('שגיאה בטעינת מסלולי תשלום');
      return;
    }

    this.paymentPlans = (data ?? []) as PaymentPlan[];
  }

  async loadRidingTypes(): Promise<void> {
    const { data, error } = await dbTenant()
      .from('riding_types')
      .select('id, name, code, is_active, min_participants, max_participants,spacial_duration')
      .order('name', { ascending: true });

    if (error) {
      console.error(error);
      this.showError('שגיאה בטעינת סוגי שיעור');
      return;
    }

    const rows = (data ?? []) as RidingTypeRow[];
    this.activeRidingTypes = rows.filter(r => !!r.is_active);
    this.inactiveRidingTypes = rows.filter(r => !r.is_active);
  }

  async loadSlotInfo(endTime?: string): Promise<void> {
    if (!this.instructorId || !this.date || !this.startTime) {
      this.loadingSlotInfo = false;
      this.slotInfoError = 'חסרים נתוני סלוט';
      return;
    }

    this.loadingSlotInfo = true;
    this.slotInfoError = null;

    try {
      const { data, error } = await dbTenant().rpc('get_quick_booking_slot_info', {
        p_instructor_id_number: this.instructorId,
        p_date: this.date,
        p_start_time: this.startTime,
        p_end_time: this.matchingPrefill ? this.endTime : endTime ?? null,
      });

      if (error) {
        console.error(error);
        this.slotInfoError = 'לא ניתן לטעון את פרטי הסלוט';
        return;
      }

      this.slotInfo = data as QuickSlotInfo;

      if (!this.slotInfo?.ok) {
        this.slotInfoError = this.slotInfo?.reason || 'לא נמצאה זמינות מתאימה';
      }
    } finally {
      this.loadingSlotInfo = false;
    }
  }

  async onBookingModeChange(): Promise<void> {
    this.pickedFromRoster = false;
    this.makeupRequest++;
    this.loadingMakeup = false;
    this.childDropdownOpen = false;
    if (this.bookingMode === 'makeup') this.selectedPaymentPlanId = null;
    this.makeupError = null;
    this.occupancyError = null;
    this.selectedMakeupCandidate = null;
    this.selectedOccupancyCandidate = null;
    this.makeupCandidates = [];
    this.occupancyCandidates = [];

    if (!this.selectedChildId) return;

    if (this.bookingMode === 'makeup') {
      await this.loadMakeupCandidates();
    }

    if (this.bookingMode === 'occupancy') {
      await this.loadOccupancyCandidates();
    }
  }

  async onChildChange(): Promise<void> {
    if (!this.selectedChildId) return;

    const child = this.children.find(c => c.child_uuid === this.selectedChildId);
    this.selectedPaymentPlanId = null;
    if (child) {
      this.childSearchTerm = `${child.first_name ?? ''} ${child.last_name ?? ''}`.trim();
    }

    if (this.bookingMode === 'makeup') {
      await this.loadMakeupCandidates();
    }

    if (this.bookingMode === 'occupancy') {
      await this.loadOccupancyCandidates();
    }
  }

  private getSelectedInstructorUidOrThrow(): string {
    const uid = this.selectedInstructor?.uid ?? null;
    if (!uid) throw new Error('לא נמצא instructor_uid למדריך שנבחר');
    return uid;
  }

  private getSeriesParams(): { p_is_open_ended: boolean; p_repeat_weeks: number } {
    if (this.bookingMode === 'single') {
      return {
        p_is_open_ended: false,
        p_repeat_weeks: 1,
      };
    }

    if (this.bookingMode === 'series') {
      if (this.seriesMode === 'open') {
        return {
          p_is_open_ended: true,
          p_repeat_weeks: 1,
        };
      }

      const weeks = Number(this.repeatWeeks || 0);

      if (!Number.isInteger(weeks) || weeks < 1) {
        throw new Error('יש לבחור כמות מפגשים תקינה');
      }

      if (weeks > 50) {
        throw new Error('ניתן ליצור סדרה של עד 50 מפגשים');
      }

      return {
        p_is_open_ended: false,
        p_repeat_weeks: weeks,
      };
    }

    return {
      p_is_open_ended: false,
      p_repeat_weeks: 1,
    };
  }

  private getEffectiveRidingTypeId(): string | null {
    if (this.bookingMode === 'special') {
      return this.selectedSpecialRidingTypeId ?? null;
    }
    return this.slotInfo?.riding_type_id ?? null;
  }

  private getEffectiveMaxParticipants(): number {
    if (this.bookingMode === 'special') {
      return this.selectedSpecialRidingType?.max_participants ?? 1;
    }
    return this.slotInfo?.max_participants ?? 1;
  }

  private async createViaSeriesValidation(params: {
    startDate: string;
    startTime: string;
    instructorId: string;
    instructorUid: string;
    ridingTypeId: string;
    paymentPlanId: string;
    isOpenEnded: boolean;
    repeatWeeks: number;
    origin?: string;
    maxParticipants: number;
    referralUrl?: string | null;
    fundingSourceId?: string | null;
  }): Promise<CreateSeriesWithValidationResult | null> {
    const { data, error } = await dbTenant().rpc('create_quick_series_with_override', {
      p_child_id: this.selectedChildId,
      p_instructor_id_number: params.instructorId,
      p_instructor_uid: params.instructorUid,
      p_series_start_date: params.startDate,
      p_start_time: params.startTime,
      p_riding_type_id: params.ridingTypeId,
      p_payment_plan_id: params.paymentPlanId,
      p_payment_source: 'private',
      p_is_open_ended: params.isOpenEnded,
      p_repeat_weeks: params.repeatWeeks,
      p_series_search_horizon_days: null,
      p_existing_approval_id: null,
      p_referral_url: params.referralUrl ?? null,
      p_payment_docs_url: null,
      p_funding_source_id: params.fundingSourceId ?? null,
      p_approval_number: null,
      p_total_lessons: null,
      p_origin: params.origin ?? 'secretary_quick_override',
      p_max_participants: params.maxParticipants,
    });

    if (error) {
      console.error(error);
      throw new Error('שגיאה ביצירת השיעור/סדרה');
    }

    return (Array.isArray(data) ? data[0] : data) as CreateSeriesWithValidationResult | null;
  }
  private normalizeTime(t: string | null | undefined): string | null {
    const s = (t ?? '').trim();
    if (!s) return null;
    return s.length === 5 ? `${s}:00` : s;
  }

  private async createViaSingleValidation(params: {
    lessonDate: string;
    startTime: string;
    endTime: string;
    instructorId: string;
    instructorUid: string;
    ridingTypeId: string;
    paymentPlanId: string;
    origin?: string;
    maxParticipants: number;
    referralUrl?: string | null;
    fundingSourceId?: string | null;
  }): Promise<CreateSeriesWithValidationResult | null> {
    const { data, error } = await dbTenant().rpc('create_quick_single_lesson_with_override', {
      p_child_id: this.selectedChildId,
      p_instructor_id_number: params.instructorId,
      p_instructor_uid: params.instructorUid,
      p_lesson_date: params.lessonDate,
      p_start_time: this.normalizeTime(params.startTime),
      p_end_time: this.normalizeTime(params.endTime),
      p_max_participants: params.maxParticipants,
      p_payment_source: 'private',
      p_existing_approval_id: null,
      p_payment_plan_id: params.paymentPlanId,
      p_funding_source_id: params.fundingSourceId ?? null,
      p_approval_number: null,
      p_total_lessons: null,
      p_referral_url: params.referralUrl ?? null,
      p_payment_docs_url: params.referralUrl ?? null,
      p_riding_type_id: params.ridingTypeId,
      p_origin: params.origin ?? 'secretary_quick_override',
    });

    if (error) {
      console.error(error);
      throw new Error('שגיאה ביצירת השיעור הבודד');
    }

    return (Array.isArray(data) ? data[0] : data) as CreateSeriesWithValidationResult | null;
  }
  async loadMakeupCandidates(): Promise<void> {
    const childId = this.selectedChildId;
    if (!childId) return;
    const request = ++this.makeupRequest;
    this.selectedMakeupCandidate = null;
    this.makeupCandidates = [];
    this.loadingMakeup = true;
    this.makeupError = null;
    try {
      const candidates = await childMakeups(dbTenant(), childId);
      if (request === this.makeupRequest) this.makeupCandidates = candidates;
    } catch {
      if (request === this.makeupRequest) this.makeupError = 'לא ניתן לבדוק את הזכאות להשלמה. נסי שוב.';
    } finally {
      if (request === this.makeupRequest) this.loadingMakeup = false;
    }
  }

  showMakeups(): void {
    if (this.loading || this.matchingPrefill || this.pendingIntake) return;
    this.clearChildSelection();
    this.bookingMode = 'makeup';
    void this.onBookingModeChange();
  }

  showRegularBooking(): void {
    if (this.loading || this.bookingMode !== 'makeup') return;
    this.bookingMode = 'single';
    void this.onBookingModeChange();
  }

  chooseMakeup(choice: MakeupChoice): void {
    if (this.loading || this.bookingMode !== 'makeup' || !choice.lessons.length) return;
    this.makeupRequest++;
    this.pickedFromRoster = true;
    this.selectedChildId = choice.child.child_uuid;
    this.childSearchTerm = choice.name;
    this.makeupCandidates = choice.lessons;
    this.selectedMakeupCandidate = choice.lessons.length === 1 ? choice.lessons[0] : null;
    this.makeupError = null;
  }

  get makeupSlotProblem(): string {
    const slot = this.slotInfo;
    if (this.loadingSlotInfo || !slot || this.isSlotUnavailable) return '';
    const warnings = slot.warnings ?? [];
    if (slot.remaining_capacity <= 0 || slot.current_participants >= slot.max_participants ||
        warnings.some(w => w.type === 'capacity_reached')) return 'לא נותר מקום בשעה הזו.';
    if (this.hasInstructorUnavailability || slot.instructor_unavailability?.length ||
        slot.farm_days_off?.length || warnings.some(w =>
          ['break_time', 'outside_availability_window', 'farm_day_off'].includes(w.type))) {
      return 'השעה שנבחרה אינה פנויה לשיעור השלמה.';
    }
    if (slot.existing_participants?.some(p => p.child_uuid === this.selectedChildId)) {
      return 'הילד או הילדה כבר משובצים בשעה הזו.';
    }
    return '';
  }

  get makeupReady(): boolean {
    return !!this.selectedChild && !!this.selectedMakeupCandidate &&
      this.makeupCandidates.includes(this.selectedMakeupCandidate) &&
      !this.loadingMakeup && this.canEditAppointment && !this.makeupSlotProblem;
  }

  private async recheckMakeup(): Promise<MakeupCandidate> {
    const selected = this.selectedMakeupCandidate;
    const childId = this.selectedChildId;
    if (!childId || !selected || !this.makeupReady) throw new Error('יש לבחור שיעור להשלמה');
    const type = this.slotInfo?.riding_type_id;
    const end = this.getCalculatedEndTime();
    this.makeupError = null;
    // If validation fails, returning to the list must use a fresh snapshot.
    this.pickedFromRoster = false;
    const candidates = await childMakeups(dbTenant(), childId);
    const current = candidates.find(c => c.lesson_occ_exception_id === selected.lesson_occ_exception_id &&
      c.lesson_id === selected.lesson_id && c.occur_date === selected.occur_date);
    if (!current) {
      this.makeupCandidates = candidates;
      this.selectedMakeupCandidate = null;
      throw new Error('השיעור כבר אינו זמין להשלמה. בחרי שיעור אחר.');
    }
    if (this.destroyed) throw new Error('חלון השיבוץ נסגר');
    await this.loadSlotInfo(this.normalizeTime(end) ?? undefined);
    if (this.destroyed || this.selectedChildId !== childId ||
        this.selectedMakeupCandidate !== selected || this.bookingMode !== 'makeup' ||
        !this.makeupReady || this.slotInfo?.riding_type_id !== type || this.getCalculatedEndTime() !== end) {
      throw new Error(this.makeupSlotProblem || 'פרטי השעה השתנו. בדקי את השיבוץ מחדש.');
    }
    return current;
  }

  async loadOccupancyCandidates(): Promise<void> {
    if (!this.selectedChildId) return;

    this.loadingOccupancy = true;
    this.occupancyError = null;

    try {
      const { data, error } = await dbTenant().rpc('get_quick_occupancy_candidates', {
        p_child_id: this.selectedChildId,
      });

      if (error) {
        console.error(error);
        this.occupancyError = 'שגיאה בטעינת שיעורים למילוי מקום';
        return;
      }

      this.occupancyCandidates = (data ?? []) as OccupancyCandidate[];
    } finally {
      this.loadingOccupancy = false;
    }
  }

  private validateCommon(): void {
    if (!this.selectedChildId) {
      throw new Error('יש לבחור ילד/ה');
    }

    if (!this.instructorId) {
      throw new Error('לא נבחר מדריך');
    }



    if (
      this.bookingMode !== 'makeup' &&
      this.bookingMode !== 'occupancy' &&
      !this.selectedPaymentPlanId
    ) {
      throw new Error('יש לבחור מסלול תשלום');
    }

    const child = this.selectedChild;
    const instructor = this.selectedInstructor;

    if (this.isChildDeletedSoon(child)) {
      throw new Error('לא ניתן לזמן שיעור לילד/ה שמחיקה שלו/ה כבר מתוכננת');
    }
    const eligibility = this.isEligibleForInstructor(child, instructor);

    if (!eligibility.ok) {
      console.warn('[INSTRUCTOR ELIGIBILITY WARNING]', eligibility.reason);
    }
  }

  dismiss(): void {
    if (this.loading) return;
    if (this.pendingIntake) this.saved.emit();
    this.close.emit();
  }

  private async finishIntakeBooking(): Promise<void> {
    const pending = this.pendingIntake;
    if (!pending) return;

    const { error } = await dbTenant()
      .from('lesson_occurrence_metadata')
      .upsert({
        lesson_id: pending.lessonId,
        occur_date: pending.occurDate,
        intake_type: 'INTAKE',
      }, { onConflict: 'lesson_id,occur_date' });

    if (error) {
      console.error('Failed to save intake booking metadata', error);
      throw new Error('השיעור נוצר. לחצי על ״נסי שוב לשמור אינטק״ להשלמת הסימון.');
    }

    this.pendingIntake = null;
    this.finishSingleBooking(true);
  }

  private finishSingleBooking(isIntake: boolean): void {
    this.saveCompleted = true;
    this.showSuccess(isIntake ? 'שיעור האינטק נוצר בהצלחה' : 'השיעור הבודד נוצר בהצלחה');
    this.referralFile = null;
    this.referralUploadError = null;
    this.referralUrl = null;
    this.saved.emit();
    this.close.emit();
  }

  async save(): Promise<void> {
    if (
      this.loading
      || this.saveCompleted
      || (!this.pendingIntake && !this.canEditAppointment)
    ) {
      return;
    }

    this.loading = true;

    try {
      if (this.pendingIntake) {
        await this.finishIntakeBooking();
        return;
      }

      const isIntake = this.bookingMode === 'single' && this.singleIntakeType === 'INTAKE';
      this.validateCommon();

      let referralUrl: string | null = null;

      if (
        this.bookingMode !== 'makeup' &&
        this.bookingMode !== 'occupancy' &&
        this.selectedChildId
      ) {
        referralUrl = await this.uploadReferralIfNeeded(this.selectedChildId);
      }
      if (this.matchingPrefill) {
        const isParentOffer = !!this.matchingPrefill.offerId;
        const { data, error } = isParentOffer
          ? await dbTenant().rpc('parent_offer_book', {
            p_offer_id:
              this.matchingPrefill.offerId!,

            p_payment_plan_id:
              this.selectedPaymentPlanId,

            p_confirmed_earlier_request_ids:
              this.matchingPrefill.confirmedEarlierRequestIds ?? [],

            p_payment_docs_url:
              referralUrl,

            ...(this.matchingPrefill.requiresStartDateChange
              ? { p_series_start_date: this.date }
              : {})
          })
          : await dbTenant().rpc('waitlist_book_matching_series', {
            p_entry_id: this.matchingPrefill.requestId,
            p_series_start_date: this.date,
            p_instructor_id: this.instructorId,
            p_start_time: this.startTime,
            p_end_time: this.endTime,
            p_riding_type_id: this.matchingPrefill.ridingTypeId,
            p_slot_kind: this.matchingPrefill.slotKind,
            p_payment_plan_id: this.selectedPaymentPlanId,
            p_payment_docs_url: referralUrl,
          });

        if (error) {
          throw new Error(error.message);
        }

        if (!data) {
          throw new Error('לא התקבל אישור לשמירת השיבוץ.');
        }

        this.saveCompleted = true;
        this.referralFile = null;
        this.referralUploadError = null;
        this.referralUrl = null;
        this.saved.emit();
        this.close.emit();
        return;
      }
      if (this.bookingMode === 'single') {
        const instructorUid = this.getSelectedInstructorUidOrThrow();
        const ridingTypeId = this.getEffectiveRidingTypeId();

        if (!ridingTypeId) {
          throw new Error('לא נמצא סוג שיעור עבור הסלוט');
        }

        const lessonDate = this.date;
        const res = await this.createViaSingleValidation({
          lessonDate,
          startTime: this.startTime,
          endTime: this.getCalculatedEndTime(),
          instructorId: this.instructorId,
          instructorUid,
          ridingTypeId,
          paymentPlanId: this.selectedPaymentPlanId!,
          origin: 'secretary_quick_override',
          referralUrl,
          maxParticipants: this.getEffectiveMaxParticipants(),
          fundingSourceId: this.selectedChild?.funding_source_id ?? null,
        });

        if (!res?.ok) {
          throw new Error(res?.deny_reason || 'לא ניתן ליצור שיעור בודד');
        }
        if (isIntake) {
          if (!res.lesson_id) {
            this.saveCompleted = true;
            this.saved.emit();
            throw new Error('השיעור נוצר ללא מזהה בתשובת השרת. אפשר לסמן אינטק בהיסטוריית השיעורים של הילד.');
          }

          this.pendingIntake = { lessonId: res.lesson_id, occurDate: lessonDate };
          await this.finishIntakeBooking();
        } else {
          this.finishSingleBooking(false);
        }

        return;
      }

      if (this.bookingMode === 'series') {
        const instructorUid = this.getSelectedInstructorUidOrThrow();
        const ridingTypeId = this.getEffectiveRidingTypeId();

        if (!ridingTypeId) {
          throw new Error('לא נמצא סוג שיעור עבור הסלוט');
        }

        const seriesParams = this.getSeriesParams();

        const res = await this.createViaSeriesValidation({
          startDate: this.date,
          startTime: this.startTime,
          instructorId: this.instructorId,
          instructorUid,
          ridingTypeId,
          paymentPlanId: this.selectedPaymentPlanId!,
          isOpenEnded: seriesParams.p_is_open_ended,
          repeatWeeks: seriesParams.p_repeat_weeks,
          origin: 'secretary_quick_override',
          referralUrl,
          maxParticipants: this.getEffectiveMaxParticipants(),
          fundingSourceId: this.selectedChild?.funding_source_id ?? null,
        });

        if (!res?.ok) {
          throw new Error(res?.deny_reason || 'לא ניתן ליצור שיעור/סדרה');
        }
        this.saveCompleted = true;

        this.showSuccess(
          'הסדרה נוצרה בהצלחה');
        this.referralFile = null;
        this.referralUploadError = null;
        this.referralUrl = null;
        this.saved.emit();
        this.close.emit();

        return;
      }

      if (this.bookingMode === 'makeup') {
        const source = await this.recheckMakeup();
        const instructorUid = this.getSelectedInstructorUidOrThrow();
        const ridingTypeId = this.slotInfo?.riding_type_id;

        if (!ridingTypeId) {
          throw new Error('לא נמצא סוג שיעור עבור החור הנוכחי');
        }
        const { data, error } = await dbTenant().rpc('book_quick_makeup_lesson_with_override', {
          p_child_id: this.selectedChildId,
          p_instructor_id_number: this.instructorId,
          p_instructor_uid: instructorUid,
          p_occur_date: this.date,
          p_start_time: this.normalizeTime(this.startTime),
          p_end_time: this.normalizeTime(this.getCalculatedEndTime()),
          p_base_lesson_uid: source.lesson_occ_exception_id,
          p_payment_source: 'private',
          p_approval_id: null,
          p_payment_plan_id: this.selectedPaymentPlanId ?? null,
          p_riding_type_id: ridingTypeId,
          p_capacity: this.slotInfo?.max_participants ?? 1,
          p_current_booked: this.slotInfo?.current_participants ?? 0,
        });

        if (error) {
          console.error(error);
          throw new Error('שגיאה ביצירת שיעור השלמה');
        }

        const result = Array.isArray(data) ? data[0] : data;
        if (!result || result.ok === false || result.success === false) {
          throw new Error('שיעור ההשלמה לא נוצר. בדקי את הזכאות ואת השעה שנבחרה.');
        }
        this.saveCompleted = true;

        this.showSuccess('שיעור ההשלמה נוצר בהצלחה');
        this.referralFile = null;
        this.referralUploadError = null;
        this.referralUrl = null;
        this.saved.emit();
        this.close.emit();

        return;
      }

      if (this.bookingMode === 'occupancy') {
        if (!this.selectedOccupancyCandidate) {
          throw new Error('יש לבחור שיעור למילוי מקום');
        }

        const instructorUid = this.getSelectedInstructorUidOrThrow();
        const ridingTypeId = this.slotInfo?.riding_type_id;

        if (!ridingTypeId) {
          throw new Error('לא נמצא סוג שיעור עבור החור הנוכחי');
        }
        const { data, error } = await dbTenant().rpc('book_quick_occupancy_lesson_with_override', {
          p_child_id: this.selectedChildId,
          p_instructor_id_number: this.instructorId,
          p_instructor_uid: instructorUid,
          p_occur_date: this.date,
          p_start_time: this.normalizeTime(this.startTime),
          p_end_time: this.normalizeTime(this.getCalculatedEndTime()),
          p_base_lesson_uid: this.selectedOccupancyCandidate.lesson_occ_exception_id,
          p_base_lesson_date: this.selectedOccupancyCandidate.occur_date,
          p_status: 'אושר',
          p_origin: 'secretary_quick_override',
          p_payment_source: 'private',
          p_approval_id: null,
          p_payment_plan_id: this.selectedPaymentPlanId ?? null,
          p_riding_type_id: ridingTypeId,
          p_capacity: this.slotInfo?.max_participants ?? 1,
          p_current_booked: this.slotInfo?.current_participants ?? 0,
        });

        if (error) {
          console.error(error);
          throw new Error('שגיאה ביצירת שיעור מילוי מקום');
        }

        if (!data) {
          throw new Error('שיעור מילוי המקום לא נוצר');
        }
        this.saveCompleted = true;
        this.showSuccess('שיעור מילוי המקום נוצר בהצלחה');
        this.referralFile = null;
        this.referralUploadError = null;
        this.referralUrl = null;
        this.saved.emit();
        this.close.emit();

        return;
      }

      throw new Error('מצב זימון לא נתמך');
    } catch (err: any) {
      if (this.destroyed) return;
      if (this.bookingMode === 'makeup') {
        this.makeupError = err instanceof Error ? err.message : 'לא ניתן לאמת את פרטי ההשלמה. נסי שוב.';
        return;
      }

      console.error(err);

      // בשיבוץ מתוך הצעה בלבד: אם הזמינות השתנתה בזמן
      // שחלון השיבוץ היה פתוח, נעדכן את הסטטוס בשרת.
      if (
        this.matchingPrefill?.offerId &&
        !this.matchingPrefill.requiresStartDateChange
      ) {
        try {
          const { data: check, error: checkError } = await dbTenant().rpc(
            'parent_offer_prepare_booking',
            { p_offer_id: this.matchingPrefill.offerId }
          );
          if (!checkError && check?.marked_unavailable === true) {
            this.showError(
              `${check.message || 'המשבצת כבר אינה זמינה.'} ההצעה סומנה כלא זמינה.`
            );
            this.close.emit();
            return;
          }
        } catch (checkError) {
          console.error('Failed rechecking parent offer availability:', checkError);
        }
      }

      this.showError(err?.message || 'שגיאה בשמירה');
    } finally {
      this.loading = false;
    }
  }

  onPaymentPlanChange(): void {
    this.referralUploadError = null;

    if (!this.selectedPaymentPlan?.require_docs_at_booking) {
      this.referralFile = null;
      this.referralUrl = null;
    }
  }

  onReferralFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.referralUploadError = null;
    this.referralFile = null;

    if (!file) {
      return;
    }

    const allowedMimeTypes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/heic',
      'image/heif',
    ];

    const isMimeAllowed = allowedMimeTypes.includes(file.type);
    const isExtensionAllowed = /\.(pdf|png|jpe?g|webp|heic|heif)$/i.test(file.name);

    if (!isMimeAllowed && !isExtensionAllowed) {
      this.referralUploadError = 'ניתן להעלות רק PDF או תמונה';
      return;
    }

    const maxSizeBytes = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSizeBytes) {
      this.referralUploadError = 'הקובץ גדול מדי. ניתן להעלות עד 10MB';
      return;
    }

    this.referralFile = file;
  }

  private async uploadReferralIfNeeded(childId: string): Promise<string | null> {
    if (!this.referralFile) {
      this.referralUrl = null;
      return null;
    }

    try {
      const ext = this.referralFile.name.split('.').pop() || 'bin';
      const safeExt = ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'bin';
      const filePath = `referrals/${childId}/${Date.now()}.${safeExt}`;

      const { error: uploadError } = await supabase!
        .storage
        .from('referrals')
        .upload(filePath, this.referralFile, {
          upsert: false,
        });

      if (uploadError) {
        console.error('referral upload error', uploadError);
        throw new Error('שגיאה בהעלאת מסמך ההפניה');
      }

      const { data: publicData } = supabase!
        .storage
        .from('referrals')
        .getPublicUrl(filePath);

      const url = publicData?.publicUrl ?? null;
      this.referralUrl = url;
      return url;
    } catch (error) {
      console.error('referral upload exception', error);
      throw error;
    }
  }
  get instructorEligibilityWarning(): string | null {
    if (!this.selectedChild || !this.selectedInstructor) {
      return null;
    }

    const result = this.isEligibleForInstructor(
      this.selectedChild,
      this.selectedInstructor
    );

    return result.ok
      ? null
      : (result.reason ?? 'אי התאמה למדריך');
  }
  get availablePaymentPlans(): PaymentPlan[] {
    const childFundingSourceId = this.selectedChild?.funding_source_id ?? null;

    return this.paymentPlans.filter(plan => {
      const source = plan.funding_sources ?? null;

      if (!plan.funding_source_id || !source) {
        return true;
      }

      if (source.is_system === false) {
        return true;
      }

      return plan.funding_source_id === childFundingSourceId;
    });
  }
  async loadFarmSettings(): Promise<void> {
    const { data, error } = await dbTenant()
      .from('farm_settings')
      .select('lesson_duration_minutes')
      .single();

    if (error) {
      console.error(error);
      this.showError('שגיאה בטעינת הגדרות חווה');
      return;
    }

    this.farmLessonDurationMinutes = Number(data?.lesson_duration_minutes ?? 0) || null;
  }
  private timeToMinutes(time: string): number {
    const [h, m] = time.slice(0, 5).split(':').map(Number);
    return h * 60 + m;
  }

  private minutesToTime(totalMinutes: number): string {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  private getEffectiveDurationMinutes(): number {
    const ridingType =
      this.bookingMode === 'special'
        ? this.selectedSpecialRidingType
        : this.activeRidingTypes.find(r => r.id === this.slotInfo?.riding_type_id);

    const specialDuration = Number(ridingType?.spacial_duration ?? 0);

    if (specialDuration > 0) {
      return specialDuration;
    }

    const defaultDuration = Number(this.farmLessonDurationMinutes ?? 0);

    if (defaultDuration > 0) {
      return defaultDuration;
    }

    throw new Error('לא הוגדר משך שיעור בסוג השיעור או בהגדרות החווה');
  }

  getCalculatedEndTime(): string {
    if (this.isSlotUnavailable) {
      return this.endTime;
    }

    const duration = this.getEffectiveDurationMinutes();
    return this.minutesToTime(this.timeToMinutes(this.startTime) + duration);
  }
  get displayEndTime(): string {
    if (this.matchingPrefill) {
      return this.endTime;
    }
    try {
      return this.getCalculatedEndTime();
    } catch {
      return this.endTime;
    }
  }
  get isFirstMeetingSkipped(): boolean {
    return !!this.matchingPrefill &&
      this.plannedSkips.some(
        skip => skip.date === this.date
      );
  }

  get visibleQuickWarnings() {

    const warnings = this.slotInfo?.warnings ?? [];

    const hasBreak = warnings.some(
      warning => warning.type === 'break_time'
    );

    return warnings.filter(warning => {

      // בהתאמות, מפגש שמדולג מראש
      // אינו מהווה שיבוץ בחריגה מהקיבולת.

      if (
        this.isFirstMeetingSkipped &&
        warning.type === 'capacity_reached'
      ) {
        return false;
      }

      // שמירת ההתנהגות הקיימת בזימון המהיר

      if (
        hasBreak &&
        (
          warning.type === 'outside_availability_window' ||
          warning.type === 'capacity_reached'
        )
      ) {
        return false;
      }

      return true;
    });
  }
  async onStartTimeChange(): Promise<void> {
    this.slotInfo = null;
    this.slotInfoError = null;

    await this.loadSlotInfo();

    if (this.bookingMode === 'makeup' && this.selectedChildId) {
      await this.loadMakeupCandidates();
    }

    if (this.bookingMode === 'occupancy' && this.selectedChildId) {
      await this.loadOccupancyCandidates();
    }
  }
  get slotUnavailableMessage(): string {
    const msg = this.slotInfoError || this.slotInfo?.reason || '';

    if (msg === 'missing_riding_type') {
      return 'לא קיימת זמינות מדריך מתאימה לשעה זו. ייתכן שזה זמן הפסקה או זמן מחוץ ללוח הזמינות.';
    }

    return msg || 'לא ניתן לזמן שיעור בשעה זו';
  }

  get hasInstructorUnavailability(): boolean {
    return (this.slotInfo?.warnings ?? []).some(
      warning => warning.type === 'instructor_unavailable'
    );
  }

  get isSlotUnavailable(): boolean {
    if (this.loadingSlotInfo) {
      return false;
    }

    if (this.slotInfoError) {
      return true;
    }

    if (!this.slotInfo) {
      return true;
    }

    if (!this.slotInfo.riding_type_id) {
      return true;
    }

    return false;
  }

  get canEditAppointment(): boolean {
    return !this.loadingSlotInfo
      && !this.isSlotUnavailable
      && !this.validatingMatchingStartDate
      && (
        !this.matchingPrefill
        || (
          this.matchingStartDateValidated
          && this.matchingStartDate === this.date
        )
      );
  }
  timeOptions: string[] = [];

  private buildTimeOptions(): void {
    const options: string[] = [];

    for (let h = 7; h <= 22; h++) {
      for (const m of [0, 15, 30, 45]) {
        options.push(
          `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
        );
      }
    }

    this.timeOptions = options;
  }
}
