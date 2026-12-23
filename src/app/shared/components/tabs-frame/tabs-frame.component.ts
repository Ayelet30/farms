import { Component, Input } from '@angular/core';

/**
 * מסגרת לשוניות אחידה (נקודת הייחוס: הלשוניות של כרטיס ילד במסך "ילדים בחווה").
 * מסגרת אחת מקיפה את פס הלשוניות ואת התוכן שמתחתיו; הלשונית הפעילה ממשיכה את התוכן.
 * העיצוב מוגדר במקום אחד: src/styles/components/_surfaces.scss (ui-tabs-*)
 *
 *   <app-tabs-frame label="סטטוס בקשות">
 *     <button uiTab class="ui-tab" [class.active]="…" (click)="…">ממתינים <span class="ui-tab-count">2</span></button>
 *     <span tabsHint>לחצי על רשומה לפרטים ועריכה</span>     ← משפט הסבר, בתוך המסגרת
 *     <button tabsActions class="btn-primary">…</button>      ← פעולות בצד שמאל של הלשוניות
 *     … תוכן הלשונית הפעילה …
 *   </app-tabs-frame>
 *
 * [flush]  — בלי ריווח פנימי לתוכן (כשהתוכן מגיע עם ריווח משלו, למשל טבלה).
 * [fill]   — (סבב 6ג, אופציונלי) המעטפת ממלאת את הגובה הזמין במסך, עד הריווח התחתון של אזור התוכן.
 *            לרשימה ראשית בלבד. התוכן קובע מינימום: תוכן ארוך (פרטי רשומה) מאריך את המעטפת כרגיל.
 *            כדי שהטבלה תתכווץ לשטח שנשאר: class="ui-fill" על העוטפים שבין המעטפת לטבלה,
 *            ו־[fill] על app-data-table. פירוט: docs/UI_DESIGN_GUIDE.md, 4.3.
 */
@Component({
  selector: 'app-tabs-frame',
  standalone: true,
  host: { class: 'ui-tabs-frame-host', '[class.ui-tabs-frame-host--fill]': 'fill' },
  template: `
    <section class="ui-tabs-frame" [class.ui-tabs-frame--flush]="flush" dir="rtl">
      <div class="ui-tabs-bar">
        <nav class="ui-tabs" [attr.aria-label]="label || null">
          <ng-content select="[uiTab], .ui-tab"></ng-content>
        </nav>
        <div class="ui-tabs-side">
          <div class="ui-tabs-hint"><ng-content select="[tabsHint]"></ng-content></div>
          <div class="ui-tabs-actions"><ng-content select="[tabsActions]"></ng-content></div>
        </div>
      </div>
      <div class="ui-tabs-body"><ng-content></ng-content></div>
    </section>
  `,
})
export class TabsFrameComponent {
  @Input() label = '';
  @Input() flush = false;
  @Input() fill = false;
}
