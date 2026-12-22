import { Directive, ElementRef, Input, OnChanges, OnDestroy, OnInit, inject } from '@angular/core';
import { MAT_TOOLTIP_DEFAULT_OPTIONS, MatTooltip, MatTooltipDefaultOptions } from '@angular/material/tooltip';

/**
 * ברירות המחדל של כל ה-Tooltip במערכת (matTooltip ו-uiTip) — מוגדרות פעם אחת ב-app.config:
 *   { provide: MAT_TOOLTIP_DEFAULT_OPTIONS, useValue: UI_TOOLTIP_DEFAULTS }
 * מעל הרכיב וממורכז; כשאין מקום מעליו, Material עובר אוטומטית מתחת (מיקום גמיש של CDK Overlay).
 * ה-Tooltip נפתח בשכבת overlay של המסמך, ולכן לא נחתך בתוך טבלה, חלונית או אזור גלילה.
 */
export const UI_TOOLTIP_DEFAULTS: MatTooltipDefaultOptions = {
  position: 'above',
  showDelay: 350,
  hideDelay: 0,
  touchendHideDelay: 1500,
  disableTooltipInteractivity: true,
};

/**
 * Tooltip אחיד לכפתורי אייקון (ולכל רכיב שצריך הסבר קצר).
 *
 *   <button type="button" class="btn-icon" aria-label="עריכת פרטים" uiTip><span class="ui-icon" aria-hidden="true">edit</span></button>
 *   <button type="button" class="btn-icon" uiTip="צפייה בפרטים">…</button>
 *
 * - בלי טקסט: הטקסט נלקח מ-aria-label (ומתעדכן כשהוא משתנה, למשל "פתח / סגור תפריט").
 * - עם טקסט ובלי aria-label: הטקסט נקבע גם כשם הנגיש.
 * - title מקומי מוסר, כדי שלא יופיע Tooltip כפול של הדפדפן.
 * - מופיע גם בפוקוס מהמקלדת, ונסגר ב-Escape / ביציאה (התנהגות MatTooltip).
 * - כפתור disabled לא מקבל אירועי עכבר: כדי להסביר למה הוא מנוטרל, עוטפים ב-<span uiTip="…">.
 */
@Directive({
  selector: '[uiTip]',
  standalone: true,
  hostDirectives: [{ directive: MatTooltip, inputs: ['matTooltipDisabled: uiTipDisabled', 'matTooltipPosition: uiTipPosition'] }],
})
export class UiTipDirective implements OnInit, OnChanges, OnDestroy {
  @Input() uiTip: string | null | undefined = '';

  private readonly tooltip = inject(MatTooltip);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly defaults = inject(MAT_TOOLTIP_DEFAULT_OPTIONS, { optional: true });
  private observer?: MutationObserver;

  ngOnInit(): void {
    // ללא provider גלובלי (למשל בבדיקות יחידה) — אותה ברירת מחדל
    if (!this.defaults) this.tooltip.position = UI_TOOLTIP_DEFAULTS.position!;
    const title = this.host.getAttribute('title');
    if (title) {
      this.host.removeAttribute('title');
      if (!this.host.getAttribute('aria-label') && !this.uiTip) this.host.setAttribute('aria-label', title);
    }
    this.sync();
    this.observer = new MutationObserver(() => this.sync());
    this.observer.observe(this.host, { attributes: true, attributeFilter: ['aria-label', 'title'] });
  }

  ngOnChanges(): void {
    this.sync();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  private sync(): void {
    if (this.host.hasAttribute('title')) this.host.removeAttribute('title');
    const aria = this.host.getAttribute('aria-label');
    // שם נגיש מה-uiTip רק כשאין aria-label משלו (ואז הוא מתעדכן יחד עם הטקסט)
    if (this.uiTip && (!aria || this.ownsAria) && aria !== this.uiTip) {
      this.ownsAria = true;
      this.host.setAttribute('aria-label', this.uiTip);
    }
    const text = (this.uiTip || this.host.getAttribute('aria-label') || '').trim();
    if (this.tooltip.message !== text) this.tooltip.message = text;
  }

  private ownsAria = false;
}
