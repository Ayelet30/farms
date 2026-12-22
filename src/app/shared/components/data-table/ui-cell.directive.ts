import { Directive, Input, TemplateRef } from '@angular/core';

/** הקשר של תבנית תא / תבנית פעולות: let-row (ברירת מחדל) */
export interface UiCellContext<T = any> {
  $implicit: T;
  row: T;
  index: number;
}

/**
 * תבנית תצוגה לתא בעמודה אחת:
 *   <ng-template uiCell="createdAt" let-row>{{ row.createdAt | date }}</ng-template>
 * עמודה בלי תבנית מציגה את row[field ?? id] כטקסט.
 */
@Directive({ selector: 'ng-template[uiCell]', standalone: true })
export class UiCellDirective<T = any> {
  @Input('uiCell') columnId = '';
  constructor(public readonly template: TemplateRef<UiCellContext<T>>) {}
  static ngTemplateContextGuard<T>(_d: UiCellDirective<T>, ctx: unknown): ctx is UiCellContext<T> { return true; }
}

/**
 * תבנית עמודת הפעולות (mode="actions"):
 *   <ng-template uiRowActions let-row><button …>…</button></ng-template>
 * הפעולות והלוגיקה שלהן נשארות במסך.
 */
@Directive({ selector: 'ng-template[uiRowActions]', standalone: true })
export class UiRowActionsDirective<T = any> {
  constructor(public readonly template: TemplateRef<UiCellContext<T>>) {}
  static ngTemplateContextGuard<T>(_d: UiRowActionsDirective<T>, ctx: unknown): ctx is UiCellContext<T> { return true; }
}
