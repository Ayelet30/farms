
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { FilterPanelComponent } from '../../shared/components/filter-panel/filter-panel.component';
import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  OnDestroy,
  computed,
  signal,
  inject,
  effect,
  untracked
} from '@angular/core';
import {
  MatchingService,
  ParentOfferEmailStatus
} from '../../services/matching.service';
import {
  dbTenant,
  ensureTenantContextReady
} from '../../services/legacy-compat';
import { ParentOffersManagementService } from '../../services/parent-offers-management.service';
import { MatchingBookingService } from '../../services/matching-booking.service';
import { UiDialogService } from '../../services/ui-dialog.service';
import { finalize, Subscription } from 'rxjs';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { A11yModule } from '@angular/cdk/a11y';
// כפתורי פעולה (שיבוץ / שליחת הצעה) — לא כפתורי רענון
import { ButtonLoadingContentComponent } from '../../waitlist/components/button-loading-content/button-loading-content.component';
type OfferStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'expired'
  | 'cancelled';

type OfferCategory =
  | 'all'
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'history';

interface OfferRecord {
  id: string;
  waitlist_entry_id: string;
  series_start_date: string;
  start_time: string;
  end_time: string;
  instructor_id: string;
  riding_type_id: string;
  slot_kind: 'existing_group' | 'new_slot';
  status: OfferStatus;
  processing_status: string | null;
  sent_at: string;
  expires_at: string;
  responded_at: string | null;
  updated_at: string | null;
  unavailable_date_note: string | null;
  unavailable_slot_note: string | null;
  closure_note: string | null;
  cancellation_reason: string | null;
  email_status: ParentOfferEmailStatus;
  email_sent_at: string | null;
  email_failure_reason: string | null;
}

interface OfferRow extends OfferRecord {
  childName: string;
  instructorName: string;
  childId: string | null;
  ridingTypeName: string;
}

@Component({
  selector: 'app-secretary-offers-management',
  standalone: true,
  imports: [ButtonLoadingContentComponent, PageHeaderComponent, FilterPanelComponent,
    CommonModule,
    A11yModule,
    LoadingPanelComponent
  ],
  templateUrl: './secretary-offers-management.html',
  styleUrl: './secretary-offers-management.scss'
})
export class SecretaryOffersManagement implements OnInit, OnDestroy {

  private readonly offersManagementService =
    inject(ParentOffersManagementService);

  private reloadRequested = false;
  private bookingInProgress = false;
  private bookingRefreshRequested = false;
  private destroyed = false;
  private readonly matchingBooking = inject(MatchingBookingService);
  private readonly matchingService = inject(MatchingService);
  private readonly ui = inject(UiDialogService);
  private bookingSubscription: Subscription | null = null;
  readonly processingOfferId = signal<string | null>(null);
  readonly bookingCheckingOfferId = signal<string | null>(null);
  readonly closingOfferId = signal<string | null>(null);
  readonly closureNote = signal('');
  readonly declinedByParent = signal(false);
  readonly closureError = signal<string | null>(null);
  readonly childSearch = signal('');
  readonly selectedDay = signal('all');
  readonly selectedInstructorId = signal('all');
  readonly filterInstructors = computed(() => {
    const byId = new Map<string, string>();
    for (const offer of this.offers()) {
      byId.set(offer.instructor_id, offer.instructorName);
    }
    return [...byId].map(([id_number, name]) => ({ id_number, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'he'));
  });


  constructor() {
    effect(() => {
      const version =
        this.offersManagementService.changesVersion();

      if (version > 0) {
        untracked(() => {
          if (this.bookingInProgress) {
            this.bookingRefreshRequested = true;
            return;
          }

          void this.loadOffers();
        });
      }
    });
  }



  readonly offers = signal<OfferRow[]>([]);
  readonly closingOffer = computed(() =>
    this.offers().find(
      offer => offer.id === this.closingOfferId()
    ) ?? null
  );
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly activeFilter = signal<OfferCategory>('accepted');

  readonly summary = computed(() => {
    const rows = this.offers();

    return {
      all: rows.length,
      pending: rows.filter(
        row => this.categoryOf(row) === 'pending'
      ).length,
      accepted: rows.filter(
        row => this.categoryOf(row) === 'accepted'
      ).length,
      declined: rows.filter(
        row => this.categoryOf(row) === 'declined'
      ).length,
      history: rows.filter(
        row => this.categoryOf(row) === 'history'
      ).length
    };
  });

  readonly visibleOffers = computed(() => {
    const category = this.activeFilter();
    const childQuery = this.childSearch().trim().toLocaleLowerCase();
    const day = this.selectedDay();
    const instructor = this.selectedInstructorId();

    return this.offers()
      .filter(offer =>
        (category === 'all' || this.categoryOf(offer) === category) &&
        (!childQuery || offer.childName.toLocaleLowerCase().includes(childQuery)) &&
        (instructor === 'all' || offer.instructor_id === instructor) &&
        (day === 'all' || this.dayOfWeek(offer.series_start_date) === Number(day))
      );
  });

  dayOfWeek(date: string): number {
    const [year, month, day] = date.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  }

  clearFilters(): void {
    this.childSearch.set('');
    this.selectedDay.set('all');
    this.selectedInstructorId.set('all');
  }

  get hasActiveFilters(): boolean {
    return this.selectedInstructorId() !== 'all' ||
      this.childSearch().trim() !== '' ||
      this.selectedDay() !== 'all';
  }
  canProcessOffer(offer: OfferRecord): boolean {
    const category = this.categoryOf(offer);

    return category === 'accepted' || category === 'pending';
  }
  async bookOffer(offer: OfferRow): Promise<void> {
    if (
      this.processingOfferId() ||
      !this.canProcessOffer(offer)
    ) {
      return;
    }

    if (!offer.childId) {
      await this.ui.alert(
        'פרטי הילד/ה אינם זמינים. יש לרענן את המסך.',
        'לא ניתן לשבץ'
      );
      return;
    }

    this.processingOfferId.set(offer.id);
    this.bookingCheckingOfferId.set(offer.id);
    this.bookingInProgress = true;
    this.bookingRefreshRequested = false;

    this.bookingSubscription =
      this.matchingBooking.openParentOffer({
        offerId: offer.id,
        requestId: offer.waitlist_entry_id,
        childId: offer.childId,
        date: offer.series_start_date,
        startTime: offer.start_time,
        endTime: offer.end_time,
        instructorId: offer.instructor_id,
        instructorName: offer.instructorName,
        ridingTypeId: offer.riding_type_id,
        ridingTypeName: offer.ridingTypeName,
        slotKind: offer.slot_kind

      }, () => {
        this.bookingCheckingOfferId.set(null);
      }).pipe(

        finalize(() => {
          this.processingOfferId.set(null);
          this.bookingCheckingOfferId.set(null);

          this.bookingInProgress = false;

          const shouldRefresh = this.bookingRefreshRequested;
          this.bookingRefreshRequested = false;

          if (shouldRefresh && !this.destroyed) {
            void this.loadOffers();
            void this.offersManagementService.reloadCount();
          }
        })

      ).subscribe({
        next: result => {
          if (
            result === 'saved' ||
            result === 'unavailable' ||
            result === 'closed' ||
            result === 'replaced'
          ) {
            this.bookingRefreshRequested = true;
          }
        },

        error: error => {
          console.error(
            'Failed opening parent offer booking:',
            error
          );

          void this.ui.alert(
            'לא ניתן לפתוח את השיבוץ. נסי שוב.',
            'שגיאה'
          );
        }
      });
  }

  startClosingOffer(offer: OfferRow): void {
    if (
      this.processingOfferId() ||
      !this.canProcessOffer(offer)
    ) {
      return;
    }

    this.closingOfferId.set(offer.id);
    this.closureNote.set('');
    this.declinedByParent.set(false);
    this.closureError.set(null);
  }

  requestCancelClosingOffer(): void {
    if (this.processingOfferId() !== null) {
      return;
    }

    this.cancelClosingOffer();
  }

  cancelClosingOffer(): void {
    this.closingOfferId.set(null);
    this.closureNote.set('');
    this.declinedByParent.set(false);
    this.closureError.set(null);
  }

  async confirmCloseOffer(offer: OfferRow): Promise<void> {
    if (
      this.processingOfferId() ||
      this.closingOfferId() !== offer.id
    ) {
      return;
    }

    if (!this.canProcessOffer(offer)) {
      this.closureError.set(
        'ההצעה כבר טופלה או אינה בתוקף.'
      );
      return;
    }

    const note = this.closureNote().trim();

    if (!note) {
      this.closureError.set('חובה להזין סיבת סגירה.');
      return;
    }

    const processingStatus = this.declinedByParent()
      ? 'declined'
      : 'closed';

    this.processingOfferId.set(offer.id);
    this.closureError.set(null);

    try {
      await ensureTenantContextReady();

      const { error } = await dbTenant().rpc(
        'parent_offer_close_processing',
        {
          p_offer_id: offer.id,
          p_processing_status: processingStatus,
          p_closure_note: note
        }
      );

      if (error) {
        throw error;
      }

      this.cancelClosingOffer();

      await this.loadOffers();
      await this.offersManagementService.reloadCount();

    } catch (error: any) {
      console.error('Failed closing parent offer:', error);

      this.closureError.set(
        error?.message || 'לא ניתן לסגור את ההצעה.'
      );

    } finally {
      this.processingOfferId.set(null);
    }
  }

  offerReason(offer: OfferRecord): string | null {
    if (offer.status === 'cancelled') {
      return offer.cancellation_reason;
    }

    if (offer.status === 'declined') {
      return offer.closure_note;
    }

    if (
      offer.status === 'accepted' &&
      offer.processing_status === 'unavailable'
    ) {
      return offer.unavailable_date_note ||
        offer.unavailable_slot_note;
    }

    if (
      offer.status === 'accepted' &&
      offer.processing_status === 'closed'
    ) {
      return offer.closure_note;
    }

    return null;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.bookingSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    void this.loadOffers();

    void this.offersManagementService.refreshTenant()
      .catch(error => {
        console.error(
          'Failed starting parent offers realtime:',
          error
        );
      });
  }

  setFilter(filter: OfferCategory): void {
    this.activeFilter.set(filter);
  }

  categoryOf(offer: OfferRecord): OfferCategory {
    if (
      offer.status === 'accepted' &&
      offer.processing_status === 'pending'
    ) {
      return 'accepted';
    }

    if (offer.status === 'pending') {
      return new Date(offer.expires_at).getTime() >
        this.matchingService.currentTime()
        ? 'pending'
        : 'history';
    }

    if (offer.status === 'declined') {
      return 'declined';
    }

    return 'history';
  }

  statusLabel(offer: OfferRecord): string {
    if (offer.status === 'pending') {
      return this.categoryOf(offer) === 'history'
        ? 'פג תוקף'
        : 'ממתינה';
    }

    if (offer.status === 'declined') {
      return 'נדחה';
    }

    if (offer.status === 'expired') {
      return 'פג תוקף';
    }

    if (offer.status === 'cancelled') {
      return 'בוטל';
    }

    switch (offer.processing_status) {
      case 'pending':
        return 'אושר';
      case 'booked':
        return 'שובץ';
      case 'unavailable':
        return 'לא זמין';
      case 'closed':
        return 'נסגר';
      default:
        return 'אושר';
    }
  }

  statusClass(offer: OfferRecord): string {
    switch (offer.status) {
      case 'pending':
        return this.categoryOf(offer) === 'history'
          ? 'status-inactive'
          : 'status-pending';

      case 'expired':
      case 'cancelled':
        return 'status-inactive';

      case 'declined':
        return 'status-declined';

      case 'accepted':
        switch (offer.processing_status) {
          case 'booked':
            return 'status-booked';

          case 'unavailable':
          case 'closed':
            return 'status-inactive';

          default:
            return 'status-accepted';
        }

      default:
        return 'status-inactive';
    }
  }

  lessonDate(date: string): string {
    const [year, month, day] = date.split('-').map(Number);

    const value = new Date(Date.UTC(year, month - 1, day));

    return new Intl.DateTimeFormat('he-IL', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      timeZone: 'UTC'
    }).format(value);
  }

  shortTime(value: string): string {
    return value.slice(0, 5);
  }

  dateTime(value: string | null): string {
    if (!value) return '—';

    return new Date(value).toLocaleString('he-IL', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  }

  trackOffer(_index: number, offer: OfferRow): string {
    return offer.id;
  }

  emailStatusLabel(offer: OfferRecord): string {

    switch (offer.email_status) {

      case 'sent':
        return 'מייל נשלח';

      case 'pending':
        return 'ממתין לשליחת מייל';

      case 'sending':
        return 'מייל בשליחה';

      case 'failed':
        return 'שליחת מייל נכשלה';

      case 'skipped':
        switch (offer.email_failure_reason) {

          case 'notify_email_disabled':
            return 'התראות מייל כבויות';

          case 'missing_parent_email':
            return 'חסרה כתובת מייל';

          case 'parent_inactive':
            return 'הורה לא פעיל';

          case 'offer_no_longer_active':
            return 'הצעה לא פעילה';

          case 'automatic_email_disabled':
            return 'דיוור אוטומטי כבוי';

          case 'offer_matching_no_longer_valid':
            return 'התאמה לא תקפה';

          default:
            return 'לא נשלח מייל';
        }

      default:
        return '';
    }
  }

  emailStatusClass(offer: OfferRecord): string {
    switch (offer.email_status) {
      case 'sent':
        return 'email-sent';

      case 'skipped':
        return offer.email_failure_reason === 'notify_email_disabled'
          ? 'email-skipped'
          : 'email-neutral';

      case 'failed':
        return 'email-failed';

      default:
        return 'email-waiting';
    }
  }
  async loadOffers(): Promise<void> {
    if (this.loading()) {
      this.reloadRequested = true;
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await ensureTenantContextReady();

      const db = dbTenant();

      const { data, error } = await db
        .from('parent_lesson_offers')
        .select(
          'id, waitlist_entry_id, series_start_date, start_time, end_time, instructor_id, riding_type_id, slot_kind, status, processing_status, sent_at, expires_at, responded_at, updated_at, unavailable_date_note, unavailable_slot_note, closure_note, cancellation_reason, email_status, email_sent_at, email_failure_reason'
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      const records = (data ?? []) as OfferRecord[];

      const rows: OfferRow[] = records.map(record => ({
        ...record,
        childName: '—',
        instructorName: '—',
        childId: null,
        ridingTypeName: '—'
      }));

      const requestIds = [
        ...new Set(records.map(row => row.waitlist_entry_id))
      ];

      if (requestIds.length) {
        const { data: entries, error: entriesError } = await db
          .from('waitlist_entries')
          .select('id, child_uuid')
          .in('id', requestIds);

        if (entriesError) throw entriesError;

        const typedEntries = (entries ?? []) as {
          id: string;
          child_uuid: string;
        }[];

        const childIds = [
          ...new Set(
            typedEntries
              .map(entry => entry.child_uuid)
              .filter(Boolean)
          )
        ];

        if (childIds.length) {
          const { data: children, error: childrenError } = await db
            .from('children')
            .select('child_uuid, first_name, last_name')
            .in('child_uuid', childIds);

          if (childrenError) throw childrenError;


          const typedChildren = (children ?? []) as {
            child_uuid: string;
            first_name: string | null;
            last_name: string | null;
          }[];

          const namesByChildId = new Map<string, string>(
            typedChildren.map(child => [
              child.child_uuid,
              [child.first_name, child.last_name]
                .filter(Boolean)
                .join(' ')
            ])
          );


          const requestNames = new Map(
            typedEntries.map(entry => [
              entry.id,
              namesByChildId.get(entry.child_uuid) || '—'
            ])
          );

          const childIdByRequest = new Map(typedEntries.map(entry => [entry.id, entry.child_uuid]));
          for (const row of rows) {
            row.childId = childIdByRequest.get(row.waitlist_entry_id) ?? null;
            row.childName =
              requestNames.get(row.waitlist_entry_id) || '—';
          }
        }
      }

      const instructorIds = [
        ...new Set(records.map(row => row.instructor_id))
      ];

      if (instructorIds.length) {
        const { data: instructors, error: instructorsError } =
          await db
            .from('instructors')
            .select('id_number, first_name, last_name')
            .in('id_number', instructorIds);

        if (instructorsError) throw instructorsError;


        const typedInstructors = (instructors ?? []) as {
          id_number: string;
          first_name: string | null;
          last_name: string | null;
        }[];

        const instructorNames = new Map<string, string>(
          typedInstructors.map(instructor => [
            instructor.id_number,
            [instructor.first_name, instructor.last_name]
              .filter(Boolean)
              .join(' ')
          ])
        );


        for (const row of rows) {
          row.instructorName =
            instructorNames.get(row.instructor_id) || '—';
        }
      }

      const ridingTypeIds = [...new Set(records.map(row => row.riding_type_id))];
      if (ridingTypeIds.length) {
        const { data: ridingTypes, error: ridingTypesError } = await db
          .from('riding_types')
          .select('id, name')
          .in('id', ridingTypeIds);
        if (ridingTypesError) throw ridingTypesError;
        const typedRidingTypes = (ridingTypes ?? []) as { id: string; name: string }[];
        const ridingTypeNames = new Map<string, string>(
          typedRidingTypes.map(ridingType => [ridingType.id, ridingType.name])
        );
        for (const row of rows) {
          row.ridingTypeName = ridingTypeNames.get(row.riding_type_id) ?? '—';
        }
      }

      this.offers.set(rows);

    } catch (error) {
      console.error('Failed loading parent offers:', error);
      this.errorMessage.set('לא ניתן לטעון את ההצעות. נסי שוב.');
    } finally {
      this.loading.set(false);

      if (this.reloadRequested) {
        this.reloadRequested = false;
        void this.loadOffers();
      }
    }
  }
}
