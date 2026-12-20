import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';

/**
 * פאנל הסינון היחיד במערכת (נקודת הייחוס: תיבת הסינון במסך "רשימת המתנה").
 * כל מסך מעביר את השדות שלו כתוכן:
 *
 *   <app-filter-panel [active]="hasFilters" [resultCount]="rows.length" (clear)="clearFilters()">
 *     <label class="ui-filter-field ui-filter-field--wide"><span>חיפוש</span>
 *       <span class="ui-search"><span class="ui-icon">search</span><input type="search"></span>
 *     </label>
 *     <label class="ui-filter-field"><span>סטטוס</span><select>…</select></label>
 *     <button filterActions class="btn-secondary">סינון נוסף</button>
 *   </app-filter-panel>
 *
 * - במחשב השדות בשורה אחת; [expanded]=true מאפשר שורות נוספות (סינון נוסף פתוח).
 * - כפתור ניקוי הסינון אחיד בכל המערכת: אייקון בלבד (ריבוע בגובה השדות),
 *   הכיתוב "ניקוי סינון" ב-tooltip וב-aria-label. השטח שהתפנה עובר לשדות.
 * - שורת מספר התוצאות מוצגת רק כשמופעל סינון ([active]).
 * העיצוב מוגדר ב-src/styles/components/_search-filter.scss.
 */
@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [MatTooltipModule],
  template: `
    <section class="ui-filter-panel" [class.is-expanded]="expanded" dir="rtl">
      <div class="ui-filter-grid" [class.ui-filter-grid--columns]="!!columns" [style.--filter-columns]="columns || null">
        <ng-content></ng-content>
        <div class="ui-filter-actions">
          <ng-content select="[filterActions]"></ng-content>
          @if (showClear) {
            <button type="button" class="ui-filter-clear" matTooltip="ניקוי סינון" aria-label="ניקוי סינון"
              (click)="clear.emit()">
              <span class="ui-icon" aria-hidden="true">filter_alt_off</span>
            </button>
          }
        </div>
      </div>
      @if (countText) {
        <p class="ui-filter-count" role="status">{{ countText }}</p>
      }
      <ng-content select="[filterFooter]"></ng-content>
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .ui-filter-actions:empty { display: none; }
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
  /** פריסת עמודות מותאמת (grid-template-columns). ריק = שורה אחת גמישה */
  @Input() columns = '';
  @Output() clear = new EventEmitter<void>();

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
