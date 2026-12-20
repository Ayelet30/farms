import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * פאנל הסינון היחיד במערכת (העיצוב של "התאמות שיעורים" ברשימת המתנה).
 * כל מסך מעביר את השדות שלו כתוכן:
 *
 *   <app-filter-panel [resultText]="…" (clear)="clearFilters()">
 *     <label class="ui-filter-field"><span>חיפוש</span>
 *       <span class="ui-search"><span class="ui-icon">search</span><input type="search"></span>
 *     </label>
 *     <label class="ui-filter-field"><span>סטטוס</span><select>…</select></label>
 *     <button filterActions class="btn-secondary">פעולה נוספת</button>
 *   </app-filter-panel>
 *
 * העיצוב מוגדר ב-src/styles/components/_search-filter.scss.
 */
@Component({
  selector: 'app-filter-panel',
  standalone: true,
  template: `
    <section class="ui-filter-panel" dir="rtl">
      <div class="ui-filter-grid" [style.--filter-columns]="columns || null">
        <ng-content></ng-content>
        <div class="ui-filter-actions">
          <ng-content select="[filterActions]"></ng-content>
          @if (showClear) {
            <button type="button" class="ui-filter-clear" (click)="clear.emit()">
              {{ clearLabel }}
            </button>
          }
        </div>
      </div>
      @if (resultText) {
        <p class="ui-filter-count" role="status">{{ resultText }}</p>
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
  /** שורת תוצאות מתחת לשדות, למשל "נמצאו 4 רשומות". ריק = לא מוצג */
  @Input() resultText: string | null = '';
  @Input() showClear = true;
  @Input() clearLabel = 'ניקוי סינון';
  /** פריסת עמודות מותאמת (grid-template-columns). ריק = אוטומטי */
  @Input() columns = '';
  @Output() clear = new EventEmitter<void>();
}
