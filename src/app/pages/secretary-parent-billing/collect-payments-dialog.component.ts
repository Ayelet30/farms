import { CommonModule } from '@angular/common';
import { Component, Inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import type { CollectionBlock } from './collection-preview';

type PaymentMethod = 'credit_card' | 'cash' | 'bank_transfer' | 'check';

@Component({
  selector: 'app-collect-payments-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dialog" dir="rtl">
      <h2>בדיקת החיובים לפני גבייה</h2>
      @if (data.preview) {
        <div class="totals" aria-live="polite">
          <div><span>נבחרו {{ rows.length + blocked.length }} חיובים</span>
            <strong>{{ (total + blockedTotal) / 100 | number:'1.0-2' }} ₪</strong></div>
          <div class="held"><span>{{ blocked.length }} חסומים</span>
            <strong>{{ blockedTotal / 100 | number:'1.0-2' }} ₪</strong></div>
          <div class="ready"><span>{{ rows.length }} {{ overrideCount ? 'לאישור גבייה' : 'תקינים לגבייה' }}</span>
            <strong>{{ total / 100 | number:'1.0-2' }} ₪</strong></div>
        </div>
        @if (overrideCount) {
          <p role="status">מתוכם {{ overrideCount }} באישור חריגה ידני, בסך {{ overrideTotal / 100 | number:'1.0-2' }} ₪. טרם בוצעה גבייה.</p>
        }
      } @else {
      <div class="overview">
        <span>{{ rows.length }} חיובים מכל העמודים · {{ parentCount }} הורים</span>
        <strong>סה״כ {{ total / 100 | number:'1.2-2' }} ₪</strong>
      </div>
      }
      <div class="rows-scroll">
      @if (blocked.length) {
        <h3>חיובים לטיפול · לא יישלחו לגבייה</h3>
        @for (block of blocked; track block.chargeId) {
          <article class="held">
            <header><b>{{ block.parentName }}</b><strong>{{ block.amountAgorot / 100 | number:'1.0-2' }} ₪</strong></header>
            @for (issue of block.issues; track $index) {
              <div class="issue">
                @if (issue.childName) {<b>{{ issue.childName }}</b> · }
                @if (issue.day) {<bdi>{{ issue.day }}</bdi> · }
                {{ issue.reason }}
              </div>
            }
            <div class="help">
              <span>{{ block.instruction }}</span>
              <button type="button" (click)="resolve(block)">
                {{ block.action === 'recalculate' ? 'חישוב מחדש' : block.action === 'refresh' ? 'רענון הרשימה' : 'פירוט החיוב' }}
              </button>
              @if (data.preview && block.overrideFingerprint) {
                <button type="button" class="override" (click)="requestOverride(block)">לחייב בכל זאת</button>
              }
            </div>
          </article>
        }
      }
      @if (data.preview && rows.length) {<h3>חיובים לאישור · {{ parentCount }} הורים</h3>}
      <p *ngIf="data.imported">יש לוודא את המזהים והסכומים. אם אין כרטיס בתוקף יש לבחור במפורש כיצד התקבל התשלום.</p>
      @if (data.preview && !data.imported && needsMethod) {
        <p>לחיובים ללא כרטיס בתוקף יש לבחור אמצעי תשלום רק אם התשלום כבר התקבל.</p>
      }
      <p *ngIf="manualCount">ל־{{ manualCount }} חיובים אין כרטיס בתוקף. מזומן נבחר עבורם מראש. יש לוודא שהתשלום התקבל לפני האישור.</p>
      <div class="row" *ngFor="let row of rows">
        <div class="info">
          <b>{{ row.parentName }}</b>
          @if (row.overrideUntil) {
            <small class="warning">חריגה ידנית · בתוקף עד {{ row.overrideUntil | date:'HH:mm:ss' }}</small>
            <button type="button" class="undo" (click)="ref.close({undoId:row.chargeId})">ביטול החריגה ברשימה</button>
          }
          <small>{{ row.period }}</small>
          <small *ngIf="data.imported" dir="ltr">{{ row.chargeId }}</small>
          <small class="warning" *ngIf="row.officeNote">קיימת הערת משרד</small>
          <span>{{ row.amountAgorot / 100 | number:'1.2-2' }} ₪</span>
        </div>

        <select [(ngModel)]="row.paymentMethod" [attr.aria-label]="'אמצעי תשלום עבור ' + row.parentName">
          <option *ngIf="data.imported || data.preview" value="" disabled>בחירת אמצעי תשלום</option>
          <option value="credit_card" [disabled]="!row.hasPaymentMethod || row.hasExpiredPaymentMethod">
            אשראי
          </option>
          <option value="cash">מזומן</option>
          <option value="bank_transfer">העברה בנקאית</option>
          <option value="check">שיק</option>
        </select>

          <input
           class="reference-input"
               *ngIf="row.paymentMethod === 'bank_transfer'"
             [(ngModel)]="row.reference"
               placeholder="מספר אסמכתא"
                   />

       <input
               class="reference-input"
              *ngIf="row.paymentMethod === 'check'"
                   [(ngModel)]="row.checkNumber"
                 placeholder="מספר שיק"
                   />
        <label class="invoice-check">
          <input type="checkbox" [(ngModel)]="row.shouldCreateInvoice" />
          להפיק חשבונית/קבלה
        </label>
      </div>
      </div>

      <div class="error" *ngIf="error()">{{ error() }}</div>

      <div class="actions">
        <button type="button" (click)="close()">ביטול</button>
        @if (data.preview) {
          @if (blocked.length) {<button type="button" (click)="recheck()">בדיקה חוזרת</button>}
          @if (rows.length) {
            <button type="button" class="primary" dir="rtl" (click)="confirm()">
              {{ overrideCount ? 'אישור גבייה כולל חריגות' : rows.length === 1 ? 'אישור גביית החיוב התקין' : 'אישור גביית ' + rows.length + ' החיובים התקינים' }} — {{ total / 100 | number:'1.0-2' }} ₪
            </button>
          }
        } @else {
          <button type="button" class="primary" (click)="confirm()">אישור גבייה של {{ total / 100 | number:'1.2-2' }} ₪</button>
        }
      </div>
    </div>
  `,
  styles: [`
   .dialog {
  padding: 24px;
  font-family: Heebo, Arial, sans-serif;

  display: flex;
  flex-direction: column;

  max-height: 85vh;
  box-sizing: border-box;
}

    h2 {
      margin: 0 0 12px;
      color:#213d30;
    }
    .overview { display:flex; flex-wrap:wrap; gap:8px; justify-content:space-between; background:#e7f1e7; color:#214f37; padding:12px; border-radius:12px; }
    .totals { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; font-size:14px; }
    .totals > div { padding:10px 12px; border-radius:10px; background:#f1f4f3; color:#374943; }
    .totals strong { display:block; font-size:20px; }
    .totals .held,article.held { background:#fff6e6; color:#754110; }
    .totals .ready { background:#e3f3e9; color:#175c3c; }
    h3 { margin:18px 0 8px; font-size:16px; color:#263d32; }
    article { padding:12px 14px; border-radius:10px; margin-bottom:10px; border:1px solid #f2d7ad; }
    article header,.help { display:flex; gap:8px; align-items:center; justify-content:space-between; flex-wrap:wrap; }
    .issue,.help { font-size:14px; margin-top:6px; }
    .help { padding-top:8px; border-top:1px solid #ebd7b8; color:#453620; }
    .help span { flex:1 1 200px; }
    .help button { padding:6px 12px; color:#684013; border-color:#d7ac72; }
    .help .override { color:#922b17; border-color:#bc745b; }
    .undo { padding:0; border:0; text-decoration:underline; text-align:start; font-size:13px; }
    small { color:#56695f; }
    .warning,p { color:#865513; }
    p { font-size:14px; margin:8px 0; }

    .row {
      display: grid;
      grid-template-columns: minmax(120px,1fr) 144px 155px auto;
      gap:10px;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid #eee;
    }

    .info {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    select,
    input {
      height: 38px;
      border: 1px solid #ccc;
      border-radius: 8px;
      padding: 0 10px;
      box-sizing: border-box;
      min-width: 0;
    }
.reference-input {
  width: 100%;
}
    .invoice-check {
      grid-column:4;
      display: flex;
      gap: 6px;
      align-items: center;
      white-space: nowrap;
    }

   .actions {
  display: flex;
  justify-content: flex-start;
  gap: 10px;

  margin-top: 20px;
  padding-top: 16px;

  border-top: 1px solid #eee;
  direction: ltr;

  flex-shrink: 0;
}

    button {
      border-radius: 8px;
      background:white;
      border:1px solid #cbd8cd;
      font:inherit;
      color:var(--color-primary);
      padding: 8px 16px;
      font-weight: 700;
      cursor: pointer;
    }

    .primary {
      background:var(--color-primary);
      color: white;
    }
.rows-scroll {
  overflow-y: auto;
  overflow-x: hidden;

  flex: 1;
  min-height: 0;

  padding-left: 6px;
}
    .error {
      margin-top: 12px;
      color: #b42318;
      font-weight: 700;
    }
    @media (max-width:760px) {
      .totals { gap:4px; font-size:12px; }
      .totals > div { padding:6px; }
      .totals strong { font-size:16px; }
      .actions { margin-top:8px; gap:6px; padding-top:8px; }
      .primary { flex:1 0 100%; }
      .dialog { padding:14px; }
      .row { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
      .info { overflow-wrap:anywhere; }
      .invoice-check { grid-column:1/-1; }
      .reference-input { grid-column:1/-1; }
      .actions { flex-wrap:wrap; }
    }

  .primary:hover:not(:disabled) { background: var(--color-primary-hover); }
`],
})
export class CollectPaymentsDialogComponent {
  error = signal<string | null>(null);
  rows: any[];
  readonly total: number;
  readonly parentCount: number;
  readonly manualCount: number;
  readonly needsMethod: boolean;
  readonly blocked: CollectionBlock[];
  readonly blockedTotal: number;
  readonly overrideCount: number;
  readonly overrideTotal: number;

  constructor(
    readonly ref: MatDialogRef<CollectPaymentsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.blocked = data.blocked ?? [];
    this.blockedTotal = this.blocked.reduce((sum,b) => sum+b.amountAgorot,0);
    this.rows = (data.charges ?? []).map((c: any) => ({
      ...c,
      paymentMethod: c.hasPaymentMethod && !c.hasExpiredPaymentMethod ? 'credit_card' : (data.imported || data.preview) ? '' : 'cash',
      reference: '',
      checkNumber: '',
      shouldCreateInvoice: true,
    }));
    this.total = this.rows.reduce((sum, row) => sum + row.amountAgorot, 0);
    const overrides = this.rows.filter(row=>row.overrideUntil);
    this.overrideCount = overrides.length;
    this.overrideTotal = overrides.reduce((sum,row)=>sum+row.amountAgorot,0);
    this.parentCount = new Set(this.rows.map(row => row.parentUid)).size;
    this.manualCount = this.rows.filter(row => row.paymentMethod === 'cash').length;
    this.needsMethod = this.rows.some(row => !row.paymentMethod);
  }

  resolve(block: CollectionBlock) { this.ref.close({resolveId:block.chargeId}); }
  requestOverride(block: CollectionBlock) {
    if (this.data.preview && block.overrideFingerprint) this.ref.close({overrideChargeId:block.chargeId});
  }
  recheck() { this.ref.close({recheck:true}); }

  close() {
    this.ref.close(null);
  }

  confirm() {
    if (!this.rows.length) return;
    for (const row of this.rows) {
      if (row.overrideUntil && !(Date.parse(row.overrideUntil)>Date.now())) {
        this.error.set('אישור החריגה של '+row.parentName+' פג. יש לבטל את החריגה ברשימה ולבדוק שוב.');
        return;
      }
      if (!row.paymentMethod) {
        this.error.set('נדרש אמצעי תשלום לכל חיוב');
        return;
      }
      if (row.paymentMethod === 'bank_transfer' || row.paymentMethod === 'check') {
        if (row.paymentMethod === 'bank_transfer' && !String(row.reference || '').trim()) {
          this.error.set('חובה להזין מספר אסמכתא עבור העברה בנקאית');
          return;
        }
      }

      if (row.paymentMethod === 'check' && !String(row.checkNumber || '').trim()) {
        this.error.set('חובה להזין מספר שיק');
        return;
      }
    }

    this.ref.close({
      confirmed: true,
      rows: this.rows.map(row => ({
        ...row,
        reference: String(row.reference || '').trim() || null,
        checkNumber: String(row.checkNumber || '').trim() || null,
      })),
    });
  }
}

@Component({
  standalone:true,
  imports:[CommonModule,FormsModule],
  template:`
    <section dir="rtl">
      <h2>אישור חריגה לגבייה</h2>
      <strong>{{ block.parentName }} · {{ block.amountAgorot / 100 | number:'1.2-2' }} ₪</strong>
      <small>מזהה חיוב <bdi>{{ block.chargeId }}</bdi></small>
      <ul>
        @for (i of block.issues; track $index) {
          <li>{{ i.childName }} <bdi>{{ i.day }}</bdi> · {{ i.reason }}</li>
        }
      </ul>
      <label>סיבת החיוב למרות החריגה
        <textarea required maxlength="1000" rows="3" [(ngModel)]="reason" (ngModelChange)="accepted=false"></textarea>
      </label>
      <label class="consent">
        <input type="checkbox" [(ngModel)]="accepted" [disabled]="!reason.trim()">
        <span>בדקתי את כל החריגות ואני מאשרת לגבות מ{{ block.parentName }} בדיוק
          {{ block.amountAgorot / 100 | number:'1.2-2' }} ₪ למרות הפערים המפורטים.</span>
      </label>
      <p>האישור יתועד על שמך ויהיה תקף ל־10 דקות ולשימוש אחד. הגבייה תדרוש אישור נפרד של הרשימה. לוח השיעורים, השכר והזכאות להשלמה יישארו ללא שינוי.</p>
      <footer>
        <button type="button" (click)="ref.close()">ביטול</button>
        <button type="button" [disabled]="!accepted || !reason.trim()" (click)="confirm()">אישור החריגה וחזרה לרשימה</button>
      </footer>
    </section>
  `,
  styles:[`
    section { padding:20px; color:#263d32; font:15px/1.5 Heebo,Arial,sans-serif; }
    h2 { margin:0 0 8px; font-size:21px; }
    strong { font-size:18px; }
    small { display:block; color:#526359; overflow-wrap:anywhere; }
    ul { padding:12px 28px 12px 10px; border-radius:10px; background:#fff4df; color:#753c10; }
    textarea { display:block; width:100%; box-sizing:border-box; padding:8px; border:1px solid #899e90; border-radius:8px; font:inherit; }
    .consent,footer { display:flex; gap:8px; margin-top:12px; align-items:baseline; }
    p { font-size:14px; color:#43564d; }
    footer { flex-wrap:wrap; justify-content:flex-end; }
    button { font:inherit; font-weight:600; cursor:pointer; border:1px solid #a7b8ae; border-radius:8px; padding:7px 12px; background:white; }
    button:last-child { background:#843b21; color:white; }
    button:disabled { opacity:.5; cursor:default; }
  `],
})
export class CollectionOverrideDialog {
  reason='';
  accepted=false;
  constructor(readonly ref: MatDialogRef<CollectionOverrideDialog>, @Inject(MAT_DIALOG_DATA) readonly block: CollectionBlock) {}
  confirm() {
    if (this.accepted && this.reason.trim() && this.reason.length<=1000) {
      this.ref.close({confirmed:true,reason:this.reason.trim()});
    }
  }
}
