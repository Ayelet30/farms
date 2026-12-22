import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChildren, QueryList } from '@angular/core';

/** אפשרות בקבוצת בחירה. value — המזהה שהמסך מקבל; icon — שם אייקון Material Symbols (לא חובה). */
export interface SegmentOption<T = string> {
  value: T;
  label: string;
  icon?: string;
  disabled?: boolean;
}

/**
 * קבוצת בחירה משותפת (Segmented Control): מצבי תצוגה (יומי / שבועי / חודשי) או סינון מהיר
 * (החודש / חודש קודם / כל התקופה). רכיב תצוגה בלבד — בלי ערכים או לוגיקה עסקית:
 * המסך מעביר אפשרויות, בחירה נוכחית, ומקבל את אירוע השינוי.
 *
 *   <app-segmented label="תצוגת הלוח" [options]="viewOptions" [value]="currentView"
 *                  (valueChange)="changeView($event)" [disabled]="rangeLoading" />
 *
 * - value יכול להיות null (אף אפשרות לא פעילה — למשל טווח תאריכים ידני).
 * - נגישות: role="radiogroup" עם כפתורי role="radio" ו-aria-checked; תחנת Tab אחת לקבוצה,
 *   חיצים / Home / End עוברים ובוחרים (כמו קבוצת רדיו), Enter / רווח בוחרים.
 * - מידות קבועות: כל האפשרויות באותו רוחב (רוחב האפשרות הארוכה), והבחירה משנה רק צבעים.
 * - size="sm" — גובה 38px, ליד כפתורים רגילים (סרגל הלוח); ברירת המחדל 45px, ליד שדות סינון.
 */
@Component({
  selector: 'app-segmented',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-segmented-host' },
  template: `
    <div class="ui-segmented" role="radiogroup" [attr.aria-label]="label" [class.is-disabled]="disabled" [class.ui-segmented--sm]="size === 'sm'">
      @for (o of options; track o.value; let i = $index) {
        <button #opt type="button" role="radio" class="ui-segmented__option"
          [class.is-active]="o.value === value"
          [attr.aria-checked]="o.value === value"
          [attr.tabindex]="i === focusIndex ? 0 : -1"
          [disabled]="disabled || o.disabled"
          (click)="select(o)" (keydown)="onKey($event, i)">
          @if (o.icon) { <span class="ui-icon" aria-hidden="true">{{ o.icon }}</span> }
          <span class="ui-segmented__label" [attr.data-label]="o.label">{{ o.label }}</span>
        </button>
      }
    </div>
  `,
  styleUrls: ['./segmented.component.scss'],
})
export class SegmentedComponent<T = string> {
  @Input() options: SegmentOption<T>[] = [];
  @Input() value: T | null = null;
  @Input() label = '';
  @Input() disabled = false;
  /** md — 45px, כמו שדות הסינון (ברירת מחדל); sm — 38px, כמו כפתורים רגילים בסרגל כלים */
  @Input() size: 'md' | 'sm' = 'md';
  @Output() valueChange = new EventEmitter<T>();

  @ViewChildren('opt') private buttons!: QueryList<ElementRef<HTMLButtonElement>>;

  /** תחנת ה-Tab: האפשרות הפעילה, ואם אין — הראשונה שזמינה */
  get focusIndex(): number {
    const i = this.options.findIndex(o => o.value === this.value);
    return i >= 0 ? i : Math.max(0, this.options.findIndex(o => !o.disabled));
  }

  select(o: SegmentOption<T>): void {
    if (this.disabled || o.disabled || o.value === this.value) return;
    this.valueChange.emit(o.value);
  }

  onKey(e: KeyboardEvent, i: number): void {
    // RTL: חץ שמאלה = האפשרות הבאה (שמאלה במסך)
    const rtl = getComputedStyle((e.target as HTMLElement)).direction === 'rtl';
    const step: Record<string, number> = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowUp: -1 };
    let next = -1;
    if (e.key in step) next = this.nextEnabled(i, step[e.key]);
    else if (e.key === 'Home') next = this.nextEnabled(-1, 1);
    else if (e.key === 'End') next = this.nextEnabled(this.options.length, -1);
    if (next < 0) return;
    e.preventDefault();
    this.buttons.get(next)?.nativeElement.focus();
    this.select(this.options[next]);
  }

  private nextEnabled(from: number, dir: number): number {
    const n = this.options.length;
    for (let k = 1; k <= n; k++) {
      const j = ((from + dir * k) % n + n) % n;
      if (!this.options[j].disabled) return j;
    }
    return -1;
  }
}
