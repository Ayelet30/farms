import { TabsFrameComponent } from '../shared/components/tabs-frame/tabs-frame.component';
import { PageHeaderComponent } from '../shared/components/page-header/page-header.component';
import { addCalendarDays } from '../../../functions/src/parent-cancellation';
import { Component, Input, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { dbTenant, fetchMyChildren, supabase } from '../services/supabaseClient.service';
import { AppointmentMode, AppointmentTab, ChildRow, CurrentUser, InstructorRow } from '../Types/detailes.model';
import { CurrentUserService } from '../core/auth/current-user.service';
import { ActivatedRoute } from '@angular/router';
import { SELECTION_LIST } from '@angular/material/list';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ViewChild, TemplateRef } from '@angular/core';
//import { console } from 'inspector';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { getMyChildren } from '../services/supabaseClient.service';
import { onTenantChange } from '../services/supabaseClient.service';
import {
  fetchActiveChildrenForTenant,
  getCurrentRoleInTenantSync,
} from '../services/supabaseClient.service';
import type { TaughtChildGender } from '../Types/detailes.model';
import { UiTipDirective } from '../shared/directives/ui-tip.directive';



interface PaymentPlan {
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
}

interface InstructorDbRow {
  uid: string | null;
  first_name: string | null;
  last_name: string | null;
  accepts_makeup_others: boolean;
  gender: string | null;
  certificate: string | null;
  about: string | null;
  education: string | null;
  phone: string | null;
  min_age_years_male: number | null;
  max_age_years_male: number | null;
  min_age_years_female: number | null;
  max_age_years_female: number | null;
  taught_child_genders: TaughtChildGender[] | null;
  id_number: string;

}

type InstructorPickRow = InstructorDbRow & {
  instructor_id: string;       // id_number
  instructor_uid: string | null; // uid
  full_name: string;

  isEligible: boolean;
  ineligibleReasons: string[];   // סיבות מפורטות
  ineligibleReasonText: string;  // טקסט ל-tooltip
};
type ExistingSeriesGate =
  | { kind: 'none' }
  | { kind: 'open_ended' }
  | { kind: 'regular'; endDate: string } // YYYY-MM-DD
  | { kind: 'pending_request'; requestId: string; createdAt?: string | null };

interface ApprovalBalance {
  approval_id: string;
  child_id: string;
  funding_source_id: string | null;
  funding_source_name?: string | null;
  approval_number: string | null;
  total_lessons: number;
  used_lessons_calc: number;
  remaining_lessons: number;
}
export type ISODate = string;

export interface RecurringSlotWithSkips {
  lesson_date: ISODate;
  start_time: string;
  end_time: string;
  instructor_id: string | null;
  instructor_name?: string;             // ← לא null (או תעשי גם null)
  skipped_farm_days_off: ISODate[];
  skipped_instructor_unavailability: ISODate[];
  riding_type_id?: string | null;
  riding_type_name?: string | null;
}



interface MakeupSlot {
  // lesson_id: string;
  occur_date: string;
  start_time: string;
  end_time: string;
  instructor_id: string;
  remaining_capacity: number;
  lesson_ridding_type?: string | null;   // ✅ להוסיף (זה ה-ID האמיתי)

  // riding_type_id?: string | null;
  riding_type_code?: string | null;
  riding_type_name?: string | null;
  max_participants?: number | null;
  // lesson_ridding_type?: string | null; 
  instructor_name?: string | null;
}
interface MakeupCandidate {
  lesson_occ_exception_id: string;
  lesson_id: string;
  occur_date: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  instructor_id: string | null;
  status: string;
  instructor_name: string;

}
type ChildWithProfile = ChildRow & {
  gender?: string | null;       // "זכר" / "נקבה"
  birth_date?: string | null;
  scheduled_deletion_at?: string | null;

};
type InstructorWithConstraints = InstructorRow & {
  instructor_id?: string | null;       // 👈 ה-id_number מה-DB
  min_age_years_male?: number | null;
  max_age_years_male?: number | null;
  min_age_years_female?: number | null;
  max_age_years_female?: number | null;
  taught_child_genders?: TaughtChildGender[] | null;
};
interface SeriesCalendarDay {
  date: string;        // 'YYYY-MM-DD'
  label: number | null; // מספר היום בחודש או null לריבוע ריק
  isCurrentMonth: boolean;
  hasSlots: boolean;   // האם יש לפחות סדרה אחת שיכולה להתחיל בתאריך זה
}
interface OccupancyCandidate {
  lesson_occ_exception_id: string;
  lesson_id: string;
  occur_date: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  instructor_id: string | null;   // 👈 חשוב!
  instructor_name?: string | null;
  status: string;
}
interface CreateSeriesWithValidationResult {
  ok: boolean;
  deny_reason: string | null;
  lesson_id: string | null;
  approval_id: string | null;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  skipped_farm_days_off: string[] | null;
  skipped_instructor_unavailability: string[] | null;
}


@Component({
  selector: 'app-appointment-scheduler',
  standalone: true,
  imports: [UiTipDirective, TabsFrameComponent, PageHeaderComponent, CommonModule,
    FormsModule,
    MatSelectModule,
    MatInputModule,
    MatTooltipModule,
    MatButtonModule,
    MatDialogModule,
    MatSnackBarModule],
  templateUrl: './appointment-scheduler.component.html',
  styleUrls: ['./appointment-scheduler.component.scss'],
})

export class AppointmentSchedulerComponent implements OnInit {

  private unsubTenantChange?: () => void;
  existingSeriesGate: ExistingSeriesGate = { kind: 'none' };
  // הודעת UI (אופציונלי)
  seriesGateMessage: string | null = null;
  needApprove: boolean = false;
  selectedChildId: string | null = null;
  instructors: InstructorPickRow[] = [];
  selectedInstructorId: string | null = null;
  loadingInstructors = false;
  showInstructorDetails = true;
  noInstructorPreference = false;

  private instructorNameById = new Map<string, string>(); // id_number -> full_name
  private instructorNameByUid = new Map<string, string>(); // uid -> full_name
  loadingInstructorNames = false;

  displayedMakeupLessonsCount: number | null = null;

  children: ChildWithProfile[] = [];

  // מצב כללי
  selectedTab: AppointmentTab = 'series';

  // ---- נתוני אישורים (קופה/פרטי) ----
  approvals: ApprovalBalance[] = [];
  selectedApprovalId: string | null = null;
  // ---- שיעורים שניתן להשלים (ביטולים לפי הגדרות חווה) ----
  makeupCandidates: MakeupCandidate[] = [];
  loadingMakeupCandidates = false;
  selectedMakeupCandidate: MakeupCandidate | null = null;
  candidateSlots: MakeupSlot[] = [];
  loadingCandidateSlots = false;
  candidateSlotsError: string | null = null;
  makeupSearchFromDate: string | null = null;
  makeupSearchToDate: string | null = null;
  seriesLessonCount: number | null = null;

  seriesLessonCountOptions: number[] = Array.from({ length: 49 }, (_, i) => i + 2);
  // קלנדר לסדרה
  currentCalendarYear: number = new Date().getFullYear();
  currentCalendarMonth: number = new Date().getMonth(); // 0-11
  seriesCalendarDays: SeriesCalendarDay[] = [];

  // תאריכים → איזו רשימת סלוטים יש בכל יום
  calendarSlotsByDate: Record<string, RecurringSlotWithSkips[]> = {};

  // בחירת יום בקלנדר
  selectedSeriesDate: string | null = null;
  selectedSeriesDaySlots: RecurringSlotWithSkips[] = [];

  occupancyCandidates: OccupancyCandidate[] = [];
  loadingOccupancyCandidates = false;
  occupancyError: string | null = null;
  // בחירה של שיעור שנפתח למילוי מקום
  selectedOccupancyCandidate: OccupancyCandidate | null = null;

  // סלוטים פנויים עבור מילוי מקום
  occupancySlots: MakeupSlot[] = [];
  loadingOccupancySlots = false;
  occupancySlotsError: string | null = null;
  selectedOccupancySlot: MakeupSlot | null = null;

  isOpenEndedSeries = false;
  seriesSearchHorizonDays = 90; // fallback
  referralUrl: string | null = null;

  get hasSeriesCountOrOpenEnded(): boolean {
    return this.isOpenEndedSeries || !!this.seriesLessonCount;
  }
  // שיעורי מילוי מקום

  occupancyCreatedMessage: string | null = null;
  instructorsError: string | null = null;
  allowOnlineBooking = true;
  onlineBookingChecked = false;

  get shouldShowAppointmentScheduler(): boolean {
    // מזכירה תמיד רואה את המסך
    if (this.isSecretary) return true;

    // עד שלא בדקנו את ההגדרה – לא מציגים כלום כדי למנוע הבהוב
    if (!this.onlineBookingChecked) return false;

    // הורה רואה רק אם מותר
    return this.allowOnlineBooking;
  }
  @ViewChild('confirmOccupancyDialog') confirmOccupancyDialog!: TemplateRef<any>;
  @ViewChild('confirmOccupancyParentDialog') confirmOccupancyParentDialog!: TemplateRef<any>;
  @ViewChild('confirmOccupancySecretaryDialog') confirmOccupancySecretaryDialog!: TemplateRef<any>;
  @ViewChild('confirmSeriesDialogSecretary') confirmSeriesDialogSecretary!: TemplateRef<any>;
  @ViewChild('confirmSeriesDialogParent') confirmSeriesDialogParent!: TemplateRef<any>;

  private getSeriesDialogTpl(): TemplateRef<any> {
    return this.isSecretary ? this.confirmSeriesDialogSecretary : this.confirmSeriesDialogParent;
  }

  occupancyConfirmData = {
    newDate: '',
    newStart: '',
    newEnd: '',
    newInstructorName: '',
    oldDate: '',
    oldStart: '',
    oldEnd: '',
    oldInstructorName: ''
  };

  @ViewChild('confirmMakeupDialog') confirmMakeupDialog!: TemplateRef<any>;
  @ViewChild('childSelect') childSelect!: MatSelect;
  @ViewChild('instructorSelect') instructorSelect!: MatSelect;

  paymentPlans: PaymentPlan[] = [];
  selectedPaymentPlanId: string | null = null;

  get selectedPaymentPlan(): PaymentPlan | null {
    return this.paymentPlans.find(p => p.id === this.selectedPaymentPlanId) ?? null;
  }

  childrenLoading = false;
  childrenError: string | null = null;


  confirmData = {
    newDate: '',
    newStart: '',
    newEnd: '',
    newInstructorName: '',
    oldDate: '',
    oldStart: '',
    oldEnd: '',
    oldInstructorName: '',
  };


  referralFile: File | null = null;
  referralUploadError: string | null = null;



  seriesConfirmData = {
    startDate: '',
    endDate: '',
    dayLabel: '',
    startTime: '',
    endTime: '',
    instructorName: '',
    instructorIdNumber: null as string | null,   // ✅ חדש (נוח לשימוש)
    skippedFarm: [] as string[],
    skippedInstructor: [] as string[],
  };

  filteredChildren: ChildWithProfile[] = [];
  childSearchTerm: string = '';

  // filteredInstructors: InstructorWithConstraints[] = [];
  filteredInstructors: InstructorPickRow[] = [];

  instructorSearchTerm: string = '';
  // שומרים את הרשימות המקוריות מה-DB
  private makeupCandidatesAll: MakeupCandidate[] = [];
  private occupancyCandidatesAll: OccupancyCandidate[] = [];



  private readonly CHILD_SELECT =
    'child_uuid, first_name, last_name, instructor_id';

  get selectedApproval(): ApprovalBalance | undefined {
    return this.approvals.find(a => a.approval_id === this.selectedApprovalId);
  }
  get selectedInstructor(): InstructorPickRow | undefined {
    return this.instructors.find(ins => ins.instructor_uid === this.selectedInstructorId);
  }



  onNoInstructorPreferenceChange(): void {
    if (this.noInstructorPreference) {
      // אם אין העדפה – מנקים מדריך ומסתירים כרטיס
      this.selectedInstructorId = null;
      this.showInstructorDetails = false;
    }
  }

  // ---- סדרת טיפולים ----
  daysOfWeek = [
    { value: 0, label: 'ראשון' },
    { value: 1, label: 'שני' },
    { value: 2, label: 'שלישי' },
    { value: 3, label: 'רביעי' },
    { value: 4, label: 'חמישי' },
    { value: 5, label: 'שישי' },
    { value: 6, label: 'שבת' },
  ];
  seriesDayOfWeek: number | null = null;
  seriesStartTime = '16:00'; // קלט בצורת HH:MM
  paymentSourceForSeries: 'health_fund' | 'private' | null = null;

  recurringSlots: RecurringSlotWithSkips[] = [];
  loadingSeries = false;
  seriesError: string | null = null;
  seriesCreatedMessage: string | null = null;

  // ---- שיעור השלמה ----
  makeupFromDate: string | null = null; // YYYY-MM-DD
  makeupToDate: string | null = null;
  makeupSlots: MakeupSlot[] = [];
  loadingMakeup = false;
  makeupError: string | null = null;
  makeupCreatedMessage: string | null = null;
  user: CurrentUser | null = null;
  cancelbeforehours: number | null = null;
  childDeletionGraceDays: number = 0;



  constructor(
    private currentUser: CurrentUserService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snackBar: MatSnackBar



  ) {
    this.user = this.currentUser.current;
  }
  // ברירת מחדל למקרה קצה
  timeRangeOccupancyRateDays = 30;
  private unsubTenant?: () => void;

  //   async ngOnInit(): Promise<void> {
  //   // 1. קריאת פרמטרים מה־URL
  //   const qp = this.route.snapshot.queryParamMap;
  //     await this.loadFarmSettings();
  //     await this.loadPaymentPlans();

  //  this.unsubTenant = onTenantChange(async () => {
  //     // כל פעם שמחליפים membership/role וטוקן מתעדכן
  //     await this.loadChildrenFromCurrentUser();
  //   });

  //   // טעינה ראשונית
  //   this.loadChildrenFromCurrentUser();

  //   const needApproveParam = qp.get('needApprove');
  //   this.needApprove = needApproveParam === 'true';

  //   const qpChildId = qp.get('childId');
  // const isUuid = (v: string) =>
  //   /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);

  // if (qpChildId && isUuid(qpChildId)) {
  //   this.selectedChildId = qpChildId;
  // }

  //   //await this.loadInstructors();

  //   // 2. תמיד טוענים ילדים פעילים מהשרת (RLS יטפל בהורה/מזכירה)
  //   await this.loadChildrenFromCurrentUser();
  //     this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);

  // }
  // ngOnDestroy() {
  //   this.unsubTenant?.();
  // }
  async ngOnInit(): Promise<void> {
    // 1) קריאת פרמטרים מה-URL
    const qp = this.route.snapshot.queryParamMap;

    const needApproveParam = qp.get('needApprove');
    this.needApprove = needApproveParam === 'true';

    const qpChildId = qp.get('childId');
    const isUuid = (v: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);

    if (qpChildId && isUuid(qpChildId)) {
      this.selectedChildId = qpChildId;
    } else {
      this.selectedChildId = null;
    }

    this.unsubTenant = onTenantChange(async tenant => {
      this.selectedChildId = null;
      this.children = [];
      this.filteredChildren = [];
      this.filteredInstructors = [];
      this.childSearchTerm = '';
      this.user = this.currentUser.current;
      await this.reloadTenant(!!tenant);
    });
    await this.reloadTenant(true);
  }

  private tenantVersion = 0;
  private slotVersion = 0;
  private async reloadTenant(active: boolean): Promise<void> {
    const version = ++this.tenantVersion;
    ++this.slotVersion;
    this.onlineBookingChecked = false;
    this.allowOnlineBooking = false;
    this.paymentPlans = [];
    this.instructorNameById.clear();
    this.instructorNameByUid.clear();
    this.cancelbeforehours = this.displayedMakeupLessonsCount = null;
    this.timeRangeOccupancyRateDays = this.seriesSearchHorizonDays = this.childDeletionGraceDays = 0;
    this.seriesLessonCount = null;
    this.isOpenEndedSeries = false;
    this.loadingInstructorNames = this.loadingInstructors = false;
    this.existingSeriesGate = { kind: 'none' };
    this.makeupCandidatesAll = [];
    this.makeupSearchFromDate = this.makeupSearchToDate = null;
    this.loadingCandidateSlots = this.loadingMakeupCandidates = this.childrenLoading = false;
    if (!this.selectedChildId) await this.onChildChange();
    if (!active || version !== this.tenantVersion) return;
    try {
      if (!await this.loadFarmSettings(version) || version !== this.tenantVersion) return;
      if (!this.isSecretary && !this.allowOnlineBooking) return;
      await Promise.all([this.loadPaymentPlans(), this.loadInstructorNamesIndex()]);
      if (version !== this.tenantVersion) return;
      await this.loadChildrenFromCurrentUser();
      if (version === this.tenantVersion) this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);
    } catch (error) {
      if (version !== this.tenantVersion) return;
      this.onlineBookingChecked = true;
      this.allowOnlineBooking = false;
      this.childrenError = 'טעינת נתוני החווה נכשלה. יש לרענן את המסך.';
      console.error('Scheduler tenant load failed', error);
    }
  }

  ngOnDestroy() {
    ++this.tenantVersion;
    ++this.slotVersion;
    this.unsubTenant?.();
  }

  private async loadPaymentPlans(): Promise<void> {
    const version = this.tenantVersion;
    const supa = dbTenant();
    const { data, error } = await supa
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
`).eq('is_active', true)
      .order('name', { ascending: true });

    if (version !== this.tenantVersion) return;
    if (error) {
      console.error('loadPaymentPlans error', error);
      return;
    }

    this.paymentPlans = (data ?? []) as PaymentPlan[];
  }



  async openHolesForCandidate(c: MakeupCandidate): Promise<void> {
    if (this.tabsLocked) {
      this.selectedMakeupCandidate = null;
      this.candidateSlots = [];
      this.showUiHint('tab', this.missingTabMsg);
      return;
    }
    if (!this.selectedChildId) {
      this.candidateSlotsError = 'יש לבחור ילד';
      return;
    }

    this.selectedMakeupCandidate = c;
    this.candidateSlots = [];
    this.candidateSlotsError = null;

    // אם עוד לא נבחר מדריך ידנית – ברירת מחדל: המדריך של השיעור המקורי
    // if (!this.selectedInstructorId && c.instructor_id) {
    //   this.selectedInstructorId = c.instructor_id;
    // }

    // טווח חיפוש לחורים (אפשר לשנות לימים אחרים אם תרצי)
    this.makeupSearchFromDate = c.occur_date;
    this.makeupSearchToDate = this.addDays(
      c.occur_date,
      this.timeRangeOccupancyRateDays
    );

    await this.loadCandidateSlots();
  }
  async loadCandidateSlots(): Promise<void> {
    const slotVersion = ++this.slotVersion;
    this.candidateSlots = [];
    this.loadingCandidateSlots = false;
    if (!this.selectedMakeupCandidate || !this.selectedChildId) return;
    if (!this.makeupSearchFromDate || !this.makeupSearchToDate || this.makeupSearchFromDate > this.makeupSearchToDate) {
      this.candidateSlotsError = 'יש לבחור טווח תאריכים תקין.';
      return;
    }

    // ממירים מהערך של ה-select (uid או id_number) ל-id_number אמיתי מה-DB
    let instructorParam: string | null = null;

    if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
      const sel = this.instructors.find(
        i => i.instructor_uid === this.selectedInstructorId
      );
      instructorParam = sel?.instructor_id ?? null;  // זה ה-id_number (טקסט)
    }

    this.loadingCandidateSlots = true;
    this.candidateSlotsError = null;

    try {
      const { data, error } = await dbTenant().rpc('find_makeup_slots_for_lesson_by_id_number', {
        p_child_id: this.selectedChildId,
        p_instructor_id: instructorParam,         // יכול להיות null = כל המדריכים
        p_from_date: this.makeupSearchFromDate,
        p_to_date: this.makeupSearchToDate,
      });

      if (slotVersion !== this.slotVersion) return;
      if (error) {
        console.error('find_makeup_slots_for_lesson_by_id_number error', error);
        this.candidateSlots = [];
        this.candidateSlotsError = 'שגיאה בחיפוש חורים להשלמה לשיעור זה';
        return;
      }

      let slots = this.normalizeMakeupSlots(data ?? []);
      if (this.selectedChildId) {
        slots = this.filterSlotsByHardDeletion(slots, this.selectedChildId);
      }

      if (this.displayedMakeupLessonsCount != null && this.displayedMakeupLessonsCount > 0) {
        slots = slots.slice(0, this.displayedMakeupLessonsCount);
      }

      this.candidateSlots = slots;

      if (!slots.length) {
        const hard = this.getChildHardDeletionDate(this.selectedChildId!);
        this.candidateSlotsError = hard
          ? `אין חורים זמינים עד ${hard} (מחיקה מתוכננת).`
          : 'לא נמצאו חורים למדריך זה';
      } else {
        this.candidateSlotsError = null;
      }


    } finally {
      if (slotVersion === this.slotVersion) this.loadingCandidateSlots = false;
    }
  }
  private getSelectedInstructorIdNumberOrNull(): string | null {
    if (!this.selectedInstructorId || this.selectedInstructorId === 'any') return null;

    const sel = this.instructors.find(i => i.instructor_uid === this.selectedInstructorId);
    return sel?.instructor_id ?? null; // id_number
  }
  private applyInstructorFilterToLists(): void {
    const idNumber = this.getSelectedInstructorIdNumberOrNull();

    // ✅ פילטר רק על "שיעורים שניתן להשלים" (makeupCandidates)
    this.makeupCandidates = idNumber
      ? this.makeupCandidatesAll.filter(c => c.instructor_id === idNumber)
      : [...this.makeupCandidatesAll];

    // ✅ בלי פילטר בכלל על "שיעורים שמחפשים מילוי מקום"
    this.occupancyCandidates = [...this.occupancyCandidatesAll];

    // אם המועמד שנבחר ב-makeup לא קיים אחרי סינון -> לנקות
    if (
      this.selectedMakeupCandidate &&
      !this.makeupCandidates.some(x => this.sameCandidate(x, this.selectedMakeupCandidate!))
    ) {
      this.selectedMakeupCandidate = null;
      this.candidateSlots = [];
      this.candidateSlotsError = null;
    }

    // פה לא חייבים לנקות selectedOccupancyCandidate בגלל שינוי פילטר,
    // כי אין פילטר על הרשימה הזו.
  }

  onSeriesUnlimitedChange(): void {
    if (this.isOpenEndedSeries
    ) {
      this.seriesLessonCount = null; // אין כמות
    }
    // לאפס תוצאות קודמות
    this.recurringSlots = [];
    this.calendarSlotsByDate = {};
    this.seriesCalendarDays = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];
    this.seriesError = null;

    // אם יש ילד + מדריך/any (או noInstructorPreference) -> להריץ חיפוש
    if (this.selectedChildId && (this.noInstructorPreference || this.selectedInstructorId)) {
      this.searchRecurringSlots();
    }
  }

  private async loadFarmSettings(version: number): Promise<boolean> {
    const supa = dbTenant();

    const { data, error } = await supa
      .from('farm_settings')
      .select(`
  displayed_makeup_lessons_count,
  cancel_before_hours,
  time_range_occupancy_rate_days,
  series_search_horizon_days,
  child_deletion_grace_days,
  default_lessons_per_series,
  allow_online_booking
`)

      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (version !== this.tenantVersion) return false;
    this.onlineBookingChecked = true;

    if (error || !data) throw error ?? new Error('Missing farm settings');
    this.allowOnlineBooking = data?.allow_online_booking ?? true;
    this.displayedMakeupLessonsCount = data?.displayed_makeup_lessons_count ?? null;
    this.cancelbeforehours = data?.cancel_before_hours ?? null;
    this.timeRangeOccupancyRateDays =
      data?.time_range_occupancy_rate_days ?? 30;
    this.seriesSearchHorizonDays = data?.series_search_horizon_days ?? 90;
    this.childDeletionGraceDays = Number(data?.child_deletion_grace_days ?? 0);

    this.seriesLessonCount = data?.default_lessons_per_series ?? null;
    this.isOpenEndedSeries = data?.default_lessons_per_series == null;
    return true;

  }

  generateLessonSlots(start: string, end: string): { from: string, to: string }[] {
    const slots = [];

    // חיתוך לפורמט HH:MM (שימוש ב-5 התווים הראשונים)
    const startHHMM = start.substring(0, 5); // "08:00"
    const endHHMM = end.substring(0, 5);   // "12:00"

    let current = new Date(`1970-01-01T${startHHMM}:00`);
    const finish = new Date(`1970-01-01T${endHHMM}:00`);

    while (current < finish) {
      const next = new Date(current.getTime() + 60 * 60 * 1000); // שעה קדימה

      if (next > finish) break; // לא לייצר סלוט מעבר לטווח

      slots.push({
        from: current.toTimeString().substring(0, 5),
        to: next.toTimeString().substring(0, 5),
      });

      current = next;
    }

    return slots;
  }

  async onInstructorChange() {
    this.clearUiHint('instructor');
    this.clearUiHint('tab');        // כי tabsLocked תלוי במדריך
    this.clearUiHint('seriesCount'); // כי זה תלוי במדריך
    this.clearUiHint('payment');     // כי זה תלוי במדריך
    this.showInstructorDetails = this.selectedInstructorId !== 'any';

    // ✅ זה ישפיע רק על makeupCandidates (ולא על occupancyCandidates)
    this.applyInstructorFilterToLists();

    // ✅ אם אני בתוך טאב makeup ויש מועמד נבחר – לרענן חורים לפי מדריך
    if (this.selectedMakeupCandidate && this.makeupSearchFromDate && this.makeupSearchToDate) {
      await this.loadCandidateSlots();
    }

    // ✅ אם אני בתוך טאב occupancy ויש מועמד נבחר – לרענן את השיעורים שאפשר לקבוע לפי מדריך
    if (this.selectedTab === 'occupancy' && this.selectedOccupancyCandidate) {
      await this.openOccupancySlotsForCandidate(this.selectedOccupancyCandidate);
    }

    // סדרות נשאר כרגיל
    if (
      (this.selectedTab === 'series' || this.selectedTab === 'single') &&
      this.selectedChildId &&
      this.children.some(c => c.child_uuid === this.selectedChildId)
    ) {
      if (this.selectedTab === 'single' || this.seriesLessonCount || this.isOpenEndedSeries) {
        await this.searchRecurringSlots();
      }
    }
  }

  private calcAgeYears(birthDateStr: string): number | null {
    if (!birthDateStr) return null;

    // birthDateStr מגיע מה־DB בפורמט YYYY-MM-DD
    const birth = new Date(birthDateStr + 'T00:00:00');
    if (isNaN(birth.getTime())) return null;

    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();

    const monthDiff = today.getMonth() - birth.getMonth();
    const dayDiff = today.getDate() - birth.getDate();

    // אם טרם הגענו ליום ההולדת השנה – להוריד שנה
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      age--;
    }

    return age;
  }

  // private async loadChildrenFromCurrentUser(): Promise<void> {
  //   if (!this.user) return;

  //   const supa = dbTenant();

  //   const { data, error } = await supa
  //     .from('children')
  //     .select('child_uuid, first_name, last_name, instructor_id, status, gender, birth_date')
  //     .eq('status', 'Active')
  //     .order('first_name', { ascending: true });

  //   if (error) {
  //     console.error('loadChildrenFromCurrentUser error', error);
  //     return;
  //   }

  //   this.children = (data ?? []) as ChildWithProfile[];
  //   this.filteredChildren = [...this.children];
  // this.childSearchTerm = '';


  //   // אם עבר childId בניווט והוא קיים ברשימת הילדים הפעילים:
  //   if (this.selectedChildId && this.children.some(c => c.child_uuid === this.selectedChildId)) {
  //     await this.onChildChange();
  //   } else if (!this.selectedChildId && this.children.length === 1) {
  //     this.selectedChildId = this.children[0].child_uuid;
  //     await this.onChildChange();
  //   }
  // }
  private async loadChildrenFromCurrentUser(): Promise<void> {
    const version = this.tenantVersion;
    if (!this.user) return;

    this.childrenLoading = true;
    this.childrenError = null;

    const baseSelect =
      'child_uuid, first_name, last_name, instructor_id, status, gender, birth_date, scheduled_deletion_at, funding_source_id';

    // כמו אצלך: אם בטעות מישהו ישלח select בלי status, נוסיף
    const hasStatus = /(^|,)\s*status\s*(,|$)/.test(baseSelect);
    const selectWithStatus = hasStatus ? baseSelect : `${baseSelect}, status`;

    const role = getCurrentRoleInTenantSync();

    const res =
      role === 'parent'
        ? await fetchMyChildren(selectWithStatus)
        : await fetchActiveChildrenForTenant(selectWithStatus);

    if (version !== this.tenantVersion) return;
    this.childrenLoading = false;

    if (!res.ok) {
      this.childrenError = res.error ?? 'שגיאה בטעינת ילדים';
      this.children = [];
      this.filteredChildren = [];
      return;
    }

    const rowsAll = (res.data ?? []) as any[];

    const rows = rowsAll.filter(r =>
      r.status === 'Active' || r.status === 'Deletion Scheduled' || r.status === 'Pending Deletion Approval'
    );

    this.children = rows as ChildWithProfile[];
    this.filteredChildren = [...this.children];

    this.childSearchTerm = '';

    // בחירה אוטומטית כמו שהיה לך
    if (this.selectedChildId && this.children.some(c => c.child_uuid === this.selectedChildId)) {
      await this.onChildChange();
    } else if (!this.selectedChildId && this.children.length === 1) {
      this.selectedChildId = this.children[0].child_uuid;
      await this.onChildChange();
    }
  }
  // private async loadInstructorsForChild(childId: string): Promise<void> {
  //   this.instructorsError = null;
  //   this.loadingInstructors = true;
  //   this.instructors = [];

  //   const child = this.children.find(c => c.child_uuid === childId);
  //   if (!child) {
  //     this.loadingInstructors = false;
  //     return;
  //   }

  //   const childGender = child.gender ?? null;        // "זכר"/"נקבה"
  //   const childAgeYears = child.birth_date ? this.calcAgeYears(child.birth_date) : null;

  //   const supa = dbTenant();

  //   const { data, error } = await supa
  //   .from('instructors')
  //   .select(`
  //     id_number,
  //     uid,
  //     first_name,
  //     last_name,
  //     gender,
  //     certificate,
  //     about,
  //     education,
  //     phone,
  //     accepts_makeup_others,
  //     taught_child_genders,
  //     min_age_years_male,
  //     max_age_years_male,
  //     min_age_years_female,
  //     max_age_years_female
  //   `)
  //   .eq('accepts_makeup_others', true)
  //   .eq('status', 'Active')
  //   .not('uid', 'is', null)
  //   .order('first_name', { ascending: true }) as {
  //     data: InstructorDbRow[] | null;
  //     error: any;
  //   };

  //   if (error) {
  //     console.error('loadInstructorsForChild error', error);
  //     this.loadingInstructors = false;
  //     return;
  //   }

  //  const filtered = (data ?? []).filter(ins => {
  //   if (!ins.uid) return false;

  //   // ===== 1) סינון לפי מין הילד =====
  //   // אם taught_child_genders קיים ולא ריק => חייב להכיל את מין הילד
  //   if (childGender && ins.taught_child_genders && ins.taught_child_genders.length > 0) {
  //     if (!ins.taught_child_genders.includes(childGender)) return false;
  //   }
  //   // אם taught_child_genders ריק/NULL => מתאים לכולם

  //   // ===== 2) סינון לפי גיל + לפי מין הילד =====
  //   if (childAgeYears != null) {
  //     // בוחרים את טווח הגיל המתאים לפי מין הילד
  //     let minAge: number | null = null;
  //     let maxAge: number | null = null;

  //     if (childGender === 'זכר') {
  //       minAge = ins.min_age_years_male ?? null;
  //       maxAge = ins.max_age_years_male ?? null;
  //     } else if (childGender === 'נקבה') {
  //       minAge = ins.min_age_years_female ?? null;
  //       maxAge = ins.max_age_years_female ?? null;
  //     } else {

  //     }

  //     if (minAge != null && childAgeYears < minAge) return false;
  //     if (maxAge != null && childAgeYears > maxAge) return false;
  //   }

  //   return true;
  // });
  // this.instructors = filtered.map(ins => ({
  //   instructor_uid: ins.uid!,
  //   instructor_id: ins.id_number,
  //   full_name: `${ins.first_name ?? ''} ${ins.last_name ?? ''}`.trim(),
  //   gender: ins.gender,
  //   certificate: ins.certificate,
  //   about: ins.about,
  //   education: ins.education,
  //   phone: ins.phone,

  //   taught_child_genders: ins.taught_child_genders,

  //   min_age_years_male: ins.min_age_years_male,
  //   max_age_years_male: ins.max_age_years_male,
  //   min_age_years_female: ins.min_age_years_female,
  //   max_age_years_female: ins.max_age_years_female,
  // }));

  // this.filteredInstructors = [...this.instructors];
  // this.instructorSearchTerm = '';


  // this.loadingInstructors = false;

  // // ✅ מצב ריק: אין אף מדריך מתאים
  // if (!this.instructors.length) {
  //   this.instructorsError = 'לא נמצאו מדריכים שיכולים ללמד את הילד/ה הזה/זו, נא לפנות למזכירות';

  //   // ננקה בחירה כדי שלא יישאר "any" או מדריך קודם
  //   this.selectedInstructorId = null;

  //   // אם יש לך דגל שמאפשר "ללא העדפה" – לנקות גם אותו
  //   this.noInstructorPreference = false;

  //   this.filteredInstructors = [];
  //   return;
  // }

  // // ✅ יש מדריכים
  // this.instructorsError = null;
  // }
  private async loadInstructorsForChild(childId: string): Promise<void> {
    const version = this.tenantVersion;
    this.instructorsError = null;
    this.loadingInstructors = true;
    this.instructors = [];
    this.filteredInstructors = [];

    const child = this.children.find(c => c.child_uuid === childId);
    if (!child) {
      this.loadingInstructors = false;
      return;
    }

    const childGender: TaughtChildGender | null = isTaughtChildGender(child.gender) ? child.gender : null;

    const childAgeYears = child.birth_date ? this.calcAgeYears(child.birth_date) : null;

    const role = getCurrentRoleInTenantSync(); // 👈 אותו מנגנון כמו ילדים
    const supa = dbTenant();

    // ⚠️ בטעינה “לכולם” אנחנו חייבים להביא גם accepts_makeup_others וגם uid וכו'
    const { data, error } = await supa
      .from('booking_instructors_v1')
      .select(`
      id_number,
      uid,
      first_name,
      last_name,
      gender,
      certificate,
      about,
      education,
      accepts_makeup_others,
      status,
      taught_child_genders,
      min_age_years_male,
      max_age_years_male,
      min_age_years_female,
      max_age_years_female
    `)
      .eq('status', 'Active')                 // שומרת רק Active
      .order('first_name', { ascending: true }) as {
        data: InstructorDbRow[] | null;
        error: any;
      };

    if (version !== this.tenantVersion) return;
    if (error) {
      console.error('loadInstructorsForChild error', error);
      this.loadingInstructors = false;
      return;
    }

    const rows = (data ?? []);

    // ===== הורה: רק מתאימים באמת (כמו היום) =====
    if (role === 'parent') {
      const filtered = rows.filter(ins => {
        if (!ins.uid) return false;                 // חובה uid
        if (ins.accepts_makeup_others !== true) return false;

        // מין
        if (childGender && ins.taught_child_genders?.length) {
          if (!ins.taught_child_genders.includes(childGender)) return false;
        }

        // גיל לפי מין
        if (childAgeYears != null && childGender) {
          const minAge =
            childGender === 'זכר' ? (ins.min_age_years_male ?? null)
              : childGender === 'נקבה' ? (ins.min_age_years_female ?? null)
                : null;

          const maxAge =
            childGender === 'זכר' ? (ins.max_age_years_male ?? null)
              : childGender === 'נקבה' ? (ins.max_age_years_female ?? null)
                : null;

          if (minAge != null && childAgeYears < minAge) return false;
          if (maxAge != null && childAgeYears > maxAge) return false;
        }

        return true;
      });

      this.instructors = filtered.map(ins => ({
        ...ins,
        instructor_id: ins.id_number,
        instructor_uid: ins.uid,
        full_name: `${ins.first_name ?? ''} ${ins.last_name ?? ''}`.trim(),
        isEligible: true,
        ineligibleReasons: [],
        ineligibleReasonText: '',
        taught_child_genders: ins.taught_child_genders ?? [],

        min_age_years_male: ins.min_age_years_male,
        max_age_years_male: ins.max_age_years_male,
        min_age_years_female: ins.min_age_years_female,
        max_age_years_female: ins.max_age_years_female,
      }));

    } else {
      // ===== מזכירה/אחרים: כולם + סימון סיבות + מיון =====
      const all = rows.map(ins => {
        const elig = this.buildEligibility(ins, childGender, childAgeYears);

        return {
          ...ins,
          instructor_id: ins.id_number,
          instructor_uid: ins.uid,
          full_name: `${ins.first_name ?? ''} ${ins.last_name ?? ''}`.trim(),
          isEligible: elig.isEligible,
          ineligibleReasons: elig.reasons,
          ineligibleReasonText: elig.reasonText,
        } as InstructorPickRow;
      });

      // מיון: מתאימים למעלה, אחר כך לא מתאימים
      all.sort((a, b) => {
        const ea = a.isEligible ? 0 : 1;
        const eb = b.isEligible ? 0 : 1;
        if (ea !== eb) return ea - eb;
        return (a.full_name ?? '').localeCompare(b.full_name ?? '');
      });

      this.instructors = all;
    }

    this.filteredInstructors = [...this.instructors];
    this.instructorSearchTerm = '';
    this.loadingInstructors = false;

    // הודעת “אין מדריכים” — רק להורה! (כי למזכירה תמיד יהיו “כולם”)
    if (role === 'parent' && !this.instructors.length) {
      this.instructorsError = 'לא נמצאו מדריכים שיכולים ללמד את הילד/ה הזה/זו, נא לפנות למזכירות';
      this.selectedInstructorId = null;
      this.noInstructorPreference = false;
      this.filteredInstructors = [];
      return;
    }

    this.instructorsError = null;
  }

  selectFirstChildFromSearch(event: any): void {
    event.preventDefault();
    event.stopPropagation();

    // אם אין תוצאות – לא עושים כלום
    if (!this.filteredChildren.length) {
      return;
    }

    const first = this.filteredChildren[0];

    // לבחור את הילד הראשון
    this.selectedChildId = first.child_uuid;

    // לאפס את שורת החיפוש ולהחזיר את כל הילדים
    this.childSearchTerm = '';
    this.filterChildren();

    // לסגור את הדרופ-דאון אם יש רפרנס
    if (this.childSelect) {
      this.childSelect.close();
    }

    // להריץ את כל הלוגיקה של שינוי ילד
    this.onChildChange();
  }
  selectFirstInstructorFromSearch(event: any): void {
    // לא לגלול / לא לסגור את הדרופ-דאון
    if (event?.preventDefault) {
      event.preventDefault();
    }
    if (event?.stopPropagation) {
      event.stopPropagation();
    }

    if (!this.filteredInstructors.length) {
      return;
    }

    const first = this.filteredInstructors[0];

    // בוחרים את המדריך הראשון מהרשימה המסוננת
    this.selectedInstructorId = first.instructor_uid;

    // סוגרים את הדרופ-דאון
    if (this.instructorSelect) {
      this.instructorSelect.close();
    }

    // מאפסים את שורת החיפוש ומחזירים את כל הרשימה
    this.instructorSearchTerm = '';
    this.filteredInstructors = [...this.instructors];

    // מריצים את הלוגיקה הרגילה של שינוי מדריך
    this.onInstructorChange();
  }

  async onChildSelected(): Promise<void> {
    // איפוס שורת החיפוש אחרי בחירה
    this.childSearchTerm = '';
    this.filteredChildren = [...this.children];

    // הלוגיקה הקיימת שלך
    await this.onChildChange();
  }

  // =========================================
  //  שינוי ילד – טוען אישורים ומנקה מצבים
  // =========================================
  async onChildChange(): Promise<void> {
    ++this.slotVersion;
    this.loadingCandidateSlots = false;
    this.makeupCandidatesAll = [];
    const version = this.tenantVersion;
    // איפוס הודעות ומצבים ישנים
    this.clearUiHint('child');
    this.clearUiHint('instructor');
    this.clearUiHint('tab');
    this.clearUiHint('seriesCount');
    this.clearUiHint('payment');

    this.paymentSourceForSeries = null;

    this.selectedPaymentPlanId = null;
    this.seriesCreatedMessage = null;
    this.seriesError = null;
    // ✅ איפוס קובץ/קישור הפניה
    this.referralFile = null;
    this.referralUrl = null;
    this.referralUploadError = null;

    // איפוס נתונים של סדרות
    this.recurringSlots = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];
    this.calendarSlotsByDate = {};
    this.seriesCalendarDays = [];

    // איפוס נתוני השלמות
    this.makeupSlots = [];
    this.makeupCandidates = [];
    this.selectedMakeupCandidate = null;
    this.candidateSlots = [];
    this.candidateSlotsError = null;

    // איפוס אישורים (למרות שעכשיו לא משתמשים – שלא יישאר זבל ישן)
    this.approvals = [];
    this.selectedApprovalId = null;

    // איפוס בחירת מדריך בכל פעם שמחליפים ילד
    this.selectedInstructorId = null;
    this.showInstructorDetails = false;
    this.noInstructorPreference = false;

    // ===== Occupancy reset =====
    this.occupancyCandidates = [];
    this.occupancyCandidatesAll = [];

    this.selectedOccupancyCandidate = null;

    this.occupancySlots = [];
    this.selectedOccupancySlot = null;

    this.occupancyError = null;
    this.occupancySlotsError = null;

    this.occupancyCreatedMessage = null;

    this.loadingOccupancyCandidates = false;
    this.loadingOccupancySlots = false;
    // אם אין ילד – מנקים רשימת מדריכים ויוצאים
    if (!this.selectedChildId) {
      this.instructors = [];
      return;
    }
    await this.loadExistingSeriesGateForChild(this.selectedChildId);
    if (version !== this.tenantVersion) return;
    // טוענים מדריכים מתאימים לילד שנבחר
    await this.loadInstructorsForChild(this.selectedChildId);
    if (version !== this.tenantVersion) return;

    // טוענים שיעורים שניתן להשלים עבור הילד
    await this.loadMakeupCandidatesForChild();
    if (version !== this.tenantVersion) return;
    await this.loadOccupancyCandidatesForChild();   // 👈 חדש


    // בונים מחדש קלנדר לסדרות עבור החודש הנוכחי (ריק עד שהורה ילחץ "חפש סדרות זמינות")
    this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);
  }
  filterChildren(): void {
    const term = this.childSearchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredChildren = [...this.children];
      return;
    }

    this.filteredChildren = this.children.filter(c =>
      `${c.first_name ?? ''} ${c.last_name ?? ''}`
        .toLowerCase()
        .includes(term)
    );
  }

  filterInstructors(): void {
    const term = this.instructorSearchTerm.trim().toLowerCase();
    if (!term) {
      this.filteredInstructors = [...this.instructors];
      return;
    }

    this.filteredInstructors = this.instructors.filter(ins =>
      `${ins.full_name ?? ''}`.toLowerCase().includes(term)
    );
  }

  private async loadMakeupCandidatesForChild(): Promise<void> {
    const version = this.tenantVersion;
    if (!this.selectedChildId) return;

    this.loadingMakeupCandidates = true;
    this.makeupCandidates = [];
    this.makeupError = null;

    try {
      const { data, error } = await dbTenant().rpc(
        'get_child_makeup_candidates',
        { _child_id: this.selectedChildId }
      );



      if (version !== this.tenantVersion) return;
      if (error) {
        console.error('get_child_makeup_candidates error', error);
        this.makeupError = 'שגיאה בטעינת שיעורים שניתן להשלים';
        return;
      }

      this.makeupCandidatesAll = (data ?? []) as MakeupCandidate[];
      this.applyInstructorFilterToLists();


    } finally {
      if (version === this.tenantVersion) this.loadingMakeupCandidates = false;
    }
  }
  private async loadOccupancyCandidatesForChild(): Promise<void> {
    const version = this.tenantVersion;
    if (!this.selectedChildId) return;

    this.loadingOccupancyCandidates = true;
    this.occupancyError = null;
    this.occupancyCandidates = [];

    try {
      const { data, error } = await dbTenant().rpc(
        'get_child_occupancy_candidates',
        { _child_id: this.selectedChildId }
      );


      if (version !== this.tenantVersion) return;
      if (error) {
        console.error('get_child_occupancy_candidates error', error);
        this.occupancyError = 'שגיאה בטעינת שיעורים למילוי מקום';
        return;
      }

      const raw = (data ?? []) as OccupancyCandidate[];

      // העשרה בשם מדריך (כמו שיש לך)
      const enriched = raw.map(o => {
        const ins = this.instructors.find(i =>
          i.instructor_id === o.instructor_id || i.instructor_uid === o.instructor_id
        );

        return { ...o, instructor_name: ins?.full_name ?? null };
      });

      this.occupancyCandidatesAll = enriched;
      this.applyInstructorFilterToLists();

    } finally {
      if (version === this.tenantVersion) this.loadingOccupancyCandidates = false;
    }
  }
  getInstructorNameById(id: string | null | undefined): string {
    if (!id) return '';
    const ins = this.instructors.find(i =>
      i.instructor_id === id || i.instructor_uid === id
    );
    return ins?.full_name ?? id; // fallback: ת"ז אם לא נמצא
  }
  showAvailableOccupancyLessons(o: OccupancyCandidate) {
    // navigation / dialog logic here
  }

  // =========================================
  //   חיפוש סדרות זמינות (find_recurring_slots)
  // =========================================
  async searchRecurringSlots(): Promise<void> {
    this.seriesError = null;
    this.seriesCreatedMessage = null;
    this.recurringSlots = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];
    this.calendarSlotsByDate = {};
    // ✅ מוצאים את הילד לפי child_uuid אמיתי מתוך this.children
    const child = this.children.find(c => c.child_uuid === this.selectedChildId);

    if (!this.selectedChildId || !child) {
      console.error('❌ selectedChildId is not a valid child_uuid:', this.selectedChildId, this.children);
      this.seriesError = 'יש לבחור ילד מתוך הרשימה';
      return;
    } const isSingle = this.selectedTab === 'single';
    const useOpenEndedSearch = !isSingle && this.isOpenEndedSeries;

    if (!isSingle) {
      if (this.existingSeriesGate.kind === 'pending_request') {
        this.seriesError = 'לילד כבר קיימת בקשה פתוחה לסדרה.';
        return;
      }

      if (this.existingSeriesGate.kind === 'open_ended') {
        this.seriesError = 'לילד קיימת סדרה ללא הגבלה.';
        return;
      }

      if (!this.isOpenEndedSeries && this.seriesLessonCount == null) {
        this.seriesError = 'יש לבחור כמות שיעורים בסדרה';
        return;
      }
    }


    if (!this.noInstructorPreference && !this.selectedInstructorId) {
      this.seriesError = 'יש לבחור מדריך או לסמן שאין העדפה';
      return;
    }

    // ממירים ל-id_number אמיתי של המדריך
    let instructorParam: string | null = null;
    if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
      const sel = this.instructors.find(
        i =>
          i.instructor_uid === this.selectedInstructorId ||
          i.instructor_id === this.selectedInstructorId
      );
      instructorParam = sel?.instructor_id ?? null;
    }

    const today = new Date();
    let fromDate = this.formatLocalDate(today);

    // ✅ אם יש סדרה רגילה פעילה – מתחילים מה-end_date שלה
    if (!isSingle && this.existingSeriesGate.kind === 'regular') {
      fromDate = this.addDays(this.existingSeriesGate.endDate, 1);
    }
    // ✅ רגיל: 3 חודשים קדימה | ללא הגבלה: לפי series_search_horizon_days
    let toDate: string;
    if (useOpenEndedSearch) {
      const to = new Date();
      to.setDate(to.getDate() + (this.seriesSearchHorizonDays ?? 90));
      toDate = this.formatLocalDate(to);
    } else {
      const to = new Date();
      to.setMonth(to.getMonth() + 3);
      toDate = this.formatLocalDate(to);
    }
    const payload = {
      p_child_id: child.child_uuid,
      p_lesson_count: this.seriesLessonCount,
      p_instructor_id_number: instructorParam,
      p_from_date: fromDate,
      p_to_date: toDate,
    };



    this.loadingSeries = true;

    try {
      let data: any[] | null = null;
      let error: any = null;

      if (useOpenEndedSearch) {
        // 🔹 קריאה לפונקציה החדשה מה-DB
        const payloadUnlimited = {
          p_child_id: child.child_uuid,
          p_from_date: fromDate,
          p_instructor_id_number: instructorParam
        };

        ({ data, error } = await dbTenant().rpc(
          'find_open_ended_series_slots_with_skips',
          payloadUnlimited
        ));


      } else {
        const cutoff = this.getChildBookingCutoff(child.child_uuid); // "YYYY-MM-DD" | null

        if (cutoff) {
          // אם היום כבר אחרי cutoff – אין מה לחפש בכלל
          if (fromDate > cutoff) {
            this.seriesError = `לא ניתן להזמין שיעורים אחרי ${cutoff} בגלל מחיקה מתוכננת לילד.`;
            return;
          }

          // toDate לא עובר את cutoff
          if (toDate > cutoff) {
            toDate = cutoff;
          }
        }
        const requestedLessonCount = isSingle ? 1 : this.seriesLessonCount;
        // 🔹 קריאה לפונקציה הישנה (עם כמות שיעורים)
        const payloadRegular = {
          p_child_id: child.child_uuid,
          p_lesson_count: requestedLessonCount,
          p_instructor_id_number: instructorParam,
          p_from_date: fromDate,
          p_to_date: toDate,
        };

        ({ data, error } = await dbTenant().rpc(
          'find_series_slots_with_skips',
          payloadRegular
        ));
      }


      if (error) {
        console.error(error);
        this.seriesError = 'שגיאה בחיפוש סדרות זמינות';
        return;
      }
      //const raw = (data ?? []) as RecurringSlotWithSkips[];

      let raw: RecurringSlotWithSkips[] = (data ?? []).map((r: any) => ({
        lesson_date: r.lesson_date,
        start_time: r.start_time,
        end_time: r.end_time,
        instructor_id: r.instructor_id ?? null,
        skipped_farm_days_off: r.skipped_farm_days_off ?? [],
        skipped_instructor_unavailability: r.skipped_instructor_unavailability ?? [],
        riding_type_id: r.riding_type_id ?? null,
        riding_type_name: r.riding_type_name ?? null,
      }));

      // ✅ בסדרה חדשה: לא להציג ימים שהם עד וכולל יום הסיום של הסדרה הקיימת
      const gate = this.existingSeriesGate;

      if (!isSingle && gate.kind === 'regular') {
        raw = raw.filter(s => s.lesson_date > gate.endDate);
      }

      // קודם ממיינים לפי תאריך ואז שעה ואז מדריך,
      // כדי שה"ראשון בזמן" לכל תבנית יהיה באמת הראשון.
      const sorted = [...raw].sort((a, b) => {
        const cmpDate = a.lesson_date.localeCompare(b.lesson_date);
        if (cmpDate !== 0) return cmpDate;

        const cmpTime = a.start_time.localeCompare(b.start_time);
        if (cmpTime !== 0) return cmpTime;

        return (a.instructor_id || '').localeCompare(b.instructor_id || '');
      });

      // כאן נשמור תבניות שכבר ראינו:
      // key = instructor_id | weekday(0–6) | HH:MM
      const seenPatterns = new Set<string>();
      const filtered: RecurringSlotWithSkips[] = [];

      for (const s of sorted) {
        const d = new Date(s.lesson_date + 'T00:00:00');
        const weekday = d.getDay();                  // 0=ראשון ... 6=שבת
        const startHHMM = s.start_time.substring(0, 5); // "11:00" מתוך "11:00:00"

        const patternKey = `${s.instructor_id}|${weekday}|${startHHMM}`;

        // אם כבר היה לפני זה אותו מדריך / אותו יום בשבוע / אותה שעה → מדלגים
        if (seenPatterns.has(patternKey)) {
          continue;
        }

        // אחרת – זו הפעם הראשונה לתבנית הזו → מוסיפים
        seenPatterns.add(patternKey);
        filtered.push(s);
      }

      // this.recurringSlots = filtered.map(s => {
      //   const ins = this.instructors.find(i =>
      //     i.instructor_id === s.instructor_id ||
      //     i.instructor_uid === s.instructor_id
      //   );

      //   return {
      //     ...s,
      //     instructor_name: ins?.full_name ?? (s.instructor_id ?? undefined),
      //     // אם את רוצה תמיד מחרוזת:
      //     // instructor_name: ins?.full_name ?? (s.instructor_id ?? 'לא ידוע'),
      //   };
      // });

      // this.mapRecurringSlotsToCalendar();

      //     if (!this.recurringSlots.length) {
      //       this.seriesError = 'לא נמצאו זמנים מתאימים לסדרה בזמן הקרוב, נא לפנות למזכירות';
      //       return;
      //     }
      // const child = this.children.find(c => c.child_uuid === this.selectedChildId);

      let filteredSlots = filtered;
      filteredSlots = filteredSlots.filter(s => this.canSeriesFitBeforeDeletion(s, child));


      this.recurringSlots = filteredSlots.map(s => {
        const ins = this.instructors.find(i =>
          i.instructor_id === s.instructor_id || i.instructor_uid === s.instructor_id
        );

        return {
          ...s,
          instructor_name: ins?.full_name ?? (s.instructor_id ?? undefined),
        };
      });

      this.mapRecurringSlotsToCalendar();
      if (!filtered.length) {
        this.seriesError = 'לא נמצאו זמנים מתאימים לסדרה בזמן הקרוב, נא לפנות למזכירות';
        return;
      }

      if (!filteredSlots.length) {
        const cutoff = this.getChildBookingCutoff(child.child_uuid);

        this.seriesError = isSingle
          ? `לא נמצאו שיעורים פנויים עד ${cutoff} בגלל מחיקה מתוכננת.`
          : `כל הזמנים שנמצאו לא מתאימים לסדרה עד ${cutoff} בגלל מחיקה מתוכננת.`;

        return;
      }


      // קפיצה ליום הראשון הפנוי
      const first = [...this.recurringSlots].sort((a, b) =>
        a.lesson_date.localeCompare(b.lesson_date)
      )[0];

      if (first) {
        const d = new Date(first.lesson_date + 'T00:00:00');
        this.currentCalendarYear = d.getFullYear();
        this.currentCalendarMonth = d.getMonth();

        this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);

        this.selectedSeriesDate = first.lesson_date;
        this.selectedSeriesDaySlots =
          this.calendarSlotsByDate[first.lesson_date] ?? [];
      }
    } finally {
      this.loadingSeries = false;
    }
  }

  onSeriesLessonCountChange(val: number | null): void {
    this.clearUiHint('seriesCount');

    this.seriesLessonCount = val;

    // איפוס תצוגה קודמת
    this.recurringSlots = [];
    this.calendarSlotsByDate = {};
    this.seriesCalendarDays = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];
    this.seriesError = null;

    if (val == null) {
      return;
    }


    // אם עדיין אין ילד נבחר – נחכה
    if (
      !this.selectedChildId ||
      !this.children.some(c => c.child_uuid === this.selectedChildId)
    ) {
      return;
    }

    // אם חייבים מדריך ולא נבחר – נחכה
    if (!this.noInstructorPreference && !this.selectedInstructorId) {
      return;
    }

    // הכול מוכן – נריץ חיפוש
    this.searchRecurringSlots();
  }
  private async uploadReferralIfNeeded(childId: string): Promise<string | null> {
    if (!this.referralFile) {
      this.referralUrl = null;
      return null;
    }

    try {
      const ext = this.referralFile.name.split('.').pop() || 'bin';
      const filePath = `referrals/${childId}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase!
        .storage
        .from('referrals')
        .upload(filePath, this.referralFile);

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
    } catch (e) {
      console.error('referral upload exception', e);
      throw e;
    }
  }
  //   // יצירת סדרה בפועל – insert ל-lessons (occurrences נוצרים מה-view)
  async createSeriesFromSlot(slot: RecurringSlotWithSkips): Promise<void> {
    if (!this.selectedChildId) return;

    // ✅ אם "ללא הגבלה" מותר בלי כמות, אחרת חובה כמות
    if (!this.isOpenEndedSeries && this.seriesLessonCount == null) {

      this.seriesError = 'יש לבחור כמות שיעורים בסדרה לפני קביעת הסדרה';
      this.showErrorToast(this.seriesError);
      return;
    }

    // ✅ חייב מסלול תשלום
    if (!this.selectedPaymentPlanId) {
      this.seriesError = 'יש לבחור מסלול תשלום';
      this.showErrorToast(this.seriesError);
      return;
    }

    // ✅ ת"ז מדריך (id_number) - לפי הבחירה או לפי הסלוט
    let instructorIdNumber: string | null = null;
    if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
      const selected = this.instructors.find(i =>
        i.instructor_uid === this.selectedInstructorId ||
        i.instructor_id === this.selectedInstructorId
      );
      instructorIdNumber = selected?.instructor_id ?? slot.instructor_id ?? null;
    } else {
      instructorIdNumber = slot.instructor_id ?? null;
    }

    if (!instructorIdNumber) {
      this.seriesError = 'חסר מדריך (ת"ז) לקביעת הסדרה';
      this.showErrorToast(this.seriesError);
      return;
    }

    // ✅ uid של מדריך (ל־health_approvals.instructor_uid)
    const instructorUid = this.instructors.find(i => i.instructor_id === instructorIdNumber)?.instructor_uid ?? null;
    if (!instructorUid) {
      this.seriesError = 'חסר instructor_uid עבור המדריך שנבחר';
      this.showErrorToast(this.seriesError);
      return;
    }

    // ✅ riding_type_id חובה לפי החתימה שבנינו
    const ridingTypeId = slot.riding_type_id ?? null;
    if (!ridingTypeId) {
      this.seriesError = 'חסר סוג שיעור (riding_type_id) בסלוט שנבחר';
      this.showErrorToast(this.seriesError);
      return;
    }
    const maxParticipants = await this.getMaxParticipantsByRidingTypeId(ridingTypeId);

    // ✅ מקור תשלום
    const paymentSource: 'health_fund' | 'private' =
      this.paymentSourceForSeries === 'health_fund' ? 'health_fund' : 'private';

    // ✅ אם זה קופה – צריך approval (אלא אם את תומכת ביצירת אישור חדש דרך המזכירה; כרגע נשען על selectedApproval)
    const approval = this.selectedApproval;
    const existingApprovalId =
      paymentSource === 'health_fund' ? (approval?.approval_id ?? null) : null;

    if (paymentSource === 'health_fund' && !existingApprovalId) {
      this.seriesError = 'לא נבחר אישור טיפול לקופה';
      this.showErrorToast(this.seriesError);
      return;
    }

    // const paymentSource: 'health_fund' | 'private' = /* מה שנבחר */;
    //const existingApprovalId: string | null = /* אם נבחר אישור קיים, אחרת null */;
    const plan = this.selectedPaymentPlan;

    // אם למסלול נדרש מסמך - גם מזכירה חייבת לבחור קובץ
    if (plan?.require_docs_at_booking && !this.isSecretary && !this.referralFile) {
      this.seriesError = 'למסלול שנבחר נדרש מסמך מצורף';
      this.showErrorToast(this.seriesError);
      return;
    }

    let uploadedReferralUrl: string | null = null;

    if (this.referralFile) {
      try {
        uploadedReferralUrl = await this.uploadReferralIfNeeded(this.selectedChildId);
      } catch {
        this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב.';
        this.showErrorToast(this.seriesError);
        return;
      }
    }
    const rpcPayload: any = {
      // ===== חובה =====
      p_child_id: this.selectedChildId,
      p_instructor_id_number: instructorIdNumber,
      p_instructor_uid: instructorUid,
      p_series_start_date: slot.lesson_date,
      p_start_time: slot.start_time,
      p_riding_type_id: ridingTypeId,
      p_payment_plan_id: this.selectedPaymentPlanId,
      p_payment_source: paymentSource,
      p_is_open_ended: this.isOpenEndedSeries,

      // ===== אופציונלי =====
      p_repeat_weeks: this.isOpenEndedSeries ? null : this.seriesLessonCount,
      p_series_search_horizon_days: this.seriesSearchHorizonDays ?? 90,

      // אם יש אישור קיים (רק בקופה)
      p_existing_approval_id: paymentSource === 'health_fund' ? existingApprovalId : null,

      // שדות ליצירת אישור חדש (רק אם קופה + אין אישור קיים)
      p_referral_url:
        paymentSource === 'health_fund' && !existingApprovalId ? uploadedReferralUrl : null,
      p_payment_docs_url: uploadedReferralUrl,

      // ✅ לבטל לגמרי את אלה כדי שלא יהיו שגיאות קומפילציה:
      p_funding_source_id:
        paymentSource === 'health_fund'
          ? this.selectedChild?.funding_source_id ?? null
          : null, p_approval_number: null,
      p_total_lessons: null,

      p_origin: this.user?.role === 'parent' ? 'parent' : 'secretary',
      p_max_participants: maxParticipants

    };

    this.loadingSeries = true;
    this.seriesError = null;

    try {
      const { data, error } = await dbTenant().rpc(
        'create_series_with_validation',
        rpcPayload
      );

      if (error) {
        console.error('create_series_with_validation error', error);
        this.seriesError = 'שגיאה ביצירת הסדרה';
        this.showErrorToast(this.seriesError);
        return;
      }

      const res = (Array.isArray(data) ? data[0] : data) as CreateSeriesWithValidationResult | null;

      if (!res?.ok) {
        const msg = this.getBookingErrorMessage(
          res?.deny_reason,
          'לא ניתן ליצור את הסדרה. יש לרענן את הזמינות ולנסות שוב.'
        );

        this.seriesError = msg;
        this.showErrorToast(msg);
        return;
      }

      this.showSuccessToast('הסדרה נוצרה בהצלחה ✔️');
      await this.onChildChange();
    } finally {
      this.loadingSeries = false;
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

    // בדיקת גודל (נניח עד 5MB)
    const maxSizeMb = 5;
    if (file.size > maxSizeMb * 1024 * 1024) {
      this.referralUploadError = `הקובץ גדול מדי (מעל ${maxSizeMb}MB)`;
      return;
    }

    // אפשר להוסיף כאן בדיקת סוג קובץ אם תרצי (pdf / image)
    this.referralFile = file;
  }


  async bookMakeupSlot(slot: MakeupSlot): Promise<void> {
    if (!this.selectedChildId || !this.selectedMakeupCandidate) {
      this.makeupError = 'חסר ילד או שיעור מקור להשלמה';
      return;
    }

    // ===== 1) למלא נתונים לדיאלוג (כמו בהורה) =====
    this.confirmData.newDate = slot.occur_date;
    this.confirmData.newStart = slot.start_time.substring(0, 5);
    this.confirmData.newEnd = slot.end_time.substring(0, 5);
    this.confirmData.newInstructorName =
      slot.instructor_name ??
      this.getInstructorDisplayName(slot.instructor_id) ??
      this.getInstructorNameById(slot.instructor_id) ??
      slot.instructor_id;
    this.confirmData.oldDate = this.selectedMakeupCandidate.occur_date;
    this.confirmData.oldStart = this.selectedMakeupCandidate.start_time.substring(0, 5);
    this.confirmData.oldEnd = this.selectedMakeupCandidate.end_time.substring(0, 5);
    this.confirmData.oldInstructorName =
      this.selectedMakeupCandidate?.instructor_name ??
      this.getInstructorDisplayName(this.selectedMakeupCandidate?.instructor_id) ??
      this.getInstructorNameById(this.selectedMakeupCandidate?.instructor_id ?? null) ??
      (this.selectedMakeupCandidate?.instructor_id ?? '');

    // ===== 2) לפתוח את אותו דיאלוג בדיוק =====
    const dialogRef = this.dialog.open(this.confirmMakeupDialog, {
      width: '380px',
      disableClose: true,
      data: {},
    });

    const dialogTenant = this.tenantVersion;
    dialogRef.afterClosed().subscribe(async confirmed => {
      if (dialogTenant !== this.tenantVersion) return;
      if (!confirmed) return;

      if (!this.selectedMakeupCandidate) {
        this.showErrorToast('השיעור המקורי להשלמה אינו זמין יותר');
        return;
      }
      // ===== 3) רק אם אישרה - ממשיכים לקביעה בפועל =====
      // (כאן זה הקוד שהיה לך כבר – הוספתי אותו פנימה)

      const instructorIdNumber =
        this.selectedInstructorId === 'any'
          ? slot.instructor_id
          : (
            this.instructors.find(i =>
              i.instructor_uid === this.selectedInstructorId ||
              i.instructor_id === this.selectedInstructorId
            )?.instructor_id ?? slot.instructor_id
          );

      const instructorUid =
        this.instructors.find(i => i.instructor_id === instructorIdNumber)
          ?.instructor_uid ?? null;

      if (!instructorUid) {
        this.makeupError = 'לא נמצא instructor_uid למדריך שנבחר';
        return;
      }

      const baseLessonUid = this.selectedMakeupCandidate.lesson_occ_exception_id;

      try {
        const { data, error } = await dbTenant().rpc(
          'book_makeup_lesson_with_validation',
          {
            p_child_id: this.selectedChildId,
            p_instructor_id_number: instructorIdNumber,
            p_instructor_uid: instructorUid,
            p_occur_date: slot.occur_date,
            p_start_time: slot.start_time,
            p_end_time: slot.end_time,
            p_base_lesson_uid: baseLessonUid,

            p_payment_source: this.selectedApproval ? 'health_fund' : 'private',
            p_approval_id: this.selectedApproval?.approval_id ?? null,
            p_payment_plan_id: this.selectedPaymentPlanId ?? null,
            p_riding_type_id: slot.lesson_ridding_type ?? null,
            p_capacity: slot.max_participants ?? 1,
            p_current_booked: 1
          }
        );

        if (error) {
          console.error(error);
          if (error.message?.includes('Slot is no longer available')) {
            this.showErrorToast('השיעור כבר נתפס, יש לרענן את הרשימה');
          } else {
            this.showErrorToast('שגיאה בקביעת שיעור ההשלמה');
          }
          return;
        }

        this.showSuccessToast('שיעור ההשלמה נקבע בהצלחה ✔️');
        await this.onChildChange();

      } catch (e) {
        console.error(e);
        this.showErrorToast('שגיאה בלתי צפויה בקביעת שיעור ההשלמה');
      }
    });
  }

  async onMakeupSlotChosen(slot: MakeupSlot): Promise<void> {
    if (this.tabsLocked) {
      this.showErrorToast('יש לבחור ילד/ה ומדריך לפני קביעת שיעור השלמה');
      return;
    }

    if (this.isSecretary) {
      await this.bookMakeupSlot(slot);
    } else {
      await this.requestMakeupFromSecretary(slot);
    }
  }

  // בקשת שיעור השלמה מהמזכירה – מכניס גם ל-secretarial_requests וגם ל-lessons
  async requestMakeupFromSecretary(slot: MakeupSlot): Promise<void> {
    if (!this.selectedChildId || !this.user || !this.selectedMakeupCandidate) {
      this.makeupError = 'חסר ילד או שיעור מקור להשלמה';
      return;
    }

    // מידע חדש
    this.confirmData.newDate = slot.occur_date;
    this.confirmData.newStart = slot.start_time.substring(0, 5);
    this.confirmData.newEnd = slot.end_time.substring(0, 5);
    this.confirmData.newInstructorName =
      slot.instructor_name ??
      this.getInstructorDisplayName(slot.instructor_id) ??
      this.getInstructorNameById(slot.instructor_id) ??
      slot.instructor_id;

    this.confirmData.oldInstructorName =
      this.selectedMakeupCandidate?.instructor_name ??
      this.getInstructorDisplayName(this.selectedMakeupCandidate?.instructor_id) ??
      this.getInstructorNameById(this.selectedMakeupCandidate?.instructor_id ?? null) ??
      (this.selectedMakeupCandidate?.instructor_id ?? '');
    // מידע של השיעור המקורי (הביטל/שאפשר להשלים אותו)
    this.confirmData.oldDate = this.selectedMakeupCandidate.occur_date;
    this.confirmData.oldStart = this.selectedMakeupCandidate.start_time.substring(0, 5);
    this.confirmData.oldEnd = this.selectedMakeupCandidate.end_time.substring(0, 5);

    // פתיחת דיאלוג אישור
    const dialogRef = this.dialog.open(this.confirmMakeupDialog, {
      width: '380px',
      disableClose: true,
      data: {},
    });

    const dialogTenant = this.tenantVersion;
    dialogRef.afterClosed().subscribe(async confirmed => {
      if (dialogTenant !== this.tenantVersion) return;
      if (!confirmed) return;

      this.makeupError = null;
      this.makeupCreatedMessage = null;

      const supa = dbTenant();

      // 👇 זה אמור להיות ה-UID של השיעור מתוך lesson_occurrence_exceptions (id)
      const lessonOccId = this.selectedMakeupCandidate!.lesson_id;

      // קודם נכניס בקשה למזכירה
      const payload = {
        requested_start_time: slot.start_time,
        requested_end_time: slot.end_time,
        riding_type_id: slot.lesson_ridding_type ?? null, // או slot.riding_type_id אחרי הנרמול
        riding_type_name: slot.riding_type_name ?? null, // אופציונלי (לנוחות)
        base_lesson_uid: this.selectedMakeupCandidate!.lesson_occ_exception_id,
        original_lesson_date: this.selectedMakeupCandidate?.occur_date,



      };

      const { error: reqError } = await supa
        .from('secretarial_requests')
        .insert({
          request_type: 'MAKEUP_LESSON',
          requested_by_uid: String(this.user!.uid),
          requested_by_role: 'parent',
          child_id: this.selectedChildId,
          instructor_id: slot.instructor_id,
          lesson_occ_id: lessonOccId,
          from_date: slot.occur_date,
          to_date: slot.occur_date,
          payload,
        });

      if (reqError) {
        console.error(reqError);
        this.makeupError = 'שגיאה בשליחת הבקשה למזכירה';
        return;
      }

      const { data: marked, error: updErr } = await supa
        .from('lesson_occurrence_exceptions')
        .update({ status: 'נשלחה בקשה להשלמה' })
        .eq('id', payload.base_lesson_uid).eq('lesson_id', lessonOccId)
        .eq('status', 'בוטל').eq('is_makeup_allowed', true).select('id').maybeSingle();

      if (dialogTenant !== this.tenantVersion || payload.base_lesson_uid !== this.selectedMakeupCandidate?.lesson_occ_exception_id) return;
      if (updErr || !marked) {
        this.makeupError = 'הבקשה נשלחה אך מצב שיעור המקור לא אושר. יש לפנות למזכירות לפני ניסיון נוסף.';
        this.showErrorToast(this.makeupError);
        return;
      }

      this.showSuccessToast('בקשת ההשלמה נשלחה למזכירה ✔️');
      this.makeupCreatedMessage = null; // אם את עדיין מציגה אותו איפשהו

      this.makeupCandidates = this.makeupCandidates.filter(x => !this.sameCandidate(x, this.selectedMakeupCandidate!));
      this.selectedMakeupCandidate = null;
      this.candidateSlots = [];

      // רענון הנתונים למסך (שיעורים שניתן להשלים, חורים, וכו')
      await this.onChildChange();
    });
  }

  get isSecretary(): boolean {
    return this.user?.role === 'secretary';
  }

  async onSeriesSlotChosen(slot: RecurringSlotWithSkips): Promise<void> {
    if (!this.selectedChildId || !this.user) {
      this.seriesError = 'חסר ילד או משתמש מחובר';
      this.showErrorToast(this.seriesError);
      return;
    }

    if (this.selectedTab !== 'single' && !this.isOpenEndedSeries && this.seriesLessonCount == null) {
      this.seriesError = 'חסר מספר שיעורים בסדרה';
      this.showErrorToast(this.seriesError);
      return;
    }

    if (!this.selectedPaymentPlanId) {
      this.seriesError = 'יש לבחור מסלול תשלום';
      this.showErrorToast(this.seriesError);
      return;
    }

    this.buildSeriesConfirmData(slot);
    const dialogTpl = this.getSeriesDialogTpl();

    const dialogRef = this.dialog.open(dialogTpl, {
      width: '420px',
      disableClose: true,
      data: {},
    });

    const dialogTenant = this.tenantVersion;
    dialogRef.afterClosed().subscribe(async confirmed => {
      if (dialogTenant !== this.tenantVersion) return;
      if (!confirmed) return;

      this.seriesError = null;

      if (this.selectedTab === 'single') {
        if (this.isSecretary) {
          await this.createSingleLessonFromSlot(slot);
        } else {
          await this.submitSingleLessonRequestToSecretary(slot);
        }
        return;
      }

      if (this.isSecretary) {
        await this.createSeriesFromSlot(slot);
      } else {
        await this.submitSeriesRequestToSecretary(slot);
      }
    });
  }
  get selectedChild(): ChildWithProfile | null {
    return this.children.find(c => c.child_uuid === this.selectedChildId) ?? null;
  }
  async createSingleLessonFromSlot(slot: RecurringSlotWithSkips): Promise<void> {
    if (!this.selectedChildId) return;

    if (!this.selectedPaymentPlanId) {
      this.seriesError = 'יש לבחור מסלול תשלום';
      this.showErrorToast(this.seriesError);
      return;
    }

    let instructorIdNumber: string | null = null;
    if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
      const selected = this.instructors.find(i =>
        i.instructor_uid === this.selectedInstructorId ||
        i.instructor_id === this.selectedInstructorId
      );
      instructorIdNumber = selected?.instructor_id ?? slot.instructor_id ?? null;
    } else {
      instructorIdNumber = slot.instructor_id ?? null;
    }

    if (!instructorIdNumber) {
      this.seriesError = 'חסר מדריך (ת"ז) לקביעת השיעור';
      this.showErrorToast(this.seriesError);
      return;
    }

    const instructorUid =
      this.instructors.find(i => i.instructor_id === instructorIdNumber)?.instructor_uid ?? null;

    if (!instructorUid) {
      this.seriesError = 'חסר instructor_uid עבור המדריך שנבחר';
      this.showErrorToast(this.seriesError);
      return;
    }

    const ridingTypeId = slot.riding_type_id ?? null;
    if (!ridingTypeId) {
      this.seriesError = 'חסר סוג שיעור (riding_type_id) בסלוט שנבחר';
      this.showErrorToast(this.seriesError);
      return;
    }

    const maxParticipants = await this.getMaxParticipantsByRidingTypeId(ridingTypeId);

    const paymentSource: 'health_fund' | 'private' =
      this.paymentSourceForSeries === 'health_fund' ? 'health_fund' : 'private';

    const approval = this.selectedApproval;
    const existingApprovalId =
      paymentSource === 'health_fund' ? (approval?.approval_id ?? null) : null;

    if (paymentSource === 'health_fund' && !existingApprovalId) {
      this.seriesError = 'לא נבחר אישור טיפול לקופה';
      this.showErrorToast(this.seriesError);
      return;
    }

    const plan = this.selectedPaymentPlan;

    if (plan?.require_docs_at_booking && !this.isSecretary && !this.referralFile) {
      this.seriesError = 'למסלול שנבחר נדרש מסמך מצורף';
      this.showErrorToast(this.seriesError);
      return;
    }

    let uploadedReferralUrl: string | null = null;

    if (this.referralFile) {
      try {
        uploadedReferralUrl = await this.uploadReferralIfNeeded(this.selectedChildId);
      } catch {
        this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב.';
        this.showErrorToast(this.seriesError);
        return;
      }
    }

    const normalizeTime = (t: string | null | undefined) => {
      const s = (t ?? '').trim();
      if (!s) return null;
      return s.length === 5 ? `${s}:00` : s;
    };

    const params = {
      p_child_id: this.selectedChildId,
      p_instructor_id_number: instructorIdNumber,
      p_instructor_uid: instructorUid,
      p_lesson_date: slot.lesson_date,
      p_start_time: normalizeTime(slot.start_time),
      p_end_time: normalizeTime(slot.end_time),
      p_max_participants: maxParticipants,
      p_payment_source: paymentSource,
      p_existing_approval_id: paymentSource === 'health_fund' ? existingApprovalId : null,
      p_payment_plan_id: this.selectedPaymentPlanId,
      p_funding_source_id:
        paymentSource === 'health_fund'
          ? this.selectedChild?.funding_source_id ?? null
          : null, p_approval_number: null,
      p_total_lessons: null,
      p_referral_url:
        paymentSource === 'health_fund' && !existingApprovalId ? uploadedReferralUrl : null,
      p_payment_docs_url: uploadedReferralUrl,
      p_riding_type_id: ridingTypeId,
      p_origin: this.user?.role === 'parent' ? 'parent' : 'secretary',
    };

    this.loadingSeries = true;
    this.seriesError = null;

    try {
      const { data, error } = await dbTenant().rpc(
        'create_single_lesson_with_validation',
        params
      );

      if (error) {
        console.error('create single lesson error', error);
        this.seriesError = 'שגיאה ביצירת השיעור הבודד';
        this.showErrorToast(this.seriesError);
        return;
      }

      const res = Array.isArray(data) ? data[0] : data;

      if (!res?.ok) {
        const msg = this.getBookingErrorMessage(
          res?.deny_reason,
          'לא ניתן ליצור את השיעור הבודד. יש לרענן את הזמינות ולנסות שוב.'
        );

        this.seriesError = msg;
        this.showErrorToast(msg);
        return;
      }
      this.showSuccessToast('השיעור הבודד נוצר בהצלחה ✔️');
      await this.onChildChange();
    } finally {
      this.loadingSeries = false;
      this.referralFile = null;
      this.referralUrl = null;
    }
  }
  private async submitSingleLessonRequestToSecretary(slot: RecurringSlotWithSkips): Promise<void> {
    if (!this.selectedChildId || !this.user) {
      this.seriesError = 'חסר ילד או משתמש מחובר';
      this.showErrorToast(this.seriesError);
      return;
    }

    if (!this.selectedPaymentPlanId) {
      this.seriesError = 'יש לבחור מסלול תשלום';
      this.showErrorToast(this.seriesError);
      return;
    }

    const plan = this.selectedPaymentPlan!;
    if (!this.isSecretary && plan.require_docs_at_booking && !this.referralFile) {
      this.seriesError = 'למסלול שנבחר נדרש מסמך מצורף';
      this.showErrorToast(this.seriesError);
      return;
    }

    const built = this.buildSingleLessonConfirmData(slot);
    const supa = dbTenant();

    let referralUrl: string | null = null;

    if (this.referralFile) {
      try {
        const ext = this.referralFile.name.split('.').pop() || 'bin';
        const filePath = `referrals/${this.selectedChildId}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase!
          .storage
          .from('referrals')
          .upload(filePath, this.referralFile);

        if (uploadError) {
          console.error('referral upload error', uploadError);
          this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב.';
          this.showErrorToast(this.seriesError);
          return;
        }

        const { data: publicData } = supabase!
          .storage
          .from('referrals')
          .getPublicUrl(filePath);

        referralUrl = publicData?.publicUrl ?? null;
        this.referralUrl = referralUrl;
      } catch (e) {
        console.error('referral upload exception', e);
        this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב.';
        this.showErrorToast(this.seriesError);
        return;
      }
    } else {
      this.referralUrl = null;
    }

    const payload: any = {
      requested_start_time: built.startTime,
      requested_end_time: built.endTime,

      repeat_weeks: 1,
      is_open_ended: false,
      series_search_horizon_days: null,

      skipped_farm_dates: [],
      skipped_instructor_dates: [],

      payment_plan_id: this.selectedPaymentPlanId,
      request_mode: 'single_lesson',

      riding_type_id: slot.riding_type_id ?? null,
      riding_type_name: slot.riding_type_name ?? null,

      lesson_date: built.startDate,

      referral_url: referralUrl ?? null,
    };

    if (referralUrl) {
      payload.referral_url = referralUrl;
    }
    const { error } = await supa
      .from('secretarial_requests')
      .insert({
        request_type: 'SINGLE_LESSON',
        status: 'PENDING',
        requested_by_uid: String(this.user!.uid),
        requested_by_role: 'parent',
        child_id: this.selectedChildId,
        instructor_id: built.instructorIdNumber,
        from_date: built.startDate,
        to_date: built.startDate,
        payload
      });
    if (error) {
      console.error(error);
      this.seriesError = 'שגיאה בשליחת בקשת השיעור הבודד';
      this.showErrorToast(this.seriesError);
      return;
    }

    await this.onChildChange();
    this.referralFile = null;

    this.showSuccessToast('בקשתך לשיעור בודד נשלחה למזכירה ✔️');
    this.selectedTab = 'single';
  }
  private buildSingleLessonConfirmData(slot: RecurringSlotWithSkips): {
    startDate: string;
    instructorIdNumber: string | null;
    instructorName: string;
    startTime: string;
    endTime: string;
  } {
    const startDate = slot.lesson_date;

    let instructorIdNumber: string | null = null;
    let instructorName = '';

    if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
      const selected = this.instructors.find(
        i =>
          i.instructor_uid === this.selectedInstructorId ||
          i.instructor_id === this.selectedInstructorId
      );

      instructorIdNumber = selected?.instructor_id ?? slot.instructor_id ?? null;
      instructorName = selected?.full_name ?? '';
    } else {
      instructorIdNumber = slot.instructor_id ?? null;
      const ins = this.instructors.find(i => i.instructor_id === instructorIdNumber);
      instructorName = ins?.full_name ?? 'ללא העדפה';
    }

    const dayLabel = this.getSlotDayLabel(startDate);
    const startTime = slot.start_time.substring(0, 5);
    const endTime = slot.end_time.substring(0, 5);

    this.seriesConfirmData = {
      startDate,
      endDate: startDate,
      dayLabel,
      startTime,
      endTime,
      instructorName,
      instructorIdNumber,
      skippedFarm: [],
      skippedInstructor: [],
    };

    return { startDate, instructorIdNumber, instructorName, startTime, endTime };
  }
  // async requestSeriesFromSecretary(slot: RecurringSlotWithSkips , dialogTpl: TemplateRef<any>): Promise<void> {
  //    if (!this.selectedChildId || !this.user) {
  //     this.seriesError = 'חסר ילד או משתמש מחובר';
  //     return;
  //   }

  //   if (!this.isOpenEndedSeries && !this.seriesLessonCount) {
  //   this.seriesError = 'חסר מספר שיעורים בסדרה';
  //   return;
  // }

  //   if (!this.selectedPaymentPlanId) {
  //     this.seriesError = 'יש לבחור מסלול תשלום';
  //     return;
  //   }

  //   const plan = this.selectedPaymentPlan!;
  //   if (plan.require_docs_at_booking && !this.referralFile) {
  //     this.seriesError = 'למסלול שנבחר נדרש מסמך מצורף';
  //     return;
  //   }


  // const startDate = slot.lesson_date;

  // let endDate: string;

  // if (this.isOpenEndedSeries) {
  //   // בדיאלוג אין צורך "עד תאריך", אבל אם את רוצה עדיין להציג "טווח בדיקה"
  //   const endD = new Date(startDate + 'T00:00:00');
  //   endD.setDate(endD.getDate() + this.seriesSearchHorizonDays);
  //   endDate = this.formatLocalDate(endD);
  // } else {
  //   const skipsCount =
  //     (slot.skipped_farm_days_off?.length ?? 0) +
  //     (slot.skipped_instructor_unavailability?.length ?? 0);

  //   const totalWeeksForward = (this.seriesLessonCount! - 1) + skipsCount;

  //   const endD = new Date(startDate + 'T00:00:00');
  //   endD.setDate(endD.getDate() + totalWeeksForward * 7);
  //   endDate = this.formatLocalDate(endD);
  // }
  // // ---- פרטי מדריך ----
  // let instructorIdNumber: string | null = null;
  // let instructorName = '';

  // if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
  //   // נבחר מדריך ספציפי בדרופדאון
  //   const selected = this.instructors.find(
  //     i =>
  //       i.instructor_uid === this.selectedInstructorId ||
  //       i.instructor_id === this.selectedInstructorId
  //   );

  //   instructorIdNumber = selected?.instructor_id ?? slot.instructor_id ?? null;
  //   instructorName = selected?.full_name ?? '';
  // } else {
  //   // "כל המדריכים" / לא נבחר ספציפית – השם צריך להגיע מה-slot.instructor_id (שהוא id_number)
  //   instructorIdNumber = slot.instructor_id ?? null;

  //   const ins = this.instructors.find(i => i.instructor_id === instructorIdNumber);
  //   instructorName = ins?.full_name ?? 'ללא העדפה';
  // }


  //   const dayLabel = this.getSlotDayLabel(startDate);
  //   const startTime = slot.start_time.substring(0, 5);
  //   const endTime = slot.end_time.substring(0, 5);

  //   this.seriesConfirmData = {
  //     startDate,
  //     endDate,
  //     dayLabel,
  //     startTime,
  //     endTime,
  //     instructorName
  //   };

  //   const dialogRef = this.dialog.open(dialogTpl, {
  //     width: '380px',
  //     disableClose: true,
  //     data: {},
  //   });

  //   dialogRef.afterClosed().subscribe(async confirmed => {
  //     if (!confirmed) return;

  //     this.seriesError = null;

  //     const supa = dbTenant();

  //    let referralUrl: string | null = null;

  // if (this.referralFile) {
  //   try {
  //     const ext = this.referralFile.name.split('.').pop() || 'bin';
  //     const filePath = `referrals/${this.selectedChildId}/${Date.now()}.${ext}`;

  //     // ⬅ כאן משתמשים ב-supabase ולא ב-dbTenant()
  //     const { data: uploadData, error: uploadError } = await supabase!
  //       .storage
  //       .from('referrals')
  //       .upload(filePath, this.referralFile);

  //     if (uploadError) {
  //       console.error('referral upload error', uploadError);
  //       this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב או להמשיך ללא מסמך.';
  //     } else {
  //       const { data: publicData } = supabase!
  //         .storage
  //         .from('referrals')
  //         .getPublicUrl(filePath);

  //       referralUrl = publicData?.publicUrl ?? null;
  //       this.referralUrl = referralUrl;
  // if (!this.referralFile) {
  //   this.referralUrl = null;
  // }

  //     }
  //   } catch (e) {
  //     console.error('referral upload exception', e);
  //     this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב או להמשיך ללא מסמך.';
  //   }
  // }


  //   const payload: any = {
  //   requested_start_time: startTime,
  //   // requested_end_time: endTime,
  //   is_open_ended: this.isOpenEndedSeries,
  //   series_search_horizon_days: this.seriesSearchHorizonDays,
  //   skipped_farm_dates: (slot.skipped_farm_days_off ?? []).map(String),
  //   skipped_instructor_dates: (slot.skipped_instructor_unavailability ?? []).map(String),
  //   payment_plan_id: this.selectedPaymentPlanId,

  // };
  //     if (referralUrl) {
  //       payload.referral_url = referralUrl;
  //     }

  //   const { error } = await supa
  //   .from('secretarial_requests')
  //   .insert({
  //     request_type: 'NEW_SERIES',
  //     status: 'PENDING',
  //     requested_by_uid: String(this.user!.uid),
  //     requested_by_role: 'parent',
  //     child_id: this.selectedChildId,
  //     instructor_id: instructorIdNumber,
  //     from_date: startDate,
  //     to_date: endDate,
  //     payload
  //   });
  // if (error) {
  //   console.error(error);
  //   this.seriesError = 'שגיאה בשליחת בקשת הסדרה';
  //   this.showErrorToast(this.seriesError);
  //   return;
  // }

  // // מרעננים
  // await this.onChildChange();

  // // מנקים קובץ
  // this.referralFile = null;

  // // הודעת הצלחה “נראית”
  // this.showSuccessToast('בקשתך נשלחה למזכירה ✔️');

  // this.selectedTab = 'series';


  //   });
  // }
  async requestSeriesFromSecretary(slot: RecurringSlotWithSkips, dialogTpl: TemplateRef<any>): Promise<void> {
    // נשאר רק בשביל תאימות – אבל בפועל onSeriesSlotChosen כבר עושה את זה
    await this.onSeriesSlotChosen(slot);
  }

  // =========================================
  //           עזרי תאריכים / ימים
  // =========================================
  private dayOfWeekLabel(value: number): string {
    return this.daysOfWeek.find(d => d.value === value)?.label ?? '';
  }

  dayOfWeekLabelFromDate(dateStr: string): string {
    const d = new Date(dateStr + 'T00:00:00');
    const dow = d.getDay(); // 0–6 לפי הזמן המקומי
    return this.dayOfWeekLabel(dow);
  }
  getSlotDayLabel(dateStr: string): string {
    return this.dayOfWeekLabelFromDate(dateStr);
  }
  private formatLocalDateDMY(dateStr: string): string {
    if (!dateStr) return '';

    const [y, m, d] = dateStr.split('-');

    return `${d}/${m}/${y}`;
  }

  /**
   * anchor_week_start = יום ראשון של השבוע של lesson_date
   */
  private calcAnchorWeekStart(dateStr: string): string {
    return this.startOfWeekSunday(dateStr);
  }
  private addDays(dateStr: string, days: number): string {
    return addCalendarDays(dateStr, days);
  }
  private getChildBookingCutoff(childId: string): string | null {
    const c = this.children.find(x => x.child_uuid === childId);
    const raw = c?.scheduled_deletion_at;
    if (!raw) return null;

    const delDate = raw.slice(0, 10); // YYYY-MM-DD
    const grace = Number(this.childDeletionGraceDays ?? 0);

    return this.addDays(delDate, grace); // YYYY-MM-DD
  }

  private isSlotAfterCutoff(dateStr: string, childId: string): boolean {
    const cutoff = this.getChildBookingCutoff(childId);
    if (!cutoff) return false;
    // השוואת מחרוזות YYYY-MM-DD עובדת מצוין
    return dateStr > cutoff;
  }

  private filterSlotsByChildCutoff<T extends { occur_date?: string; lesson_date?: string }>(
    rows: T[],
    childId: string
  ): T[] {
    const cutoff = this.getChildBookingCutoff(childId);
    if (!cutoff) return rows;

    return rows.filter(r => {
      const d = (r as any).occur_date ?? (r as any).lesson_date;
      if (!d) return true;
      return d <= cutoff;
    });
  }

  private buildSeriesCalendar(year: number, month: number): void {
    const firstDay = new Date(year, month, 1);
    const firstDow = firstDay.getDay(); // 0=Sunday ... 6=Saturday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: SeriesCalendarDay[] = [];

    // ריבועים ריקים לפני היום הראשון של החודש
    for (let i = 0; i < firstDow; i++) {
      days.push({
        date: '',
        label: null,
        isCurrentMonth: false,
        hasSlots: false,
      });
    }

    // הימים עצמם
    for (let day = 1; day <= daysInMonth; day++) {
      const yyyy = String(year);
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;

      days.push({
        date: dateStr,
        label: day,
        isCurrentMonth: true,
        hasSlots: !!this.calendarSlotsByDate[dateStr]?.length,
      });
    }

    this.seriesCalendarDays = days;
  }
  private mapRecurringSlotsToCalendar(): void {
    this.calendarSlotsByDate = {};

    for (const slot of this.recurringSlots) {
      const date = slot.lesson_date; // YYYY-MM-DD
      if (!this.calendarSlotsByDate[date]) {
        this.calendarSlotsByDate[date] = [];
      }
      this.calendarSlotsByDate[date].push(slot);
    }

    // אחרי שמיפינו מחדש – לבנות את הקלנדר לחודש הנוכחי
    this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);
  }
  goToPrevMonth(): void {
    if (this.currentCalendarMonth === 0) {
      this.currentCalendarMonth = 11;
      this.currentCalendarYear -= 1;
    } else {
      this.currentCalendarMonth -= 1;
    }
    this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);
  }

  goToNextMonth(): void {
    if (this.currentCalendarMonth === 11) {
      this.currentCalendarMonth = 0;
      this.currentCalendarYear += 1;
    } else {
      this.currentCalendarMonth += 1;
    }
    this.buildSeriesCalendar(this.currentCalendarYear, this.currentCalendarMonth);
  }
  onSeriesCalendarDayClick(day: SeriesCalendarDay): void {
    if (!day.isCurrentMonth || !day.date || !day.hasSlots) return;

    this.selectedSeriesDate = day.date;
    this.selectedSeriesDaySlots = this.calendarSlotsByDate[day.date] ?? [];
  }
  get canChooseSeriesCount(): boolean {
    // חייבים ילד
    if (!this.selectedChildId) return false;

    // אם חייבים מדריך ואין העדפה כלל – חובה שייבחר מדריך
    if (!this.noInstructorPreference && !this.selectedInstructorId) {
      return false;
    }

    // אחרת מותר לבחור כמות שיעורים
    return true;
  }
  get canRequestSeries(): boolean {
    if (!this.selectedChildId) return false;

    if (this.selectedTab !== 'single' && !this.hasSeriesCountOrOpenEnded) {
      return false;
    }

    if (!this.selectedPaymentPlanId) return false;

    if (!this.isSecretary && this.selectedPaymentPlan?.require_docs_at_booking && !this.referralFile) {
      return false;
    }

    return true;
  }


  getLessonTypeLabel(slot: MakeupSlot): string {
    return slot.riding_type_name ?? 'שיעור';


  }

  async openOccupancySlotsForCandidate(c: OccupancyCandidate): Promise<void> {
    const version = this.tenantVersion;

    if (!this.selectedChildId) {
      this.occupancyError = 'יש לבחור ילד';
      return;
    }

    this.selectedOccupancyCandidate = c;
    this.occupancySlots = [];
    this.occupancySlotsError = null;
    this.occupancyError = null;

    const lessonDate = c.occur_date;

    const from = this.startOfWeekSunday(lessonDate);          // ראשון של אותו שבוע
    const dow = this.getDowSunday0(lessonDate);              // 0=ראשון ... 6=שבת
    const to = this.addDays(from, 7 + dow);                 // אותו יום בשבוע הבא


    const instructorParam = this.getSelectedInstructorIdNumberOrNull();
    // null => "כל המדריכים", לא null => המדריך שנבחר בדרופדאון

    this.loadingOccupancySlots = true;
    try {
      const { data, error } = await dbTenant().rpc(
        'find_makeup_slots_week_to_week',
        {
          p_child_id: this.selectedChildId,
          p_instructor_id: instructorParam,
          p_lesson_date: c.occur_date,
        }
      );

      if (version !== this.tenantVersion) return;
      const rangeDays = this.timeRangeOccupancyRateDays ?? 30;


      if (error) {
        console.error('find_makeup_slots_week_to_week error (occupancy)', error);
        this.occupancySlotsError = `לא נמצאו שיעורים פנויים למילוי מקום בטווח השבועי (מיום ראשון של אותו שבוע ועד אותו יום בשבוע הבא).`;
        return;
      }
      let slots = this.normalizeMakeupSlots(data ?? []);

      if (this.selectedChildId) {
        slots = this.filterSlotsByHardDeletion(slots, this.selectedChildId);
      }

      if (this.displayedMakeupLessonsCount != null && this.displayedMakeupLessonsCount > 0) {
        slots = slots.slice(0, this.displayedMakeupLessonsCount);
      }

      this.occupancySlots = slots;

      if (!slots.length) {
        // A filtered search cannot establish that the child's entitlement expired.
        this.occupancySlotsError =
          'לא נמצאו מועדים פנויים בחיפוש הנוכחי. ניתן לנסות מועד או מדריך אחר.';

        this.showErrorToast(this.occupancySlotsError);

        return;
      }

      this.occupancySlotsError = null;
    } finally {
      if (version === this.tenantVersion) this.loadingOccupancySlots = false;
    }
  }
  private sameCandidate(a: { lesson_id: string; occur_date: string }, b: { lesson_id: string; occur_date: string }) {
    return a.lesson_id === b.lesson_id && a.occur_date === b.occur_date;
  }
  private toDateOnly(d: string | Date): Date {
    // אם מגיע מה-DB כ-YYYY-MM-DD – זה הכי בטוח
    return (d instanceof Date) ? new Date(d.getFullYear(), d.getMonth(), d.getDate())
      : new Date(d + 'T00:00:00');
  }

  // 0=Sunday ... 6=Saturday
  private getDowSunday0(d: string | Date): number {
    return this.toDateOnly(d).getDay();
  }

  private startOfWeekSunday(d: string | Date): string {
    const dt = this.toDateOnly(d);
    const dow = dt.getDay(); // 0=Sun
    dt.setDate(dt.getDate() - dow); // חזרה ליום ראשון
    return [dt.getFullYear(), String(dt.getMonth() + 1).padStart(2, '0'), String(dt.getDate()).padStart(2, '0')].join('-');
  }



  selectOccupancySlot(slot: MakeupSlot): void {
    this.selectedOccupancySlot = slot;
  }

  async selectAndRequestOccupancySlot(slot: MakeupSlot): Promise<void> {
    if (!this.selectedChildId || !this.user || !this.selectedOccupancyCandidate) {
      this.occupancyError = 'חסר ילד או שיעור מילוי מקום שנבחר';
      return;
    }

    // נתוני השיעור החדש (מילוי מקום)
    this.occupancyConfirmData.newDate = slot.occur_date;
    this.occupancyConfirmData.newStart = slot.start_time.substring(0, 5);
    this.occupancyConfirmData.newEnd = slot.end_time.substring(0, 5);

    const c = this.selectedOccupancyCandidate;

    const oldInstructorName =
      c.instructor_name ||
      c.instructor_id ||
      '';

    const newInstructorName =
      slot.instructor_name ||
      slot.instructor_id ||
      '';

    this.occupancyConfirmData.oldInstructorName = oldInstructorName;
    this.occupancyConfirmData.newInstructorName = newInstructorName;

    this.occupancyConfirmData.oldDate = c.occur_date;
    this.occupancyConfirmData.oldStart = c.start_time.substring(0, 5);
    this.occupancyConfirmData.oldEnd = c.end_time.substring(0, 5);

    const dialogRef = this.openOccupancyConfirmDialog(false);

    const dialogTenant = this.tenantVersion;
    dialogRef.afterClosed().subscribe(async confirmed => {
      if (dialogTenant !== this.tenantVersion) return;
      if (!confirmed) return;

      this.occupancyError = null;
      this.occupancyCreatedMessage = null;

      try {
        const supa = dbTenant();

        // השיעור המקורי שבוטל (כמו שאת עושה כבר)
        const lessonOccId = this.selectedOccupancyCandidate!.lesson_id;

        const payload = {
          requested_start_time: slot.start_time,
          requested_end_time: slot.end_time,
          riding_type_id: slot.lesson_ridding_type ?? null, // או slot.riding_type_id אחרי הנרמול
          riding_type_name: slot.riding_type_name ?? null, // אופציונלי (לנוחות)
          base_lesson_uid: this.selectedOccupancyCandidate!.lesson_occ_exception_id,
          original_lesson_date: this.selectedOccupancyCandidate!.occur_date,


        };

        // 1) יצירת בקשה למזכירה
        const { error: reqErr } = await supa
          .from('secretarial_requests')
          .insert({
            request_type: 'FILL_IN',
            status: 'PENDING',
            requested_by_uid: String(this.user!.uid),
            requested_by_role: 'parent',
            child_id: this.selectedChildId,
            instructor_id: slot.instructor_id, // המדריך של השיעור החדש
            lesson_occ_id: lessonOccId,        // השיעור המקורי (view)
            from_date: slot.occur_date,
            to_date: slot.occur_date,
            payload,
          });

        if (reqErr) {
          console.error('FILL_IN request error', reqErr);
          this.occupancyError = 'שגיאה בשליחת בקשת מילוי מקום למזכירה';
          this.showErrorToast(this.occupancyError);
          return;
        }

        const { data: marked, error: updErr } = await supa
          .from('lesson_occurrence_exceptions')
          .update({ status: 'נשלחה בקשה למילוי מקום' })
          .eq('id', payload.base_lesson_uid).eq('lesson_id', lessonOccId)
          .eq('status', 'בוטל').eq('is_makeup_allowed', true).select('id').maybeSingle();

        if (dialogTenant !== this.tenantVersion || payload.base_lesson_uid !== this.selectedOccupancyCandidate?.lesson_occ_exception_id) return;
        if (updErr || !marked) {
          this.occupancyError = 'הבקשה נשלחה אך מצב שיעור המקור לא אושר. יש לפנות למזכירות לפני ניסיון נוסף.';
          this.showErrorToast(this.occupancyError);
          return;
        }

        // 3) UI
        this.showSuccessToast('בקשת מילוי מקום נשלחה למזכירה ✔️');

        // אופציונלי: להוריד מהרשימה המקומית כדי שיראה מייד
        this.occupancyCandidates = this.occupancyCandidates.filter(x =>
          !(x.lesson_id === c.lesson_id && x.occur_date === c.occur_date)
        );

        this.selectedOccupancyCandidate = null;
        this.occupancySlots = [];
        this.selectedOccupancySlot = null;

        await this.onChildChange();

      } catch (e) {
        console.error(e);
        this.occupancyError = 'שגיאה בלתי צפויה בשליחת בקשת מילוי מקום';
        this.showErrorToast(this.occupancyError);
      }
    });
  }

  async onOccupancySlotChosen(slot: MakeupSlot): Promise<void> {
    // תתאימי לפי איך את מחזיקה תפקיד אצלך (role / isSecretary וכו')
    const isSecretary = this.user?.role === 'secretary';

    if (isSecretary) {
      await this.bookOccupancySlotAsSecretary(slot);
    } else {
      await this.selectAndRequestOccupancySlot(slot); // הזרימה הקיימת של הורה
    }
  }
  async bookOccupancySlotAsSecretary(slot: MakeupSlot): Promise<void> {
    if (!this.selectedChildId || !this.user || !this.selectedOccupancyCandidate) {
      this.occupancyError = 'חסר ילד או שיעור מילוי מקום שנבחר';
      return;
    }

    // ---- הכנת טקסט לדיאלוג (כמו שעשית כבר) ----
    const c = this.selectedOccupancyCandidate;

    const oldInstructorName = c.instructor_name || c.instructor_id || '';
    const newInstructorName = slot.instructor_name || slot.instructor_id || '';

    this.occupancyConfirmData.newDate = slot.occur_date;
    this.occupancyConfirmData.newStart = slot.start_time.substring(0, 5);
    this.occupancyConfirmData.newEnd = slot.end_time.substring(0, 5);
    this.occupancyConfirmData.newInstructorName = newInstructorName;

    this.occupancyConfirmData.oldDate = c.occur_date;
    this.occupancyConfirmData.oldStart = c.start_time.substring(0, 5);
    this.occupancyConfirmData.oldEnd = c.end_time.substring(0, 5);
    this.occupancyConfirmData.oldInstructorName = oldInstructorName;

    const dialogRef = this.openOccupancyConfirmDialog(true);


    const dialogTenant = this.tenantVersion;
    dialogRef.afterClosed().subscribe(async (confirmed: boolean) => {
      if (dialogTenant !== this.tenantVersion) return;
      if (!confirmed) return;

      this.occupancyError = null;
      this.occupancyCreatedMessage = null;

      // ---- מיפוי instructor id_number + instructor_uid ----
      const instructorIdNumber =
        this.selectedInstructorId === 'any'
          ? slot.instructor_id
          : (
            this.instructors.find(i =>
              i.instructor_uid === this.selectedInstructorId ||
              i.instructor_id === this.selectedInstructorId
            )?.instructor_id ?? slot.instructor_id
          );

      const instructorUid =
        this.instructors.find(i => i.instructor_id === instructorIdNumber)?.instructor_uid ?? null;

      if (!instructorUid) {
        this.occupancyError = 'לא נמצא instructor_uid למדריך שנבחר';
        return;
      }

      // ---- base lesson exception id (זה מה שנעדכן ל"הושלם" בתוך ה-DB) ----
      const baseLessonUid = this.selectedOccupancyCandidate!.lesson_occ_exception_id;

      // ---- תאריך השיעור המקורי (כדי שהבדיקה תישען על פונקציית הזמינות שלך) ----
      const baseLessonDate = this.selectedOccupancyCandidate!.occur_date;

      try {
        const { data, error } = await dbTenant().rpc(
          'book_occupancy_lesson_with_validation',
          {
            p_child_id: this.selectedChildId,
            p_instructor_id_number: instructorIdNumber,
            p_instructor_uid: instructorUid,

            p_occur_date: slot.occur_date,
            p_start_time: slot.start_time,
            p_end_time: slot.end_time,

            p_base_lesson_uid: baseLessonUid,
            p_base_lesson_date: baseLessonDate,

            // אופציונלי – כמו אצלך
            p_payment_source: this.selectedApproval ? 'health_fund' : 'private',
            p_approval_id: this.selectedApproval?.approval_id ?? null,
            p_payment_plan_id: this.selectedPaymentPlanId ?? null,
            p_riding_type_id: slot.lesson_ridding_type ?? null,
            p_capacity: slot.max_participants ?? 1,
            p_current_booked: 1,


          }
        );

        if (error) {
          console.error(error);
          if (error.message?.includes('Slot is no longer available')) {
            this.showErrorToast('השיעור כבר נתפס, יש לרענן את הרשימה');
          } else {
            this.showErrorToast('שגיאה בקביעת שיעור מילוי המקום');
          }
          return;
        }

        const newLessonId = data as string;

        this.showSuccessToast('שיעור מילוי מקום נקבע בהצלחה ✔️');

        // ניקוי UI כמו שאת עושה בבקשה
        this.occupancyCandidates = this.occupancyCandidates.filter(
          x => !this.sameCandidate(x, this.selectedOccupancyCandidate!)
        );
        this.selectedOccupancyCandidate = null;
        this.occupancySlots = [];

        await this.onChildChange();

      } catch (e) {
        console.error(e);
        this.showErrorToast('שגיאה בלתי צפויה בקביעת שיעור מילוי המקום');
      }
    });
  }

  async requestOccupancyFromSecretary(slot: any): Promise<void> {
    const { error } = await dbTenant().rpc('request_occupancy_lesson', {
      p_child_id: this.selectedChildId,
      p_instructor_id: slot.instructor_id,
      p_occur_date: slot.occur_date,
      p_start_time: slot.start_time,
      p_end_time: slot.end_time
    });

    if (error) {
      console.error('request_occupancy_lesson error:', error);
      throw error;
    }
  }

  uiHint: Record<string, string | null> = {};
  private uiHintTimers: Record<string, any> = {};

  showUiHint(key: string, msg: string, ms = 3500) {
    if (this.uiHintTimers[key]) clearTimeout(this.uiHintTimers[key]);
    this.uiHint[key] = msg;
    this.uiHintTimers[key] = setTimeout(() => {
      this.uiHint[key] = null;
      delete this.uiHintTimers[key];
    }, ms);
  }
  clearUiHint(key: string) {
    if (this.uiHintTimers[key]) {
      clearTimeout(this.uiHintTimers[key]);
      delete this.uiHintTimers[key];
    }
    this.uiHint[key] = null;
  }

  get missingChildMsg() {
    return 'יש לבחור ילד/ה קודם';
  }

  get missingInstructorMsg() {
    return !this.selectedChildId ? 'יש לבחור ילד/ה לפני בחירת מדריך' : '';
  }


  get missingSeriesCountMsg() {
    if (!this.selectedChildId) return 'יש לבחור ילד/ה לפני בחירת כמות שיעורים';
    if (!this.selectedInstructorId) return 'יש לבחור מדריך לפני בחירת כמות שיעורים';
    return '';
  }
  get missingPaymentPlanMsg() {
    if (!this.selectedChildId) return 'יש לבחור ילד/ה לפני בחירת מסלול תשלום';
    if (!this.selectedInstructorId) return 'יש לבחור מדריך לפני בחירת מסלול תשלום';

    if (this.selectedTab !== 'single' && !this.hasSeriesCountOrOpenEnded) {
      return 'יש לבחור כמות שיעורים או לסמן "ללא הגבלה" לפני מסלול תשלום';
    }

    return '';
  }

  get paymentLocked(): boolean {
    if (this.selectedTab === 'single') {
      return !this.selectedChildId || !this.selectedInstructorId;
    }

    return !this.selectedChildId || !this.selectedInstructorId || !this.hasSeriesCountOrOpenEnded;
  }

  get tabsLocked(): boolean {
    return !this.selectedChildId || !this.selectedInstructorId;
  }

  get missingTabMsg(): string {
    if (!this.selectedChildId) return 'יש לבחור ילד/ה לפני בחירת טאב';
    if (!this.selectedInstructorId) return 'יש לבחור מדריך (או "כל המדריכים") לפני בחירת טאב';
    return '';
  }

  async onTabClick(tab: 'series' | 'single' | 'makeup' | 'occupancy') {
    if (this.tabsLocked) {
      this.showUiHint('tab', this.missingTabMsg);
      return;
    }

    this.clearUiHint('tab');

    // ניקוי state ישן
    this.seriesError = null;
    this.seriesCreatedMessage = null;
    this.recurringSlots = [];
    this.calendarSlotsByDate = {};
    this.seriesCalendarDays = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];

    this.selectedTab = tab;

    // אם עברנו לטאב שיעור בודד ויש כבר ילד + מדריך, לחפש מיד
    if (
      tab === 'single' &&
      this.selectedChildId &&
      this.selectedInstructorId
    ) {
      await this.searchRecurringSlots();
    }

    // ואם עברנו לסדרה ויש כבר כל התנאים, גם שם אפשר לחפש
    if (
      tab === 'series' &&
      this.selectedChildId &&
      this.selectedInstructorId &&
      (this.seriesLessonCount || this.isOpenEndedSeries)
    ) {
      await this.searchRecurringSlots();
    }
  }
  isSeriesDisabled(slot: any): boolean {
    const isPast =
      !!this.selectedSeriesDate &&
      this.isPastSeriesSlot(this.selectedSeriesDate, slot.start_time);

    if (isPast) return true;

    if (
      this.selectedSeriesDate &&
      this.isSlotBlockedByDeletion(this.selectedSeriesDate)
    ) {
      return true;
    }

    if (!this.selectedPaymentPlanId) return true;

    // שיעור בודד לא נחסם בגלל סדרה קיימת
    if (this.selectedTab === 'single') {
      return false;
    }

    return !this.canRequestSeries;
  }

  getSeriesDisabledTooltip(slot: any): string {
    if (!this.selectedSeriesDate) return '';

    // 1) הכי חשוב: זמן שעבר
    if (this.isPastSeriesSlot(this.selectedSeriesDate, slot.start_time)) {
      return 'לא ניתן להזמין שיעור בשעה שכבר עברה';
    }

    // 2) מסלול תשלום
    if (!this.selectedPaymentPlanId) {
      return 'יש לבחור מסלול תשלום לפני הזמנת השיעור';
    }

    // 3) מחיקה מתוכננת
    if (this.isSlotBlockedByDeletion(this.selectedSeriesDate)) {
      const child = this.children.find(
        c => c.child_uuid === this.selectedChildId
      ) ?? null;

      const cutoff = this.getChildDeletionCutoffDate(child);
      return cutoff
        ? `לא ניתן להזמין שיעורים לאחר ${cutoff}`
        : 'לא ניתן להזמין שיעור בתאריך זה';
    }

    // מכאן והלאה — רק סדרה, לא שיעור בודד
    if (this.selectedTab === 'single') {
      return '';
    }

    const gate = this.existingSeriesGate;

    if (
      gate.kind === 'regular' &&
      this.selectedSeriesDate <= gate.endDate
    ) {
      const nextStart = this.addDaysLocal(gate.endDate, 1);
      return `ניתן להתחיל סדרה חדשה רק החל מ-${this.formatLocalDateDMY(nextStart)}`;
    }

    if (!this.canRequestSeries) {
      return 'לא ניתן ליצור סדרה בתנאים הנוכחיים';
    }

    return '';
  }
  onOpenEndedSeriesToggle(checked: boolean): void {
    this.isOpenEndedSeries = checked;

    // אם בחרו "ללא הגבלה" – לא צריך מספר
    if (checked) {
      this.seriesLessonCount = null;
    }

    // איפוס תצוגה קודמת
    this.recurringSlots = [];
    this.calendarSlotsByDate = {};
    this.seriesCalendarDays = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];
    this.seriesError = null;

    // אם הכל מוכן – תריצי חיפוש (לפונקציה המתאימה)
    if (this.selectedChildId && (this.noInstructorPreference || this.selectedInstructorId)) {
      this.searchRecurringSlots();
    }
  }
  private getBookingErrorMessage(
    reason: string | null | undefined,
    fallback: string
  ): string {
    const messages: Record<string, string> = {
      instructor_unavailable:
        'לא ניתן לקבוע את השיעור במועד זה, משום שהמדריך אינו זמין.',

      farm_unavailable:
        'לא ניתן לקבוע את השיעור במועד זה, משום שהחווה אינה פעילה.',

      instructor_day_off:
        'לא ניתן לקבוע את השיעור במועד זה, משום שלמדריך יש יום חופש.',

      slot_unavailable:
        'המועד שנבחר אינו זמין עוד. יש לבחור מועד אחר.',

      lesson_conflict:
        'לא ניתן לקבוע את השיעור משום שקיימת התנגשות עם שיעור אחר.',

      child_unavailable:
        'לא ניתן לקבוע את השיעור במועד זה עבור הילד שנבחר.',

      approval_not_found:
        'לא נמצא אישור טיפול מתאים.',

      approval_insufficient_balance:
        'לא נותרה יתרת שיעורים מספקת באישור הטיפול.',

      invalid_payment_plan:
        'מסלול התשלום שנבחר אינו תקין.',
    };

    if (!reason) {
      return fallback;
    }

    return messages[reason] ?? fallback;
  }
  onUnlimitedSeriesToggle(): void {
    this.clearUiHint('seriesCount');

    // אם סימנו ללא הגבלה – מבטלים כמות
    if (this.isOpenEndedSeries) {
      this.seriesLessonCount = null;
    }

    // איפוס תצוגה
    this.recurringSlots = [];
    this.calendarSlotsByDate = {};
    this.seriesCalendarDays = [];
    this.selectedSeriesDate = null;
    this.selectedSeriesDaySlots = [];
    this.seriesError = null;

    // אם יש תנאים בסיסיים – להריץ חיפוש
    if (this.selectedChildId && (this.noInstructorPreference || this.selectedInstructorId)) {
      this.searchRecurringSlots();
    }
  }

  private isSameLocalDate(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  /**
   * dateStr: 'YYYY-MM-DD'
   * startTime: 'HH:mm' או 'HH:mm:ss'
   * מחזיר true אם זה "היום" והשעה כבר עברה/שווה לעכשיו
   */
  isPastSeriesSlot(dateStr: string, startTime: string): boolean {
    if (!dateStr || !startTime) return false;

    const now = new Date();

    // בונים תאריך לוקאלי (לא UTC)
    const [yy, mm, dd] = dateStr.split('-').map(Number);
    const [hh, mi] = startTime.slice(0, 5).split(':').map(Number);

    const slotStart = new Date(yy, mm - 1, dd, hh, mi, 0, 0);

    // אם זה לא היום — לא חוסמים
    if (!this.isSameLocalDate(slotStart, now)) return false;

    // אם זה היום — חוסמים כל מה ש<= עכשיו
    return slotStart.getTime() <= now.getTime();
  }
  private showSuccessToast(message: string) {
    this.snackBar.open(message, 'סגירה', {
      duration: 4500,
      verticalPosition: 'top',
      horizontalPosition: 'center',
      direction: 'rtl',
      panelClass: ['appt-snackbar-success'],
    });
  }

  private showErrorToast(message: string) {
    this.snackBar.open(message, 'סגירה', {
      duration: 5500,
      verticalPosition: 'top',
      horizontalPosition: 'center',
      direction: 'rtl',
      panelClass: ['appt-snackbar-error'],
    });
  }
  onPaymentPlanChange(planId: string | null) {
    this.clearUiHint('payment');

    this.selectedPaymentPlanId = planId;

    const plan = this.paymentPlans.find(p => p.id === planId);

    if (!plan?.require_docs_at_booking) {
      // ❗ מנקים קובץ כי הוא לא רלוונטי יותר
      this.referralFile = null;
      this.referralUploadError = null;
    }
  }
  private async getMaxParticipantsByRidingTypeId(ridingTypeId: string): Promise<number> {
    const { data, error } = await dbTenant()
      .from('riding_types')
      .select('max_participants')
      .eq('id', ridingTypeId)
      .maybeSingle();

    if (error) {
      console.error('getMaxParticipantsByRidingTypeId error', error);
      return 1; // fallback בטוח
    }

    return (data?.max_participants ?? 1);
  }
  private requireSelectedChildId(): string {
    if (!this.selectedChildId) {
      throw new Error('selectedChildId is required');
    }
    return this.selectedChildId;
  }
  private buildSeriesConfirmData(slot: RecurringSlotWithSkips): {
    startDate: string;
    endDate: string;
    instructorIdNumber: string | null;
    instructorName: string;
    startTime: string;
    endTime: string;
  } {
    const startDate = slot.lesson_date;

    let endDate: string;
    if (this.isOpenEndedSeries) {
      const endD = new Date(startDate + 'T00:00:00');
      endD.setDate(endD.getDate() + (this.seriesSearchHorizonDays ?? 90));
      endDate = this.formatLocalDate(endD);
    } else {
      const skipsCount =
        (slot.skipped_farm_days_off?.length ?? 0) +
        (slot.skipped_instructor_unavailability?.length ?? 0);

      const totalWeeksForward = (this.seriesLessonCount! - 1) + skipsCount;

      const endD = new Date(startDate + 'T00:00:00');
      endD.setDate(endD.getDate() + totalWeeksForward * 7);
      endDate = this.formatLocalDate(endD);
    }

    // ---- פרטי מדריך ----
    let instructorIdNumber: string | null = null;
    let instructorName = '';

    if (this.selectedInstructorId && this.selectedInstructorId !== 'any') {
      const selected = this.instructors.find(
        i =>
          i.instructor_uid === this.selectedInstructorId ||
          i.instructor_id === this.selectedInstructorId
      );

      instructorIdNumber = selected?.instructor_id ?? slot.instructor_id ?? null;
      instructorName = selected?.full_name ?? '';
    } else {
      instructorIdNumber = slot.instructor_id ?? null;
      const ins = this.instructors.find(i => i.instructor_id === instructorIdNumber);
      instructorName = ins?.full_name ?? 'ללא העדפה';
    }

    const dayLabel = this.getSlotDayLabel(startDate);
    const startTime = slot.start_time.substring(0, 5);
    const endTime = slot.end_time.substring(0, 5);

    // ממלאים את המודל לדיאלוג (כולל skips)
    this.seriesConfirmData = {
      startDate,
      endDate,
      dayLabel,
      startTime,
      endTime,
      instructorName,
      instructorIdNumber,
      skippedFarm: (slot.skipped_farm_days_off ?? []).map(String),
      skippedInstructor: (slot.skipped_instructor_unavailability ?? []).map(String),
    };

    return { startDate, endDate, instructorIdNumber, instructorName, startTime, endTime };
  }
  private formatLocalDate(d: Date): string {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  private async submitSeriesRequestToSecretary(slot: RecurringSlotWithSkips): Promise<void> {
    if (!this.selectedChildId || !this.user) {
      this.seriesError = 'חסר ילד או משתמש מחובר';
      this.showErrorToast(this.seriesError);
      return;
    }

    if (!this.isOpenEndedSeries && this.seriesLessonCount == null) {

      this.seriesError = 'חסר מספר שיעורים בסדרה';
      this.showErrorToast(this.seriesError);
      return;
    }

    if (!this.selectedPaymentPlanId) {
      this.seriesError = 'יש לבחור מסלול תשלום';
      this.showErrorToast(this.seriesError);
      return;
    }
    const plan = this.selectedPaymentPlan!;
    if (!this.isSecretary && plan.require_docs_at_booking && !this.referralFile) {
      this.seriesError = 'למסלול שנבחר נדרש מסמך מצורף';
      this.showErrorToast(this.seriesError);
      return;
    }
    // נבנה (וממילא מעדכן seriesConfirmData כולל skips)
    const built = this.buildSeriesConfirmData(slot);

    const supa = dbTenant();

    // ===== העלאת מסמך: רק להורה, ורק אם קיים =====
    let referralUrl: string | null = null;

    if (this.referralFile) {
      try {
        const ext = this.referralFile.name.split('.').pop() || 'bin';
        const filePath = `referrals/${this.selectedChildId}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase!
          .storage
          .from('referrals')
          .upload(filePath, this.referralFile);

        if (uploadError) {
          console.error('referral upload error', uploadError);
          this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב.';
          this.showErrorToast(this.seriesError);
          return;
        }

        const { data: publicData } = supabase!
          .storage
          .from('referrals')
          .getPublicUrl(filePath);

        referralUrl = publicData?.publicUrl ?? null;
        this.referralUrl = referralUrl;
      } catch (e) {
        console.error('referral upload exception', e);
        this.seriesError = 'שגיאה בהעלאת המסמך. אפשר לנסות שוב.';
        this.showErrorToast(this.seriesError);
        return;
      }
    } else {
      this.referralUrl = null;
    }

    // ===== payload לבקשה =====
    const payload: any = {
      requested_start_time: built.startTime,
      requested_end_time: built.endTime,

      repeat_weeks: this.isOpenEndedSeries ? null : this.seriesLessonCount,

      is_open_ended: this.isOpenEndedSeries,
      series_search_horizon_days: this.seriesSearchHorizonDays,
      skipped_farm_dates: (slot.skipped_farm_days_off ?? []).map(String),
      skipped_instructor_dates: (slot.skipped_instructor_unavailability ?? []).map(String),
      payment_plan_id: this.selectedPaymentPlanId,
    };

    if (referralUrl) {
      payload.referral_url = referralUrl;
    }

    const { error } = await supa
      .from('secretarial_requests')
      .insert({
        request_type: 'NEW_SERIES',
        status: 'PENDING',
        requested_by_uid: String(this.user!.uid),
        requested_by_role: 'parent',
        child_id: this.selectedChildId,
        instructor_id: built.instructorIdNumber,
        from_date: built.startDate,
        to_date: built.endDate,
        payload
      });

    if (error) {
      console.error(error);
      this.seriesError = 'שגיאה בשליחת בקשת הסדרה';
      this.showErrorToast(this.seriesError);
      return;
    }

    // מרעננים ומנקים
    await this.onChildChange();
    this.referralFile = null;

    this.showSuccessToast('בקשתך נשלחה למזכירה ✔️');
    this.selectedTab = 'series';
  }
  private normalizeMakeupSlots(rows: any[]): MakeupSlot[] {
    return (rows ?? []).map((r: any) => ({
      ...r,
      // ✅ מה שה-RPC מחזיר בפועל:
      lesson_ridding_type: r.lesson_ridding_type ?? null,

      // ✅ מה שהקוד שלך מצפה לו:
      riding_type_id: r.riding_type_id ?? r.lesson_ridding_type ?? null,
    })) as MakeupSlot[];
  }
  // private fillSeriesConfirmData(slot: RecurringSlotWithSkips, startDate: string, endDate: string, instructorName: string) {
  //   const dayLabel = this.getSlotDayLabel(startDate);
  //   const startTime = slot.start_time.substring(0, 5);
  //   const endTime = slot.end_time.substring(0, 5);

  //   this.seriesConfirmData = {
  //     startDate,
  //     endDate,
  //     dayLabel,
  //     startTime,
  //     endTime,
  //     instructorName,
  //     skippedFarm: (slot.skipped_farm_days_off ?? []).map(String),
  //     skippedInstructor: (slot.skipped_instructor_unavailability ?? []).map(String),
  //   };
  // }
  private getChildHardDeletionDate(childId: string): string | null {
    const c = this.children.find(x => x.child_uuid === childId);
    if (!c) return null;

    if (c.status !== 'Deletion Scheduled') return null;

    const raw = c.scheduled_deletion_at;
    if (!raw) return null;

    return raw.slice(0, 10); // YYYY-MM-DD
  }
  private filterSlotsByHardDeletion<T extends { occur_date?: string; lesson_date?: string }>(
    rows: T[],
    childId: string
  ): T[] {
    const hard = this.getChildHardDeletionDate(childId);
    if (!hard) return rows;

    return rows.filter(r => {
      const d = (r as any).occur_date ?? (r as any).lesson_date;
      if (!d) return true;
      return d <= hard; // ✅ עד יום המחיקה כולל
    });
  }
  private buildEligibility(
    ins: InstructorDbRow,
    childGender: TaughtChildGender | null,
    childAgeYears: number | null
  ) {
    const reasons: string[] = [];

    if (!ins.uid) reasons.push('למדריך אין משתמש במערכת (uid)');
    if (ins.accepts_makeup_others !== true) reasons.push('לא מסומן שמלמד ילדים שלא שלו');

    // 1) מין הילד
    if (childGender && ins.taught_child_genders?.length) {
      if (!ins.taught_child_genders.includes(childGender)) {
        reasons.push(`לא מלמד/ת ילדים במין: ${childGender}`);
      }
    }

    // 2) גיל + לפי מין הילד
    if (childAgeYears != null && childGender) {
      const minAge =
        childGender === 'זכר' ? (ins.min_age_years_male ?? null)
          : (ins.min_age_years_female ?? null);

      const maxAge =
        childGender === 'זכר' ? (ins.max_age_years_male ?? null)
          : (ins.max_age_years_female ?? null);

      if (minAge != null && childAgeYears < minAge) reasons.push(`הגיל קטן מהמינימום (${minAge})`);
      if (maxAge != null && childAgeYears > maxAge) reasons.push(`הגיל גדול מהמקסימום (${maxAge})`);
    }

    const isEligible = reasons.length === 0;

    return { isEligible, reasons, reasonText: reasons.join(', ') };
  }


  private getChildDeletionCutoffDate(child: ChildWithProfile | undefined | null): string | null {
    if (!child) return null;
    if (child.status !== 'Deletion Scheduled') return null;

    const v = (child as any).scheduled_deletion_at as string | null;
    if (!v) return null;

    // scheduled_deletion_at אצלך יכול להיות timestamp -> לוקחים רק תאריך
    return v.slice(0, 10); // "YYYY-MM-DD"
  }
  get canUseOpenEndedSeries(): boolean {
    const child = this.children.find(c => c.child_uuid === this.selectedChildId);
    if (!child) return false;

    // אם הילד במחיקה מתוכננת – אין סדרה ללא הגבלה
    return child.status !== 'Deletion Scheduled';
  }
  private canSeriesFitBeforeDeletion(
    slot: RecurringSlotWithSkips,
    child: ChildWithProfile | null | undefined
  ): boolean {
    const cutoff = this.getChildDeletionCutoffDate(child);
    if (!cutoff) return true;

    // ✅ שיעור בודד: מספיק שהתאריך של השיעור עד יום המחיקה כולל
    if (this.selectedTab === 'single') {
      return slot.lesson_date <= cutoff;
    }

    // ✅ סדרה ללא הגבלה לא אפשרית לילד במחיקה עתידית
    if (this.isOpenEndedSeries) return false;

    if (!this.seriesLessonCount || this.seriesLessonCount < 1) return true;

    const skipsCount =
      (slot.skipped_farm_days_off?.length ?? 0) +
      (slot.skipped_instructor_unavailability?.length ?? 0);

    const totalWeeksForward = (this.seriesLessonCount - 1) + skipsCount;

    const endD = new Date(slot.lesson_date + 'T00:00:00');
    endD.setDate(endD.getDate() + totalWeeksForward * 7);

    const seriesEndDate = this.formatLocalDate(endD);

    return seriesEndDate <= cutoff;
  }
  private isDateAfterCutoff(dateStr: string, cutoffDate: string): boolean {
    // השוואה לקסיקוגרפית עובדת ל-YYYY-MM-DD
    return dateStr > cutoffDate;
  }
  private isBeforeAllowedSeriesStart(dateStr: string): boolean {
    const gate = this.existingSeriesGate;

    if (this.selectedTab !== 'series') return false;
    if (gate.kind !== 'regular') return false;

    return dateStr <= gate.endDate;
  }
  private isSlotBlockedByDeletion(dateStr: string): boolean {
    const child = this.children.find(c => c.child_uuid === this.selectedChildId) ?? null;
    const cutoff = this.getChildDeletionCutoffDate(child);
    if (!cutoff) return false;
    return this.isDateAfterCutoff(dateStr, cutoff);
  }

  private openOccupancyConfirmDialog(isSecretary: boolean) {
    if (this.dialog.openDialogs.length) {
      return this.dialog.openDialogs[0];
    }

    const tpl = isSecretary
      ? this.confirmOccupancySecretaryDialog
      : this.confirmOccupancyParentDialog;

    return this.dialog.open(tpl, {
      width: '420px',
      disableClose: true,
      data: {},
    });
  }
  get isSingleLessonTab(): boolean {
    return this.selectedTab === 'single';
  }
  get canShowSeriesCalendar(): boolean {
    if (!this.selectedChildId) return false;
    if (!this.selectedInstructorId) return false;

    if (this.selectedTab === 'single') {
      return true;
    }

    return this.hasSeriesCountOrOpenEnded;
  }
  private async loadInstructorNamesIndex(): Promise<void> {
    const version = this.tenantVersion;
    this.loadingInstructorNames = true;

    try {
      const { data, error } = await dbTenant()
        .from('booking_instructors_v1')
        .select('id_number, uid, first_name, last_name')
        .eq('status', 'Active');

      if (version !== this.tenantVersion) return;
      if (error) {
        console.error('loadInstructorNamesIndex error', error);
        return;
      }

      this.instructorNameById.clear();
      this.instructorNameByUid.clear();

      for (const r of (data ?? []) as any[]) {
        const full = `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim();
        if (!full) continue;

        if (r.id_number) this.instructorNameById.set(String(r.id_number), full);
        if (r.uid) this.instructorNameByUid.set(String(r.uid), full);
      }
    } finally {
      if (version === this.tenantVersion) this.loadingInstructorNames = false;
    }
  }
  getInstructorDisplayName(idOrUid: string | null | undefined): string {
    if (!idOrUid) return '';

    return (
      this.instructorNameById.get(idOrUid) ??
      this.instructorNameByUid.get(idOrUid) ??
      '' // או fallback: idOrUid
    );
  }
  private async loadExistingSeriesGateForChild(childId: string): Promise<void> {
    const version = this.tenantVersion;
    this.existingSeriesGate = { kind: 'none' };
    this.seriesGateMessage = null;

    const today = this.formatLocalDate(new Date());
    // 1) קודם בודקים אם כבר יש בקשה פתוחה לסדרה
    const { data: reqData, error: reqError } = await dbTenant()
      .from('v_secretarial_requests')
      .select(`
      id,
      request_type,
      status,
      child_id,
      created_at
    `)
      .eq('child_id', childId)
      .eq('request_type', 'NEW_SERIES')
      .in('status', ['PENDING'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (version !== this.tenantVersion) return;
    if (reqError) {
      console.error('loadExistingSeriesGateForChild request check error', reqError);
      return;
    }
    const pendingReq = reqData?.[0];
    if (pendingReq) {
      this.existingSeriesGate = {
        kind: 'pending_request',
        requestId: pendingReq.id,
        createdAt: pendingReq.created_at ?? null,
      };
      this.seriesGateMessage = 'לילד כבר קיימת בקשה פתוחה לסדרה.';
      return;
    }

    const { data, error } = await dbTenant()
      .from('lessons')
      .select(`
      id,
      appointment_kind,
      status,
      is_open_ended,
      series_end_date
    `)
      .eq('child_id', childId)
      .eq('appointment_kind', 'therapy_series')
      .eq('status', 'אושר') // אצלך זה בדיוק "אושר"
      // הכי חשוב: להביא את הסדרה עם הסיום הכי מאוחר
      .order('series_end_date', { ascending: false, nullsFirst: false })
      .order('anchor_week_start', { ascending: false })
      .limit(50);

    if (version !== this.tenantVersion) return;
    if (error) {
      console.error('loadExistingSeriesGateForChild error', error);
      return;
    }

    const rows = (data ?? []) as any[];

    // 1) אם יש open-ended פעילה -> חוסם
    const openEnded = rows.find(r => r.is_open_ended === true);
    if (openEnded) {
      this.existingSeriesGate = { kind: 'open_ended' };
      this.seriesGateMessage = 'לילד קיימת סדרה ללא הגבלה.';
      return;
    }

    // 2) אחרת: לקחת את הסדרה המוגבלת עם הסוף הכי מאוחר (series_end_date)
    const regular = rows.find(r => r.is_open_ended === false && r.series_end_date);
    if (!regular?.series_end_date) {
      this.existingSeriesGate = { kind: 'none' };
      this.seriesGateMessage = null;
      return;
    }

    const endDate = String(regular.series_end_date).slice(0, 10);

    // אם כבר הסתיימה -> אין gate
    if (endDate < today) {
      this.existingSeriesGate = { kind: 'none' };
      this.seriesGateMessage = null;
      return;
    }

    this.existingSeriesGate = { kind: 'regular', endDate };
    const nextStart = new Date(this.addDays(endDate, 1));
    const gate = this.existingSeriesGate;

    if (gate.kind === 'regular') {
      const nextStart = this.addDaysLocal(gate.endDate, 1);

      this.seriesGateMessage =
        `לילד יש סדרה קיימת. ניתן להזמין סדרה חדשה רק החל מ-` +
        `\u200E${this.formatLocalDateDMY(nextStart)}\u200E`;
    }
  }
  get availablePaymentPlans(): PaymentPlan[] {
    const childFundingSourceId = this.selectedChild?.funding_source_id ?? null;

    return this.paymentPlans.filter(plan => {
      const source = plan.funding_sources ?? null;

      // אם אין גורם מממן בכלל — להציג
      if (!plan.funding_source_id || !source) {
        return true;
      }

      // גורם מממן שאינו מערכת — תמיד להציג
      if (source.is_system === false) {
        return true;
      }

      // גורם מממן מערכת — להציג רק אם הוא של הילד
      return plan.funding_source_id === childFundingSourceId;
    });
  }

  private addDaysLocal(dateStr: string, days: number): string {
    return addCalendarDays(dateStr, days);
  }
}
const isTaughtChildGender = (v: any): v is TaughtChildGender =>
  v === 'זכר' || v === 'נקבה';

