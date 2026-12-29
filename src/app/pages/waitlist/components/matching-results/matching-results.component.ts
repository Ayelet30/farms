import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  computed,
  inject,
  EventEmitter,
  Output,
  signal,
  effect,
  untracked,
} from '@angular/core';
import { ParentOffersManagementService } from '../../../../services/parent-offers-management.service';
import { finalize, Subscription } from 'rxjs';
import { MatchingBookingService } from '../../../../services/matching-booking.service';
import { CommonModule } from '@angular/common';
import {
  MatchingService,
  WeeklyMatchingCandidate,
  ParentOfferBlockingStatus,
  RequestParentOffer,
  BlockingParentOffer,
  MatchingRunFreshness,
  SavedMatchingRun,
} from '../../../../services/matching.service';
import { ExternalWaitlistRequest } from '../../../../services/waitlist.service';
import { UiDialogService } from '../../../../services/ui-dialog.service';
import { WaitlistEntry } from '../../../../Types/waitlist.types';
import { LoadingPanelComponent } from '../../../../shared/components/loading-panel/loading-panel.component';
import { FilterPanelComponent } from '../../../../shared/components/filter-panel/filter-panel.component';
import { ButtonLoadingContentComponent } from '../button-loading-content/button-loading-content.component';
import { MatchingSkipsComponent } from '../matching-skips.component';

interface MatchingSlot {
  key: string;
  dayOfWeek: number;
  instructorId: string;
  startTime: string;
  endTime: string;
  ridingType: string;
  slotKind: 'existing_group' | 'new_slot';
  firstDate: string;
  participants: WeeklyMatchingCandidate['group_participants'];
  candidates: WeeklyMatchingCandidate[];
}

@Component({
  selector: 'app-matching-results',
  standalone: true,
    imports: [
    CommonModule,
    MatchingSkipsComponent,
    LoadingPanelComponent,
    FilterPanelComponent,
    ButtonLoadingContentComponent
  ],
  templateUrl: './matching-results.component.html',
  styleUrls: ['./matching-results.component.scss']
})
export class MatchingResultsComponent implements OnChanges, OnDestroy {
  @Input() searchVersion = 0;
  @Input() freshnessVersion = 0;
  @Input() runEvent: {
    runId: string | null;
  } | null = null;
  @Input() active = false;
  @Input() internalEntries: WaitlistEntry[] = [];
  @Input() externalEntries: ExternalWaitlistRequest[] = [];
  @Input() childNamesById: Record<string, string> = {};
  @Input() instructors: { id_number: string; name: string }[] = [];
  @Input() priorityQueuePositions: Record<string, number> = {};
  @Output() bookingSaved = new EventEmitter<void>();

  private readonly matchingService = inject(MatchingService);
  private readonly ui = inject(UiDialogService);
  private readonly matchingBooking = inject(MatchingBookingService);
  private destroyed = false;
  private readonly offersManagementService =
    inject(ParentOffersManagementService);
  private bookingSubscription: Subscription | null = null;
  readonly bookingCandidateId = signal<string | null>(null);
  readonly bookingCheckingCandidateId = signal<string | null>(null);
  readonly creatingOfferCandidateId = signal<string | null>(null);

  private readonly blockingParentOffers =
    signal<BlockingParentOffer[]>([]);

  readonly parentOfferStatuses = computed(() => {
    const now = this.matchingService.currentTime();

    const statuses: Record<string, ParentOfferBlockingStatus> = {};

    for (const offer of this.blockingParentOffers()) {
      const requestId = offer.waitlist_entry_id;

      if (
        offer.status === 'accepted' &&
        offer.processing_status === 'pending'
      ) {
        statuses[requestId] = 'accepted';
        continue;
      }

      if (
        offer.status === 'pending' &&
        new Date(offer.expires_at).getTime() > now &&
        statuses[requestId] !== 'accepted'
      ) {
        statuses[requestId] = 'pending';
      }
    }

    return statuses;
  });

  readonly loadingParentOffers = signal(false);
  readonly parentOffersLoadFailed = signal(false);
  readonly declinedOffers = signal<RequestParentOffer[]>([]);

  constructor() {
    effect(() => {
      const version = this.offersManagementService.changesVersion();

      if (version > 0) {
        untracked(() => {
          if (this.active && this.hasLoadedRun) {
            void this.refreshParentOfferStatuses();
          }
        });
      }
    });
  }
  wasDeclined(candidate: WeeklyMatchingCandidate): boolean {
    return candidate.request_source === 'internal' &&
      this.declinedOffers().some(offer =>
        offer.waitlist_entry_id === candidate.request_id &&
        offer.series_start_date === candidate.series_start_date &&
        offer.instructor_id === candidate.instructor_id &&
        offer.start_time.slice(0, 5) === candidate.start_time.slice(0, 5) &&
        offer.end_time.slice(0, 5) === candidate.end_time.slice(0, 5) &&
        offer.riding_type_id === candidate.riding_type_id &&
        offer.slot_kind === candidate.initial_slot_kind
      );
  }


  private parentOffersLoadSequence = 0;
  private parentOffersRefreshPending = false;

  private searchSequence = 0;
  private searchPending = false;
  private hasLoadedRun = false;

  private syncingLatestRun = false;

  private pendingRunSyncId:
    string | null | undefined = undefined;

  readonly loading = signal(false);
  readonly searched = signal(false);
  readonly error = signal<string | null>(null);
  readonly results = signal<WeeklyMatchingCandidate[]>([]);
  readonly expandedSlotKey = signal<string | null>(null);
  readonly searchText = signal('');
  readonly childSearchText = signal('');
  private readonly bookingListsRevision = signal(0);
  readonly selectedDay = signal('all');
  readonly selectedKind = signal('all');
  readonly lastRunAt = signal<string | null>(null);
  readonly searching = signal(false);
  readonly showLoadingPanel = signal(false);

  readonly runId = signal<string | null>(null);
  readonly isRunStale = signal(false);
  readonly checkingFreshness = signal(false);
  private readonly runFreshness =
    signal<MatchingRunFreshness | null>(null);

  readonly staleWarningMessage = computed(() => {
    const freshness = this.runFreshness();

    if (!freshness) {
      return 'לא ניתן לוודא שתוצאות ההתאמות מעודכנות.';
    }

    const changes: string[] = [];

    if (freshness.schedule_changed) {
      changes.push('בלו״ז');
    }

    if (freshness.waitlist_changed) {
      changes.push('ברשימת ההמתנה');
    }

    if (freshness.availability_changed) {
      changes.push('בזמינות המדריכים ובימי הפעילות של החווה');
    }

    if (freshness.other_changed) {
      changes.push('בנתוני המערכת המשפיעים על ההתאמות');
    }

    if (changes.length === 0) {
      return 'בוצעו שינויים במערכת מאז חיפוש ההתאמות האחרון.';
    }

    const description = new Intl.ListFormat('he', {
      style: 'long',
      type: 'conjunction'
    }).format(changes);

    return `בוצעו שינויים ${description} מאז חיפוש ההתאמות האחרון.`;
  });

  private freshnessSequence = 0;
  private realtimeFreshnessPending = false;
  private realtimeFreshnessRunning = false;

  readonly slots = computed<MatchingSlot[]>(() => {
    const grouped = new Map<string, MatchingSlot>();

    this.bookingListsRevision();
    const blockingParentOffers = this.parentOfferStatuses();
    const activeInternalIds = new Set(
      this.internalEntries
        .filter(entry => entry.status === 'active')
        .map(entry => entry.id)
    );

    const openExternalIds = new Set(
      this.externalEntries
        .filter(entry => entry.status === 'open')
        .map(entry => entry.id)
    );

    for (const candidate of this.results()) {
      if (!candidate.is_viable_candidate) continue;

      if (
        candidate.request_source === 'internal' &&
        blockingParentOffers[candidate.request_id]
      ) {
        continue;
      }
      const eligibleRequestIds = candidate.request_source === 'external'
        ? openExternalIds
        : activeInternalIds;

      if (!eligibleRequestIds.has(candidate.request_id)) continue;

      const key = [
        candidate.series_start_date,
        candidate.day_of_week,
        candidate.instructor_id,
        candidate.start_time,
        candidate.end_time,
        candidate.riding_type_id,
        candidate.initial_slot_kind
      ].join('|');

      let slot = grouped.get(key);
      if (!slot) {
        slot = {
          key,
          dayOfWeek: candidate.day_of_week,
          instructorId: candidate.instructor_id,
          startTime: candidate.start_time,
          endTime: candidate.end_time,
          ridingType: candidate.riding_type,
          slotKind: candidate.initial_slot_kind,
          firstDate: candidate.series_start_date,
          participants: candidate.group_participants ?? [],
          candidates: []
        };
        grouped.set(key, slot);
      }
      slot.candidates.push(candidate);
    }

    for (const slot of grouped.values()) {
      slot.candidates.sort((a, b) =>
        b.priority - a.priority ||
        (this.queuePosition(a) ?? Number.MAX_SAFE_INTEGER) -
        (this.queuePosition(b) ?? Number.MAX_SAFE_INTEGER)
      );
    }

    return [...grouped.values()].sort((a, b) =>
      a.firstDate.localeCompare(b.firstDate) ||
      a.startTime.localeCompare(b.startTime) ||
      a.instructorId.localeCompare(b.instructorId)
    );
  });

  readonly filteredSlots = computed(() => {
    const text = this.searchText().trim().toLocaleLowerCase();
    const day = this.selectedDay();
    const kind = this.selectedKind();
    const searchingByChild = this.childSearchText().trim().length > 0;

    return this.slots().filter(slot => {
      if (day !== 'all' && slot.dayOfWeek !== Number(day)) return false;
      if (kind !== 'all' && slot.slotKind !== kind) {
        return false;
      }

      if (searchingByChild && !slot.candidates.some(candidate => this.matchesChildSearch(candidate))) {
        return false;
      }

      if (!text) return true;

      return [
        this.instructorName(slot.instructorId),
        slot.ridingType,
        this.dayName(slot.dayOfWeek),
        slot.startTime,
        slot.endTime,
        slot.firstDate
      ].some(value => value.toLocaleLowerCase().includes(text));
    });
  });

  readonly selectedSlot = computed(() =>
    this.filteredSlots().find(slot => slot.key === this.expandedSlotKey()) ?? null
  );

  readonly hasFilters = computed(() =>
    !!this.childSearchText().trim() ||
    !!this.searchText().trim() ||
    this.selectedDay() !== 'all' ||
    this.selectedKind() !== 'all'

  );

  private async refreshFreshnessFromRealtime(): Promise<void> {
    if (this.destroyed || !this.active) return;

    this.realtimeFreshnessPending = true;

    if (this.realtimeFreshnessRunning) return;

    this.realtimeFreshnessRunning = true;

    try {
      do {
        this.realtimeFreshnessPending = false;

        if (this.destroyed || !this.active) return;

        await this.checkRunFreshness();

      } while (
        this.realtimeFreshnessPending &&
        !this.destroyed &&
        this.active
      );

    } finally {
      this.realtimeFreshnessRunning = false;
    }
  }
  async checkRunFreshness(): Promise<boolean> {
    const runId = this.runId();

    if (!runId) {
      return false;
    }

    const sequence = ++this.freshnessSequence;
    this.checkingFreshness.set(true);

    try {
      const freshness =
        await this.matchingService.getRunFreshness(runId);

      if (
        sequence !== this.freshnessSequence ||
        this.runId() !== runId ||
        this.destroyed
      ) {
        return true;
      }

      this.runFreshness.set(freshness);
      this.isRunStale.set(freshness.is_stale);

      return freshness.is_stale;

    } catch (error) {
      console.error('Matching freshness check failed:', error);

      if (
        sequence === this.freshnessSequence &&
        this.runId() === runId &&
        !this.destroyed
      ) {
        this.runFreshness.set(null);
        this.isRunStale.set(true);
      }

      return true;

    } finally {
      if (sequence === this.freshnessSequence) {
        this.checkingFreshness.set(false);
      }
    }
  }

  async refreshParentOfferStatuses(): Promise<void> {
    if (this.destroyed) return;

    if (this.creatingOfferCandidateId() !== null) {
      this.parentOffersRefreshPending = true;
      return;
    }

    const sequence = ++this.parentOffersLoadSequence;

    this.loadingParentOffers.set(true);
    this.parentOffersLoadFailed.set(false);

    try {
      const requestIds = this.results()
        .filter(candidate => candidate.request_source === 'internal')
        .map(candidate => candidate.request_id);

      const [statuses, declined] = await Promise.all([
        this.matchingService.loadBlockingParentOfferRecords(),
        this.matchingService.loadDeclinedParentOffers(requestIds)
      ]);

      if (sequence !== this.parentOffersLoadSequence) return;

      this.blockingParentOffers.set(statuses);
      this.declinedOffers.set(declined);

    } catch (error) {
      if (sequence !== this.parentOffersLoadSequence) return;

      console.error('Failed loading parent offer statuses:', error);
      this.parentOffersLoadFailed.set(true);

    } finally {
      if (sequence === this.parentOffersLoadSequence) {
        this.loadingParentOffers.set(false);
      }
    }
  }

  async createParentOffer(
    candidate: WeeklyMatchingCandidate
  ): Promise<void> {
    const slot = this.selectedSlot();

    if (
      !slot?.candidates.includes(candidate) ||
      candidate.request_source !== 'internal' ||
      !candidate.is_viable_candidate ||
      this.isExpired(candidate.series_start_date, candidate.start_time) ||
      this.loading() ||
      this.searching() ||
      this.checkingFreshness() ||
      this.creatingOfferCandidateId() !== null ||
      this.bookingCandidateId() !== null ||
      this.loadingParentOffers() ||
      this.parentOffersLoadFailed() ||
      !!this.parentOfferStatuses()[candidate.request_id] ||
      (this.bookingSubscription && !this.bookingSubscription.closed)
    ) {
      return;
    }

    this.creatingOfferCandidateId.set(candidate.request_id);

    try {
      // מוודאות שההתאמות עדיין מעודכנות
      const isStale = await this.checkRunFreshness();

      if (isStale || this.runId() === null) {
        await this.ui.alert(
          'תוצאות ההתאמות אינן מעודכנות. יש להריץ חיפוש מחדש.',
          'לא ניתן ליצור הצעה'
        );
        return;
      }

      const preparedCandidate =
    await this.matchingService.prepareManualParentOffer(
        candidate
    );

if (!preparedCandidate || this.destroyed) {
    return;
}

candidate = preparedCandidate;

      // אישור לפני יצירת רשומה במסד הנתונים
      const confirmed = await this.ui.confirm({
        title: 'יצירת הצעה להורה',
        message:
          `האם ליצור הצעה עבור ${this.childName(candidate)}?\n\n` +
          `תאריך: ${this.dateLabel(candidate.series_start_date)}\n` +
          `שעה: \u2066${this.shortTime(candidate.start_time)}–${this.shortTime(candidate.end_time)}\u2069\n` +
          `מדריך/ה: ${this.instructorName(candidate.instructor_id)}\n\n` +
          'ההצעה תוצג להורה במערכת ותישלח גם התראה במייל בהתאם להגדרות ההתראות שלו.',
        okText: 'יצירת הצעה',
        cancelText: 'ביטול',
        showCancel: true
      });

      if (!confirmed) return;

      // בדיקה חוזרת לאחר חלון האישור
      if (
        await this.checkRunFreshness() ||
        this.isExpired(candidate.series_start_date, candidate.start_time)
      ) {
        await this.ui.alert(
          'ההתאמה כבר אינה עדכנית. יש להריץ חיפוש מחדש.',
          'לא ניתן ליצור הצעה'
        );
        return;
      }

      const result =
        await this.matchingService.createParentOffer(candidate);

      if (this.destroyed) return;

      this.parentOffersRefreshPending = true;

      await this.ui.alert(
        'ההצעה נוצרה ונשמרה בהצלחה.\n\n' +
        this.matchingService.parentOfferEmailMessage(result),
        'הצעה נוצרה'
      );

    } catch (error: any) {
      console.error('Failed to create parent offer:', error);

      await this.ui.alert(
        error?.message ?? 'לא ניתן ליצור את ההצעה.',
        'שגיאה ביצירת הצעה'
      );

    } finally {
      this.creatingOfferCandidateId.set(null);

      if (this.parentOffersRefreshPending && !this.destroyed) {
        this.parentOffersRefreshPending = false;
        await this.refreshParentOfferStatuses();
      }
    }
  }

  async openMatchingBooking(candidate: WeeklyMatchingCandidate): Promise<void> {
    const slot = this.selectedSlot();

    if (
      !slot?.candidates.includes(candidate) ||
      this.loading() ||
      this.searching() ||
      this.checkingFreshness() ||
      this.isExpired(candidate.series_start_date, candidate.start_time) ||
      this.runId() === null ||
      (this.bookingSubscription && !this.bookingSubscription.closed)
    ) {
      return;
    }

    if (candidate.request_source === 'external') {
      await this.ui.alert(
        'יש להוסיף את הילד/ה למערכת לפני ביצוע השיבוץ.',
        'נדרש רישום ילד/ה'
      );
      return;
    }

    const request = this.internalEntries.find(entry => entry.id === candidate.request_id);

    if (!request?.child_uuid) {
      await this.ui.alert(
        'פרטי הילד/ה אינם זמינים. רענני את רשימת ההמתנה ונסי שוב.',
        'לא ניתן לפתוח שיבוץ'
      );
      return;
    }

    this.bookingCandidateId.set(candidate.request_id);
    this.bookingCheckingCandidateId.set(candidate.request_id);

    this.bookingSubscription = this.matchingBooking.open(
      candidate,
      request.child_uuid,
      this.instructorName(candidate.instructor_id),
      () => {
        this.bookingCheckingCandidateId.set(null);
      }
    ).pipe(
      finalize(() => {
        this.bookingCandidateId.set(null);
        this.bookingCheckingCandidateId.set(null);
      })
    ).subscribe({
      next: saved => {
        if (!saved) return;

        this.results.update(results =>
          results.filter(result =>
            result.request_source !== 'internal' ||
            result.request_id !== candidate.request_id
          )
        );

        this.bookingSaved.emit();
        void this.search();
      },
      error: () => {
        void this.ui.alert(
          'לא ניתן היה לפתוח את חלון השיבוץ.',
          'פתיחת שיבוץ'
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.searchPending = false;
    this.pendingRunSyncId = undefined;
    this.realtimeFreshnessPending = false;

    this.searchSequence++;
    this.freshnessSequence++;
    this.parentOffersLoadSequence++;

    this.bookingSubscription?.unsubscribe();
  }

  toggleSlot(slotKey: string): void {
    this.expandedSlotKey.update(current => current === slotKey ? null : slotKey);
  }

  closeSlot(): void {
    this.expandedSlotKey.set(null);
  }

  clearFilters(): void {
    this.searchText.set('');
    this.selectedDay.set('all');
    this.selectedKind.set('all');
    this.childSearchText.set('');
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['internalEntries']) {
      const pausedRequestIds = new Set(
        this.internalEntries
          .filter(entry => entry.status === 'paused')
          .map(entry => entry.id)
      );

      if (pausedRequestIds.size > 0) {
        this.results.update(results =>
          results.filter(candidate =>
            candidate.request_source !== 'internal' ||
            !pausedRequestIds.has(candidate.request_id)
          )
        );
      }
    }
    if (
      changes['internalEntries'] ||
      changes['externalEntries'] ||
      changes['childNamesById'] ||
      changes['priorityQueuePositions'] ||
      changes['instructors']
    ) {
      this.bookingListsRevision.update(revision => revision + 1);
    }
    if (changes['active']?.previousValue === true && !this.active) {
      return;
    }
    if (changes['searchVersion'] && this.searchVersion > 0) {
      void this.search(true);
      return;
    }

    if (
      changes['freshnessVersion'] &&
      this.active &&
      this.runId() !== null &&
      !this.destroyed
    ) {
      void this.refreshFreshnessFromRealtime();
    }

    if (
      changes['active']?.firstChange ||
      (changes['active'] && this.active)
    ) {
      void this.offersManagementService.refreshTenant()
        .catch(error => {
          console.error(
            'Failed starting offers realtime:',
            error
          );
        });

      if (
        !this.hasLoadedRun &&
        !this.loading() &&
        !this.syncingLatestRun
      ) {
        void this.loadRun(false);
      } else if (this.active) {
        // בחזרה ללשונית בודקות אם קיימת הרצה חדשה.
        this.requestLatestRunSync(null);
      }

    } else if (
      changes['runEvent'] &&
      this.runEvent !== null
    ) {
      this.requestLatestRunSync(this.runEvent.runId);
    }
  }
  private requestLatestRunSync(
    runId: string | null
  ): void {
    if (this.destroyed) return;

    if (this.pendingRunSyncId === undefined) {
      this.pendingRunSyncId = runId;
    } else if (this.pendingRunSyncId !== runId) {
      // התקבלו מספר אירועים שונים.
      // נבדוק מהי ההרצה האחרונה במסד הנתונים.
      this.pendingRunSyncId = null;
    }

    void this.syncLatestRun();
  }

  private async syncLatestRun(): Promise<void> {
    if (
      this.destroyed ||
      !this.active ||
      this.loading() ||
      this.searchPending ||
      this.syncingLatestRun ||
      this.pendingRunSyncId === undefined
    ) {
      return;
    }

    const requestedRunId = this.pendingRunSyncId;

    this.pendingRunSyncId = undefined;

    // ההרצה כבר מוצגת – אין צורך לטעון אותה שוב.
    if (
      requestedRunId !== null &&
      requestedRunId === this.runId()
    ) {
      return;
    }

    this.syncingLatestRun = true;

    const sequence = this.searchSequence;

    try {
      const latestRun =
        await this.matchingService.loadLatestRun();

      if (this.destroyed) return;

      // בזמן הבדיקה התחילה טעינה אחרת או שהלשונית נסגרה.
      if (
        sequence !== this.searchSequence ||
        this.loading() ||
        !this.active
      ) {
        this.requestLatestRunSync(null);
        return;
      }

      // אין הרצה חדשה.
      if (
        this.hasLoadedRun &&
        (latestRun?.id ?? null) === this.runId()
      ) {
        if (requestedRunId === null) {
          void this.checkRunFreshness();
          void this.refreshParentOfferStatuses();
        }

        return;
      }

      // נמצאה הרצה חדשה – מעדכנות את התוצאות הקיימות.
      await this.loadRun(false, latestRun);

    } catch (error) {
      if (!this.destroyed) {
        console.error(
          'Failed syncing latest matching run:',
          error
        );
      }

    } finally {
      this.syncingLatestRun = false;

      // טיפול באירועים שהתקבלו במהלך הסנכרון.
      if (!this.destroyed) {
        void this.syncLatestRun();
      }
    }
  }

  async search(queueIfBusy = false): Promise<void> {
    if (this.searching()) {
      if (queueIfBusy) this.searchPending = true;
      return;
    }

    do {
      this.searchPending = false;
      this.closeSlot();
      await this.loadRun(true);
    } while (this.searchPending);
  }

  private async loadRun(
    runNewSearch: boolean,
    preloadedRun?: SavedMatchingRun | null
  ): Promise<void> {
    const sequence = ++this.searchSequence;

    this.loading.set(true);
    this.searching.set(runNewSearch);
    this.error.set(null);

    this.showLoadingPanel.set(runNewSearch);

    const loadingTimer = runNewSearch
      ? undefined
      : setTimeout(() => {
        if (sequence === this.searchSequence && this.loading()) {
          this.showLoadingPanel.set(true);
        }
      }, 250);

    try {
      await this.matchingService.loadFarmTimezone();
      const run = runNewSearch
        ? await this.matchingService.searchAndSaveRun()
        : preloadedRun !== undefined
          ? preloadedRun
          : await this.matchingService.loadLatestRun();

      if (sequence !== this.searchSequence) return;

      this.results.set(run?.candidates ?? []);
      await this.refreshParentOfferStatuses();

      if (sequence !== this.searchSequence) return;

      this.lastRunAt.set(run?.completed_at ?? null);
      this.searched.set(run !== null);
      this.hasLoadedRun = true;

      this.runId.set(run?.id ?? null);
      this.runFreshness.set(null);
      this.isRunStale.set(run !== null);
      void this.checkRunFreshness();

      if (this.expandedSlotKey() && !this.selectedSlot()) {
        this.closeSlot();
      }
    } catch (error) {
      if (sequence !== this.searchSequence) return;

      console.error('Matching run request failed:', error);
      this.error.set(
        runNewSearch
          ? 'החיפוש לא הושלם. אפשר לנסות שוב.'
          : 'לא ניתן לטעון את תוצאות ההרצה האחרונה.'
      );
    } finally {
      if (loadingTimer !== undefined) {
        clearTimeout(loadingTimer);
      }

      if (sequence === this.searchSequence) {
        this.showLoadingPanel.set(false);
        this.loading.set(false);
        this.searching.set(false);

        void this.syncLatestRun();
      }
    }
  }

  queuePosition(candidate: WeeklyMatchingCandidate): number | null {
    if (candidate.request_source === 'external') {
      return this.externalEntries.find(
        entry => entry.id === candidate.request_id
      )?.position ?? null;
    }

    return this.priorityQueuePositions[candidate.request_id] ?? null;
  }

  matchesChildSearch(candidate: WeeklyMatchingCandidate): boolean {
    const query = this.childSearchText().trim().toLocaleLowerCase();
    return query.length > 0 && this.childName(candidate).toLocaleLowerCase().includes(query);
  }

  childName(candidate: WeeklyMatchingCandidate): string {
    if (candidate.request_source === 'external') {
      const request = this.externalEntries.find(entry => entry.id === candidate.request_id);
      return request
        ? `${request.first_name} ${request.last_name}`.trim()
        : 'בקשה חיצונית';
    }

    const request = this.internalEntries.find(entry => entry.id === candidate.request_id);
    return request
      ? this.childNamesById[request.child_uuid] ?? 'ילד/ה'
      : 'בקשה פנימית';
  }

  instructorName(instructorId: string): string {
    return this.instructors.find(instructor => instructor.id_number === instructorId)?.name || instructorId;
  }

  isExpired(startDate: string, startTime: string): boolean {
    return this.matchingService.isExpired(startDate, startTime);
  }

  dayName(day: number): string {
    return ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'][day] ?? String(day);
  }

  shortTime(value: string): string {
    return value?.slice(0, 5) ?? '';
  }

  dateLabel(value: string): string {
    const parts = value?.split('-');
    return parts?.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
  }

  priorityName(priority: number): string {
    return priority === 2 ? 'גבוהה' : priority === 1 ? 'בינונית' : 'נמוכה';
  }

  trackSlot(_: number, slot: MatchingSlot): string {
    return slot.key;
  }

  trackCandidate(_: number, candidate: WeeklyMatchingCandidate): string {
    return `${candidate.request_source}:${candidate.request_id}:${candidate.series_start_date}`;
  }
}
