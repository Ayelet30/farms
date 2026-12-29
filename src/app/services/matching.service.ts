import { Injectable, computed, signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, timer } from 'rxjs';
import {
  dbTenant,
  ensureTenantContextReady,
  requireTenant
} from './legacy-compat';
import { getAuth } from 'firebase/auth';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { UiDialogService } from './ui-dialog.service';
import {
  OfferStartDateDialogComponent
} from '../pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component';


export interface MatchingWarning {
  date: string;
  reason: string;
  severity?: 'warning' | 'blocked' | 'skipped' | 'info';
  message?: string;
  conflicting_lessons?: {
    lesson_id: string;
    lesson_type: string;
    appointment_kind: string;
    start_time: string;
    end_time: string;
  }[];
}

export interface MatchingParticipant {
  child_uuid: string;
  first_name: string;
  last_name: string;
  gender: string | null;
  birth_date: string | null;
  age: number | null;
}

export type ParentOfferBlockingStatus = 'pending' | 'accepted';
export interface BlockingParentOffer {
  waitlist_entry_id: string;
  status: string;
  processing_status: string | null;
  expires_at: string;
}

export interface RequestParentOffer {
  id: string;
  waitlist_entry_id: string;
  status: string;
  processing_status: string | null;
  expires_at: string;
  series_start_date: string;
  instructor_id: string;
  start_time: string;
  end_time: string;
  riding_type_id: string;
  slot_kind: string;
}


export interface WeeklyMatchingCandidate {
  request_id: string;
  request_source: 'internal' | 'external';
  priority: number;
  queue_position: number | string | null;
  series_start_date: string;
  day_of_week: number;
  instructor_id: string;
  start_time: string;
  end_time: string;
  riding_type_id: string;
  riding_type: string;
  initial_slot_kind: 'existing_group' | 'new_slot';
  forecast_end_date: string;
  checked_weeks: number;
  available_weeks: number;
  skipped_weeks: number;
  warning_weeks: number;
  blocked_weeks: number;
  unverified_weeks: number;
  warnings: MatchingWarning[];
  group_participants: MatchingParticipant[];
  is_viable_candidate: boolean;
  requires_secretary_review: boolean;
}

export interface SavedMatchingRun {
  id: string;
  completed_at: string;
  candidates: WeeklyMatchingCandidate[];
}
export interface MatchingRunFreshness {
  run_id: string;
  is_stale: boolean;
  schedule_changed: boolean;
  waitlist_changed: boolean;
  availability_changed: boolean;
  other_changed: boolean;
}
export interface SavedRequestMatchingRun {
  request_id: string;
  completed_at: string;
  candidates: WeeklyMatchingCandidate[];
}

export type ParentOfferEmailStatus =
  | 'not_requested'
  | 'pending'
  | 'sending'
  | 'sent'
  | 'skipped'
  | 'failed';

export interface ParentOfferCreationResult {
  offerId: string;
  emailStatus: ParentOfferEmailStatus | 'unknown';
  emailReason: string | null;
}

@Injectable({ providedIn: 'root' })
export class MatchingService {
  private readonly ui = inject(UiDialogService);
  private readonly dialog = inject(MatDialog);

  private readonly farmTimezone = signal('Asia/Jerusalem');

  private readonly clock = toSignal(
    timer(0, 5000).pipe(map(() => Date.now())),
    { initialValue: Date.now() }
  );

  readonly currentTime = this.clock;

  private readonly farmDateFormatter = computed(() =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: this.farmTimezone(),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    })
  );

  private readonly currentFarmDateTime = computed(() => {
    const parts = Object.fromEntries(
      this.farmDateFormatter().formatToParts(this.clock())
        .map(part => [part.type, part.value])
    );

    return `${parts['year']}-${parts['month']}-${parts['day']}` +
      `T${parts['hour']}:${parts['minute']}:${parts['second']}`;
  });

  async loadFarmTimezone(): Promise<void> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant()
      .from('farm_settings')
      .select('timezone')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    this.farmTimezone.set(data?.timezone?.trim() || 'Asia/Jerusalem');
  }

  isExpired(startDate: string, startTime: string): boolean {
    const time = startTime.length === 5
      ? `${startTime}:00`
      : startTime.slice(0, 8);

    return `${startDate}T${time}` <= this.currentFarmDateTime();
  }

  async searchWeeklyMatches(
    fromDate: string,
    initialSearchDays = 14
  ): Promise<WeeklyMatchingCandidate[]> {

    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc(
      'matching_weekly_series_candidates',
      {
        p_from_date: fromDate,
        p_initial_search_days: initialSearchDays
      }
    );

    if (error) {
      throw error;
    }

    return (data ?? []) as WeeklyMatchingCandidate[];
  }

  async loadLatestRun(): Promise<SavedMatchingRun | null> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc('matching_load_latest_run');
    if (error) throw error;

    return data as SavedMatchingRun | null;
  }

  async getRunFreshness(
    runId: string
  ): Promise<MatchingRunFreshness> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc(
      'matching_get_run_freshness',
      { p_run_id: runId }
    );

    if (error) throw error;

    if (
      data?.run_id !== runId ||
      typeof data?.is_stale !== 'boolean' ||
      typeof data?.schedule_changed !== 'boolean' ||
      typeof data?.waitlist_changed !== 'boolean' ||
      typeof data?.availability_changed !== 'boolean' ||
      typeof data?.other_changed !== 'boolean'
    ) {
      throw new Error(
        'לא התקבל סטטוס עדכניות תקין מהשרת.'
      );
    }

    return data as MatchingRunFreshness;
  }

  async isRunStale(runId: string): Promise<boolean> {
    const freshness = await this.getRunFreshness(runId);
    return freshness.is_stale;
  }

  async searchAndSaveRun(): Promise<SavedMatchingRun> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc('matching_search_and_save_run');
    if (error) throw error;
    if (!data) throw new Error('השרת לא החזיר תוצאות להרצה.');

    return data as SavedMatchingRun;
  }

  async loadLatestRequestRun(
    requestId: string
  ): Promise<SavedRequestMatchingRun | null> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc(
      'matching_load_latest_request_run',
      { p_request_id: requestId }
    );

    if (error) throw error;

    return data as SavedRequestMatchingRun | null;
  }

  async searchAndSaveRequestRun(
    requestId: string
  ): Promise<SavedRequestMatchingRun> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc(
      'matching_search_and_save_request_run',
      { p_request_id: requestId }
    );

    if (error) throw error;
    if (!data) throw new Error('השרת לא החזיר תוצאות לחיפוש ההתאמות.');

    return data as SavedRequestMatchingRun;
  }

  private async notifyParentOffer(
    offerId: string,
    tenantId: string
  ): Promise<ParentOfferCreationResult> {

    try {
      const user = getAuth().currentUser;

      if (!user) {
        throw new Error('המשתמש לא מחובר');
      }

      const token = await user.getIdToken();

      const response = await fetch(
        'https://us-central1-bereshit-ac5d8.cloudfunctions.net/notifyParentOffer',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            tenantId,
            offerId
          })
        }
      );

      const result = await response.json();

      if (!response.ok || result?.ok !== true) {
        throw new Error(
          result?.error || `HTTP ${response.status}`
        );
      }

      const validStatuses: ParentOfferEmailStatus[] = [
        'not_requested',
        'pending',
        'sending',
        'sent',
        'skipped',
        'failed'
      ];

      if (!validStatuses.includes(result.emailStatus)) {
        throw new Error('Invalid email delivery status');
      }

      return {
        offerId,
        emailStatus: result.emailStatus,
        emailReason: result.reason ?? null
      };

    } catch (error) {
      console.error('Parent offer email request failed:', error);

      return {
        offerId,
        emailStatus: 'unknown',
        emailReason: 'notification_request_failed'
      };
    }
  }

  parentOfferEmailMessage(
    result: ParentOfferCreationResult
  ): string {

    switch (result.emailStatus) {

      case 'sent':
        return 'נשלח מייל להורה בהצלחה.';

      case 'skipped':
        switch (result.emailReason) {

          case 'notify_email_disabled':
            return 'לא נשלח מייל מכיוון שהתראות המייל של ההורה כבויות.';

          case 'missing_parent_email':
            return 'לא נשלח מייל מכיוון שלא קיימת כתובת מייל להורה.';

          case 'parent_inactive':
            return 'לא נשלח מייל מכיוון שההורה אינו פעיל.';

          case 'offer_no_longer_active':
            return 'לא נשלח מייל מכיוון שההצעה אינה פעילה עוד.';

          default:
            return 'לא נשלח מייל להורה.';
        }

      case 'failed':
        return 'שליחת המייל להורה נכשלה. ההצעה נשמרה במערכת.';

      case 'pending':
      case 'sending':
        return 'שליחת המייל טרם הסתיימה. ניתן לבדוק את הסטטוס בניהול הצעות.';

      default:
        return 'לא ניתן לאמת את שליחת המייל. ניתן לבדוק את הסטטוס בניהול הצעות.';
    }
  }

  async prepareManualParentOffer(
    candidate: WeeklyMatchingCandidate
  ): Promise<WeeklyMatchingCandidate | null> {

    await ensureTenantContextReady();

    const tenantId = requireTenant().id;

    const { data, error } = await dbTenant().rpc(
      'matching_check_existing_series',
      {
        p_entry_id: candidate.request_id,
        p_series_start_date: candidate.series_start_date
      }
    );

    if (error) throw error;

    if (!data || typeof data.ok !== 'boolean') {
      throw new Error(
        'לא התקבלה תשובה תקינה מבדיקת הסדרה הקיימת.'
      );
    }

    if (data.ok) {
      return candidate;
    }

    // סדרה אינסופית
    if (data.reason === 'existing_open_ended_series') {

      const confirmed = await this.ui.confirm({
        title: 'קיימת סדרת שיעורים פעילה',

        message:
          'לילד/ה קיימת סדרת שיעורים ללא תאריך סיום.\n\n' +
          'לא ניתן יהיה לשבץ לסדרה נוספת מתוך מסך ההתאמות כל עוד הסדרה הקיימת פעילה.',

        question: 'האם לשלוח הצעה בכל זאת?',
        okText: 'המשך לשליחה',
        cancelText: 'ביטול',
        showCancel: true
      });

      if (requireTenant().id !== tenantId) {
        throw new Error('החווה הפעילה השתנתה.');
      }

      return confirmed ? candidate : null;
    }

    // סדרה מוגבלת שחופפת לתאריך ההתחלה
    if (
      data.reason === 'existing_regular_series' &&
      data.can_change_start_date === true &&
      data.min_start_date &&
      data.existing_series_end_date
    ) {

      const original = new Date(
        candidate.series_start_date + 'T00:00:00Z'
      );

      const minimum = new Date(
        data.min_start_date + 'T00:00:00Z'
      );

      const weeks = Math.max(
        0,
        Math.ceil(
          (minimum.getTime() - original.getTime()) /
          (7 * 86400000)
        )
      );

      const earliest = new Date(original);

      earliest.setUTCDate(
        earliest.getUTCDate() + weeks * 7
      );

      const earliestDate =
        earliest.toISOString().slice(0, 10);

      const weekdayName = [
        'ראשון',
        'שני',
        'שלישי',
        'רביעי',
        'חמישי',
        'שישי',
        'שבת'
      ][original.getUTCDay()];

      while (true) {

        const selectedDate = await firstValueFrom(
          this.dialog.open(
            OfferStartDateDialogComponent,
            {
              width: '420px',
              maxWidth: 'calc(100vw - 32px)',
              disableClose: true,
              autoFocus: 'dialog',
              panelClass: 'ui-confirm-dialog',
              backdropClass: 'ui-backdrop',
              position: this.ui.getContentDialogPosition(420),

              data: {
                originalDate:
                  candidate.series_start_date,

                existingEndDate:
                  data.existing_series_end_date,

                earliestDate,
                weekdayName
              }
            }
          ).afterClosed()
        ) as string | null | undefined;

        if (requireTenant().id !== tenantId) {
          throw new Error('החווה הפעילה השתנתה.');
        }

        if (!selectedDate) {
          return null;
        }

        // המזכירה בחרה לשלוח בתאריך המקורי
        if (selectedDate === candidate.series_start_date) {
          return candidate;
        }

        // בדיקת התאמה מחדש בתאריך החלופי
        const { data: matches, error: matchesError } =
          await dbTenant().rpc(
            'matching_weekly_series_candidates',
            {
              p_from_date: selectedDate,
              p_initial_search_days: 1,
              p_request_id: candidate.request_id
            }
          );

        if (matchesError) throw matchesError;

        if (requireTenant().id !== tenantId) {
          throw new Error('החווה הפעילה השתנתה.');
        }

        const updatedCandidate = (
          (matches ?? []) as WeeklyMatchingCandidate[]
        ).find(match =>

          match.request_id === candidate.request_id &&

          match.request_source === 'internal' &&

          match.series_start_date === selectedDate &&

          match.instructor_id === candidate.instructor_id &&

          match.start_time === candidate.start_time &&

          match.end_time === candidate.end_time &&

          match.riding_type_id === candidate.riding_type_id &&

          match.initial_slot_kind === candidate.initial_slot_kind &&

          match.is_viable_candidate
        );

        if (
          updatedCandidate &&
          !this.isExpired(
            updatedCandidate.series_start_date,
            updatedCandidate.start_time
          )
        ) {
          return updatedCandidate;
        }

        await this.ui.alert(
          'לא נמצאה התאמה בתאריך שנבחר. ניתן לבחור תאריך אחר.',
          'ההתאמה אינה זמינה'
        );
      }
    }

    throw new Error(
      data.message ||
      'לא ניתן לבדוק את הסדרה הקיימת.'
    );
  }

  async createParentOffer(
    candidate: WeeklyMatchingCandidate
  ): Promise<ParentOfferCreationResult> {
    if (
      candidate.request_source !== 'internal' ||
      !candidate.is_viable_candidate ||
      this.isExpired(candidate.series_start_date, candidate.start_time)
    ) {
      throw new Error('לא ניתן לשלוח הצעה עבור התאמה שאינה תקפה.');
    }

    await ensureTenantContextReady();

    const tenantId = requireTenant().id;

    const { data, error } = await dbTenant().rpc(
      'parent_offer_create',
      {
        p_entry_id: candidate.request_id,
        p_series_start_date: candidate.series_start_date,
        p_instructor_id: candidate.instructor_id,
        p_start_time: candidate.start_time,
        p_end_time: candidate.end_time,
        p_riding_type_id: candidate.riding_type_id,
        p_slot_kind: candidate.initial_slot_kind
      }
    );

    if (error) throw error;
    if (!data) {
      throw new Error('השרת לא החזיר מזהה להצעה שנוצרה.');
    }

    return this.notifyParentOffer(data as string, tenantId);
  }

  async loadRequestParentOffers(
    requestId: string
  ): Promise<RequestParentOffer[]> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant()
      .from('parent_lesson_offers')
      .select('id, waitlist_entry_id, status, processing_status, expires_at, series_start_date, instructor_id, start_time, end_time, riding_type_id, slot_kind')
      .eq('waitlist_entry_id', requestId);

    if (error) throw error;

    return (data ?? []) as RequestParentOffer[];
  }

  async loadBlockingParentOfferRecords(): Promise<BlockingParentOffer[]> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant()
      .from('parent_lesson_offers')
      .select('waitlist_entry_id, status, processing_status, expires_at')
      .in('status', ['pending', 'accepted']);

    if (error) throw error;

    return (data ?? []) as BlockingParentOffer[];
  }

  async loadDeclinedParentOffers(requestIds: string[]): Promise<RequestParentOffer[]> {
    const ids = [...new Set(requestIds)];
    if (!ids.length) return [];

    await ensureTenantContextReady();
    const offers: RequestParentOffer[] = [];
    for (let offset = 0; offset < ids.length; offset += 100) {
      const { data, error } = await dbTenant()
        .from('parent_lesson_offers')
        .select('id, waitlist_entry_id, status, processing_status, expires_at, series_start_date, instructor_id, start_time, end_time, riding_type_id, slot_kind')
        .eq('status', 'declined')
        .in('waitlist_entry_id', ids.slice(offset, offset + 100));

      if (error) throw error;
      offers.push(...(data ?? []) as RequestParentOffer[]);
    }
    return offers;
  }

  async replacePendingParentOffer(
    candidate: WeeklyMatchingCandidate
  ): Promise<ParentOfferCreationResult> {
    if (
      candidate.request_source !== 'internal' ||
      !candidate.is_viable_candidate ||
      this.isExpired(candidate.series_start_date, candidate.start_time)
    ) {
      throw new Error('לא ניתן להחליף הצעה בהתאמה שאינה תקפה.');
    }

    await ensureTenantContextReady();
    const tenantId = requireTenant().id;

    const { data, error } = await dbTenant().rpc('parent_offer_replace_pending', {
      p_entry_id: candidate.request_id,
      p_series_start_date: candidate.series_start_date,
      p_instructor_id: candidate.instructor_id,
      p_start_time: candidate.start_time,
      p_end_time: candidate.end_time,
      p_riding_type_id: candidate.riding_type_id,
      p_slot_kind: candidate.initial_slot_kind
    });

    if (error) throw error;
    if (!data) throw new Error('השרת לא החזיר מזהה להצעה החדשה.');
    return this.notifyParentOffer(data as string, tenantId);
  }

  async replaceParentOfferStartDate(
    offerId: string,
    seriesStartDate: string
  ): Promise<ParentOfferCreationResult> {

    if (!offerId || !seriesStartDate) {
      throw new Error('חסרים פרטים להחלפת ההצעה.');
    }

    await ensureTenantContextReady();

    const tenantId = requireTenant().id;

    const { data, error } = await dbTenant().rpc(
      'parent_offer_replace_start_date',
      {
        p_offer_id: offerId,
        p_series_start_date: seriesStartDate
      }
    );

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error(
        'השרת לא החזיר מזהה להצעה החדשה.'
      );
    }

    return this.notifyParentOffer(
      data as string,
      tenantId
    );
  }

  async loadBlockingParentOffers(): Promise<
    Record<string, ParentOfferBlockingStatus>
  > {
    const data = await this.loadBlockingParentOfferRecords();

    const statuses: Record<string, ParentOfferBlockingStatus> = {};
    const now = Date.now();

    for (const offer of data ?? []) {
      if (
        offer.status === 'pending' &&
        new Date(offer.expires_at).getTime() > now
      ) {
        statuses[offer.waitlist_entry_id] = 'pending';
      }

      if (
        offer.status === 'accepted' &&
        offer.processing_status === 'pending'
      ) {
        statuses[offer.waitlist_entry_id] = 'accepted';
      }
    }

    return statuses;
  }


}
