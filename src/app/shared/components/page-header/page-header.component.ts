import { Component, Input } from '@angular/core';

/**
 * כותרת מסך אחידה (נקודת הייחוס: "ילדים בחווה").
 * העיצוב מוגדר במקום אחד: src/styles/components/_page-header.scss
 *
 *   <app-page-header icon="child_care" title="ילדים בחווה" subtitle="…">
 *     <span headerMeta>2 מתוך 4 מדריכים</span>            ← לצד הכותרת
 *     <span headerSubtitle>…</span>                         ← תוכן נוסף בשורת המשנה
 *     <button headerActions class="btn-add">…</button>    ← כפתורים בצד שמאל
 *     <span headerNote>עודכן ב-15:21</span>                ← משפט קטן מתחת לכפתורים
 *     <img headerAside src="…" alt="">                      ← תוכן אחר בצד שמאל (תמונה, בורר)
 *     <div headerBelow>…</div>                              ← שורה נפרדת מתחת לכותרת
 *   </app-page-header>
 *
 * icon: שם אייקון של Material Symbols, או horse / rider לאייקונים הייעודיים —
 * אותו אייקון שמופיע למסך בתפריט הצד.
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  host: { class: 'ui-page-head-host' },
  template: `
    <header class="ui-page-head" dir="rtl">
      @if (icon) {
        <span class="ui-page-head__symbol" aria-hidden="true">
          @if (icon === 'horse' || icon === 'rider') {
            <span class="ui-icon" [class.ui-icon-horse]="icon === 'horse'" [class.ui-icon-rider]="icon === 'rider'"></span>
          } @else {
            <span class="ui-icon">{{ icon }}</span>
          }
        </span>
      }
      <div class="ui-page-head__titles">
        <div class="ui-page-head__title-row">
          <h2 class="ui-page-head__title">{{ title }}</h2>
          <ng-content select="[headerMeta]"></ng-content>
        </div>
        @if (subtitle) {
          <p class="ui-page-head__subtitle">{{ subtitle }}</p>
        }
        <div class="ui-page-head__subtitle-extra"><ng-content select="[headerSubtitle]"></ng-content></div>
      </div>
      <div class="ui-page-head__aside">
        <div class="ui-page-head__actions"><ng-content select="[headerActions]"></ng-content></div>
        <div class="ui-page-head__note"><ng-content select="[headerNote]"></ng-content></div>
        <ng-content select="[headerAside]"></ng-content>
      </div>
    </header>
    <div class="ui-page-head__below"><ng-content select="[headerBelow]"></ng-content></div>
  `,
})
export class PageHeaderComponent {
  @Input() icon = '';
  @Input() title = '';
  @Input() subtitle = '';
}
