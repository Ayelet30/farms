import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { israelBillingDate, type ClosingLesson, type ClosingOffset } from '../../../../functions/src/parent-billing-run';

export function toggleSource(current: ReadonlySet<string>, source: string) {
  const next = new Set(current);
  if (next.has(source)) next.delete(source);
  else next.add(source);
  return next;
}

type Line = ClosingLesson & Partial<Pick<ClosingOffset,'amount'|'manual'>>;
const money = (value: number) => (value/100).toLocaleString('he-IL',{style:'currency',currency:'ILS'});

@Component({
  selector: 'app-closing-lessons',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (rows.length) {
      <section dir="rtl">
        <strong>{{ mode === 'receipt' ? 'תיעוד החזר בנקאי לשיעור ששולם' : 'ביטולים ששולמו בחודשים קודמים' }}</strong>
        @for (row of rows; track row.source) {
          <article>
            <b>{{row.childName}} · {{row.day | date:'dd.MM.yyyy'}} · {{money(row.original)}}</b>
            <span>{{row.note || 'ביטול ללא חיוב'}}</span>
            @if (row.prior) { <span>כבר קוזזו {{money(row.prior)}}</span> }
            @if (row.bankRef) {
              <span>החזר שתועד {{money(row.bankAmount)}} · אסמכתה {{row.bankRef}} · {{row.bankDate | date:'dd.MM.yyyy'}}</span>
            } @else if (row.pending) {
              <strong>דווח על החזר בנקאי. יש להשלים אסמכתה ותאריך בלבד. אין להחזיר שוב.</strong>
            }
            @if (row.reason) { <strong>{{row.reason}} · ללא קיזוז חדש</strong> }
            @if (row.amount) {
              @if (mode === 'preview') {
                <label><input type="checkbox" [checked]="checked.has(row.source)" (change)="toggle.emit(row.source)">
                  בדקתי שלא ניתן פיצוי או החזר נוסף ואני מאשרת קיזוז {{money(row.amount)}} מהיתרה המשפחתית</label>
              } @else {
                <span>קוזזו {{money(row.amount)}} בטיוטת דצמבר</span>
              }
            }
            @if (row.manual) { <strong>{{money(row.manual)}} להחזר ידני בלבד · אין העברה לינואר</strong> }
            @if (mode !== 'saved' && !row.bankRef && !row.reason && row.original > row.prior) {
              <button type="button" (click)="documentBank.emit(row)">תיעוד החזר שכבר בוצע</button>
            }
          </article>
        }
      </section>
    }`,
  styles: [`
    section { margin:.6rem 0; border:1px solid #ccdace; border-radius:10px; padding:.65rem; background:#f7faf7; color:#193e32 }
    article { display:grid; gap:.3rem; margin-top:.45rem; padding-top:.4rem; border-top:1px solid #dce5dc; font-size:.94rem }
    article strong { color:#86420e }
    input { accent-color:#21604c }
    button { justify-self:start; background:white; border:1px solid #749287; border-radius:.45rem; padding:.36rem .6rem; color:inherit; cursor:pointer }
  `]
})
export class ClosingLessonsComponent {
  @Input() rows: Line[] = [];
  @Input() mode: 'preview'|'receipt'|'saved' = 'preview';
  @Input() checked: ReadonlySet<string> = new Set();
  @Output() toggle = new EventEmitter<string>();
  @Output() documentBank = new EventEmitter<ClosingLesson>();
  money = money;
}

@Component({
  standalone: true, imports:[CommonModule, FormsModule],
  template: `
    <section dir="rtl">
      <h2>תיעוד העברה שכבר בוצעה</h2>
      <p>{{data.parent}} · {{row.childName}} · {{row.day | date:'dd.MM.yyyy'}}</p>
      <p>סכום ההחזר לשיעור זה <b>{{money(row.original-row.prior)}}</b></p>
      <p>התיעוד לא יעביר כסף ולא ישנה את היתרה. לאחריו יש לפתוח תצוגה מקדימה חדשה.</p>
      <label>אסמכתה בנקאית <input [(ngModel)]="reference" maxlength="64" dir="ltr" autocomplete="off"></label>
      <label>תאריך ההעברה <input type="date" [(ngModel)]="day" [min]="row.day" [max]="today"></label>
      <label><input type="checkbox" [(ngModel)]="confirmed"> אימתתי מול הבנק שההעברה בוצעה עבור שיעור זה</label>
      <footer>
        <button (click)="ref.close()">ביטול</button>
        <button [disabled]="!confirmed || !reference.trim() || !day || day < row.day || day > today"
          (click)="ref.close({reference:reference.trim(), day})">שמירת תיעוד בלבד</button>
      </footer>
    </section>`,
  styles:[`
    section { padding:1.25rem; color:#203c31 }
    h2 { margin:0 }
    label { display:block; margin:.8rem 0 }
    button,input { font:inherit; padding:.4rem; border-radius:.4rem; border:1px solid #9cb6a6 }
    footer { display:flex; gap:.6rem; justify-content:end }
    button:last-child { background:#205c47; color:white }
    button:disabled { opacity:.5 }
  `]
})
export class ClosingTransferDialog {
  readonly data = inject<{parent:string; row: ClosingLesson}>(MAT_DIALOG_DATA);
  readonly row = this.data.row;
  readonly ref = inject(MatDialogRef);
  readonly today = israelBillingDate();
  day = '';
  reference = '';
  confirmed = false;
  money = money;
}
