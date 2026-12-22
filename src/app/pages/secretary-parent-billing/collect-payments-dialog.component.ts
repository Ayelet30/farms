import { CommonModule } from '@angular/common';
import { Component, Inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

type PaymentMethod = 'credit_card' | 'cash' | 'bank_transfer' | 'check';

@Component({
  selector: 'app-collect-payments-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dialog" dir="rtl">
      <h2>בדיקת החיובים לפני גבייה</h2>
      <div class="overview">
        <span>{{ rows.length }} חיובים מכל העמודים · {{ parentCount }} הורים</span>
        <strong>סה״כ {{ total / 100 | number:'1.2-2' }} ₪</strong>
      </div>
      <p *ngIf="data.imported">יש לוודא את המזהים והסכומים. אם אין כרטיס בתוקף יש לבחור במפורש כיצד התקבל התשלום.</p>
      <p *ngIf="manualCount">ל־{{ manualCount }} חיובים אין כרטיס בתוקף. מזומן נבחר עבורם מראש. יש לוודא שהתשלום התקבל לפני האישור.</p>
<div class="rows-scroll">

      <div class="row" *ngFor="let row of rows">
        <div class="info">
          <b>{{ row.parentName }}</b>
          <small>{{ row.period }}</small>
          <small *ngIf="data.imported" dir="ltr">{{ row.chargeId }}</small>
          <small class="warning" *ngIf="row.officeNote">קיימת הערת משרד</small>
          <span>{{ row.amountAgorot / 100 | number:'1.2-2' }} ₪</span>
        </div>

        <select [(ngModel)]="row.paymentMethod" [attr.aria-label]="'אמצעי תשלום עבור ' + row.parentName">
          <option *ngIf="data.imported" value="" disabled>בחירת אמצעי תשלום</option>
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
        <button type="button" class="primary" (click)="confirm()">אישור גבייה של {{ total / 100 | number:'1.2-2' }} ₪</button>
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

  constructor(
    private ref: MatDialogRef<CollectPaymentsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.rows = (data.charges ?? []).map((c: any) => ({
      ...c,
      paymentMethod: c.hasPaymentMethod && !c.hasExpiredPaymentMethod ? 'credit_card' : data.imported ? '' : 'cash',
      reference: '',
      checkNumber: '',
      shouldCreateInvoice: true,
    }));
    this.total = this.rows.reduce((sum, row) => sum + row.amountAgorot, 0);
    this.parentCount = new Set(this.rows.map(row => row.parentUid)).size;
    this.manualCount = this.rows.filter(row => row.paymentMethod === 'cash').length;
  }

  close() {
    this.ref.close(null);
  }

  confirm() {
    for (const row of this.rows) {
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
