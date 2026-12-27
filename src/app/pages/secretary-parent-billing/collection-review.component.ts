import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { dbTenant, onTenantChange, requireTenant } from '../../services/supabaseClient.service';

interface HeldCard {
  attemptId: string;
  chargeId: string;
  parentName: string;
  amountAgorot: number;
  started: string;
  processorCode: string | null;
  transactionId: string | null;
  stage: string | null;
  history: {at:string; reference:string}[];
}
type Decision = 'investigating' | 'paid' | 'not_charged';

@Component({
  standalone:true, imports:[CommonModule, FormsModule],
  template:`
  <section dir="rtl" aria-label="בירור עסקאות בטרנזילה">
    <header>
      <h2>עסקאות בבירור</h2>
      <button type="button" (click)="ref.close()" [disabled]="busy()">סגירה</button>
    </header>
    <p>יש להשוות בטרנזילה את הסכום, השעה ומזהה העסקה. מספר שובר עשוי להופיע ביותר מעסקה אחת.</p>
    <div role="status">{{message()}}</div>
    @if (error()) {
      <p role="alert">{{error()}}</p>
      <button (click)="load()" [disabled]="busy()">טעינה מחדש</button>
    } @else if (busy() && !rows().length) {
      <p>טוען עסקאות…</p>
    } @else if (!rows().length) {
      <p>אין כרגע עסקאות שממתינות לבירור.</p>
    }
    @for (row of rows(); track row.attemptId) {
      <article>
        <button class="row" (click)="select(row)" [disabled]="busy()" [attr.aria-expanded]="selected===row">
          <strong>{{row.parentName}}</strong><bdi>{{row.started}}</bdi>
          <strong>{{row.amountAgorot/100 | number:'1.2-2'}} ₪</strong>
          <span>{{selected===row ? 'סגירה' : 'בדיקה'}}</span>
        </button>
        @if(selected===row) {
          <div class="detail">
            <div>שלב · {{stages[row.stage || ''] || 'אין פרטי תשובה'}} · קוד ספק {{row.processorCode || 'לא התקבל'}}</div>
            <div>מזהה עסקה בטרנזילה · {{row.transactionId || 'לא התקבל'}}</div>
            <details><summary>מזהים והיסטוריית בירור ({{row.history.length}})</summary>
              <p>חיוב <bdi>{{row.chargeId}}</bdi><br>ניסיון <bdi>{{row.attemptId}}</bdi></p>
              @for(note of row.history; track $index) {
                <div><bdi>{{note.at}}</bdi> · עדיין בבירור · <bdi>{{note.reference}}</bdi></div>
              }
            </details>
            <fieldset [disabled]="busy()">
              <legend>תוצאת הבדיקה</legend>
              <label><input type="radio" name="decision" value="paid" [ngModel]="decision"
                [disabled]="!canRecord(row)" (ngModelChange)="choose($event)"> נגבה בפועל — רישום תשלום קיים בלבד</label>
              <label><input type="radio" name="decision" value="not_charged" [ngModel]="decision"
                [disabled]="!canDecline(row)" (ngModelChange)="choose($event)"> לא נגבה — שחרור הנעילה והשארת החוב פתוח</label>
              <label><input type="radio" name="decision" value="investigating" [ngModel]="decision"
                (ngModelChange)="choose($event)"> עדיין בבירור — שמירת הנעילה</label>
            </fieldset>
            @if(!canRecord(row) || !canDecline(row)) {
              <small>פעולה שאינה תואמת את תגובת הספק או שחסרים לה נתונים נשארת חסומה. במקרה של סתירה יש לפנות למנהל המערכת.</small>
            }
            @if(decision) {
              <label>אסמכתה מהספק או מספר פנייה
                <input dir="ltr" maxlength="48" autocomplete="off" [disabled]="busy()"
                  [(ngModel)]="evidence" (ngModelChange)="confirmed=false">
              </label>
              <small>3–48 תווים באנגלית, ספרות או סימני הפרדה. אין להזין פרטי כרטיס או סיסמה.</small>
              @if(decision!=='investigating') {
                <label>מזהה עסקה בטרנזילה {{decision==='paid' || row.transactionId ? '(חובה)' : '(אם קיים)'}}
                  <input dir="ltr" inputmode="numeric" maxlength="11" autocomplete="off" [disabled]="busy()"
                    [(ngModel)]="provider" (ngModelChange)="confirmed=false">
                </label>
                @if(row.transactionId && provider && provider!==row.transactionId) {
                  <small role="alert">המזהה שונה מהמזהה שהתקבל מהספק.</small>
                }
              }
              <label class="confirm"><input type="checkbox" [(ngModel)]="confirmed" [disabled]="busy()">
                {{decision==='investigating' ? 'אני מאשר/ת להשאיר את הנעילה עבור' : 'אימתתי מול טרנזילה את התוצאה, המועד והסכום עבור'}}
                {{row.parentName}} · {{row.amountAgorot/100 | number:'1.2-2'}} ₪
              </label>
              <button class="save" [disabled]="!ready()" (click)="save()">
                {{busy() ? 'שומר…' : decision==='paid' ? 'רישום ללא סליקה' :
                  decision==='not_charged' ? 'אישור סגירה ללא תשלום' : 'תיעוד והמשך בירור'}}
              </button>
            }
          </div>
        }
      </article>
    }
  </section>`,
  styles:[`
    section{padding:18px;max-height:80vh;overflow:auto;color:#273524;line-height:1.5;font-size:14px}
    header,.row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    h2,p{margin:0 0 8px}h2{font-size:20px}
    article{border:1px solid #d5dfca;border-radius:10px;margin-top:8px;overflow:hidden}
    button,input:not([type]){font:inherit;border:1px solid #b9c7ab;border-radius:6px;padding:6px 10px;background:white;color:inherit}
    button,summary{cursor:pointer}button:disabled{opacity:.55;cursor:default}
    .row{width:100%;border:0;background:#f2f6eb;padding:10px}.row span,summary{color:#395c1a}
    .detail{padding:12px;display:grid;gap:7px;overflow-wrap:anywhere}
    fieldset{border:0;border-top:1px solid #d5dfca;margin:4px 0;padding:0}
    legend{font-weight:bold}label{display:block;margin:4px 0}
    input:not([type]){box-sizing:border-box;width:100%;margin-top:3px}
    .confirm{background:#faf6e8;padding:9px;border-radius:6px}
    .save{background:#365b1c;color:white;padding:9px}[role=alert]{color:#972419}[role=status]{color:#2d6213}
  `],
})
export class CollectionReviewDialog {
  readonly ref=inject(MatDialogRef<CollectionReviewDialog>);
  readonly stages:Record<string,string>={send:'שליחת הבקשה',timeout:'פג זמן ההמתנה',response:'תגובה לא ברורה',
    save_paid:'שמירת תשלום שאושר',save_decline:'שמירת דחייה'};
  readonly rows=signal<HeldCard[]>([]);
  readonly busy=signal(false);
  readonly error=signal('');
  readonly message=signal('');
  selected?: HeldCard;
  decision?: Decision;
  provider='';
  evidence='';
  confirmed=false;
  changed=false;
  private closed=false;

  constructor(){
    this.ref.beforeClosed?.().subscribe(()=>this.closed=true);
    inject(DestroyRef).onDestroy(()=>this.closed=true);
  }

  ngOnInit(){ void this.load(); }

  async load(){
    if(this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.rows.set([]);
    this.selected=undefined;
    try {
      const {data,error}=await dbTenant().rpc('collection_review_queue');
      if(error || !Array.isArray(data)) throw new Error();
      if(!this.closed) this.rows.set(data);
    } catch {
      this.error.set('לא ניתן לטעון עסקאות. יש לבדוק את החיבור ואת הרשאת הבירור.');
    } finally { this.busy.set(false); }
  }

  select(row:HeldCard){
    if(this.busy()) return;
    this.selected=this.selected===row?undefined:row;
    this.evidence='';
    this.message.set('');
    this.choose(undefined);
  }

  choose(value?:Decision){
    this.decision=value;
    this.provider='';
    this.confirmed=false;
  }

  canRecord(row:HeldCard){return !!row.stage && row.stage!=='save_decline';}
  canDecline(row:HeldCard){return row.stage!=='save_paid' && row.processorCode!=='000';}

  ready(){
    const row=this.selected;
    const ref=this.evidence.trim();
    if(this.closed || !row || !this.confirmed || this.busy() || !/^[A-Za-z0-9][A-Za-z0-9./_-]{2,47}$/.test(ref) ||
        /[0-9]{12}/.test(ref)) return false;
    if(this.decision==='investigating') return true;
    return (this.decision==='paid' ? this.canRecord(row) && !!this.provider :
      this.decision==='not_charged' && this.canDecline(row)) &&
      (!this.provider || /^[1-9]\d{0,10}$/.test(this.provider)) &&
      (!row.transactionId || row.transactionId===this.provider);
  }

  async save(){
    const row=this.selected;
    if(!row || !this.ready()) return;
    const outcome=this.decision;
    this.busy.set(true);
    this.ref.disableClose=true;
    this.changed=true;
    try {
      const {data,error}=await dbTenant().rpc('resolve_card_collection',{
        p_attempt:row.attemptId,p_charge:row.chargeId,p_amount:row.amountAgorot,p_revision:row.history.length,
        p_outcome:outcome,p_provider:this.provider || null,p_evidence:this.evidence.trim(),p_confirmed:this.confirmed,
      });
      if(error || data?.attemptId!==row.attemptId || data?.outcome!==outcome ||
          data?.revision!==row.history.length+1 || (outcome==='paid' && !data.paymentId)){
        throw error ?? new Error();
      }
      this.message.set(outcome==='paid' ? 'התשלום הקיים נרשם ללא סליקה. יש לבדוק אם נדרש מסמך חשבונאי.' :
        outcome==='not_charged' ? 'הנעילה שוחררה והחוב נשאר פתוח.' : 'הבירור תועד והנעילה נשמרה.');
    } catch(e:any) {
      this.rows.set([]);
      this.error.set(e?.code==='P2503' ? 'נמצאה סתירה מול עסקה או תשלום. הנעילה נשמרה. יש לבדוק את האסמכתה.' :
        e?.code==='42501' ? 'אין הרשאה להסדרת העסקה.' :
        'השמירה לא אושרה. יש לטעון מחדש ולבדוק את מצב העסקה לפני פעולה נוספת.');
      return;
    } finally {
      this.confirmed=false;
      this.busy.set(false);
      this.ref.disableClose=false;
    }
    if(!this.closed) await this.load();
  }
}

@Component({
  standalone:true, selector:'app-collection-review',
  template:`@if(allowed()){<button type="button" [disabled]="disabled()" (click)="open()">עסקאות בבירור</button>}`,
  styles:[`button{cursor:pointer;border:1px solid #b7c69c;color:#395321;background:white;border-radius:7px;padding:6px 10px;font:inherit}
    button:disabled{opacity:.55;cursor:default}`],
})
export class CollectionReviewButton {
  readonly disabled=input(false);
  readonly refresh=output<void>();
  readonly allowed=signal(false);
  private dialog=inject(MatDialog);
  private ref?:MatDialogRef<CollectionReviewDialog>;
  private generation=0;

  constructor(){
    const stop=onTenantChange(()=>void this.checkAccess());
    inject(DestroyRef).onDestroy(()=>{this.generation++;stop();this.ref?.close();});
  }

  ngOnInit(){void this.checkAccess();}

  private async checkAccess(){
    const generation=++this.generation;
    this.allowed.set(false);
    this.ref?.close();
    try {
      if(requireTenant().schema!=='bereshit_farm') return;
      const {data,error}=await dbTenant().rpc('can_review_collections');
      if(generation===this.generation && !error && data===true) this.allowed.set(true);
    } catch { this.allowed.set(false); }
  }

  open(){
    if(!this.allowed() || this.disabled() || this.ref || requireTenant().schema!=='bereshit_farm') return;
    const generation=this.generation;
    const ref=this.ref=this.dialog.open(CollectionReviewDialog,{width:'590px',maxWidth:'95vw',
      direction:'rtl',ariaLabel:'עסקאות בבירור',autoFocus:'dialog'});
    const reviewer=ref.componentInstance;
    ref.afterClosed().subscribe(()=>{
      this.ref=undefined;
      if(generation===this.generation && reviewer.changed) this.refresh.emit();
    });
  }
}
