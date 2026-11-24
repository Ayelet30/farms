
import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  computed,
  signal,
  inject,
  effect,
  untracked
} from '@angular/core';

import {
  dbTenant,
  ensureTenantContextReady
} from '../../services/legacy-compat';
import { ParentOffersManagementService } from '../../services/parent-offers-management.service';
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
  status: OfferStatus;
  processing_status: string | null;
  sent_at: string;
  expires_at: string;
  responded_at: string | null;
}

interface OfferRow extends OfferRecord {
  childName: string;
  instructorName: string;
}

@Component({
  selector: 'app-secretary-offers-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './secretary-offers-management.html',
  styleUrl: './secretary-offers-management.scss'
})
export class SecretaryOffersManagement implements OnInit {

  private readonly offersManagementService =
    inject(ParentOffersManagementService);

  private reloadRequested = false;


  constructor() {
    effect(() => {
      const version =
        this.offersManagementService.changesVersion();

      if (version > 0) {
        untracked(() => {
          void this.loadOffers();
        });
      }
    });
  }



  readonly offers = signal<OfferRow[]>([]);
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
    const filter = this.activeFilter();

    return this.offers()
      .filter(row =>
        filter === 'all' || this.categoryOf(row) === filter
      )
      .sort((a, b) => {
        if (filter === 'all') {
          const aUrgent =
            this.categoryOf(a) === 'accepted' ? 0 : 1;
          const bUrgent =
            this.categoryOf(b) === 'accepted' ? 0 : 1;

          if (aUrgent !== bUrgent) {
            return aUrgent - bUrgent;
          }
        }

        return b.sent_at.localeCompare(a.sent_at);
      });
  });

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
      return new Date(offer.expires_at).getTime() > Date.now()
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
        : 'ממתין לתשובה';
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
        return 'טופל';
      default:
        return 'אושר';
    }
  }

  statusClass(offer: OfferRecord): string {
    switch (this.categoryOf(offer)) {
      case 'accepted':
        return 'status-accepted';
      case 'pending':
        return 'status-pending';
      case 'declined':
        return 'status-declined';
      default:
        return 'status-history';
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

  get hasActiveFilters(): boolean {
    return (
      this.selectedInstructorId() !== 'none' ||
      this.childSearch().trim() !== ''||
      this.selectedDay()!== 'all'
    );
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
          'id, waitlist_entry_id, series_start_date, start_time, end_time, instructor_id, status, processing_status, sent_at, expires_at, responded_at'
        )
        .order('sent_at', { ascending: false });

      if (error) throw error;

      const records = (data ?? []) as OfferRecord[];

      const rows: OfferRow[] = records.map(record => ({
        ...record,
        childName: '—',
        instructorName: '—'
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

          for (const row of rows) {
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
