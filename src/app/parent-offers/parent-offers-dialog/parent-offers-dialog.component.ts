
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogRef
} from '@angular/material/dialog';

import {
  ParentOffersService,
  type ParentLessonOffer,
  type ParentOfferResponse
} from '../../services/parent-offers.service';

import {
  dbTenant,
  ensureTenantContextReady
} from '../../services/legacy-compat';

@Component({
  selector: 'app-parent-offers-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './parent-offers-dialog.component.html',
  styleUrls: ['./parent-offers-dialog.component.scss']
})
export class ParentOffersDialogComponent implements OnInit {

  readonly offers = signal<ParentLessonOffer[]>([]);
  readonly respondingOfferId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly childNames = signal<Record<string, string>>({});
  readonly instructorNames = signal<Record<string, string>>({});

  private readonly initialOffers =
    inject<ParentLessonOffer[]>(MAT_DIALOG_DATA);

  constructor(
    private readonly dialogRef: MatDialogRef<ParentOffersDialogComponent>,
    private readonly parentOffersService: ParentOffersService
  ) {
    this.offers.set([...this.initialOffers]);
  }

  ngOnInit(): void {
    void this.loadDisplayNames();
  }

  private async loadDisplayNames(): Promise<void> {
    try {
      await ensureTenantContextReady();

      const db = dbTenant();

      const requestIds = [
        ...new Set(this.offers().map(offer => offer.waitlist_entry_id))
      ];

      if (requestIds.length > 0) {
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
          ...new Set(typedEntries.map(entry => entry.child_uuid))
        ];

        if (childIds.length > 0) {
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
                .trim()
            ])
          );

          const names: Record<string, string> = {};

          for (const entry of typedEntries) {
            names[entry.id] =
              namesByChildId.get(entry.child_uuid) || 'ילד/ה';
          }

          this.childNames.set(names);
        }
      }

      const instructorIds = [
        ...new Set(this.offers().map(offer => offer.instructor_id))
      ];

      if (instructorIds.length > 0) {
        const { data: instructors, error: instructorsError } = await db
          .from('instructors')
          .select('id_number, first_name, last_name')
          .in('id_number', instructorIds);

        if (instructorsError) throw instructorsError;

        const names: Record<string, string> = {};

        for (const instructor of instructors ?? []) {
          names[instructor.id_number] = [
            instructor.first_name,
            instructor.last_name
          ].filter(Boolean).join(' ').trim();
        }

        this.instructorNames.set(names);
      }

    } catch (error) {
      console.error('Failed loading parent offer names:', error);
    }
  }

  childName(offer: ParentLessonOffer): string {
    return this.childNames()[offer.waitlist_entry_id] || 'ילד/ה';
  }

  instructorName(offer: ParentLessonOffer): string {
    return this.instructorNames()[offer.instructor_id] || 'לא צוין';
  }


  lessonDateLabel(date: string, time: string): string {
    const [year, month, day] = date.split('-').map(Number);

    const lessonDate = new Date(Date.UTC(year, month - 1, day));

    const days = [
      'ראשון',
      'שני',
      'שלישי',
      'רביעי',
      'חמישי',
      'שישי',
      'שבת'
    ];

    const dayName = days[lessonDate.getUTCDay()];

    const formattedDate =
      `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}`;

    return `יום ${dayName}, ${formattedDate} · ${time.slice(0, 5)}`;
  }

  

  dateLabel(date: string): string {
    const parts = date.split('-');

    return parts.length === 3
      ? `${parts[2]}/${parts[1]}/${parts[0]}`
      : date;
  }

  shortTime(time: string): string {
    return time.slice(0, 5);
  }

  expirationLabel(value: string): string {
    return new Date(value).toLocaleString('he-IL', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  }

  async respond(
    offer: ParentLessonOffer,
    response: ParentOfferResponse
  ): Promise<void> {

    if (this.respondingOfferId() !== null) return;

    this.respondingOfferId.set(offer.id);
    this.errorMessage.set(null);

    try {
      const result = await this.parentOffersService.respondToOffer(
        offer.id,
        response
      );

      // מסירים מהחלון רק הצעות שהשרת טיפל בהן
      this.offers.update(offers =>
        offers.filter(item => item.id !== offer.id)
      );

      if (result === 'expired') {
        this.errorMessage.set(
          'תוקף אחת ההצעות הסתיים ולכן לא ניתן היה להשיב עליה.'
        );
      }

      // סגירה רק לאחר שכל ההצעות טופלו
      if (this.offers().length === 0) {
        this.dialogRef.close();
      }

    } catch (error: any) {
      console.error('Failed responding to parent offer:', error);

      this.errorMessage.set(
        error?.message ??
        'לא ניתן לשמור את התשובה. יש לנסות שוב.'
      );

    } finally {
      this.respondingOfferId.set(null);
    }
  }

  trackOffer(
    _index: number,
    offer: ParentLessonOffer
  ): string {
    return offer.id;
  }
}
