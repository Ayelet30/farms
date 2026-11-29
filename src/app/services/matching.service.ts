import { Injectable, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, timer } from 'rxjs';
import {
  dbTenant,
  ensureTenantContextReady
} from './legacy-compat';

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
export interface SavedRequestMatchingRun {
  request_id: string;
  completed_at: string;
  candidates: WeeklyMatchingCandidate[];
}

@Injectable({ providedIn: 'root' })
export class MatchingService {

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

  async isRunStale(runId: string): Promise<boolean> {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant().rpc(
      'matching_get_run_freshness',
      { p_run_id: runId }
    );

    if (error) throw error;

    if (typeof data?.is_stale !== 'boolean') {
      throw new Error('לא התקבל סטטוס עדכניות תקין מהשרת.');
    }

    return data.is_stale;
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

  async createParentOffer(
    candidate: WeeklyMatchingCandidate
  ): Promise<string> {
    if (
      candidate.request_source !== 'internal' ||
      !candidate.is_viable_candidate ||
      this.isExpired(candidate.series_start_date, candidate.start_time)
    ) {
      throw new Error('לא ניתן לשלוח הצעה עבור התאמה שאינה תקפה.');
    }

    await ensureTenantContextReady();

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

    return data as string;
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

  async replacePendingParentOffer(candidate: WeeklyMatchingCandidate): Promise<string> {
    if (
      candidate.request_source !== 'internal' ||
      !candidate.is_viable_candidate ||
      this.isExpired(candidate.series_start_date, candidate.start_time)
    ) {
      throw new Error('לא ניתן להחליף הצעה בהתאמה שאינה תקפה.');
    }

    await ensureTenantContextReady();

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
    return data as string;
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
