// src/app/pages/farm-settings/farm-settings.component.ts
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { dbTenant } from '../../services/supabaseClient.service';
import { HDate } from '@hebcal/core';
import { UiDialogService } from '../../services/ui-dialog.service';
import { computed } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { getAuth } from 'firebase/auth';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { EnumOptionsService, DbOption } from '../../services/enum-options';
import {
  SpecialDayImpactDialogComponent,
  SpecialDayImpactRow,
} from './special-day-impact-dialog/special-day-impact-dialog.component';
import { MatIconModule } from '@angular/material/icon';
import { UiTipDirective } from '../../shared/directives/ui-tip.directive';
type UUID = string;

type LateCancelPolicy = 'CHARGE_FULL' | 'CHARGE_PARTIAL' | 'NO_CHARGE' | 'NO_MAKEUP';
type AttendanceDefault = 'ASSUME_ATTENDED' | 'ASSUME_ABSENT' | 'REQUIRE_MARKING';
type ReminderChannel = 'EMAIL' | 'SMS' | 'APP' | 'WHATSAPP';

type CalendarKind = 'GREGORIAN' | 'HEBREW';
type RecurrenceKind = 'ONCE' | 'YEARLY';
type DayType = 'FULL_DAY' | 'HOURS';
type SpecialChargeMode = 'registration' | 'specific_date' | 'yearly';
interface RidingType {

  id: UUID;
  code: string;
  name: string;

  min_participants: number | null;
  max_participants: number | null;
  description: string | null;

  active: boolean;
  is_active: boolean;

  spacial_price: number | null;
  spacial_duration: number | null;
}



interface SpecialCharge {
  id?: UUID;
  item: string;
  amount: number | null;
  notes: string | null;

  charge_on_registration: boolean;
  charge_on_specific_date: boolean;
  charge_date: string | null;
  first_charge_date: string | null;
  charge_times_per_year: number | null;
  funding_source_ids: UUID[];

  is_required: boolean;
  warning_note: string | null;

  is_active: boolean;
  sort_order: number;
}
interface FarmSettings {
  // Fields for automated lesson matching runs
  auto_matching_enabled: boolean;
  auto_matching_frequency: 'daily' | 'twice_daily' | 'weekly';
  auto_matching_time: string;
  auto_matching_second_time: string;
  auto_matching_weekday: number;
  auto_offers_enabled: boolean;
  auto_offer_email_enabled: boolean;

  availability_days_ahead?: number | null;
  id?: UUID;
  leave_buffer_minutes?: number | null;
  operating_hours_start: string | null;
  operating_hours_end: string | null;

  office_hours_start: string | null;
  office_hours_end: string | null;

  default_lessons_per_series: number | null;
  lesson_duration_minutes: number | null;
  default_lesson_price: number | null;

  makeup_allowed_days_back: number | null;
  makeup_allowed_days_ahead: number | null;
  parent_booking_days_ahead?: number | null;
  max_makeups_in_period: number | null;
  makeups_period_days: number | null;
  displayed_makeup_lessons_count: number | null;
  min_time_between_cancellations: string | null;

  cancel_before_hours: number | null;
  late_cancel_policy: LateCancelPolicy | null;


  require_instructor_note_on_presence?: boolean;
  attendance_default: AttendanceDefault | null;

  monthly_billing_day: number | null;

  working_days: number[] | null;
  timezone: string | null;

  send_lesson_reminder: boolean | null;
  reminder_hours_before: number | null;
  reminder_channel: ReminderChannel | null;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;

  enable_discounts: boolean | null;
  late_payment_fee: number | null;
  interest_percent_monthly: number | null;

  late_payment_grace_days?: number | null;

  notify_before_farm_closure?: boolean | null;
  notify_before_farm_closure_hours?: number | null;

  suggest_makeup_on_cancel?: boolean | null;
  reminder_require_confirmation?: boolean | null;
  reminder_allow_cancel_link?: boolean | null;

  max_group_size?: number | null;
  max_lessons_per_week_per_child?: number | null;
  allow_online_booking?: boolean | null;

  updated_at?: string | null;
  parent_cancel_charge_before_deadline?: boolean | null;
  parent_cancel_charge_after_deadline?: boolean | null;
  parent_cancel_charge_timing?: 'at_cancel' | 'at_makeup' | null;
  farm_cancel_charge_target?: 'cancelled_lesson' | 'makeup_lesson' | null;
  parent_makeup_is_billable?: boolean | null;
  farm_max_makeups_in_period?: number | null;
  farm_makeups_period_days?: number | null;
  parent_cancel_makeup_allowed?: boolean | null;
  farm_cancel_makeup_allowed?: boolean | null;
  farm_cancel_is_billable?: boolean | null;
  farm_makeup_is_billable?: boolean | null;
  is_special_day?: boolean;
}

type ListNoteId = number;
type RecurrenceUnit = 'day' | 'week' | 'month';
interface RiderServiceType {
  id?: UUID;
  name: string;
  category: string;
  default_price_agorot: number;

  // UI only
  default_price_shekel?: number | null;

  requires_approval: boolean;
  is_active: boolean;
  requires_task: boolean;
}
interface ListNote {
  id: ListNoteId;
  note: string;
}

interface FundingSource {
  id: UUID;
  name: string;
  is_system: boolean;
  is_active: boolean;
}

interface PaymentPlanPriceVersion {
  id: UUID;
  valid_from: string;
  lesson_price: number;
  subsidy_amount: number;
  customer_amount: number;
}

interface PaymentPlan {
  id?: UUID;
  name: string;
  lesson_price: number | null;
  subsidy_amount: number | null;
  customer_amount?: number | null;
  funding_source_id: UUID | null;
  required_docs: string[];
  require_docs_at_booking: boolean;
  is_active?: boolean;

  // UI-only
  newVersionDate?: string | null;
  newVersionPrice?: number | null;
  newVersionSubsidy?: number | null;

  versions?: PaymentPlanPriceVersion[];
}

interface FarmDayOff {
  id?: UUID;

  // Gregorian (db)
  start_date: string | null;
  end_date: string | null;

  // UI
  all_day: boolean;
  start_time: string | null;
  end_time: string | null;

  reason: string;
  is_active: boolean;
  is_special_day?: boolean;
  created_at?: string;

  day_type?: DayType;
  recurrence?: RecurrenceKind;

  // Calendar kind + Hebrew fields
  calendar_kind?: CalendarKind;

  hebrew_day?: number | null; // 1..30
  hebrew_month?: number | null; // 1..13 (Hebcal)
  hebrew_end_day?: number | null;
  hebrew_end_month?: number | null;

  notify_parents_before?: boolean;
  notify_days_before?: number | null;
}

interface FarmWorkingHours {
  id?: UUID;
  day_of_week: number; // 1..7
  is_open: boolean;

  farm_start: string | null; // "HH:MM"
  farm_end: string | null;

  is_offical_open: boolean;
  office_start: string | null;
  office_end: string | null;
}
type SettingsErrors = {
  auto_matching_time?: string;
  auto_matching_second_time?: string;
  auto_matching_weekday?: string;
  lesson_duration_minutes?: string;
  availability_days_ahead?: string;
  default_lessons_per_series?: string;
  cancel_before_hours?: string;
  parent_booking_days_ahead?: string;
  max_group_size?: string;
  default_lesson_price?: string;
  max_lessons_per_week_per_child?: string;
  makeup_allowed_days_ahead?: string;
  makeup_allowed_days_back?: string;
  max_makeups_in_period?: string;
  makeups_period_days?: string;
  farm_max_makeups_in_period?: string;
  farm_makeups_period_days?: string;
  reminder_hours_before?: string;
  notify_before_farm_closure_hours?: string;
  min_time_between_cancellations?: string;


};

const settingsGroups = [
  {
    label: 'פעילות החווה',
    items: [
      { id: 'hours', title: 'שעות פעילות', icon: 'schedule', keywords: 'ימי עבודה חווה משרד פתיחה סגירה שבת' },
      { id: 'days', title: 'ימים מיוחדים', icon: 'event', keywords: 'חגים חופשות יום חופש השבתה' },
      { id: 'lessons', title: 'הגדרות שיעורים', icon: 'school', keywords: 'מחיר שיעור סדרה משך אורך קבוצות גודל זמינות זימון הורים הזמנה קביעה' },
      { id: 'matching', title: 'התאמות והצעות אוטומטיות', icon: 'auto_awesome', keywords: 'רשימת המתנה התאמה חיפוש הצעה הצעות הורים מייל אוטומטי תדירות הרצה' },
      { id: 'cancellations', title: 'ביטולים והשלמות', icon: 'event_busy', keywords: 'ביטול השלמה נוכחות איחור חיוב הורה מדריך דיווח הערה כרטיס ילד' },
      { id: 'riding', title: 'סוגי רכיבה', icon: 'category', keywords: 'שיעורים משתתפים מחיר משך' },
      { id: 'services', title: 'שירותים לרוכבים עצמאיים', icon: 'pets', keywords: 'פנסיון חיסונים פרזול טיפולים' },
    ],
  },
  {
    label: 'כספים',
    items: [
      { id: 'billing', title: 'חיובים והנחות', icon: 'receipt_long', keywords: 'יום חיוב חודשי תשלום קנס קנסות פיגור ריבית' },
      { id: 'charges', title: 'חיובים מיוחדים', icon: 'add_circle_outline', keywords: 'הרשמה ביטוח ציוד קסדה תאריך תדירות' },
      { id: 'plans', title: 'מסלולי תשלום', icon: 'credit_card', keywords: 'מסלול סבסוד מסמכים היסטוריית מחיר' },
      { id: 'funding', title: 'גורמי מימון', icon: 'account_balance', keywords: 'קופת חולים סבסוד' },
    ],
  },
  {
    label: 'תקשורת',
    items: [
      { id: 'reminders', title: 'תזכורות לשיעורים', icon: 'alarm', keywords: 'תזכורת שיעור שעות שקט התראות ערוץ דוא״ל מייל SMS וואטסאפ' },
      { id: 'notifications', title: 'התראות מערכת', icon: 'notifications_none', keywords: 'הודעות הורים אישור הגעה ביטול השלמה חופשה' },
      { id: 'notes', title: 'הערות מובנות', icon: 'notes', keywords: 'טקסטים הודעות קבועות' },
    ],
  },
] as const;

type SettingsTopic = typeof settingsGroups[number]['items'][number];
type TopicId = SettingsTopic['id'];
const topics = settingsGroups.flatMap<SettingsTopic>(group => group.items);

@Component({
  selector: 'app-farm-settings',
  standalone: true,
  imports: [UiTipDirective, PageHeaderComponent, LoadingPanelComponent, CommonModule, FormsModule, MatIconModule],
  templateUrl: './farm-settings.component.html',
  styleUrls: ['./farm-settings.component.scss'],
})
export class FarmSettingsComponent implements OnInit {
  readonly activeTopic = signal<SettingsTopic>(settingsGroups[0].items[0]);
  readonly menuOpen = signal(false);
  readonly search = signal('');
  readonly visibleGroups = computed(() => {
    const terms = this.search().trim().toLowerCase().split(/\s+/);
    return settingsGroups.map(group => ({
      label: group.label,
      items: group.items.filter(item => {
        const text = [group.label, item.title, item.keywords].join(' ').toLowerCase();
        return terms.every(term => text.includes(term));
      }),
    })).filter(group => group.items.length);
  });

  // These topics share one farm_settings record. Hours and list items save independently.
  readonly generalTopics: TopicId[] = ['lessons', 'matching', 'cancellations', 'billing', 'reminders', 'notifications'];
  readonly dirtyTopics = signal(new Set<TopicId>());
  readonly changedSettings = computed(() => topics
    .filter(item => this.generalTopics.includes(item.id) && this.dirtyTopics().has(item.id))
    .map(item => item.title).join(', '));

  selectTopic(topic: SettingsTopic, panel: HTMLElement): void {
    this.activeTopic.set(topic);
    this.menuOpen.set(false);
    this.search.set('');
    panel.focus({ preventScroll: true });
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
  }

  markChanged(): void {
    const id = this.activeTopic().id;
    if (id !== 'hours' && !this.generalTopics.includes(id)) return;
    this.dirtyTopics.update(previous => new Set(previous).add(id));
    const current = this.settings();
    if (current && id !== 'hours') this.validateSettingsFields(current);
  }

  private markSaved(topics: TopicId[]): void {
    this.dirtyTopics.update(previous => new Set([...previous].filter(id => !topics.includes(id))));
  }

  readonly invalidTopic = computed(() => {
    const field = Object.keys(this.settingsErrors())[0];
    let id: TopicId;
    if (this.workingHoursError()) id = 'hours';
    else if (!field) return null;
    else if (field === 'reminder_hours_before') id = 'reminders';
    else if (field === 'notify_before_farm_closure_hours') id = 'notifications';
    else if (field.startsWith('auto_matching')) id = 'matching';
    else if (/makeup|cancel/.test(field)) id = 'cancellations';
    else id = 'lessons';
    return topics.find(topic => topic.id === id);
  });

  private readonly SETTINGS_SINGLETON_ID = '00000000-0000-0000-0000-000000000001';
  readonly autoMatchingHourOptions = Array.from(
    { length: 24 },
    (_, hour) => `${String(hour).padStart(2, '0')}:00`
  );
  readonly specialChargeFrequencyOptions = [
    { value: 1, label: 'פעם בשנה' },
    { value: 2, label: 'פעמיים בשנה - כל 6 חודשים' },
    { value: 3, label: '3 פעמים בשנה - כל 4 חודשים' },
    { value: 4, label: '4 פעמים בשנה - כל 3 חודשים' },
    { value: 6, label: '6 פעמים בשנה - כל חודשיים' },
    { value: 12, label: '12 פעמים בשנה - כל חודש' },
  ];
  private get supabase() {
    return dbTenant();
  }
  private dialog = inject(MatDialog);
  private ui = inject(UiDialogService);
  private enumOptions = inject(EnumOptionsService);

  // ====== Structured Notes (list_notes) ======
  listNotes = signal<ListNote[]>([]);
  showNewListNoteForm = signal(false);
  editingListNoteId = signal<ListNoteId | null>(null);
  newSpecialChargeErrors = signal<{
    item?: string;
    amount?: string;
    mode?: string;
  }>({});
  newListNoteText = signal<string>('');
  // ====== Rider Service Types ======
  riderServiceTypes = signal<RiderServiceType[]>([]);
  serviceCategories = signal<DbOption[]>([]);
  showNewRiderServiceTypeForm = signal(false);
  editingRiderServiceTypeId = signal<UUID | null>(null);

  newRiderServiceType = signal<RiderServiceType>({
    name: '',
    category: '',
    default_price_agorot: 0,
    default_price_shekel: null,
    requires_approval: true,
    is_active: true,
    requires_task: true,
  });

  riderServiceTypeErrors = signal<{
    name?: string;
    default_price_agorot?: string;
    category?: string;
  }>({});
  // ====== Riding Types ======

  ridingTypes = signal<RidingType[]>([]);
  showNewRidingTypeForm = signal(false);
  editingRidingTypeId = signal<UUID | null>(null);
  newRidingTypeName = signal('');

  newRidingTypeDesc = signal('');

  newRidingTypeMin = signal<number | null>(null);
  newRidingTypeMax = signal<number | null>(null);
  participantsMinError = signal<string | null>(null);
  participantsMaxError = signal<string | null>(null);
  private tenantSvc = inject(SupabaseTenantService);
  specialCharges = signal<SpecialCharge[]>([]);
  showNewSpecialChargeForm = signal(false);

  newSpecialCharge = signal<SpecialCharge>({
    item: '',
    amount: null,
    notes: null,
    funding_source_ids: [],
    charge_on_registration: true,
    charge_on_specific_date: false,
    charge_date: null,
    first_charge_date: null,


    charge_times_per_year: null,
    is_required: true,
    warning_note: null,

    is_active: true,
    sort_order: 0,
  });
  editingSpecialChargeId = signal<UUID | null>(null);
  specialChargeBeforeEdit = signal<SpecialCharge | null>(null);

  validateParticipants(): void {
    const min = this.newRidingTypeMin();
    const max = this.newRidingTypeMax();

    this.participantsMinError.set(null);
    this.participantsMaxError.set(null);

    if (min == null) {
      this.participantsMinError.set('חובה למלא מינימום משתתפים');
    } else if (!Number.isFinite(Number(min)) || Number(min) < 1 || Number(min) > 50) {
      this.participantsMinError.set('מינימום חייב להיות בין 1 ל־50');
    }

    if (max == null) {
      this.participantsMaxError.set('חובה למלא מקסימום משתתפים');
    } else if (!Number.isFinite(Number(max)) || Number(max) < 1 || Number(max) > 50) {
      this.participantsMaxError.set('מקסימום חייב להיות בין 1 ל־50');
    }

    if (min != null && max != null && Number(min) > Number(max)) {
      this.participantsMinError.set('מינימום לא יכול להיות גדול ממקסימום');
      this.participantsMaxError.set('מקסימום לא יכול להיות קטן ממינימום');
    }
  }

  newRidingTypeCode = signal('');
  newRidingTypeCodeError = signal<string | null>(null);

  newRidingTypeSpecialPrice = signal<number | null>(null);
  newRidingTypeSpecialDuration = signal<number | null>(null);


  newRidingTypeIsActive = signal(true);


  // שבת: ו׳ מ-16:00 ועד מוצ"ש 19:00
  private readonly SHABBAT_START = '16:00';
  private readonly SHABBAT_END = '19:00';

  private isFriday(day: number) { return day === 6; }   // ו'
  private isSaturday(day: number) { return day === 7; } // ש'

  private flashTimer: any = null;

  /** יש לפחות יום אחד פעיל (חווה או משרד) */
  hasAnyActiveWorkingDay(): boolean {
    return this.workingHours().some(r => !!r.is_open || !!r.is_offical_open);
  }


  loading = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  settings = signal<FarmSettings | null>(null);
  settingsErrors = signal<SettingsErrors>({});


  workingHoursError = signal<string | null>(null);

  // ====== Funding & Plans ======
  showNewFundingForm = signal(false);
  showNewPlanForm = signal(false);
  editingFundingId = signal<UUID | null>(null);
  editingPlanId = signal<UUID | null>(null);

  fundingSources = signal<FundingSource[]>([]);
  newFundingSourceName = signal<string>('');

  paymentPlans = signal<PaymentPlan[]>([]);
  newPlan: PaymentPlan = {
    name: '',
    lesson_price: null,
    subsidy_amount: 0,
    funding_source_id: null,
    required_docs: [],
    require_docs_at_booking: false,
    is_active: true,
  };

  // ===== Hebrew months (Hebcal) =====
  hebrewMonths = [
    { value: 7, label: 'תשרי' },
    { value: 8, label: 'חשוון' },
    { value: 9, label: 'כסלו' },
    { value: 10, label: 'טבת' },
    { value: 11, label: 'שבט' },
    { value: 12, label: 'אדר' },
    { value: 13, label: 'אדר ב' },
    { value: 1, label: 'ניסן' },
    { value: 2, label: 'אייר' },
    { value: 3, label: 'סיון' },
    { value: 4, label: 'תמוז' },
    { value: 5, label: 'אב' },
    { value: 6, label: 'אלול' },
  ];

  hebrewDays = Array.from({ length: 30 }, (_, i) => i + 1);

  // ====== Special days ======
  showSpecialDaysModal = signal(false);
  daysOff = signal<FarmDayOff[]>([]);
  specialDayForm = signal<FarmDayOff>({
    start_date: '',
    end_date: '',
    all_day: true,
    start_time: null,
    end_time: null,
    reason: '',
    is_active: true,
    is_special_day: true,
    recurrence: 'ONCE',
    notify_parents_before: false,
    notify_days_before: 1,

    calendar_kind: 'GREGORIAN',
    hebrew_day: null,
    hebrew_month: null,
    hebrew_end_day: null,
    hebrew_end_month: null,
  });

  dateRangeError = signal<string | null>(null);

  // ====== Working hours per day ======
  workingHours = signal<FarmWorkingHours[]>([]);

  // ================================
  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    try {
      await Promise.all([
        this.loadSettings(),
        this.loadFundingSources(),
        this.loadPaymentPlans(),
        this.loadFarmDaysOff(),
        this.loadWorkingHours(),
        this.loadListNotes(),
        this.loadRidingTypes(),
        this.loadSpecialCharges(),
        this.loadRiderServiceTypes(),
        this.loadServiceCategories(),
      ]);

      if (!this.workingHours().length) {
        this.workingHours.set(this.enforceShabbatRules(this.buildEmptyWorkingHours()));
      } else {
        // ליתר ביטחון אחרי טעינה/seed
        this.workingHours.set(this.enforceShabbatRules(this.workingHours()));
      }

      // פעם אחת בלבד
      this.workingHoursError.set(this.validateAllWorkingHours());
    } catch (e) {
      console.error(e);
      await this.ui.alert('שגיאה בטעינת הנתונים.', 'שגיאה');
      this.error.set('שגיאה בטעינת הנתונים.');
    } finally {
      this.loading.set(false);
    }
  }

  // =============================
  // Helpers
  // =============================
  private clearFocus(): void {
    const el = document.activeElement as HTMLElement | null;
    el?.blur();
  }

  readonly dayNames = ['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  trackByDay = (_: number, r: FarmWorkingHours) => r.day_of_week;

  getHebDayLabel(d: number): string {
    switch (d) {
      case 1: return 'א׳';
      case 2: return 'ב׳';
      case 3: return 'ג׳';
      case 4: return 'ד׳';
      case 5: return 'ה׳';
      case 6: return 'ו׳';
      case 7: return 'ש׳';
      default: return String(d);
    }
  }

  private t5(v: any): string | null {
    if (v == null) return null;
    const s = String(v);
    return s.length >= 5 ? s.slice(0, 5) : s;
  }

  private timeToDb(t: string | null): string | null {
    if (!t) return null;
    return t.length === 5 ? `${t}:00` : t;
  }

  private toIsoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /** מחזיר את התאריך הלועזי הקרוב (מהיום והלאה) עבור יום/חודש עברי */
  private nextGregorianFromHebrew(heDay: number, heMonth: number): string {
    const today = new Date();
    const hToday = new HDate(today);
    let hy = hToday.getFullYear();


    let g = new HDate(heDay, heMonth, hy).greg();

    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (g < startOfToday) {
      hy += 1;
      g = new HDate(heDay, heMonth, hy).greg();
    }

    return this.toIsoDate(g);
  }



  private clearFlash(): void {
    this.success.set(null);
    this.error.set(null);
    if (this.flashTimer) {
      clearTimeout(this.flashTimer);
      this.flashTimer = null;
    }
  }

  private flashSuccess(msg: string): void {
    this.clearFlash();
    this.success.set(msg);
    this.flashTimer = setTimeout(() => this.success.set(null), 4000);
  }

  private flashError(msg: string): void {
    this.clearFlash();
    this.error.set(msg);
    this.flashTimer = setTimeout(() => this.error.set(null), 6000);
  }


  /** סנכרון עברי->לועזי (start_date/end_date) כדי לשמור DB תקין */
  syncHebrewToGregorianDates(): void {
    const f = this.specialDayForm();
    if ((f.calendar_kind ?? 'GREGORIAN') !== 'HEBREW') return;

    const sd = f.hebrew_day ?? null;
    const sm = f.hebrew_month ?? null;
    const ed = f.hebrew_end_day ?? sd;
    const em = f.hebrew_end_month ?? sm;

    if (!sd || !sm) return;

    const start = this.nextGregorianFromHebrew(sd, sm);
    const end = ed && em ? this.nextGregorianFromHebrew(ed, em) : start;

    const next: FarmDayOff = {
      ...f,
      start_date: start,
      end_date: end,
      hebrew_end_day: ed,
      hebrew_end_month: em,
    };


    this.specialDayForm.set(next);
    this.validateSpecialDayDateRange(next);
  }

  setCalendarKind(kind: CalendarKind): void {
    const f = this.specialDayForm();

    if (kind === 'GREGORIAN') {
      this.specialDayForm.set({
        ...f,
        calendar_kind: 'GREGORIAN',
        hebrew_day: null,
        hebrew_month: null,
        hebrew_end_day: null,
        hebrew_end_month: null,
      });
      return;
    }

    const todayIso = new Date().toISOString().slice(0, 10);

    this.specialDayForm.set({
      ...f,
      calendar_kind: 'HEBREW',
      recurrence: f.recurrence ?? 'YEARLY',
      start_date: f.start_date || todayIso,
      end_date: f.end_date || todayIso,
      hebrew_day: f.hebrew_day ?? 10,
      hebrew_month: f.hebrew_month ?? 1,
      hebrew_end_day: f.hebrew_end_day ?? f.hebrew_day ?? 10,
      hebrew_end_month: f.hebrew_end_month ?? f.hebrew_month ?? 1,
    });

    this.syncHebrewToGregorianDates();
  }

  // =============================
  // Working Hours (per day)
  // =============================
  /** תצוגה בלבד: מצב הטעינה של כפתור הרענון בשעות הפעילות (הטעינה עצמה ב-loadWorkingHours) */
  refreshingHours = false;
  async refreshWorkingHours(): Promise<void> {
    if (this.refreshingHours) return;
    this.refreshingHours = true;
    try { await this.loadWorkingHours(); } finally { this.refreshingHours = false; }
  }

  async loadWorkingHours(): Promise<void> {
    const { data, error } = await this.supabase
      .from('farm_working_hours')
      .select('*')
      .order('day_of_week', { ascending: true });

    if (error) {
      console.error('loadWorkingHours error', error);
      return;
    }

    const list: FarmWorkingHours[] = (data || []).map((r: any) => ({
      id: r.id,
      day_of_week: r.day_of_week,
      is_open: r.is_open ?? true,
      farm_start: this.t5(r.farm_start),
      farm_end: this.t5(r.farm_end),
      is_offical_open: r.is_offical_open ?? false,
      office_start: this.t5(r.office_start),
      office_end: this.t5(r.office_end),
    }));

    this.workingHours.set(this.enforceShabbatRules(list));

  }

  private buildEmptyWorkingHours(): FarmWorkingHours[] {
    const s = this.settings();
    const defFarmStart = s?.operating_hours_start ?? '08:00';
    const defFarmEnd = s?.operating_hours_end ?? '20:00';

    const arr: FarmWorkingHours[] = [];
    for (let d = 1; d <= 7; d++) {
      const isSat = d === 7; // שבת
      arr.push({
        day_of_week: d,
        is_open: !isSat,
        farm_start: isSat ? null : defFarmStart,
        farm_end: isSat ? null : defFarmEnd,
        is_offical_open: false,
        office_start: null,
        office_end: null,
      });
    }
    return arr;
  }

  private compareTime(a: string | null, b: string | null): number {
    if (!a && !b) return 0;
    if (!a) return -1;
    if (!b) return 1;
    return a.localeCompare(b); // עובד ל-HH:MM
  }

  private enforceShabbatRulesRow(r: FarmWorkingHours): FarmWorkingHours {
    const next = { ...r };

    // שבת (7): אם פתוח, מתחילים לא לפני 19:00
    if (this.isSaturday(next.day_of_week)) {
      if (next.is_open) {
        if (!next.farm_start || this.compareTime(next.farm_start, this.SHABBAT_END) < 0) {
          next.farm_start = this.SHABBAT_END;
        }
        if (next.farm_end && this.compareTime(next.farm_end, next.farm_start) <= 0) next.farm_end = null;
      } else {
        next.farm_start = null;
        next.farm_end = null;
      }

      if (next.is_offical_open) {
        if (!next.office_start || this.compareTime(next.office_start, this.SHABBAT_END) < 0) {
          next.office_start = this.SHABBAT_END;
        }
        if (next.office_end && this.compareTime(next.office_end, next.office_start) <= 0) next.office_end = null;
      } else {
        next.office_start = null;
        next.office_end = null;
      }

      return next;
    }

    // שישי (6): לא לשים שעות אחרי 16:00
    if (this.isFriday(next.day_of_week)) {
      const clampEnd = (t: string | null) => (t && this.compareTime(t, this.SHABBAT_START) > 0 ? this.SHABBAT_START : t);
      const invalidStart = (t: string | null) => (t && this.compareTime(t, this.SHABBAT_START) >= 0);

      if (next.is_open) {
        if (invalidStart(next.farm_start)) next.farm_start = '08:00';
        next.farm_end = clampEnd(next.farm_end);
        if (next.farm_end && next.farm_start && this.compareTime(next.farm_end, next.farm_start) <= 0) next.farm_end = null;
      }

      if (next.is_offical_open) {
        if (invalidStart(next.office_start)) next.office_start = '08:30';
        next.office_end = clampEnd(next.office_end);
        if (next.office_end && next.office_start && this.compareTime(next.office_end, next.office_start) <= 0) next.office_end = null;
      }

      return next;
    }

    return next;
  }

  private enforceShabbatRules(rows: FarmWorkingHours[]): FarmWorkingHours[] {
    // שומר על immutable כדי שה-signal יעדכן UI
    return rows.map(r => this.enforceShabbatRulesRow(r));
  }


  onWorkingHoursChanged(): void {
    this.clearFlash();
    // רק ולידציה (מהיר)
    this.workingHoursError.set(this.validateAllWorkingHours());
  }

  private applyWorkingHoursRulesAndValidate(): void {
    this.workingHours.update(rows => this.enforceShabbatRules(rows));
    this.workingHoursError.set(this.validateAllWorkingHours());
  }


  private validateAllWorkingHours(): string | null {
    const rows = this.workingHours();
    for (const r of rows) {
      const msg = this.validateWorkingHoursRow(r);
      if (msg) return msg;
    }
    return null;
  }
  // ===== Special Day rules (Day 6/7) =====
  private readonly DAY6_CUTOFF = '16:00'; // יום 6
  private readonly DAY7_START = '19:00'; // יום 7

  private isoDow(isoDate: string | null): number | null {
    if (!isoDate) return null;
    // מונע בעיות TZ: בונים "צהריים" מקומי
    const d = new Date(`${isoDate}T12:00:00`);
    // JS: 0=Sunday ... 5=Friday ... 6=Saturday
    return d.getDay();
  }

  private clampMin(t: string | null, min: string): string | null {
    if (!t) return null;
    return t < min ? min : t;
  }
  private clampMax(t: string | null, max: string): string | null {
    if (!t) return null;
    return t > max ? max : t;
  }

  private applySpecialDayRules(form: FarmDayOff): FarmDayOff {
    // אוכפים רק כשזה "חלק מהיום" ובאותו יום (לא טווח)
    if (form.all_day) return form;
    if (!form.start_date || !form.end_date) return form;
    if (form.start_date !== form.end_date) return form;

    const dow = this.isoDow(form.start_date);
    if (dow == null) return form;

    const next = { ...form };

    // יום 7 (JS Saturday=6): אסור להתחיל לפני 19:00
    if (dow === 6) {
      next.start_time = this.clampMin(next.start_time, this.DAY7_START);
      // אם סיום לפני התחלה -> ננקה כדי שיראו שגיאה
      if (next.end_time && next.start_time && next.end_time <= next.start_time) {
        next.end_time = null;
      }
    }

    // יום 6 (JS Friday=5): אסור לסיים אחרי 16:00
    if (dow === 5) {
      next.end_time = this.clampMax(next.end_time, this.DAY6_CUTOFF);
      if (next.start_time && next.start_time >= this.DAY6_CUTOFF) {
        // אם שמו התחלה לא חוקית – נחזיר לברירת מחדל
        next.start_time = this.settings()?.operating_hours_start ?? '08:00';
      }
      if (next.end_time && next.start_time && next.end_time <= next.start_time) {
        next.end_time = null;
      }
    }

    return next;
  }


  private validateWorkingHoursRow(r: FarmWorkingHours): string | null {
    const day = this.getHebDayLabel(r.day_of_week);

    // ---- חווה ----
    if (r.is_open) {
      if (!r.farm_start || !r.farm_end) {
        return `בשעות חווה: חסר טווח שעות ליום ${day}.`;
      }
      if (r.farm_end <= r.farm_start) {
        return `בשעות חווה: שעת סיום חייבת להיות אחרי שעת התחלה ביום ${day}.`;
      }
    }
    // שבת: אם פתוח, לא מתחילים לפני 19:00
    if (this.isSaturday(r.day_of_week)) {
      if (r.is_open) {
        if (r.farm_start && r.farm_start < this.SHABBAT_END) return 'בשבת אין להתחיל לפני 19:00.';
        if (r.farm_end && r.farm_end < this.SHABBAT_END) return 'ביום שישי לא ניתן לסיים לאחר 16:00.';
      }
      if (r.is_offical_open) {
        if (r.office_start && r.office_start < this.SHABBAT_END) return 'בשבת אין לפתוח משרד לפני 19:00.';
      }
    }
    // שישי: לא מתחילים/מסיימים אחרי 16:00
    if (this.isFriday(r.day_of_week)) {
      if (r.is_open) {
        if (r.farm_start && r.farm_start >= this.SHABBAT_START) return 'ביום ו׳ אין להתחיל פעילות מ-16:00 ומעלה.';
        if (r.farm_end && r.farm_end > this.SHABBAT_START) return 'ביום ו׳ חייבים לסיים עד 16:00.';
      }
      if (r.is_offical_open) {
        if (r.office_start && r.office_start >= this.SHABBAT_START) return 'ביום ו׳ אין לפתוח משרד מ-16:00 ומעלה.';
        if (r.office_end && r.office_end > this.SHABBAT_START) return 'ביום ו׳ משרד חייב להיסגר עד 16:00.';
      }
    }


    // ---- משרד ----
    if (r.is_offical_open) {
      if (!r.office_start || !r.office_end) {
        return `בשעות משרד: המשרד פתוח ולכן חובה למלא התחלה וסיום ביום ${day}.`;
      }
      if (r.office_end <= r.office_start) {
        return `בשעות משרד: שעת סיום חייבת להיות אחרי שעת התחלה ביום ${day}.`;
      }
    }

    return null;
  }

  // ✅ חדש: כשסוגרים חווה - ננקה שעות כדי שלא יישמרו "שעות ישנות"
  onFarmOpenToggle(r: FarmWorkingHours): void {
    if (!r.is_open) {
      r.farm_start = null;
      r.farm_end = null;
    } else {
      const s = this.settings();
      r.farm_start = r.farm_start ?? (s?.operating_hours_start ?? '08:00');
      r.farm_end = r.farm_end ?? (s?.operating_hours_end ?? '20:00');
    }

    this.applyWorkingHoursRulesAndValidate();
  }

  onOfficeOpenToggle(r: FarmWorkingHours): void {
    if (!r.is_offical_open) {
      r.office_start = null;
      r.office_end = null;
    } else {
      const s = this.settings();
      r.office_start = r.office_start ?? (s?.office_hours_start ?? '08:30');
      r.office_end = r.office_end ?? (s?.office_hours_end ?? '16:00');
    }

    this.applyWorkingHoursRulesAndValidate();
  }

  onWorkingHoursTimeChanged(): void {
    this.clearFlash();
    this.applyWorkingHoursRulesAndValidate();
  }

  /** יש לפחות יום אחד פתוח בחווה */
  hasAnyFarmOpenDay(): boolean {
    return this.workingHours().some(r => !!r.is_open);
  }

  /** יש לפחות יום אחד פתוח במשרד */
  hasAnyOfficeOpenDay(): boolean {
    return this.workingHours().some(r => !!r.is_offical_open);
  }

  /** יש מינימום הגיוני לשמירה: חווה + משרד */
  canSaveWorkingHours(): boolean {
    return this.hasAnyFarmOpenDay() && this.hasAnyOfficeOpenDay() && !this.workingHoursError();
  }

  async saveWorkingHours(): Promise<void> {
    this.clearFlash();

    if (!this.hasAnyFarmOpenDay() || !this.hasAnyOfficeOpenDay()) {
      const msg = !this.hasAnyFarmOpenDay()
        ? 'חובה לסמן לפחות יום אחד פתוח בחווה.'
        : 'חובה לסמן לפחות יום אחד פתוח במשרד.';

      await this.ui.alert(msg, 'שגיאה');
      this.error.set(msg);
      return;
    }

    const rows = this.workingHours().length
      ? this.workingHours()
      : this.buildEmptyWorkingHours();

    const err = this.validateAllWorkingHours();
    this.workingHoursError.set(err);

    if (err) {
      await this.ui.alert(err, 'שגיאה');
      this.error.set(err);
      return;
    }

    const payload = rows.map(r => {
      const row: any = {
        day_of_week: r.day_of_week,

        is_open: !!r.is_open,
        farm_start: r.is_open ? this.timeToDb(r.farm_start) : null,
        farm_end: r.is_open ? this.timeToDb(r.farm_end) : null,

        is_offical_open: !!r.is_offical_open,
        office_start: r.is_offical_open ? this.timeToDb(r.office_start) : null,
        office_end: r.is_offical_open ? this.timeToDb(r.office_end) : null,
      };

      if (r.id) row.id = r.id;

      return row;
    });

    try {
      this.saving.set(true);
      this.error.set(null);
      this.success.set(null);


      const { error } = await this.supabase
        .from('farm_working_hours')
        .upsert(payload, { onConflict: 'day_of_week' });

      if (error) {
        console.error('saveWorkingHours error', error);
        await this.ui.alert('שמירת שעות לפי יום נכשלה.', 'שגיאה');
        this.error.set('שמירת שעות לפי יום נכשלה.');
        return;
      }

      this.markSaved(['hours']);
      this.flashSuccess('שעות הפעילות נשמרו בהצלחה.');

      await this.loadWorkingHours();
      this.workingHoursError.set(this.validateAllWorkingHours());

      const s = this.settings();
      if (s) {
        const openDays = rows
          .filter(x => x.is_open)
          .map(x => x.day_of_week)
          .sort((a, b) => a - b);

        this.settings.set({ ...s, working_days: openDays });
      }
    } finally {
      this.saving.set(false);
    }
  }
  // =============================
  // Special Days
  // =============================
  private validateSpecialDayDateRange(form: FarmDayOff): void {
    this.dateRangeError.set(null);
    if (!form.start_date || !form.end_date) return;
    if (form.end_date < form.start_date) {
      this.dateRangeError.set('״עד תאריך״ לא יכול להיות קטן מ־״מתאריך״.');
    }
  }

  patchSpecialDayForm(patch: Partial<FarmDayOff>): void {
    let next = { ...this.specialDayForm(), ...patch };
    next = this.applySpecialDayRules(next);   // ✅ כאן
    this.specialDayForm.set(next);
    this.validateSpecialDayDateRange(next);
  }


  openSpecialDays(): void {
    const today = new Date().toISOString().slice(0, 10);
    this.dateRangeError.set(null);

    this.specialDayForm.set({
      start_date: today,
      end_date: today,
      all_day: true,
      start_time: null,
      end_time: null,
      reason: '',
      is_active: true,
      is_special_day: true,
      recurrence: 'ONCE',
      notify_parents_before: false,
      notify_days_before: 1,

      calendar_kind: 'GREGORIAN',
      hebrew_day: null,
      hebrew_month: null,
      hebrew_end_day: null,
      hebrew_end_month: null,
    });

    this.showSpecialDaysModal.set(true);
  }

  closeSpecialDaysModal(): void {
    this.showSpecialDaysModal.set(false);
  }

  onToggleAllDay(value: boolean): void {
    const cur = this.specialDayForm();
    let next: FarmDayOff;

    if (value) {
      next = { ...cur, all_day: true, start_time: null, end_time: null };
    } else {
      const s = this.settings();
      next = {
        ...cur,
        all_day: false,
        start_time: cur.start_time ?? (s?.operating_hours_start ?? '08:00'),
        end_time: cur.end_time ?? (s?.operating_hours_end ?? '20:00'),
      };
    }

    next = this.applySpecialDayRules(next);   // ✅ כאן
    this.specialDayForm.set(next);

  }


  private async loadFarmDaysOff(): Promise<void> {
    const { data, error } = await this.supabase
      .from('farm_days_off')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('loadFarmDaysOff error', error);
      this.error.set('לא ניתן לטעון ימי חופש');
      return;
    }

    const list: FarmDayOff[] = (data || []).map((r: any) => ({
      id: r.id,
      start_date: r.start_date ?? null,
      end_date: r.end_date ?? null,

      all_day: (r.day_type ?? 'FULL_DAY') === 'FULL_DAY',
      start_time: r.start_time ? String(r.start_time).slice(0, 5) : null,
      end_time: r.end_time ? String(r.end_time).slice(0, 5) : null,

      reason: r.reason ?? '',
      is_active: r.is_active ?? true,
      is_special_day: r.is_special_day ?? true,
      day_type: r.day_type as DayType,
      created_at: r.created_at,

      recurrence: (r.recurrence ?? 'ONCE') as RecurrenceKind,
      notify_parents_before: r.notify_parents_before ?? false,
      notify_days_before: r.notify_days_before ?? 1,

      calendar_kind: (r.calendar_kind ?? 'GREGORIAN') as CalendarKind,
      hebrew_day: r.hebrew_day ?? null,
      hebrew_month: r.hebrew_month ?? null,
      hebrew_end_day: r.hebrew_end_day ?? null,
      hebrew_end_month: r.hebrew_end_month ?? null,
    }));

    this.daysOff.set(list);
  }
  specialDayBusy = signal(false);
  specialDayBusyText = signal('שומרת יום מיוחד, מעדכנת שיעורים ושולחת מיילים...');
  async saveSpecialDay(): Promise<void> {
    const f = this.specialDayForm();
    this.validateSpecialDayDateRange(f);

    if (this.dateRangeError()) {
      await this.ui.alert(this.dateRangeError()!, 'שגיאה');
      return;
    }

    if (!f.reason?.trim()) {
      await this.ui.alert('חובה למלא סיבה.', 'חסר שדה');
      return;
    }

    if (!f.start_date || !f.end_date) {
      await this.ui.alert('חובה למלא "מתאריך" ו-"עד תאריך".', 'חסר שדה');
      return;
    }

    if (!f.all_day) {
      if (!f.start_time || !f.end_time) {
        await this.ui.alert('כשזה לא "כל היום" חובה למלא שעות התחלה/סיום.', 'חסר שדה');
        return;
      }

      if (f.end_time <= f.start_time) {
        await this.ui.alert('שעת סיום חייבת להיות אחרי שעת התחלה.', 'שגיאה');
        return;
      }
    }

    const isHebrew = (f.calendar_kind ?? 'GREGORIAN') === 'HEBREW';

    if (isHebrew) {
      if (!f.hebrew_day || !f.hebrew_month) {
        await this.ui.alert('חובה לבחור תאריך עברי (חודש + יום).', 'חסר שדה');
        return;
      }
      this.syncHebrewToGregorianDates();
    }

    const previewPayload = {
      p_start_date: this.specialDayForm().start_date,
      p_end_date: this.specialDayForm().end_date,
      p_day_type: f.all_day ? 'FULL_DAY' : 'HOURS',
      p_start_time: f.all_day ? null : this.timeToDb(f.start_time),
      p_end_time: f.all_day ? null : this.timeToDb(f.end_time),
    };

    try {
      this.saving.set(true);
      this.specialDayBusy.set(true);
      this.specialDayBusyText.set(
        f.notify_parents_before
          ? 'שומרת יום מיוחד, מעדכנת שיעורים ושולחת מיילים...'
          : 'שומרת יום מיוחד ומעדכנת שיעורים...'
      ); this.error.set(null);
      this.success.set(null);

      const { data: impacted, error: previewError } = await this.supabase
        .rpc('preview_farm_day_off_impact', previewPayload);

      if (previewError) {
        console.error('preview_farm_day_off_impact error', previewError);
        await this.ui.alert('בדיקת השפעת היום המיוחד נכשלה.', 'שגיאה');
        return;
      }

      if (impacted?.length) {
        const ok = await firstValueFrom(
          this.dialog
            .open(SpecialDayImpactDialogComponent, {
              width: '960px',
              maxWidth: '95vw',
              maxHeight: '90vh',
              autoFocus: false,
              restoreFocus: false,
              disableClose: false,
              data: {
                reason: f.reason.trim(),
                startDate: this.specialDayForm().start_date!,
                endDate: this.specialDayForm().end_date!,
                allDay: !!f.all_day,
                notifyParents: !!f.notify_parents_before,
                rows: impacted as SpecialDayImpactRow[],
              },
            })
            .afterClosed()
        );

        if (!ok) return;
      }


      const applyPayload = {
        p_start_date: this.specialDayForm().start_date,
        p_end_date: this.specialDayForm().end_date,
        p_reason: f.reason.trim(),
        p_day_type: f.all_day ? 'FULL_DAY' : 'HOURS',
        p_start_time: f.all_day ? null : this.timeToDb(f.start_time),
        p_end_time: f.all_day ? null : this.timeToDb(f.end_time),
        p_recurrence: f.recurrence ?? 'ONCE',
        p_calendar_kind: f.calendar_kind ?? 'GREGORIAN',
        p_hebrew_day: isHebrew ? (this.specialDayForm().hebrew_day ?? null) : null,
        p_hebrew_month: isHebrew ? (this.specialDayForm().hebrew_month ?? null) : null,
        p_hebrew_end_day: isHebrew ? (this.specialDayForm().hebrew_end_day ?? this.specialDayForm().hebrew_day ?? null) : null,
        p_hebrew_end_month: isHebrew ? (this.specialDayForm().hebrew_end_month ?? this.specialDayForm().hebrew_month ?? null) : null,
        p_notify_parents_before: !!f.notify_parents_before,
        p_notify_days_before: f.notify_parents_before ? (f.notify_days_before ?? 1) : null,
        p_is_special_day: !!f.is_special_day,
      };

      const { data: result, error: applyError } = await this.supabase
        .rpc('create_farm_day_off_and_cancel_lessons', applyPayload);


      if (applyError) {
        console.error('create_farm_day_off_and_cancel_lessons error', applyError);
        await this.ui.alert('שמירת יום מיוחד נכשלה.', 'שגיאה');
        return;
      }
      const normalizedRows = (result ?? []).map((r: any) => ({
        lesson_id: r.out_lesson_id,
        occur_date: r.out_occur_date,
        start_time: r.out_start_time,
        end_time: r.out_end_time,
        child_id: r.out_child_id,
        child_name: r.out_child_name,
        parent_uid: r.out_parent_uid,
        parent_name: r.out_parent_name,
        parent_email: r.out_parent_email,
        lesson_type: r.out_lesson_type,
        instructor_id: r.out_instructor_id,
        instructor_uid: r.out_instructor_uid,
        instructor_name: r.out_instructor_name,
      }));
      let emailResult = {
        parentSentCount: 0,
        instructorSentCount: 0,
        failedCount: 0,
        skippedCount: 0,
      };

      if (f.notify_parents_before) {
        emailResult =
          await this.sendFarmDayOffCancellationEmailsViaCloudFunction(
            normalizedRows,
            f.reason.trim()
          );
      }

      await this.loadFarmDaysOff();
      this.closeSpecialDaysModal();
      if (!f.notify_parents_before) {
        await this.ui.alert(
          'יום מיוחד נשמר והשיעורים בוטלו. לא נשלחו מיילים.',
          'הצלחה'
        );
      } else if (emailResult.failedCount > 0) {
        await this.ui.alert(
          `יום מיוחד נשמר והשיעורים בוטלו.

נשלחו ${emailResult.parentSentCount} מיילים להורים ו־${emailResult.instructorSentCount} מיילים למדריכים, אבל ${emailResult.failedCount} שליחות נכשלו.`,
          'הושלם חלקית'
        );
      } else {
        await this.ui.alert(
          `יום מיוחד נשמר, השיעורים בוטלו, נשלחו ${emailResult.parentSentCount} מיילים להורים ו־${emailResult.instructorSentCount} מיילים למדריכים.`,
          'הצלחה'
        );
      }
    } finally {
      this.saving.set(false);
      this.specialDayBusy.set(false);


    }
  }

  private async sendFarmDayOffCancellationEmailsViaCloudFunction(
    rows: any[],
    reason: string
  ): Promise<{
    parentSentCount: number;
    instructorSentCount: number;
    failedCount: number;
    skippedCount: number;
  }> {
    if (!rows.length) {
      return {
        parentSentCount: 0,
        instructorSentCount: 0,
        failedCount: 0,
        skippedCount: 0,
      };
    }

    const user = getAuth().currentUser;
    const token = await user?.getIdToken();

    if (!token) {
      throw new Error('לא נמצא משתמש מחובר לצורך שליחת מיילים.');
    }
    await this.tenantSvc.ensureTenantContextReady();
    const tenant = this.tenantSvc.requireTenant();
    const tenantSchema = tenant.schema;
    const tenantId = tenant.id;

    const response = await fetch(
      'https://us-central1-bereshit-ac5d8.cloudfunctions.net/sendFarmDayOffCancellationEmails',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tenantSchema,
          tenantId,
          reason,
          impactedLessons: rows,
        }),
      }
    );

    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(json?.message || json?.error || 'שליחת מיילים נכשלה.');
    }

    return {
      parentSentCount: Number(json?.parentSentCount ?? 0),
      instructorSentCount: Number(json?.instructorSentCount ?? 0),
      failedCount: Number(json?.failedCount ?? 0),
      skippedCount: Number(json?.skippedCount ?? 0),
    };
  }
  async deactivateDayOff(day: FarmDayOff): Promise<void> {
    if (!day.id) return;

    const ok = await this.ui.confirm({
      title: 'ביטול יום מיוחד',
      message: 'לבטל (להפוך ללא פעיל) את היום המיוחד הזה?',
      okText: 'כן, לבטל',
      cancelText: 'ביטול',
      showCancel: true,
    });
    if (!ok) return;

    try {
      this.saving.set(true);
      this.error.set(null);
      this.success.set(null);

      const { error } = await this.supabase
        .from('farm_days_off')
        .update({ is_active: false })
        .eq('id', day.id);

      if (error) {
        console.error('deactivateDayOff error', error);
        await this.ui.alert('ביטול יום מיוחד נכשל.', 'שגיאה');
        this.error.set('ביטול יום מיוחד נכשל.');
        return;
      }

      await this.loadFarmDaysOff();
      await this.ui.alert('יום מיוחד בוטל.', 'הצלחה');
      this.success.set('יום מיוחד בוטל.');
    } finally {
      this.saving.set(false);
    }
  }

  // =============================
  // Farm Settings
  // =============================
  private settingsSchema = '';
  async loadSettings(): Promise<void> {
    const schema = this.tenantSvc.requireTenant().schema;
    const { data, error } = await this.supabase
      .from('farm_settings')
      .select('*')
      .eq('id', this.SETTINGS_SINGLETON_ID)
      .maybeSingle();

    if (schema !== this.tenantSvc.requireTenant().schema) return;
    if (error) {
      console.error('load farm_settings error', error);
      this.error.set('לא ניתן לטעון את הגדרות החווה.');
      return;
    }

    this.settingsSchema = schema;
    if (data) {
      const s: FarmSettings = {
        ...data,
        auto_matching_enabled:
          data.auto_matching_enabled ?? false,

        auto_matching_frequency:
          data.auto_matching_frequency ?? 'daily',

        auto_matching_time:
          this.t5(data.auto_matching_time) ?? '08:00',

        auto_matching_second_time:
          this.t5(data.auto_matching_second_time) ?? '16:00',

        auto_matching_weekday:
          data.auto_matching_weekday ?? 1,

        auto_offers_enabled:
          data.auto_offers_enabled ?? false,

        auto_offer_email_enabled:
          data.auto_offer_email_enabled ?? false,

        availability_days_ahead: data.availability_days_ahead ?? 30,

        default_lessons_per_series:
          data.default_lessons_per_series ?? 12,

        parent_booking_days_ahead: data.parent_booking_days_ahead ?? null,

        operating_hours_start: this.t5(data.operating_hours_start) ?? '08:00',
        operating_hours_end: this.t5(data.operating_hours_end) ?? '20:00',
        leave_buffer_minutes: data.leave_buffer_minutes ?? 0,

        office_hours_start: this.t5(data.office_hours_start) ?? '08:30',
        office_hours_end: this.t5(data.office_hours_end) ?? '16:00',

        min_time_between_cancellations: data.min_time_between_cancellations
          ? String(data.min_time_between_cancellations).slice(0, 5)
          : '00:00',

        quiet_hours_start: data.quiet_hours_start ? String(data.quiet_hours_start).slice(0, 5) : null,
        quiet_hours_end: data.quiet_hours_end ? String(data.quiet_hours_end).slice(0, 5) : null,

        working_days: (data.working_days ?? null) as any,
        timezone: data.timezone ?? 'Asia/Jerusalem',

        late_payment_grace_days: data.late_payment_grace_days ?? 0,
        notify_before_farm_closure: data.notify_before_farm_closure ?? false,
        notify_before_farm_closure_hours: data.notify_before_farm_closure_hours ?? 24,
        suggest_makeup_on_cancel: data.suggest_makeup_on_cancel ?? true,
        reminder_require_confirmation: data.reminder_require_confirmation ?? false,
        reminder_allow_cancel_link: data.reminder_allow_cancel_link ?? false,
        parent_cancel_charge_before_deadline:
          data.parent_cancel_charge_before_deadline ?? false,
        parent_cancel_charge_after_deadline:
          data.parent_cancel_charge_after_deadline ?? true,
        parent_cancel_charge_timing:
          data.parent_cancel_charge_timing ?? 'at_cancel',
        farm_cancel_charge_target:
          data.farm_cancel_charge_target ?? 'makeup_lesson',
        parent_makeup_is_billable:
          data.parent_makeup_is_billable ?? false,
        farm_max_makeups_in_period:
          data.farm_max_makeups_in_period ?? data.max_makeups_in_period ?? 1,
        farm_makeups_period_days:
          data.farm_makeups_period_days ?? data.makeups_period_days ?? 90,
        farm_cancel_is_billable:
          data.farm_cancel_is_billable ??
          data.farm_cancel_charge_target === 'cancelled_lesson',
        farm_makeup_is_billable:
          data.farm_makeup_is_billable ??
          data.farm_cancel_charge_target !== 'cancelled_lesson',
      };

      this.settings.set(s);
      return;
    }

    this.settings.set({
      auto_matching_enabled: false,
      auto_matching_frequency: 'daily',
      auto_matching_time: '08:00',
      auto_matching_second_time: '16:00',
      auto_matching_weekday: 1,
      auto_offers_enabled: false,
      auto_offer_email_enabled: false,
      operating_hours_start: '08:00',
      operating_hours_end: '20:00',
      leave_buffer_minutes: 0,
      office_hours_start: '08:30',
      office_hours_end: '16:00',

      default_lessons_per_series: 12,
      lesson_duration_minutes: 60,
      default_lesson_price: 150,

      makeup_allowed_days_back: 30,
      makeup_allowed_days_ahead: 30,
      max_makeups_in_period: 8,
      makeups_period_days: 30,
      displayed_makeup_lessons_count: 3,
      min_time_between_cancellations: '12:00',

      cancel_before_hours: 24,
      late_cancel_policy: 'CHARGE_FULL',

      attendance_default: 'REQUIRE_MARKING',

      monthly_billing_day: 10,

      working_days: [1, 2, 3, 4, 5],
      timezone: 'Asia/Jerusalem',

      send_lesson_reminder: true,
      reminder_hours_before: 24,
      reminder_channel: 'APP',
      quiet_hours_start: '22:00',
      quiet_hours_end: '07:00',

      enable_discounts: false,
      late_payment_fee: null,
      interest_percent_monthly: null,

      late_payment_grace_days: 7,

      notify_before_farm_closure: true,
      notify_before_farm_closure_hours: 24,

      suggest_makeup_on_cancel: true,
      reminder_require_confirmation: false,
      reminder_allow_cancel_link: true,

      parent_cancel_charge_before_deadline: false,
      parent_cancel_charge_after_deadline: true,
      parent_cancel_charge_timing: 'at_cancel',
      parent_makeup_is_billable: false,

      farm_max_makeups_in_period: 1,
      farm_makeups_period_days: 90,
      farm_cancel_is_billable: false,
      farm_makeup_is_billable: true,
      farm_cancel_charge_target: 'makeup_lesson',

      max_group_size: 6,
      max_lessons_per_week_per_child: 2,
      allow_online_booking: true,

    });
  }
  onAutoMatchingToggle(s: FarmSettings): void {
    if (!s.auto_matching_enabled) {
      s.auto_offers_enabled = false;
      s.auto_offer_email_enabled = false;
    }

    this.validateSettingsFields(s);
  }

  onAutoOffersToggle(s: FarmSettings): void {
    if (!s.auto_offers_enabled) {
      s.auto_offer_email_enabled = false;
    }
  }
  validateSettingsFields(s: FarmSettings): void {
    const errors: SettingsErrors = {};
    if (
      !this.autoMatchingHourOptions.includes(s.auto_matching_time)
    ) {
      errors.auto_matching_time =
        'יש לבחור שעת הרצה עגולה';
    }

    if (
      !this.autoMatchingHourOptions.includes(s.auto_matching_second_time)
    ) {
      errors.auto_matching_second_time =
        'יש לבחור שעת הרצה נוספת עגולה';
    }
    if (!s.auto_matching_time) {
      errors.auto_matching_time =
        'חובה לבחור שעת הרצה';
    }

    if (s.auto_matching_frequency === 'twice_daily') {
      if (!s.auto_matching_second_time) {
        errors.auto_matching_second_time =
          'חובה לבחור שעת הרצה נוספת';
      } else if (
        s.auto_matching_second_time <= s.auto_matching_time
      ) {
        errors.auto_matching_second_time =
          'שעת ההרצה השנייה חייבת להיות מאוחרת מהראשונה';
      }
    }

    if (
      s.auto_matching_frequency === 'weekly' &&
      (
        !Number.isInteger(s.auto_matching_weekday) ||
        s.auto_matching_weekday < 1 ||
        s.auto_matching_weekday > 7
      )
    ) {
      errors.auto_matching_weekday =
        'חובה לבחור יום להרצה';
    }
    if (
      s.default_lesson_price != null &&
      (s.default_lesson_price < 0 || s.default_lesson_price > 1000)
    ) {
      errors.default_lesson_price = 'מחיר שיעור חייב להיות בין 0 ל־999 ₪';
    }

    if (s.min_time_between_cancellations) {
      const [h, m] = s.min_time_between_cancellations.split(':').map(Number);
      if (
        isNaN(h) || isNaN(m) ||
        h < 0 || h > 24 ||
        m < 0 || m > 59
      ) {
        errors.min_time_between_cancellations =
          'הפרש בין ביטולים חייב להיות בפורמט שעות:דקות ועד 24:00';
      }
    }
    if (
      s.notify_before_farm_closure_hours != null &&
      (s.notify_before_farm_closure_hours < 0 || s.notify_before_farm_closure_hours > 720)
    ) {
      errors.notify_before_farm_closure_hours =
        'התראה לפני חופש חווה – בין 0 ל־720 שעות';
    }
    if (
      s.reminder_hours_before != null &&
      (s.reminder_hours_before < 0 || s.reminder_hours_before > 168)
    ) {
      errors.reminder_hours_before =
        'תזכורת לשיעור – בין 0 ל־168 שעות לפני';
    }

    if (
      s.max_lessons_per_week_per_child != null &&
      (s.max_lessons_per_week_per_child < 1 || s.max_lessons_per_week_per_child > 14)
    ) {
      errors.max_lessons_per_week_per_child =
        'מקסימום שיעורים בשבוע חייב להיות בין 1 ל־14';
    }
    if (
      s.makeup_allowed_days_ahead != null &&
      (s.makeup_allowed_days_ahead < 0 || s.makeup_allowed_days_ahead > 365)
    ) {
      errors.makeup_allowed_days_ahead =
        'קביעת השלמה קדימה – עד 365 ימים';
    }
    if (
      s.makeup_allowed_days_back != null &&
      (s.makeup_allowed_days_back < 0 || s.makeup_allowed_days_back > 365)
    ) {
      errors.makeup_allowed_days_back =
        'השלמה אחורה – עד 365 ימים';
    }
    if (
      s.max_makeups_in_period != null &&
      (s.max_makeups_in_period < 0 || s.max_makeups_in_period > 50)
    ) {
      errors.max_makeups_in_period =
        'מספר השלמות בתקופה חייב להיות בין 0 ל־50';
    }
    if (
      s.makeups_period_days != null &&
      (s.makeups_period_days < 1 || s.makeups_period_days > 365)
    ) {
      errors.makeups_period_days =
        'תקופת השלמות חייבת להיות בין יום ל־365 ימים';
    }

    if (
      s.farm_max_makeups_in_period != null &&
      (s.farm_max_makeups_in_period < 0 || s.farm_max_makeups_in_period > 50)
    ) {
      errors.farm_max_makeups_in_period =
        'מספר השלמות בגין ביטול חווה חייב להיות בין 0 ל־50';
    }

    if (
      s.farm_makeups_period_days != null &&
      (s.farm_makeups_period_days < 1 || s.farm_makeups_period_days > 365)
    ) {
      errors.farm_makeups_period_days =
        'תקופת ההשלמות של החווה חייבת להיות בין יום ל־365 ימים';
    }

    if (
      s.lesson_duration_minutes != null &&
      s.lesson_duration_minutes % 15 !== 0
    ) {
      errors.lesson_duration_minutes =
        'אורך שיעור חייב להיות בקפיצות של 15 דקות בלבד';
    }


    if (
      s.availability_days_ahead != null &&
      (s.availability_days_ahead < 1 || s.availability_days_ahead > 365)
    ) {
      errors.availability_days_ahead = 'טווח חישוב זמינות חייב להיות בין 1 ל־365 ימים';
    }

    if (
      s.default_lessons_per_series != null &&
      (s.default_lessons_per_series < 1 || s.default_lessons_per_series > 100)
    ) {
      errors.default_lessons_per_series = 'מספר שיעורים בסדרה חייב להיות בין 1 ל־100';
    }

    if (
      s.cancel_before_hours != null &&
      (s.cancel_before_hours < 0 || s.cancel_before_hours > 168)
    ) {
      errors.cancel_before_hours = 'ביטול מראש חייב להיות בין 0 ל־168 שעות';
    }

    if (
      s.parent_booking_days_ahead != null &&
      (s.parent_booking_days_ahead < 0 || s.parent_booking_days_ahead > 365)
    ) {
      errors.parent_booking_days_ahead = 'קביעת שיעור קדימה – עד שנה בלבד';
    }

    if (
      s.max_group_size != null &&
      (s.max_group_size < 1 || s.max_group_size > 10)
    ) {
      errors.max_group_size = 'גודל קבוצה חייב להיות בין 1 ל־10';
    }

    this.settingsErrors.set(errors);
  }


  async saveSettings(): Promise<void> {
    if (this.saving() || this.loading()) return;

    this.clearFlash();
    // ⛔ חסימה אם יש שגיאה בשעות פעילות לפי יום
    if (this.workingHoursError()) {
      const msg = 'לא ניתן לשמור: יש שגיאה בשעות פעילות לפי יום.';
      await this.ui.alert(msg, 'שגיאה');
      this.error.set(msg);
      return;
    }

    this.settingsErrors.set({});
    const current = this.settings();
    if (!current) return;
    if (this.settingsSchema !== this.tenantSvc.requireTenant().schema) {
      this.error.set('החווה הפעילה השתנתה. יש לטעון מחדש את ההגדרות.');
      return;
    }
    this.validateSettingsFields(current);

    if (Object.keys(this.settingsErrors()).length > 0) {
      this.success.set(null);
      const messages = Object.values(this.settingsErrors());
      await this.ui.alert(
        'לא ניתן לשמור:\n\n• ' + messages.join('\n• '),
        'שגיאה'
      );

      return;
    }



    if (!this.validateOfficeHours()) {
      await this.ui.alert('יש שגיאה בשעות פעילות המשרד.', 'שגיאה');
      this.error.set('לא ניתן לשמור: יש שגיאה בשעות פעילות המשרד.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);

    const payload: any = {
      ...current,
      updated_at: new Date().toISOString(),
      id: current.id ?? this.SETTINGS_SINGLETON_ID,
    };

    // A missing column stays absent on older schemas. NULL is an explicit legacy choice.
    for (const key of ['parent_cancel_makeup_allowed', 'farm_cancel_makeup_allowed'] as const) {
      if (current[key] === undefined) delete payload[key];
    }
    payload.operating_hours_start = this.timeToDb(payload.operating_hours_start);
    payload.operating_hours_end = this.timeToDb(payload.operating_hours_end);
    payload.office_hours_start = this.timeToDb(payload.office_hours_start);
    payload.office_hours_end = this.timeToDb(payload.office_hours_end);
    payload.min_time_between_cancellations = this.timeToDb(payload.min_time_between_cancellations);
    payload.quiet_hours_start = this.timeToDb(payload.quiet_hours_start);
    payload.quiet_hours_end = this.timeToDb(payload.quiet_hours_end);
    payload.auto_matching_time =
      this.timeToDb(payload.auto_matching_time);

    payload.auto_matching_second_time =
      this.timeToDb(
        payload.auto_matching_second_time || '16:00'
      );

    const { data, error } = await this.supabase
      .from('farm_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (this.settingsSchema !== this.tenantSvc.requireTenant().schema || current !== this.settings()) {
      this.saving.set(false);
      return;
    }
    if (error) {
      console.error('save farm_settings error', error);
      await this.ui.alert('שמירת ההגדרות נכשלה. נסה/י שוב.', 'שגיאה');
      this.error.set('שמירת ההגדרות נכשלה. נסה/י שוב.');
      this.saving.set(false);
      return;
    }

    const s: FarmSettings = {
      ...data,
      auto_matching_time: this.t5(data.auto_matching_time) ?? '08:00',
      auto_matching_second_time: this.t5(data.auto_matching_second_time) ?? '16:00',
      operating_hours_start: this.t5(data.operating_hours_start),
      operating_hours_end: this.t5(data.operating_hours_end),
      office_hours_start: this.t5(data.office_hours_start),
      office_hours_end: this.t5(data.office_hours_end),
      min_time_between_cancellations: data.min_time_between_cancellations ? String(data.min_time_between_cancellations).slice(0, 5) : null,
      quiet_hours_start: data.quiet_hours_start ? String(data.quiet_hours_start).slice(0, 5) : null,
      quiet_hours_end: data.quiet_hours_end ? String(data.quiet_hours_end).slice(0, 5) : null,
    };

    this.settings.set(s);
    this.markSaved(this.generalTopics);
    this.flashSuccess('ההגדרות נשמרו בהצלחה.');
    this.saving.set(false);
  }

  private validateOfficeHours(): boolean {
    const s = this.settings();
    if (!s) return true;

    const start = s.office_hours_start;
    const end = s.office_hours_end;

    if (!start || !end) return true;
    return end > start;
  }

  // =============================
  // Funding Sources
  // =============================
  private async loadFundingSources(): Promise<void> {
    const { data, error } = await this.supabase
      .from('funding_sources')
      .select('*')
      .order('is_system', { ascending: false })
      .order('name', { ascending: true });

    if (error) {
      console.error('load funding_sources error', error);
      this.error.set('לא ניתן לטעון את גורמי המימון.');
      return;
    }

    this.fundingSources.set((data || []) as FundingSource[]);
  }

  toggleNewFundingForm(): void {
    this.showNewFundingForm.set(!this.showNewFundingForm());
  }

  startEditFunding(fs: FundingSource): void {
    if (fs.is_system) return;
    this.editingFundingId.set(fs.id);
  }

  cancelEditFunding(): void {
    this.editingFundingId.set(null);
    this.loadFundingSources();
  }

  async addFundingSource(): Promise<void> {
    const name = this.newFundingSourceName().trim();
    if (!name) return;

    const { data, error } = await this.supabase
      .from('funding_sources')
      .insert({ name })
      .select()
      .single();

    if (error) {
      console.error('add funding_source error', error);
      this.error.set('לא ניתן להוסיף גורם מימון חדש.');
      return;
    }

    this.fundingSources.set([...this.fundingSources(), data as FundingSource]);
    this.newFundingSourceName.set('');
    this.showNewFundingForm.set(false);
  }

  async updateFundingSource(fs: FundingSource): Promise<void> {
    if (fs.is_system) return;

    const { data, error } = await this.supabase
      .from('funding_sources')
      .update({ name: fs.name, is_active: fs.is_active })
      .eq('id', fs.id)
      .select()
      .single();

    if (error) {
      console.error('update funding_source error', error);
      this.error.set('עדכון גורם מימון נכשל.');
      return;
    }

    this.fundingSources.set(this.fundingSources().map(f => (f.id === fs.id ? (data as FundingSource) : f)));
    this.editingFundingId.set(null);
  }

  async deleteFundingSource(fs: FundingSource): Promise<void> {
    if (fs.is_system) {
      await this.ui.alert('אי אפשר למחוק גורם מימון מערכת.', 'שגיאה');
      return;
    }

    const confirmed = await this.ui.confirm({
      title: 'מחיקת גורם מימון',
      message: `למחוק את גורם המימון "${fs.name}"?`,
      okText: 'כן, למחוק',
      cancelText: 'ביטול',
      showCancel: true,
    });
    if (!confirmed) return;

    const { error } = await this.supabase.from('funding_sources').delete().eq('id', fs.id);

    if (error) {
      console.error('delete funding_source error', error);
      this.error.set('מחיקת גורם המימון נכשלה.');
      await this.ui.alert('מחיקת גורם המימון נכשלה.', 'שגיאה');
      return;
    }

    this.fundingSources.set(this.fundingSources().filter(f => f.id !== fs.id));
    await this.ui.alert('גורם המימון נמחק.', 'הצלחה');
  }


  // =============================
  // Payment Plans
  // =============================
  private async loadPaymentPlans(): Promise<void> {
    const { data, error } = await this.supabase
      .from('payment_plans')
      .select(`
        *,
        payment_plan_prices (
          id,
          valid_from,
          lesson_price,
          subsidy_amount,
          customer_amount
        )
      `)
      .order('name', { ascending: true });

    if (error) {
      console.error('load payment_plans error', error);
      this.error.set('לא ניתן לטעון מסלולי תשלום.');
      return;
    }

    const plans: PaymentPlan[] = (data || []).map((p: any) => ({
      ...p,
      required_docs: p.required_docs || [],
      require_docs_at_booking: p.require_docs_at_booking ?? false,
      versions: (p.payment_plan_prices || []) as PaymentPlanPriceVersion[],
    }));

    this.paymentPlans.set(plans);
  }

  toggleNewPlanForm(): void {
    this.showNewPlanForm.set(!this.showNewPlanForm());
  }

  startEditPlan(plan: PaymentPlan): void {
    if (!plan.id) return;
    this.editingPlanId.set(plan.id);
  }
  cancelEditPlan(): void {
    this.editingPlanId.set(null);
    this.loadPaymentPlans();

    setTimeout(() => this.clearFocus());
  }


  onDocsTextChange(plan: PaymentPlan, value: string): void {
    plan.required_docs = value.split('\n').map(v => v.trim()).filter(Boolean);
  }

  onNewPlanDocsChange(value: string): void {
    this.newPlan.required_docs = value.split('\n').map(v => v.trim()).filter(Boolean);
  }
  // =============================
  // Riding Types
  // =============================

  private async loadRidingTypes(): Promise<void> {

    const { data, error } = await dbTenant()
      .from('riding_types')
      .select('*')
      .order('name');
    const filtered = (data ?? []).filter(
      (rt: { name: string; }) => rt.name !== 'הפסקה'
    );

    this.ridingTypes.set(filtered);

    if (error) {
      console.error('loadRidingTypes error', error);
      this.error.set('לא ניתן לטעון סוגי רכיבה');
      return;
    }


  }
  async addRidingType(): Promise<void> {
    if (!this.newRidingTypeName()?.trim()) return;
    if (this.newRidingTypeCodeError()) return;

    if (this.newRidingTypeMin() != null && this.newRidingTypeMin()! < 0) return;
    if (this.newRidingTypeMax() != null && this.newRidingTypeMax()! < 1) return;
    if (this.newRidingTypeDesc().length > 100) {
      return;
    }

    if (this.newRidingTypeCodeError() || !this.newRidingTypeName()?.trim()) {
      return;
    }

    if (this.newRidingTypeCodeError()) {
      await this.ui.alert(this.newRidingTypeCodeError()!, 'שגיאה');
      return;
    }

    const name = this.newRidingTypeName().trim();
    const code = this.newRidingTypeCode().trim();
    const min = this.newRidingTypeMin();
    const max = this.newRidingTypeMax();
    this.validateParticipants();

    if (this.participantsMinError() || this.participantsMaxError()) {
      await this.ui.alert('חובה למלא מינימום ומקסימום משתתפים תקינים לפני שמירת סוג רכיבה.', 'שגיאה');
      return;
    }
    const price = this.newRidingTypeSpecialPrice();
    const duration = this.newRidingTypeSpecialDuration();

    // ===== שם חובה =====
    if (!name) {
      await this.ui.alert('חובה למלא שם סוג רכיבה.', 'שגיאה');
      return;
    }

    // ===== קוד חובה =====
    if (!code) {
      await this.ui.alert('חובה למלא קוד.', 'שגיאה');
      return;
    }

    // ===== קוד באנגלית ללא רווחים =====
    if (!/^[A-Za-z0-9_]+$/.test(code)) {
      await this.ui.alert('הקוד חייב להיות באנגלית ללא רווחים.', 'שגיאה');
      return;
    }

    // ===== בדיקת ייחודיות =====
    const { data: existing } = await dbTenant()
      .from('riding_types')
      .select('id')
      .eq('code', code)
      .maybeSingle();

    if (existing) {
      await this.ui.alert('הקוד כבר קיים במערכת.', 'שגיאה');
      return;
    }


    // ===== מחיר מיוחד =====
    if (price !== null) {
      if (!Number.isFinite(price) || price < 0 || price > 10000) {
        await this.ui.alert(
          'מחיר מיוחד חייב להיות בין 0 ל־10,000 ₪.',
          'שגיאה'
        );
        return;
      }
    }

    if (duration !== null) {
      if (!Number.isFinite(duration) || duration <= 0 || duration > 600) {
        await this.ui.alert(
          'משך מיוחד חייב להיות בין 1 ל־600 דקות.',
          'שגיאה'
        );
        return;
      }
    }

    const { error } = await dbTenant()
      .from('riding_types')
      .insert({
        name,
        code,
        description: this.newRidingTypeDesc(),
        min_participants: min,
        max_participants: max,
        spacial_price: price,
        spacial_duration: duration,
        is_active: this.newRidingTypeIsActive(),
      });
    if (error) {
      await this.ui.alert(error.message, 'שגיאה');
      return;
    }

    this.flashSuccess('סוג רכיבה נשמר בהצלחה.');
    await this.ui.alert('סוג רכיבה נשמר בהצלחה.', 'הצלחה');


    // איפוס
    this.newRidingTypeName.set('');
    this.newRidingTypeCode.set('');
    this.newRidingTypeDesc.set('');
    this.newRidingTypeMin.set(null);
    this.newRidingTypeMax.set(null);
    this.newRidingTypeSpecialPrice.set(null);
    this.newRidingTypeSpecialDuration.set(null);

    await this.loadRidingTypes();
  }

  private generateCode(name: string): string {
    return name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '')
      + '_' + Date.now().toString().slice(-4);
  }

  startEditRidingType(rt: RidingType): void {
    this.editingRidingTypeId.set(rt.id);
  }

  cancelEditRidingType(): void {
    this.editingRidingTypeId.set(null);
    this.loadRidingTypes();
  }

  async updateRidingType(rt: RidingType): Promise<void> {
    const { error } = await this.supabase
      .from('riding_types')
      .update({
        name: rt.name,
        is_active: rt.is_active,
      })
      .eq('id', rt.id);

    if (error) {
      console.error('updateRidingType error', error);
      await this.ui.alert('עדכון סוג רכיבה נכשל.', 'שגיאה');
      return;
    }

    this.editingRidingTypeId.set(null);
    await this.loadRidingTypes();
  }

  async deleteRidingType(rt: RidingType): Promise<void> {
    const ok = await this.ui.confirm({
      title: 'מחיקת סוג רכיבה',
      message: `למחוק את "${rt.name}"?`,
      okText: 'מחיקה',
      cancelText: 'ביטול',
      showCancel: true,
    });

    if (!ok) return;

    const { error } = await this.supabase
      .from('riding_types')
      .delete()
      .eq('id', rt.id);

    if (error) {
      console.error('deleteRidingType error', error);
      await this.ui.alert('מחיקת סוג רכיבה נכשלה.', 'שגיאה');
      return;
    }

    await this.loadRidingTypes();
  }
  validateRidingTypeCode(value: string): void {
    const code = value.trim();

    if (!code) {
      this.newRidingTypeCodeError.set('חובה למלא קוד');
      return;
    }

    if (!/^[A-Za-z0-9_]+$/.test(code)) {
      this.newRidingTypeCodeError.set('רק אנגלית, מספרים וקו תחתון ללא רווחים');
      return;
    }

    this.newRidingTypeCodeError.set(null);
  }

  private normalizePlanForSave(plan: PaymentPlan): any {
    return {
      name: plan.name,
      lesson_price: plan.lesson_price ?? 0,
      subsidy_amount: plan.subsidy_amount ?? 0,
      funding_source_id: plan.funding_source_id,
      required_docs: plan.required_docs || [],
      require_docs_at_booking: plan.require_docs_at_booking ?? false,
      is_active: plan.is_active ?? true,
    };
  }

  async addPaymentPlan(): Promise<void> {
    const p = this.newPlan;
    if (!p.name || p.lesson_price == null) {
      await this.ui.alert('חובה למלא שם מסלול ומחיר לשיעור.', 'חסר שדה');
      return;
    }

    const payload = this.normalizePlanForSave(p);

    const { error } = await this.supabase.from('payment_plans').insert(payload);

    if (error) {
      console.error('add payment_plan error', error);
      this.error.set('לא ניתן להוסיף מסלול תשלום.');
      await this.ui.alert('לא ניתן להוסיף מסלול תשלום.', 'שגיאה');
      return;
    }

    await this.loadPaymentPlans();
    this.newPlan = {
      name: '',
      lesson_price: null,
      subsidy_amount: 0,
      funding_source_id: null,
      required_docs: [],
      require_docs_at_booking: false,
      is_active: true,
    };
    this.showNewPlanForm.set(false);

    await this.ui.alert('מסלול התשלום נוסף.', 'הצלחה');
  }

  async updatePaymentPlan(plan: PaymentPlan): Promise<void> {
    if (!plan.id) return;

    const payload = this.normalizePlanForSave(plan);

    const { error } = await this.supabase
      .from('payment_plans')
      .update(payload)
      .eq('id', plan.id);

    if (error) {
      console.error('update payment_plan error', error);
      this.error.set('עדכון מסלול תשלום נכשל.');
      await this.ui.alert('עדכון מסלול תשלום נכשל.', 'שגיאה');
      return;
    }

    this.editingPlanId.set(null);
    await this.loadPaymentPlans();
    await this.ui.alert('מסלול התשלום עודכן.', 'הצלחה');
  }

  async deletePaymentPlan(plan: PaymentPlan): Promise<void> {
    if (!plan.id) return;

    const confirmed = await this.ui.confirm({
      title: 'מחיקת מסלול תשלום',
      message: `למחוק את מסלול התשלום "${plan.name}"?`,
      okText: 'כן, למחוק',
      cancelText: 'ביטול',
      showCancel: true,
    });
    if (!confirmed) return;

    const { error } = await this.supabase.from('payment_plans').delete().eq('id', plan.id);

    if (error) {
      console.error('delete payment_plan error', error);
      this.error.set('מחיקת מסלול התשלום נכשלה.');
      await this.ui.alert('מחיקת מסלול התשלום נכשלה.', 'שגיאה');
      return;
    }

    await this.loadPaymentPlans();
    await this.ui.alert('מסלול התשלום נמחק.', 'הצלחה');
  }

  getCustomerAmount(plan: PaymentPlan): number {
    const lp = plan.lesson_price ?? 0;
    const sub = plan.subsidy_amount ?? 0;
    return Math.max(0, lp - sub);
  }

  getFundingName(id: UUID | null): string {
    if (!id) return 'ללא גורם מימון';
    const fs = this.fundingSources().find(f => f.id === id);
    return fs ? fs.name : 'ללא גורם מימון';
  }

  getDocsText(plan: PaymentPlan): string {
    return (plan.required_docs || []).join('\n');
  }

  async savePlanPriceVersion(plan: PaymentPlan): Promise<void> {
    if (!plan.id) return;

    const date = plan.newVersionDate;
    const price = plan.newVersionPrice;
    const subsidy = plan.newVersionSubsidy ?? 0;

    if (!date) {
      await this.ui.alert('חובה לבחור תאריך תחולה לשינוי המחיר.', 'חסר שדה');
      return;
    }
    if (price == null) {
      await this.ui.alert('חובה למלא מחיר חדש לשיעור.', 'חסר שדה');
      return;
    }

    try {
      this.saving.set(true);
      this.error.set(null);
      this.success.set(null);

      const { error } = await this.supabase.rpc('create_payment_plan_price_version', {
        p_plan_id: plan.id,
        p_valid_from: date,
        p_lesson_price: price,
        p_subsidy_amount: subsidy,
      });

      if (error) {
        console.error('savePlanPriceVersion error', error);
        this.error.set('שמירת שינוי המחיר נכשלה. נסה/י שוב.');
        await this.ui.alert('שמירת שינוי המחיר נכשלה. נסה/י שוב.', 'שגיאה');
        return;
      }

      this.success.set('שינוי המחיר נשמר ונוספה היסטוריה חדשה.');
      await this.ui.alert('שינוי המחיר נשמר ונוספה היסטוריה חדשה.', 'הצלחה');

      await this.loadPaymentPlans();
      this.editingPlanId.set(null);
    } finally {
      this.saving.set(false);
    }
  }

  // =============================
  // Unlimited toggles
  // =============================
  isUnlimitedLessonsPerWeek(): boolean {
    const s = this.settings();
    return !s || s.max_lessons_per_week_per_child == null;
  }

  setUnlimitedLessonsPerWeek(checked: boolean): void {
    const s = this.settings();
    if (!s) return;

    this.settings.set({
      ...s,
      max_lessons_per_week_per_child: checked ? null : (s.max_lessons_per_week_per_child ?? 2),
    });
  }

  isUnlimitedDefaultLessonsPerSeries(): boolean {
    const s = this.settings();
    return !s || s.default_lessons_per_series == null;
  }

  setUnlimitedDefaultLessonsPerSeries(checked: boolean): void {
    const s = this.settings();
    if (!s) return;

    this.settings.set({
      ...s,
      default_lessons_per_series: checked ? null : (s.default_lessons_per_series ?? 12),
      leave_buffer_minutes: 0,

    });
  }

  // =============================
  // Structured Notes (list_notes)
  // =============================
  async loadListNotes(): Promise<void> {
    try {
      const { data, error } = await this.supabase
        .from('list_notes')
        .select('id, note')
        .order('id', { ascending: true });

      if (error) {
        console.error('loadListNotes error', error);
        this.error.set('לא ניתן לטעון הערות מובנות.');
        return;
      }

      this.listNotes.set((data ?? []) as ListNote[]);
    } catch (e) {
      console.error('loadListNotes exception', e);
      this.error.set('לא ניתן לטעון הערות מובנות.');
    }
  }

  toggleNewListNoteForm(): void {
    const next = !this.showNewListNoteForm();
    this.showNewListNoteForm.set(next);
    if (!next) this.newListNoteText.set('');
  }

  startEditListNote(n: ListNote): void {
    this.editingListNoteId.set(n.id);
  }

  cancelEditListNote(): void {
    this.editingListNoteId.set(null);
    this.loadListNotes();
  }

  async addListNote(): Promise<void> {
    const note = this.newListNoteText().trim();
    if (!note) {
      await this.ui.alert('חובה לכתוב הודעה.', 'חסר שדה');
      return;
    }
    if (note.length > 250) {
      await this.ui.alert('אורך ההודעה מוגבל ל־250 תווים.', 'שגיאה');
      return;
    }

    try {
      const { data, error } = await this.supabase
        .from('list_notes')
        .insert({ note })
        .select('id, note')
        .single();

      if (error) {
        console.error('addListNote error', error);
        await this.ui.alert('הוספת הודעה נכשלה.', 'שגיאה');
        return;
      }

      this.listNotes.set([...this.listNotes(), data as ListNote]);
      this.newListNoteText.set('');
      this.showNewListNoteForm.set(false);
    } catch (e) {
      console.error('addListNote exception', e);
      await this.ui.alert('הוספת הודעה נכשלה.', 'שגיאה');
    }
  }

  async updateListNote(n: ListNote): Promise<void> {
    const note = (n.note ?? '').trim();
    if (!note) {
      await this.ui.alert('הודעה לא יכולה להיות ריקה.', 'שגיאה');
      return;
    }
    if (note.length > 250) {
      await this.ui.alert('אורך ההודעה מוגבל ל־250 תווים.', 'שגיאה');
      return;
    }

    try {
      const { data, error } = await this.supabase
        .from('list_notes')
        .update({ note })
        .eq('id', n.id)
        .select('id, note')
        .single();

      if (error) {
        console.error('updateListNote error', error);
        await this.ui.alert('עדכון הודעה נכשל.', 'שגיאה');
        return;
      }

      this.listNotes.set(this.listNotes().map(x => (x.id === n.id ? (data as ListNote) : x)));
      this.editingListNoteId.set(null);
      await this.ui.alert('ההודעה עודכנה.', 'הצלחה');
    } catch (e) {
      console.error('updateListNote exception', e);
      await this.ui.alert('עדכון הודעה נכשל.', 'שגיאה');
    }
  }

  async deleteListNote(n: ListNote): Promise<void> {
    const ok = await this.ui.confirm({
      title: 'מחיקת הודעה מובנית',
      message: `למחוק את ההודעה הזו?\n\n"${n.note}"`,
      okText: 'כן, למחוק',
      cancelText: 'ביטול',
      showCancel: true,
    });
    if (!ok) return;

    try {
      const { error } = await this.supabase
        .from('list_notes')
        .delete()
        .eq('id', n.id);

      if (error) {
        console.error('deleteListNote error', error);
        await this.ui.alert('מחיקת הודעה נכשלה.', 'שגיאה');
        return;
      }

      this.listNotes.set(this.listNotes().filter(x => x.id !== n.id));

      // אם מחקת את ההודעה שאת עורכת כרגע — תצאי ממצב עריכה
      if (this.editingListNoteId() === n.id) {
        this.editingListNoteId.set(null);
      }

      await this.ui.alert('ההודעה נמחקה.', 'הצלחה');
    } catch (e) {
      console.error('deleteListNote exception', e);
      await this.ui.alert('מחיקת הודעה נכשלה.', 'שגיאה');
    }
  }

  async loadSpecialCharges(): Promise<void> {
    const { data, error } = await this.supabase
      .from('special_charges')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('loadSpecialCharges error', error);
      this.flashError('טעינת החיובים המיוחדים נכשלה.');
      return;
    }

    this.specialCharges.set((data || []) as SpecialCharge[]);
  }
  toggleNewSpecialChargeForm(): void {
    const next = !this.showNewSpecialChargeForm();
    this.showNewSpecialChargeForm.set(next);

    if (next) {
      this.newSpecialCharge.set({
        item: '',
        amount: null,
        notes: null,
        charge_on_registration: true,
        funding_source_ids: this.fundingSources()
          .filter(fs => fs.is_active)
          .map(fs => fs.id), charge_on_specific_date: false,
        charge_date: null,
        first_charge_date: null,
        charge_times_per_year: null,
        is_required: true,
        warning_note: null,
        is_active: true,
        sort_order: this.specialCharges().length + 1,
      });
    }
  }
  onSpecialChargeDateToggle(c: SpecialCharge): void {
    if (!c.charge_on_specific_date) {
      c.charge_date = null;
    }
  }
  validateSpecialCharge(c: SpecialCharge): string | null {
    if (!c.item?.trim()) return 'חובה להזין שם פריט.';
    if (c.amount == null || c.amount < 0) return 'חובה להזין סכום תקין.';
    const mode = this.getSpecialChargeMode(c);

    if (mode === 'specific_date' && !c.charge_date) {
      return 'בתשלום בתאריך ספציפי חובה לבחור תאריך.';
    }

    if (mode === 'yearly') {
      const allowed = [1, 2, 3, 4, 6, 12];

      if (!c.charge_times_per_year || !allowed.includes(Number(c.charge_times_per_year))) {
        return 'בתשלום מחזורי חובה לבחור תדירות חיוב תקינה.';
      }
      if (!c.first_charge_date) {
        return 'בתשלום שנתי חובה לבחור תאריך לפעם הראשונה.';
      }
    }
    if (c.charge_on_specific_date && !c.charge_date) {
      return 'כאשר בוחרים תשלום בתאריך ספציפי חובה לבחור תאריך.';
    }
    if (
      c.charge_times_per_year != null &&
      (c.charge_times_per_year < 1 || c.charge_times_per_year > 365)
    ) {
      return 'מספר הפעמים בשנה חייב להיות בין 1 ל־365.';
    }

    if (mode === 'specific_date' && !c.charge_date) {
      return 'בתשלום בתאריך ספציפי חובה לבחור תאריך.';
    }

    if (mode === 'yearly') {
      if (!c.charge_times_per_year || c.charge_times_per_year < 1 || c.charge_times_per_year > 365) {
        return 'בתשלום שנתי חובה להזין כמה פעמים בשנה, בין 1 ל־365.';
      }
      if (!c.first_charge_date) {
        return 'בתשלום שנתי חובה לבחור תאריך לפעם הראשונה.';
      }
    }
    return null;
  }
  async createSpecialCharge(): Promise<void> {
    if (!this.validateNewSpecialCharge()) {
      await this.ui.alert('יש למלא את כל שדות החובה בחיוב המיוחד.', 'שדות חסרים');
      return;
    }
    const c = this.newSpecialCharge();
    const err = this.validateSpecialCharge(c);
    const mode = this.getSpecialChargeMode(c);
    if (err) {
      await this.ui.alert(err, 'שגיאה');
      return;
    }

    const { error } = await this.supabase
      .from('special_charges')
      .insert({
        item: c.item.trim(),
        amount: c.amount,
        notes: c.notes?.trim() || null,
        charge_on_registration: mode === 'registration',
        charge_on_specific_date: mode === 'specific_date',
        charge_date: mode === 'specific_date' ? c.charge_date : null,
        first_charge_date: mode === 'yearly' ? c.first_charge_date : null,
        charge_times_per_year: mode === 'yearly' ? Number(c.charge_times_per_year ?? 1) : 1,
        is_required: mode === 'registration' && !!c.is_required,
        funding_source_ids: c.funding_source_ids ?? [],
        warning_note: mode === 'registration' ? (c.warning_note?.trim() || null) : null,
        is_active: !!c.is_active,
        sort_order: c.sort_order ?? 0,
      });

    if (error) {
      console.error('createSpecialCharge error', error);
      await this.ui.alert('שמירת החיוב נכשלה.', 'שגיאה');
      return;
    }

    this.showNewSpecialChargeForm.set(false);
    await this.loadSpecialCharges();
    this.flashSuccess('החיוב נוסף בהצלחה.');
  }
  async updateSpecialCharge(c: SpecialCharge): Promise<void> {
    if (!c.id) return;

    const err = this.validateSpecialCharge(c);
    const mode = this.getSpecialChargeMode(c);
    if (err) {
      await this.ui.alert(err, 'שגיאה');
      return;
    }

    const { error } = await this.supabase
      .from('special_charges')
      .update({
        item: c.item.trim(),
        amount: c.amount,
        notes: c.notes?.trim() || null,

        charge_on_registration: !!c.charge_on_registration,
        charge_on_specific_date: !!c.charge_on_specific_date,
        charge_date: mode === 'specific_date' ? c.charge_date : null,
        first_charge_date: mode === 'yearly' ? c.first_charge_date : null,
        charge_times_per_year: mode === 'yearly' ? Number(c.charge_times_per_year ?? 1) : 1,
        is_required: !!c.charge_on_registration && !!c.is_required,
        warning_note: c.charge_on_registration ? (c.warning_note?.trim() || null) : null,
        funding_source_ids: c.funding_source_ids ?? [],
        is_active: !!c.is_active,
        sort_order: c.sort_order ?? 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', c.id);

    if (error) {
      console.error('updateSpecialCharge error', error);
      await this.ui.alert('עדכון החיוב נכשל.', 'שגיאה');
      return;
    }

    await this.loadSpecialCharges();
    this.flashSuccess('החיוב עודכן בהצלחה.');
    this.editingSpecialChargeId.set(null);
    this.specialChargeBeforeEdit.set(null);
  }
  async deactivateSpecialCharge(c: SpecialCharge): Promise<void> {
    if (!c.id) return;

    const confirmed = await this.ui.confirm({
      title: 'ביטול חיוב מיוחד',
      message: `להפוך את "${c.item}" ללא פעיל?`,
      okText: 'כן',
      cancelText: 'ביטול',
      showCancel: true,
    });

    if (!confirmed) return;

    const { error } = await this.supabase
      .from('special_charges')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', c.id);

    if (error) {
      console.error('deactivateSpecialCharge error', error);
      await this.ui.alert('ביטול החיוב נכשל.', 'שגיאה');
      return;
    }

    await this.loadSpecialCharges();
  }

  patchNewSpecialCharge(patch: Partial<SpecialCharge>): void {
    this.newSpecialCharge.update(current => ({
      ...current,
      ...patch,
    }));
  }

  onRegistrationChargeToggle(c: SpecialCharge, checked: boolean): void {
    c.charge_on_registration = checked;

    if (checked) {
      c.charge_on_specific_date = false;
      c.charge_date = null;
    }
  }
  onSpecificDateChargeToggle(c: SpecialCharge, checked: boolean): void {
    c.charge_on_specific_date = checked;

    if (checked) {
      c.charge_on_registration = false;
    } else {
      c.charge_date = null;
    }
  }

  selectNewChargeOnRegistration(checked: boolean): void {
    const cur = this.newSpecialCharge();

    let updated = { ...cur, charge_on_registration: checked };

    if (checked) {
      updated.charge_on_specific_date = false;
      updated.charge_times_per_year = null;
      updated.charge_date = null;
    } else {
      updated.is_required = false;
      updated.warning_note = null;
    }

    this.newSpecialCharge.set(updated);
  }

  selectNewChargeOnSpecificDate(checked: boolean): void {
    this.patchNewSpecialCharge({
      charge_on_specific_date: checked,
      charge_on_registration: checked ? false : this.newSpecialCharge().charge_on_registration,
      charge_times_per_year: checked ? null : this.newSpecialCharge().charge_times_per_year,
      charge_date: checked ? this.newSpecialCharge().charge_date : null,
    });
  }

  selectNewChargeTimesPerYear(value: any): void {
    const n = value === '' || value == null ? null : Number(value);

    this.patchNewSpecialCharge({
      charge_times_per_year: n,
      charge_on_registration: n != null ? false : this.newSpecialCharge().charge_on_registration,
      charge_on_specific_date: n != null ? false : this.newSpecialCharge().charge_on_specific_date,
      charge_date: n != null ? null : this.newSpecialCharge().charge_date,
    });
  }
  selectExistingChargeOnRegistration(c: SpecialCharge, checked: boolean): void {
    c.charge_on_registration = checked;


    if (checked) {
      c.charge_on_specific_date = false;
      c.charge_date = null;
      c.charge_times_per_year = null;
    } else {
      c.warning_note = null;
      c.is_required = false;

    }
  }
  selectExistingChargeOnSpecificDate(c: SpecialCharge, checked: boolean): void {
    c.charge_on_specific_date = checked;

    if (checked) {
      c.charge_on_registration = false;
      c.charge_times_per_year = null;
    } else {
      c.charge_date = null;
    }
  }
  selectExistingChargeTimesPerYear(c: SpecialCharge, value: any): void {
    const n = value === '' || value == null ? null : Number(value);
    c.charge_times_per_year = n;

    if (n != null) {
      c.charge_on_registration = false;
      c.charge_on_specific_date = false;
      c.charge_date = null;
    }
  }
  enforceChargeRule(mode: 'registration' | 'date' | 'yearly', value: any): void {
    const cur = this.newSpecialCharge();

    let updated = { ...cur };

    if (mode === 'registration') {
      updated.charge_on_registration = value;

      if (value) {
        updated.charge_on_specific_date = false;
        updated.charge_times_per_year = null;
        updated.charge_date = null;
      }
    }

    if (mode === 'date') {
      updated.charge_on_specific_date = value;

      if (value) {
        updated.charge_on_registration = false;
        updated.charge_times_per_year = null;
      } else {
        updated.charge_date = null;
      }
    }

    if (mode === 'yearly') {
      let n = value === '' || value == null ? null : Number(value);

      if (n != null) {
        if (n < 1) n = 1;
        if (n > 365) n = 365;
      }

      updated.charge_times_per_year = n;

      if (n != null) {
        updated.charge_on_registration = false;
        updated.charge_on_specific_date = false;
        updated.charge_date = null;
      }
    }

    this.newSpecialCharge.set(updated);
  }
  enforceExistingChargeRule(
    c: SpecialCharge,
    mode: 'registration' | 'date' | 'yearly',
    value: any
  ): void {
    if (mode === 'registration') {
      c.charge_on_registration = !!value;

      if (value) {
        c.charge_on_specific_date = false;
        c.charge_times_per_year = null;
        c.charge_date = null;
      }
    }

    if (mode === 'date') {
      c.charge_on_specific_date = !!value;

      if (value) {
        c.charge_on_registration = false;
        c.charge_times_per_year = null;
      } else {
        c.charge_date = null;
      }
    }

    if (mode === 'yearly') {
      let n = value === '' || value == null ? null : Number(value);

      if (n != null) {
        if (n < 1) n = 1;
        if (n > 365) n = 365;
      }

      c.charge_times_per_year = n;

      if (n != null) {
        c.charge_on_registration = false;
        c.charge_on_specific_date = false;
        c.charge_date = null;
      }
    }
  }
  onTimesPerYearChange(value: any): void {
    let n = value === '' || value == null ? null : Number(value);

    if (n != null) {
      if (n < 1) n = 1;
      if (n > 365) n = 365;
    }

    this.selectNewChargeTimesPerYear(n);
  }
  onNewTimesPerYearInput(event: Event): void {
    const input = event.target as HTMLInputElement;

    let value = input.value === '' ? null : Number(input.value);

    if (value != null) {
      if (value < 1) value = 1;
      if (value > 365) value = 365;

      input.value = String(value);
    }

    this.selectNewChargeTimesPerYear(value);
  }
  onExistingTimesPerYearInput(c: SpecialCharge, event: Event): void {
    const input = event.target as HTMLInputElement;

    let value = input.value === '' ? null : Number(input.value);

    if (value != null) {
      if (value < 1) value = 1;
      if (value > 365) value = 365;

      input.value = String(value);
    }

    this.selectExistingChargeTimesPerYear(c, value);
  }

  startEditSpecialCharge(c: SpecialCharge): void {
    this.editingSpecialChargeId.set(c.id ?? null);
    this.specialChargeBeforeEdit.set({ ...c });
  }

  cancelEditSpecialCharge(c: SpecialCharge): void {
    const original = this.specialChargeBeforeEdit();

    if (original && c.id === original.id) {
      Object.assign(c, original);
    }

    this.editingSpecialChargeId.set(null);
    this.specialChargeBeforeEdit.set(null);
  }
  getSpecialChargeMode(c: SpecialCharge): SpecialChargeMode {
    if (c.charge_on_registration) return 'registration';
    if (c.charge_on_specific_date) return 'specific_date';
    return 'yearly';
  }

  setNewSpecialChargeMode(mode: SpecialChargeMode): void {
    this.newSpecialCharge.update(c => ({
      ...c,
      charge_on_registration: mode === 'registration',
      charge_on_specific_date: mode === 'specific_date',

      charge_date: mode === 'specific_date' ? c.charge_date : null,
      first_charge_date: mode === 'yearly' ? c.first_charge_date : null,

      charge_times_per_year: mode === 'yearly' ? (c.charge_times_per_year ?? 1) : null,

      is_required: mode === 'registration' ? c.is_required : false,
      warning_note: mode === 'registration' ? c.warning_note : null,
    }));
  }

  setExistingSpecialChargeMode(c: SpecialCharge, mode: SpecialChargeMode): void {
    c.charge_on_registration = mode === 'registration';
    c.charge_on_specific_date = mode === 'specific_date';

    c.charge_date = mode === 'specific_date' ? c.charge_date : null;
    c.first_charge_date = mode === 'yearly' ? c.first_charge_date : null;

    c.charge_times_per_year = mode === 'yearly'
      ? (c.charge_times_per_year ?? 1)
      : null;

    if (mode !== 'registration') {
      c.is_required = false;
      c.warning_note = null;
    }
  }
  formatDateDisplay(date: string | null): string {
    if (!date) return '';
    const [y, m, d] = date.split('-');
    return `${d}/${m}/${y}`;
  }

  onDateInput(value: string) {
    const parts = value.split('/');
    if (parts.length === 3) {
      const [d, m, y] = parts;
      this.patchNewSpecialCharge({
        first_charge_date: `${y}-${m}-${d}`
      });
    }
  }
  toggleFundingSourceForNewSpecialCharge(sourceId: UUID, checked: boolean): void {
    const cur = this.newSpecialCharge();
    const ids = cur.funding_source_ids ?? [];

    this.patchNewSpecialCharge({
      funding_source_ids: checked
        ? Array.from(new Set([...ids, sourceId]))
        : ids.filter(id => id !== sourceId),
    });
  }

  toggleFundingSourceForExistingSpecialCharge(c: SpecialCharge, sourceId: UUID, checked: boolean): void {
    const ids = c.funding_source_ids ?? [];

    c.funding_source_ids = checked
      ? Array.from(new Set([...ids, sourceId]))
      : ids.filter(id => id !== sourceId);
  }

  fundingSourceNames(ids: UUID[] | null | undefined): string {
    if (!ids?.length) return 'כל גורמי המימון';

    const names = this.fundingSources()
      .filter(fs => ids.includes(fs.id))
      .map(fs => fs.name);

    return names.length ? names.join(', ') : 'לא נבחרו גורמי מימון';
  }
  validateNewSpecialCharge(): boolean {
    const c = this.newSpecialCharge();
    const mode = this.getSpecialChargeMode(c);

    const errors: {
      item?: string;
      amount?: string;
      mode?: string;
    } = {};

    if (!c.item?.trim()) {
      errors.item = 'חובה למלא שם פריט';
    }

    if (c.amount == null || Number(c.amount) <= 0) {
      errors.amount = 'חובה למלא סכום';
    }

    if (!mode) {
      errors.mode = 'חובה לבחור סוג חיוב';
    }

    this.newSpecialChargeErrors.set(errors);
    return Object.keys(errors).length === 0;
  }
  cancelNewSpecialCharge(): void {
    this.showNewSpecialChargeForm.set(false);
    this.newSpecialChargeErrors.set({});

    this.newSpecialCharge.set({
      item: '',
      amount: null,
      notes: null,
      charge_on_registration: true,
      charge_on_specific_date: false,
      charge_date: null,
      first_charge_date: null,
      charge_times_per_year: null,
      funding_source_ids: this.fundingSources()
        .filter(fs => fs.is_active)
        .map(fs => fs.id),
      is_required: true,
      warning_note: null,
      is_active: true,
      sort_order: 0,
    });
  }
  private validateRiderServiceTypeForm(): boolean {
    const s = this.newRiderServiceType();
    const errors: {
      name?: string;
      default_price_agorot?: string;
      recurrence?: string;
      category?: string;
    } = {};

    if (!s.name.trim()) {
      errors.name = 'חובה למלא שם שירות';
    }
    if (s.default_price_shekel == null || Number(s.default_price_shekel) < 0) {
      errors.default_price_agorot = 'מחיר חייב להיות 0 ומעלה';
    }
    if (!s.category) {
      errors.category = 'חובה לבחור קטגוריה';
    }
    this.riderServiceTypeErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  private servicePriceToAgorot(value: any): number {
    return Math.round(Number(value || 0) * 100);
  }

  private servicePriceFromAgorot(value: any): number {
    return Number(value || 0) / 100;
  }

  async loadRiderServiceTypes(): Promise<void> {
    const { data, error } = await this.supabase
      .from('rider_service_types')
      .select('*')
      .order('category', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      console.error('loadRiderServiceTypes error', error);
      await this.ui.alert('לא ניתן לטעון סוגי שירותים.', 'שגיאה');
      return;
    }

    this.riderServiceTypes.set(
      ((data || []) as RiderServiceType[]).map(s => ({
        ...s,
        default_price_shekel: this.agorotToShekel(s.default_price_agorot),
      }))
    );
  }

  toggleNewRiderServiceTypeForm(): void {
    const next = !this.showNewRiderServiceTypeForm();
    this.showNewRiderServiceTypeForm.set(next);
    this.riderServiceTypeErrors.set({});

    if (next && !this.newRiderServiceType().category) {
      this.patchNewRiderServiceType({
        category: this.defaultServiceCategory(),
      });
    }
  }

  resetNewRiderServiceType(): void {
    this.newRiderServiceType.set({
      name: '',
      category: this.defaultServiceCategory(),
      default_price_agorot: 0,
      default_price_shekel: null,
      requires_approval: true,
      is_active: true,
      requires_task: true,
    });

    this.riderServiceTypeErrors.set({});
  }
  patchNewRiderServiceType(patch: Partial<RiderServiceType>): void {
    const current = this.newRiderServiceType();

    const next: RiderServiceType = {
      ...current,
      ...patch,
    };

    this.newRiderServiceType.set(next);
    this.validateRiderServiceTypeForm();
  }
  async addRiderServiceType(): Promise<void> {
    if (!this.validateRiderServiceTypeForm()) return;

    const s = this.newRiderServiceType();

    const payload = {
      name: s.name.trim(),
      category: s.category,
      default_price_agorot: this.shekelToAgorot(s.default_price_shekel),
      requires_approval: !!s.requires_approval,
      is_active: !!s.is_active,
      requires_task: !!s.requires_task,
    };
    const { error } = await this.supabase
      .from('rider_service_types')
      .insert(payload);

    if (error) {
      console.error('addRiderServiceType error', error);
      await this.ui.alert('הוספת סוג שירות נכשלה.', 'שגיאה');
      return;
    }

    await this.loadRiderServiceTypes();
    this.resetNewRiderServiceType();
    this.showNewRiderServiceTypeForm.set(false);

    await this.ui.alert('סוג השירות נוסף בהצלחה.', 'הצלחה');
  }

  startEditRiderServiceType(s: RiderServiceType): void {
    this.editingRiderServiceTypeId.set(s.id ?? null);
  }

  cancelEditRiderServiceType(): void {
    this.editingRiderServiceTypeId.set(null);
    this.loadRiderServiceTypes();
  }

  async updateRiderServiceType(s: RiderServiceType): Promise<void> {
    if (!s.id) return;

    if (!s.name.trim()) {
      await this.ui.alert('חובה למלא שם שירות.', 'שגיאה');
      return;
    }
    if (s.default_price_shekel == null || Number(s.default_price_shekel) < 0) {
      await this.ui.alert('מחיר חייב להיות 0 ומעלה.', 'שגיאה');
      return;
    }

    const { error } = await this.supabase
      .from('rider_service_types')
      .update({
        name: s.name.trim(),
        category: s.category,
        default_price_agorot: this.shekelToAgorot(s.default_price_shekel),
        requires_approval: !!s.requires_approval,
        is_active: !!s.is_active,
        requires_task: !!s.requires_task,
        updated_at: new Date().toISOString(),
      })
      .eq('id', s.id);

    if (error) {
      console.error('updateRiderServiceType error', error);
      await this.ui.alert('עדכון סוג שירות נכשל.', 'שגיאה');
      return;
    }

    this.editingRiderServiceTypeId.set(null);
    await this.loadRiderServiceTypes();
    await this.ui.alert('סוג השירות עודכן בהצלחה.', 'הצלחה');
  }

  async deleteRiderServiceType(s: RiderServiceType): Promise<void> {
    if (!s.id) return;

    const ok = await this.ui.confirm({
      title: 'מחיקת סוג שירות',
      message: `למחוק את "${s.name}"?`,
      okText: 'מחיקה',
      cancelText: 'ביטול',
      showCancel: true,
    });

    if (!ok) return;

    const { error } = await this.supabase
      .from('rider_service_types')
      .delete()
      .eq('id', s.id);

    if (error) {
      console.error('deleteRiderServiceType error', error);
      await this.ui.alert('מחיקת סוג שירות נכשלה. ייתכן שהוא כבר בשימוש.', 'שגיאה');
      return;
    }

    await this.loadRiderServiceTypes();
  }
  private shekelToAgorot(value: number | null | undefined): number {
    return Math.round(Number(value || 0) * 100);
  }

  private agorotToShekel(value: number | null | undefined): number {
    return Number(value || 0) / 100;
  }
  async loadServiceCategories(): Promise<void> {
    const categories = await this.enumOptions.getServiceCategories();
    this.serviceCategories.set(categories);
  }
  serviceCategoryLabel(value: string | null | undefined): string {
    if (!value) return '—';

    return this.serviceCategories().find(x => x.value === value)?.label ?? value;
  }
  private defaultServiceCategory(): string {
    return this.serviceCategories().find(x => x.value === 'general')?.value
      ?? this.serviceCategories()[0]?.value
      ?? '';
  }
}

