import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { UiTipDirective } from '../../directives/ui-tip.directive';

/**
 * פאנל הסינון היחיד במערכת (נקודת הייחוס: תיבת הסינון במסך "רשימת המתנה").
 * כל מסך מעביר את השדות שלו כתוכן:
 *
 *   <app-filter-panel [active]="hasFilters" [resultCount]="rows.length" (clear)="clearFilters()">
 *     <label class="ui-filter-field ui-filter-field--wide"><span>חיפוש</span>
 *       <span class="ui-search"><span class="ui-icon">search</span><input type="search"></span>
 *     </label>
 *     <label class="ui-filter-field"><span>סטטוס</span><select>…</select></label>
 *   </app-filter-panel>
 *
 * סינון נוסף (שדות שנפתחים בתוך אותה תיבה):
 *   <app-filter-panel [moreToggle]="true" [expanded]="filtersExpanded" (expandedChange)="filtersExpanded = $event" [moreCount]="extraCount">
 *     …שדות קבועים…
 *     @if (filtersExpanded) { …שדות נוספים… }
 *   </app-filter-panel>
 *   הכפתור מובנה: "סינון נוסף" כשהשדות סגורים, "הסתר סינון" כשהם פתוחים. הכיתוב
 *   ו-aria-expanded נגזרים מ-[expanded] (המצב של המסך) — אין מצב כפול. הסתרת השדות לא מאפסת ערכים.
 *
 * שתי גרסאות (סבב 6א):
 *   variant="primary" (ברירת מחדל) — הסינון הראשי של מסך ראשי: תיבה בהירה עם מסגרת דקה.
 *   variant="compact" — סינון פנימי בתוך כרטיס, חלון, מגירה או לשונית פנימית:
 *     בלי מסגרת, רקע, צל או קו מפריד. בוחרים לפי התפקיד ולא לפי המיקום בקוד.
 *
 * שורת סיכום מתחת לתיבה (בלי מסגרת): תגיות הסינון הפעיל מימין, מספר התוצאות משמאל.
 *   <div filterTags>…כפתורי .filter-chip…</div>   — אופציונלי; השורה נעלמת כשאין תגיות ואין מספר.
 * כפתור אייקון נוסף בפאנל (למשל "שמירת סינון קבוע"): <button filterActions class="ui-filter-icon" uiTip aria-label="…">
 *
 * - במחשב השדות בשורה אחת; [expanded]=true מאפשר שורות נוספות (סינון נוסף פתוח).
 * - כפתור ניקוי הסינון אחיד בכל המערכת: אייקון בלבד (ריבוע בגובה השדות),
 *   הכיתוב "ניקוי סינון" ב-tooltip וב-aria-label. השטח שהתפנה עובר לשדות.
 * - מספר התוצאות מוצג רק כשמופעל סינון ([active]); [resultText] מחליף את הנוסח (למשל "33 מתוך 64 ילדים").
 * העיצוב מוגדר ב-src/styles/components/_search-filter.scss.
 */
@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [MatIconModule, UiTipDirective],
  template: `
    <section class="ui-filter-panel" [class.ui-filter-panel--compact]="variant === 'compact'" [class.is-expanded]="expanded" dir="rtl">
      <div class="ui-filter-grid" [class.ui-filter-grid--columns]="!!columns" [style.--filter-columns]="columns || null">
        <ng-content></ng-content>
        <div class="ui-filter-actions">
          <ng-content select="[filterActions]"></ng-content>
          @if (moreToggle) {
            <button type="button" class="ui-filter-more" [attr.aria-expanded]="expanded"
              (click)="expandedChange.emit(!expanded)">
              <mat-icon>tune</mat-icon>
              <!-- שני הכיתובים תופסים את אותו מקום: רוחב הכפתור לא משתנה בהחלפה -->
              <span class="ui-filter-more__labels">
                <span [class.is-off]="expanded" [attr.aria-hidden]="expanded || null">סינון נוסף{{ moreCount ? ' (' + moreCount + ')' : '' }}</span>
                <span [class.is-off]="!expanded" [attr.aria-hidden]="!expanded || null">הסתר סינון</span>
              </span>
            </button>
          }
          @if (showClear) {
            <button type="button" class="ui-filter-clear" aria-label="ניקוי סינון" uiTip (click)="clear.emit()">
              <span class="ui-icon" aria-hidden="true">filter_alt_off</span>
            </button>
          }
        </div>
      </div>
      <ng-content select="[filterFooter]"></ng-content>
    </section>
    <div class="ui-filter-summary">
      <div class="ui-filter-tags"><ng-content select="[filterTags]"></ng-content></div>
      <p class="ui-filter-count" role="status" aria-live="polite">{{ countText }}</p>
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; margin-block-end: var(--filter-after); }
    :host .ui-filter-panel--compact { border-block-end: 0; }
    .ui-filter-actions:empty { display: none; }
    .ui-filter-more__labels { display: inline-grid; }
    .ui-filter-more__labels > span { grid-area: 1 / 1; text-align: center; }
    .ui-filter-more__labels > .is-off { visibility: hidden; }
  `],
})
export class FilterPanelComponent {
  /** האם מופעל כרגע סינון (שונה מברירת המחדל) */
  @Input() active = false;
  /** מספר התוצאות הכולל לפי הסינון הנוכחי */
  @Input() resultCount: number | null = null;
  /** טקסט חלופי לשורת התוצאות (מוצג רק כש-active) */
  @Input() resultText: string | null = '';
  @Input() showClear = true;
  /** סינון נוסף פתוח — מותר לתיבה להתרחב לשורות נוספות */
  @Input() expanded = false;
  /** מציג את כפתור "סינון נוסף" / "הסתר סינון" (מחליף את מצב [expanded] דרך expandedChange) */
  @Input() moreToggle = false;
  /** מספר שדות הסינון הנוסף שמופעלים — מוצג בסוגריים כשהשדות סגורים */
  @Input() moreCount: number | null = null;
  @Output() expandedChange = new EventEmitter<boolean>();
  /** פריסת עמודות מותאמת (grid-template-columns). ריק = שורה אחת גמישה */
  @Input() columns = '';
  @Output() clear = new EventEmitter<void>();
  /** primary = סינון ראשי במסך ראשי; compact = סינון פנימי (כרטיס / חלון / לשונית פנימית) */
  @Input() variant: 'primary' | 'compact' = 'primary';

  get countText(): string {
    if (!this.active) return '';
    if (this.resultText) return this.resultText;
    const n = this.resultCount;
    if (n === null || n === undefined) return '';
    if (n === 0) return 'לא נמצאו תוצאות בהתאם לסינון שנבחר';
    if (n === 1) return 'נמצאה תוצאה אחת בהתאם לסינון שנבחר';
    return `נמצאו ${n} תוצאות בהתאם לסינון שנבחר`;
  }
}