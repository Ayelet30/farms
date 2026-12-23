import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, inject } from '@angular/core';
import { UiTipDirective } from '../../directives/ui-tip.directive';

let nextId = 0;

/**
 * טופס הוספה / עריכה פנימי (סבב 6ג; פיילוט: מגרשים בחווה).
 * נפתח בתוך אזור התוכן — מתחת לכותרת המסך ומעל הרשימה — לא בחלון קופץ ולא במגירה.
 * הרשימה נשארת גלויה מתחתיו, באותו אזור גלילה של המסך.
 *
 * אחריות הרכיב: מעטפת (רקע עדין, מסגרת, פינות, ריווח), כותרת, כפתור סגירה, הודעת שגיאה,
 * שורת פעולות (מימין: מידע / סטטוס, משמאל: כפתורים), התאמה למסך צר ופוקוס.
 * אחריות המסך: השדות, הנתונים, האימות, השמירה והביטול. הכפתורים — מחלקות הכפתורים המשותפות.
 *
 *   <app-inline-form [title]="…" [error]="error" [busy]="saving" (closed)="cancel()" (submitted)="save()">
 *     <div class="ui-form-row">
 *       <label class="ui-form-field">
 *         <span class="ui-form-label">שם<span class="ui-form-required" aria-hidden="true">*</span></span>
 *         <input class="ui-form-control" required [(ngModel)]="…">
 *       </label>
 *     </div>
 *     <div formMeta>…סטטוס…</div>
 *     <ng-container formActions>
 *       <button type="button" class="btn-cancel" (click)="cancel()">ביטול</button>
 *       <button type="submit" class="btn-primary" [disabled]="!canSave">שמירה</button>
 *     </ng-container>
 *   </app-inline-form>
 *
 * - המעטפת היא <form>: Enter בשדה טקסט שולח (submitted) — רק כשכפתור השמירה (type="submit") פעיל.
 *   המסך בודק תקינות גם בפונקציית השמירה.
 * - busy: aria-busy, וכפתור הסגירה מושבת (המסך משבית גם ביטול / שמירה).
 * - focus(): מעביר פוקוס לשדה הראשון ומביא את הטופס לתצוגה (למשל אחרי "עריכה" בכרטיס שבתחתית).
 */
@Component({
  selector: 'app-inline-form',
  standalone: true,
  imports: [UiTipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-inline-form-host' },
  template: `
    <form class="ui-inline-form" novalidate [attr.aria-labelledby]="titleId" [attr.aria-busy]="busy || null"
          (submit)="onSubmit($event)">
      <div class="ui-inline-form__head">
        <h2 class="ui-inline-form__title" [id]="titleId" tabindex="-1">{{ title }}</h2>
        <button type="button" class="btn-icon ui-inline-form__close" [attr.aria-label]="closeLabel" [uiTip]="closeLabel"
                [disabled]="busy" (click)="closed.emit()">
          <span class="ui-icon" aria-hidden="true">close</span>
        </button>
      </div>
      @if (error) {
        <p class="ui-inline-form__error" role="alert">{{ error }}</p>
      }
      <div class="ui-inline-form__body"><ng-content></ng-content></div>
      <div class="ui-inline-form__foot">
        <div class="ui-inline-form__meta"><ng-content select="[formMeta]"></ng-content></div>
        <div class="ui-inline-form__actions"><ng-content select="[formActions]"></ng-content></div>
      </div>
    </form>
  `,
})
export class InlineFormComponent {
  @Input() title = '';
  @Input() closeLabel = 'סגירה';
  @Input() busy = false;
  @Input() error: string | null = '';
  @Output() closed = new EventEmitter<void>();
  @Output() submitted = new EventEmitter<void>();

  readonly titleId = `ui-inline-form-${++nextId}`;
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.busy) this.submitted.emit();
  }

  /** פוקוס לשדה הראשון (או לכותרת) והבאת הטופס לתצוגה בתוך אזור הגלילה של המסך */
  focus(): void {
    const root = this.host.nativeElement;
    const field = root.querySelector<HTMLElement>(
      '.ui-inline-form__body :is(input, select, textarea, button):not([disabled]):not([type=hidden])',
    );
    const target = field ?? root.querySelector<HTMLElement>('.ui-inline-form__title');
    target?.focus({ preventScroll: true });
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }
}
