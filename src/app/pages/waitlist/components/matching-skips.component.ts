import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import type { WeeklyMatchingCandidate } from '../../../services/matching.service';

type Candidate = Pick<WeeklyMatchingCandidate, 'warnings'>;

type Scope = 'slot' | 'child' | 'all';

function skipDates(
  candidates: readonly Candidate[],
  scope: 'slot' | 'all'
) {
  const dates = new Map<string, Set<string>>();

  for (const candidate of candidates) {
    for (const item of candidate.warnings) {
      if (
        item.severity !== 'skipped' &&
        item.severity !== 'warning'
      ) {
        continue;
      }

      const personal =
        item.reason === 'warning_child_temporary_conflict';

      if (scope === 'slot' && personal) {
        continue;
      }

      const reasons = dates.get(item.date) ?? new Set<string>();

      switch (item.reason) {
        case 'warning_temporary_lesson':
          reasons.add(
            'קיים שיעור חד־פעמי חופף בשעה זו.'
          );
          break;

        case 'warning_temporary_capacity':
          reasons.add(
            'אין מקום פנוי במועד זה.'
          );
          break;

        case 'warning_child_temporary_conflict':
          reasons.add(
            'לילד כבר יש שיעור חד־פעמי בשעה זו.'
          );
          break;

        default:
          reasons.add(
            item.message || 'המפגש לא יתקיים במועד זה.'
          );
      }

      dates.set(item.date, reasons);
    }
  }

  return [...dates]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, reasons]) => ({
      date,
      reasons: [...reasons]
    }));
}

@Component({
  selector: 'app-matching-skips',
  standalone: true,
  imports: [CommonModule],

  template: `
    <ng-container *ngIf="dates.length">

      <span *ngIf="compact" class="badge">
        {{ label }}
      </span>

      <details *ngIf="!compact">
        <summary>
          {{ label }} · הצגת פירוט
        </summary>

        <div
          class="item"
          *ngFor="let item of dates"
        >
          <strong>
            <bdi>{{ item.date | date: 'dd/MM/yyyy' }}</bdi>
            · דילוג
          </strong>

          <p *ngFor="let reason of item.reasons">
            {{ reason }}
          </p>
        </div>
      </details>

    </ng-container>
  `,

  styles: [`
    :host {
      display: block;
      font-size: 12px;
    }

    :host(:empty) {
      display: none;
    }

    .badge,
    summary {
      color: var(--color-secondary-700);
      font-weight: 700;
    }

    .badge,
    .item {
      background: var(--color-secondary-100);
      border-radius: 7px;
    }

    .badge {
      display: inline-block;
      padding: 3px 8px;
    }

    details {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-secondary-200);
    }

    summary {
      width: fit-content;
      cursor: pointer;
    }

    .item {
      margin-top: 10px;
      padding: 10px 12px;
      border-inline-start: 3px solid var(--color-secondary-500);
    }

    p {
      margin: 5px 0 0;
    }
  `]
})
export class MatchingSkipsComponent implements OnChanges {

  @Input() candidates: readonly Candidate[] = [];

  @Input() candidate?: Candidate;

  @Input() scope: Scope = 'all';

  @Input() compact = false;

  dates: ReturnType<typeof skipDates> = [];

  label = '';

  ngOnChanges(): void {
    if (this.scope === 'child') {
      const shared = new Set(
        skipDates(this.candidates, 'slot')
          .map(item => item.date)
      );

      this.dates = skipDates(
        this.candidate ? [this.candidate] : [],
        'all'
      ).filter(item => !shared.has(item.date));

    } else {
      this.dates = skipDates(
        this.candidate ? [this.candidate] : this.candidates,
        this.scope
      );
    }

    const count = this.dates.length;
    const extra = this.scope === 'child';

    this.label = count === 1
      ? (extra ? 'דילוג נוסף לילד' : 'דילוג אחד')
      : count + (
          extra
            ? ' דילוגים נוספים לילד'
            : ' דילוגים'
        );
  }
}