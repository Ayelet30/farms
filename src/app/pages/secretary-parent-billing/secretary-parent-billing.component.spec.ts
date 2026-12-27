import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { bindAttempts, parseVerified, checkChoices } from './verified-selection';
import { checkPreview, previewRow } from './collection-preview';
import { SecretaryParentBillingComponent, BillingReviewDialog } from './secretary-parent-billing.component';
import { ClosingTransferDialog } from './closing-lessons.component';
import { CollectionReviewDialog } from './collection-review.component';
import { CollectPaymentsDialogComponent, CollectionOverrideDialog } from './collect-payments-dialog.component';
import { ListParentChargesOpts, ParentChargeRow, PaymentsService } from '../../services/payments.service';
import { TranzilaService } from '../../services/tranzila.service';
import { MailService } from '../../services/mail.service';
import {
  resetDbForTests, setDbTenantForTests,
} from '../../services/supabaseClient.service';

describe('Secretary billing list', () => {
  let fixture: ComponentFixture<SecretaryParentBillingComponent>;
  let page: SecretaryParentBillingComponent;
  let data: ParentChargeRow[];
  let open: jasmine.Spy;
  let list: jasmine.Spy;
  let dialogData: any;
  const readyRow=(row:any)=>({...row,eligible:true,issues:[],problem:null});
  const heldRow=(row:any,reason='מופע חסר')=>({...row,eligible:false,problem:'lesson',
    issues:[{childName:'ילד לדוגמה',day:'23/12/2026',reason}]});

  function charge(i: number): ParentChargeRow {
    return {
      id: String(i), parent_uid: 'p' + (i === 26 ? 1 : i), parent_name: 'משפחה ' + i,
      period_start: '2026-12-01', period_end: '2026-12-31', created_at: '2026-12-01',
      charge_amount_agorot: 10000, items_amount_agorot: 10000, description: 'חיוב חודשי',
      remaining_agorot: 10000, credits_agorot: 0, paid_agorot: 0, status: 'draft',
    };
  }

  const db = {
    from(table: string) {
      const records: Record<string, any[]> = {
        instructors: [{id_number:'i1',uid:'uid1',first_name:'טל',last_name:'כהן'},
          {id_number:'i2',uid:'uid2',first_name:'יעל',last_name:'לוי'}],
        lesson_billing_items: [{charge_id:'1',instructor_id:'i1'},{charge_id:'1',instructor_id:'uid2'},
          {charge_id:'26',instructor_id:'i1'}],
        charges: data.map(row => ({id: row.id, status: row.status, charge_kind: 'monthly', billing_month: '2026-12-01'})),
        payment_profiles: [{ parent_uid: 'p1' }, { parent_uid: 'p2', expiry_year: 2000, expiry_month: 1 }],
        payments: [{ charge_id: '27', payment_method: 'cash' }],
        charge_details_with_office_note: [{ charge_id: '27', child_name: 'נועם לוי' }],
      };
      let rows = records[table];
      return {
        select() { return this; }, eq() { return this; }, order() { return this; }, not() { return this; },
        in(key: string, ids: string[]) { rows = rows.filter(row => ids.includes(row[key])); return this; },
        range(start: number, end: number) { return { data: rows.slice(start, end + 1), count: rows.length }; },
      };
    },
  };

  beforeEach(async () => {
    setDbTenantForTests(() => db);
    data = Array.from({ length: 32 }, (_, i) => charge(i + 1));
    Object.assign(data[26], { office_note: 'אישור מהמשרד', credits_agorot: 500, paid_agorot: 2500, status: 'partial' });
    data[27].status = 'failed';
    data[28].status = 'cancelled';
    Object.assign(data[29], { status: 'paid', paid_agorot: 10000 });
    list = jasmine.createSpy('listParentCharges').and.callFake(async (opts: ListParentChargesOpts) => {
      const rows = opts.chargeIds ? data.filter(c => opts.chargeIds!.includes(c.id)) : data;
      const start = opts.offset || 0;
      // Simulate a server returning fewer records than requested.
      return { rows: rows.slice(start, start + 13), count: rows.length };
    });
    open = jasmine.createSpy('open').and.returnValue({ afterClosed: () => of(null) });
    await TestBed.configureTestingModule({
      imports: [SecretaryParentBillingComponent,CollectPaymentsDialogComponent,CollectionOverrideDialog],
      providers: [provideRouter([]), { provide: PaymentsService, useValue: { listParentCharges: list } },
        { provide: MAT_DIALOG_DATA, useFactory:()=>dialogData }, {provide:MatDialogRef,useValue:{close:jasmine.createSpy('close')}},
        { provide: MatDialog, useValue: { open } }, { provide: MailService, useValue: {} },
        { provide: TranzilaService, useValue: {} }],
    }).compileComponents();
    fixture = TestBed.createComponent(SecretaryParentBillingComponent);
    page = fixture.componentInstance;
    spyOn<any>(page, 'currentSchema').and.returnValue('test_billing');
    page.pageSize.set(25);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.destroy();
    resetDbForTests();
  });

  const id = '00000000-0000-4000-9000-000000000001';
  const id2 = '00000000-0000-4000-9000-000000000002';
  const id3 = '00000000-0000-4000-9000-000000000003';
  const input = (text:string) => ({files:[new File([text],'charges.csv')],value:''} as any);

  it('selects only imported matches across periods, without payment, auto-expansion or stale reuse',async () => {
    data[0].id=id; data[25].id=id2;
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    page.toggleChargeSelection('2',true);
    const pay=spyOn(page,'collectSelectedPayments');
    await page.importFile(input('מזהה חיוב,יתרה בשקלים\n'+id+',100.00\n'+id2+',50.50\n'+id3+',100'));
    expect(page.importErrors().length).toBe(2);
    expect(page.selectedRows().map(r=>r.id)).toEqual([id]);
    page.toggleSelectAllVisible(true);
    expect(page.selectedTotal()).toBe(10000);
    await page.openChargeSelectedDialog();
    expect(open).not.toHaveBeenCalled();
    expect(pay).not.toHaveBeenCalled();
    data[0]={...data[0],charge_amount_agorot:9999,remaining_agorot:9999};
    await page.loadCharges();
    expect(page.selectedRows()).toEqual([]);
    expect(page.importErrors().length).toBe(3);
    await page.exitImport();
    expect(page.imported()).toBeNull();
  });

  it('parses quotes, BOM and exact agorot and rejects repeats, invalid prices and nonmatches',()=>{
    expect(parseVerified('\uFEFFמזהה חיוב,שם,יתרה בשקלים\r\n'+id+',"א, ב",1.01')[0].expectedRemainingAgorot).toBe(101);
    const head='chargeId,expectedRemainingAgorot\n';
    expect(parseVerified(head+id+',101')[0].expectedRemainingAgorot).toBe(101);
    for (const bad of ['0','1.5','-4','NaN','1e2','2147483648','2\n'+id+',2'])
      expect(()=>parseVerified(head+id+','+bad)).toThrow();
    expect(()=>parseVerified('charge_id,expected_ils,result\n'+id+',45,STOP')).toThrow();
    expect(()=>parseVerified('charge_id,expected_ils\n'+id+',45.001')).toThrow();
  });

  it('rejects swapped or duplicated confirmed charges and altered server approvals',()=>{
    const choice={chargeId:'1',parentUid:'p1',amountAgorot:10000,paymentMethod:'credit_card'};
    expect(()=>checkChoices(data.slice(0,2),[choice,choice])).toThrow();
    expect(()=>checkChoices([data[0]],[{...choice,chargeId:'26'}])).toThrow();
    const row={chargeId:id,parentUid:'p1',expectedRemainingAgorot:10000,paymentMethod:'credit_card',sourceStatus:'draft',viewStatus:'draft'};
    const response={approvalId:id2,rows:[{...row,attemptId:id3}]};
    expect(bindAttempts([row],response)[0].attemptId).toBe(id3);
    expect(()=>bindAttempts([{...row,overrideId:id2}],response)).toThrow();
    response.rows[0].expectedRemainingAgorot++;
    expect(()=>bindAttempts([row],response)).toThrow();
  });

  it('sends only the imported ID and approved amount after confirmation and a matching server ticket', async () => {
    data[0].id=id; data[25].id=id2;
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const approval = jasmine.createSpy('rpc').and.callFake(async (name, payload) => {
      if (name==='preview_collection') return {data:payload.p_rows.map(readyRow)};
      expect(name).toBe('approve_collection');
      expect(payload.p_rows).toEqual([{chargeId:id,parentUid:'p1',expectedRemainingAgorot:10000,
        sourceStatus:'draft',viewStatus:'draft',paymentMethod:'credit_card'}]);
      return {data:{approvalId:id2,rows:[{...payload.p_rows[0],attemptId:id3}]}};
    });
    const service = TestBed.inject(TranzilaService);
    const send = jasmine.createSpy('send').and.resolveTo({ok:true,results:[{chargeId:id,attemptId:id3,amountAgorot:10000,ok:true,paymentId:'receipt'}]});
    Object.assign(service,{chargeSelectedChargesForParent:send});
    Object.assign(db,{rpc:approval});
    try {
      await page.importFile(input('chargeId,expectedRemainingAgorot\n'+id+',10000'));
      expect(approval).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
      open.and.callFake((component, config) => {
        if (component !== CollectPaymentsDialogComponent) {
          expect(config.data.succeededCount).toBe(1);
          return {afterClosed:()=>of(true)};
        }
        expect(approval.calls.allArgs().map(([name])=>name)).toEqual(['preview_collection']);
        return {afterClosed:()=>of({confirmed:true,rows:[{...config.data.charges[0],paymentMethod:'credit_card'}]})};
      });
      await page.openChargeSelectedDialog();
      expect(approval).toHaveBeenCalledTimes(2);
      expect(send).toHaveBeenCalledOnceWith(jasmine.objectContaining({chargeIds:[id],chargeId:id,
        tenantSchema:'bereshit_farm',expectedRemainingAgorot:10000,attemptId:id3,approvalId:id2,parentUid:'p1'}));
      expect(page.anySelected()).toBeFalse();
    } finally { delete (db as any).rpc; }
  });

  it('keeps 9 of 11 across pages, reports both P2501 blocks and needs fresh confirmation for 7', async () => {
    const amounts=[40500,110500,18000,22500,45000,22500,22500,45000,22500,4500,22500];
    data=amounts.map((amount,i)=>({...charge(i+1),id:crypto.randomUUID(),
      charge_amount_agorot:amount,items_amount_agorot:amount,remaining_agorot:amount}));
    const nine=data.slice(0,9), seven=nine.filter((_,i)=>i!==0 && i!==4);
    const from=db.from.bind(db);
    spyOn(db,'from').and.callFake((table:string)=>{
      const query=from(table);
      if (['instructors','lesson_billing_items','payment_profiles'].includes(table)) {
        const rows=table==='instructors' ? [{id_number:'a',uid:'u',first_name:'סיון'}] :
          data.map((c,i)=>({charge_id:c.id,instructor_id:i%2?'a':'u',parent_uid:c.parent_uid}));
        query.range=()=>({data:rows,count:rows.length});
        query.in=()=>query;
      }
      return query;
    });
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    page.pageSize.set(5);
    await page.searchInstructors('סיון');
    expect(page.chargesSummary().balance).toBe(376000);
    page.toggleSelectAllVisible(true);
    page.goToPage(1);
    for(const row of page.visibleCharges().slice(0,4)) page.toggleChargeSelection(row.id,true);
    expect(page.selectedTotal()).toBe(349000);
    const send=jasmine.createSpy('card').and.callFake(async r=>({ok:true,results:[{
      ok:true,chargeId:r.chargeId,attemptId:r.attemptId,amountAgorot:r.expectedRemainingAgorot,paymentId:'test'}]}));
    const manual=jasmine.createSpy('manual');
    Object.assign(TestBed.inject(TranzilaService),{chargeSelectedChargesForParent:send,createManualPaymentAndInvoice:manual});
    let confirmed=false;
    open.and.callFake((component,config)=>{
      if(component!==CollectPaymentsDialogComponent) {
        expect(config.data.succeededCount).toBe(7);
        expect(config.data.blockedCount).toBe(2);
        expect(config.data.totalCount).toBe(9);
        expect(config.data.rows.filter((r:any)=>r.status==='blocked').map((r:any)=>r.parentName))
          .toEqual(['משפחה 1','משפחה 5']);
        return {afterClosed:()=>of(true)};
      }
      const close=jasmine.createSpy('close');
      const review=new CollectPaymentsDialogComponent({close} as any,config.data);
      expect(review.total).toBe(263500);
      expect(review.blockedTotal).toBe(85500);
      expect(review.blocked.length).toBe(2);
      expect(review.rows.map(r=>r.chargeId)).toEqual(seven.map(c=>c.id));
      dialogData=config.data;
      if(confirmed) review.confirm();
      return {afterClosed:()=>of(close.calls.mostRecent()?.args[0])};
    });
    const rpc=jasmine.createSpy('rpc').and.callFake(async (name,{p_rows})=>{
      if(name==='preview_collection'){
        expect(p_rows.map((r:any)=>r.chargeId)).toEqual(nine.map(c=>c.id));
        return {data:p_rows.map((r:any,i:number)=>i===0?heldRow(r,'סיום סדרה'):i===4?heldRow(r,'הזזה'):readyRow(r)).reverse()};
      }
      expect(name).toBe('approve_collection');
      expect(p_rows).toEqual(seven.map(c=>({chargeId:c.id,parentUid:c.parent_uid,
        expectedRemainingAgorot:c.remaining_agorot,sourceStatus:'draft',viewStatus:'draft',paymentMethod:'credit_card'})));
      return {data:{approvalId:crypto.randomUUID(),rows:p_rows.map((r:any)=>({...r,attemptId:crypto.randomUUID()})).reverse()}};
    });
    Object.assign(db,{rpc});
    try {
      await page.openChargeSelectedDialog();
      fixture.detectChanges();
      expect(page.selectedTotal()).toBe(349000);
      const blocks=()=>fixture.nativeElement.querySelectorAll('.collection-block');
      expect(blocks().length).toBe(2);
      expect(blocks()[0].textContent).toContain('משפחה 1');
      expect(blocks()[0].textContent).toContain('סיום סדרה');
      expect(blocks()[1].textContent).toContain('משפחה 5');
      expect(blocks()[1].textContent).toContain('הזזה');
      const review=TestBed.createComponent(CollectPaymentsDialogComponent);
      review.detectChanges();
      const dialog=review.nativeElement;
      expect(dialog.querySelector('.totals').textContent).toContain('3,490');
      expect(dialog.querySelector('.totals .held').textContent).toContain('855');
      expect(dialog.querySelector('button.primary').textContent).toContain('אישור גביית 7 החיובים התקינים — 2,635 ₪');
      expect(dialog.querySelector('article').textContent).toContain('ילד לדוגמה');
      expect(dialog.querySelector('article').textContent).toContain('23/12/2026');
      review.destroy();
      expect(rpc).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalled();
      confirmed=true;
      await page.openChargeSelectedDialog();
      expect(rpc.calls.allArgs().map(([name])=>name)).toEqual(['preview_collection','preview_collection','approve_collection']);
      expect(page.instructorFilter()).toBe('סיון');
      expect(page.pageIndex()).toBe(1);
      expect(page.selectedRows().map(r=>r.id)).toEqual([data[0].id,data[4].id]);
      expect(page.selectedTotal()).toBe(85500);
      expect(send.calls.allArgs().map(([r])=>[r.chargeIds,r.expectedRemainingAgorot]))
        .toEqual(seven.map(c=>[[c.id],c.remaining_agorot]));
      expect(manual).not.toHaveBeenCalled();
    } finally { delete (db as any).rpc; }
  });

  it('requires a reason and explicit consent for the single displayed exception',async()=>{
    dialogData={chargeId:id,parentName:'משפחה לדוגמה',amountAgorot:45000,
      issues:[{childName:'ילד לדוגמה',day:'29/12/2026',reason:'השיעור הוזז'}]};
    const dialog=TestBed.createComponent(CollectionOverrideDialog);
    dialog.detectChanges();
    const native=dialog.nativeElement;
    expect(native.textContent).toContain('450.00');
    expect(native.textContent).toContain('29/12/2026');
    expect(native.textContent).toContain('השיעור הוזז');
    const instance=dialog.componentInstance;
    const close=instance.ref.close as jasmine.Spy;
    instance.reason='   ';
    instance.accepted=true;
    instance.confirm();
    expect(close).not.toHaveBeenCalled();
    instance.accepted=false;
    instance.reason='בוצע בירור';
    instance.confirm();
    expect(close).not.toHaveBeenCalled();
    instance.accepted=true;
    instance.confirm();
    expect(close).toHaveBeenCalledOnceWith({confirmed:true,reason:'בוצע בירור'});
    dialog.destroy();
  });

  it('only adds individually approved exceptions to a freshly checked batch after final confirmation',async()=>{
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    for(const chargeId of ['1','2','3','4']) page.toggleChargeSelection(chargeId,true);
    const manual=jasmine.createSpy('manual').and.callFake(async r=>({ok:true,paymentId:'test',
      chargeId:r.chargeId,amountAgorot:r.expectedRemainingAgorot}));
    Object.assign(TestBed.inject(TranzilaService),{createManualPaymentAndInvoice:manual});
    const decisions=new Map([['2',id2],['3',id3]]);
    const rpc=jasmine.createSpy('rpc').and.callFake(async (name,args)=>{
      if(name==='preview_collection') return {data:args.p_rows.map((r:any)=>r.chargeId==='1'?readyRow(r):
        {...heldRow(r),problem:r.chargeId==='4'?'pending':'lesson',overrideFingerprint:r.chargeId.repeat(64)})};
      if(name==='authorize_collection_override'){
        const key=args.p_row.chargeId;
        expect(args.p_fingerprint).toBe(key.repeat(64));
        expect(args.p_confirmed).toBeTrue();
        expect(args.p_reason).toBe('בירור '+key);
        return {data:{overrideId:decisions.get(key),expectedRemainingAgorot:10000,chargeId:key,
          expiresAt:new Date(Date.now()+600000).toISOString()}};
      }
      expect(name).toBe('approve_collection');
      expect(args.p_rows.map((r:any)=>[r.chargeId,r.overrideId])).toEqual([['1',undefined],['2',id2],['3',id3]]);
      return {data:{approvalId:id,rows:args.p_rows.map((r:any)=>({...r,attemptId:crypto.randomUUID()}))}};
    });
    setDbTenantForTests(()=>({...db,rpc}));
    let reviewed=0;
    open.and.callFake((component,config)=>{
      if(component===CollectionOverrideDialog){
        expect(manual).not.toHaveBeenCalled();
        return {afterClosed:()=>of({confirmed:true,reason:'בירור '+config.data.chargeId})};
      }
      if(component!==CollectPaymentsDialogComponent){
        expect(config.data.blockedCount).toBe(1);
        expect(config.data.succeededCount).toBe(3);
        return {afterClosed:()=>of(true)};
      }
      expect(manual).not.toHaveBeenCalled();
      const close=jasmine.createSpy('close');
      const dialog=new CollectPaymentsDialogComponent({close} as any,config.data);
      expect(dialog.overrideCount).toBe(reviewed);
      expect(dialog.total).toBe((1+reviewed)*10000);
      expect(dialog.blocked.find(b=>b.chargeId==='4')?.overrideFingerprint).toBeUndefined();
      if(reviewed<2) {
        dialog.requestOverride(dialog.blocked[0]);
        reviewed++;
      } else {
        for(const r of dialog.rows) r.paymentMethod='cash';
        dialog.confirm();
      }
      return {afterClosed:()=>of(close.calls.mostRecent().args[0])};
    });
    await page.openChargeSelectedDialog();
    expect(rpc.calls.allArgs().map(([name])=>name)).toEqual(['preview_collection','authorize_collection_override',
      'preview_collection','authorize_collection_override','preview_collection','approve_collection']);
    expect(manual.calls.allArgs().map(([r])=>r.chargeId)).toEqual(['1','2','3']);
    expect(page.selectedRows().map(c=>c.id)).toEqual(['4']);
  });

  it('discards a manual exception when the final review is cancelled',async()=>{
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    page.toggleChargeSelection('1',true);
    const rpc=jasmine.createSpy('rpc').and.callFake(async (name,args)=>{
      if(name==='authorize_collection_override') return {data:{overrideId:id,chargeId:'1',
        expectedRemainingAgorot:10000,expiresAt:new Date(Date.now()+600000).toISOString()}};
      expect(name).toBe('preview_collection');
      return {data:[{...heldRow(args.p_rows[0]),overrideFingerprint:'a'.repeat(64)}]};
    });
    setDbTenantForTests(()=>({...db,rpc}));
    await page.openChargeSelectedDialog();
    open.and.callFake((component,config)=>{
      if(component===CollectionOverrideDialog) return {afterClosed:()=>of({confirmed:true,reason:'בדיקה'})};
      expect(config.data.charges.length).toBe(1);
      return {afterClosed:()=>of(null)};
    });
    await page.requestOverride('1');
    expect(page.blockedSelection().map(b=>b.chargeId)).toEqual(['1']);
    expect(rpc.calls.allArgs().map(([name])=>name)).toEqual(['preview_collection','authorize_collection_override',
      'preview_collection','preview_collection']);
  });

  it('holds expired, changed or financially blocked exceptions and disallows confirmation after expiry',()=>{
    const row={...data[0],raw_status:'draft'}, fingerprint='a'.repeat(64);
    const ticket={overrideId:id,fingerprint,expiresAt:new Date(Date.now()+60000).toISOString()};
    const tickets=new Map([[row.id,ticket]]);
    const response={...heldRow(previewRow(row)),overrideFingerprint:fingerprint};
    expect(checkPreview([row],[response],new Map(),tickets).size).toBe(0);
    expect(checkPreview([row],[response],new Map([[row.id,'changed']]),tickets).size).toBe(1);
    expect(checkPreview([row],[{...response,overrideFingerprint:'b'.repeat(64)}],new Map(),tickets).size).toBe(1);
    ticket.expiresAt=new Date(0).toISOString();
    expect(checkPreview([row],[response],new Map(),tickets).size).toBe(1);
    const close=jasmine.createSpy('close');
    const dialog=new CollectPaymentsDialogComponent({close} as any,{preview:true,charges:[{
      parentName:'משפחה',amountAgorot:10000,hasPaymentMethod:true,overrideUntil:ticket.expiresAt}]});
    dialog.confirm();
    expect(close).not.toHaveBeenCalled();
    expect(dialog.error()).toContain('פג');
  });

  it('rejects incomplete, duplicated, foreign or stale previews and holds other selected bills of a blocked family',()=>{
    const rows=page.charges().filter(c=>['1','26'].includes(c.id)).map(c=>({...c,raw_status:'draft'}));
    const [a,b]=rows.map(previewRow).map(readyRow);
    for(const bad of [[a],[a,a],[a,{...b,chargeId:'3'}],[a,{...b,parentUid:'other'}],
      [a,{...b,expectedRemainingAgorot:1}],[a,{...b,sourceStatus:'open'}],[a,{...b,eligible:false}]]) {
      expect(()=>checkPreview(rows,bad,new Map())).toThrow();
    }
    const held=checkPreview(rows,[heldRow(a),b],new Map());
    expect(held.get(a.chargeId)?.problem).toBe('lesson');
    expect(held.get(b.chargeId)?.problem).toBe('family');
  });

  it('stops on a new approval block, offers repair and requires fresh consent even after recheck',async()=>{
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    page.toggleChargeSelection('1',true);
    spyOn(page,'canRecalculateParentCharge').and.returnValue(true);
    const repair=spyOn(page,'recalculateParentCharge').and.resolveTo();
    const send=jasmine.createSpy('send');
    Object.assign(TestBed.inject(TranzilaService),{chargeSelectedChargesForParent:send});
    let held=false;
    const rpc=jasmine.createSpy('rpc').and.callFake(async (name,{p_rows})=>{
      if(name==='approve_collection') { held=true; return {error:{code:'P2501'}}; }
      return {data:p_rows.map((r:any)=>held?heldRow(r):readyRow(r))};
    });
    setDbTenantForTests(()=>({...db,rpc}));
    open.and.callFake((_,config)=>{
      const close=jasmine.createSpy('close');
      const dialog=new CollectPaymentsDialogComponent({close} as any,config.data);
      dialog.confirm();
      if(held) {
        expect(close).not.toHaveBeenCalled();
        expect(dialog.blocked[0].action).toBe('recalculate');
        dialog.resolve(dialog.blocked[0]);
      }
      return {afterClosed:()=>of(close.calls.mostRecent().args[0])};
    });
    await page.openChargeSelectedDialog();
    expect(page.blockedSelection()[0].chargeId).toBe('1');
    expect(page.error()).toContain('נדחה');
    expect(open).toHaveBeenCalledTimes(1);
    await page.openChargeSelectedDialog();
    expect(repair).toHaveBeenCalledOnceWith(jasmine.objectContaining({id:'1'}));
    held=false;
    open.and.returnValue({afterClosed:()=>of(null)});
    await page.openChargeSelectedDialog();
    expect(page.blockedSelection()).toEqual([]);
    expect(page.selectedTotal()).toBe(10000);
    expect(rpc.calls.allArgs().map(([name])=>name)).toEqual(['preview_collection','approve_collection',
      'preview_collection','preview_collection','preview_collection']);
    expect(send).not.toHaveBeenCalled();
  });

  it('requires evidence, matching transaction and new consent, then records without sending a charge',async()=>{
    const row={attemptId:crypto.randomUUID(),chargeId:crypto.randomUUID(),amountAgorot:23500,
      parentName:'משפחה לדוגמה',transactionId:'12345',processorCode:'009',stage:'response',started:'20.12.2026 10:00',history:[]};
    const rpc=jasmine.createSpy('review').and.callFake(async(name,args)=>{
      if(name==='collection_review_queue') return {data:[row]};
      return {data:{attemptId:args.p_attempt,outcome:args.p_outcome,revision:1,paymentId:'recorded'}};
    });
    setDbTenantForTests(()=>({...db,rpc}));
    const review=TestBed.createComponent(CollectionReviewDialog);
    review.detectChanges();
    await review.whenStable();
    const dialog=review.componentInstance;
    expect(dialog.rows()).toEqual([row]);
    dialog.select(row);
    dialog.choose('paid');
    dialog.confirmed=true;
    await dialog.save();
    expect(rpc).toHaveBeenCalledTimes(1);
    dialog.evidence='case-24';
    dialog.provider='22222';
    expect(dialog.ready()).toBeFalse();
    dialog.provider='12345';
    dialog.choose('investigating');
    expect(dialog.confirmed).toBeFalse();
    expect(dialog.provider).toBe('');
    dialog.choose('paid');
    dialog.provider='12345';
    dialog.confirmed=true;
    review.detectChanges();
    expect(review.nativeElement.textContent).toContain('רישום ללא סליקה');
    await Promise.all([dialog.save(),dialog.save()]);
    expect(rpc.calls.allArgs().map(([name])=>name)).toEqual(['collection_review_queue','resolve_card_collection','collection_review_queue']);
    expect(rpc.calls.argsFor(1)[1]).toEqual({p_attempt:row.attemptId,p_charge:row.chargeId,p_revision:0,p_amount:23500,
      p_outcome:'paid',p_provider:'12345',p_evidence:'case-24',p_confirmed:true});
    expect(dialog.canDecline({...row,processorCode:'000'})).toBeFalse();
    expect(dialog.canRecord({...row,stage:'save_decline'})).toBeFalse();
    expect(dialog.message()).toContain('ללא סליקה');
  });

  it('separates successful, failed and blocked rows and never resubmits attempted rows on recheck',async()=>{
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    for(const id of ['1','2','3']) page.toggleChargeSelection(id,true);
    const rpc=jasmine.createSpy('rpc').and.callFake(async (name,{p_rows})=>{
      if(name==='preview_collection') return {data:p_rows.map((r:any)=>r.chargeId==='3'?heldRow(r):readyRow(r))};
      return {data:{approvalId:crypto.randomUUID(),rows:p_rows.map((r:any)=>({...r,attemptId:crypto.randomUUID()}))}};
    });
    setDbTenantForTests(()=>({...db,rpc}));
    const manual=jasmine.createSpy('manual').and.callFake(async r=>{
      if(r.chargeId==='2') throw {status:409};
      return {ok:true,paymentId:'test',chargeId:r.chargeId,amountAgorot:r.expectedRemainingAgorot};
    });
    Object.assign(TestBed.inject(TranzilaService),{createManualPaymentAndInvoice:manual});
    open.and.callFake((component,config)=>{
      if(component===CollectPaymentsDialogComponent){
        const rows=config.data.charges.map((c:any)=>({...c,paymentMethod:'cash'}));
        return {afterClosed:()=>of(rows.length?{confirmed:true,rows}:null)};
      }
      expect(config.data.rows.map((r:any)=>[r.parentName,r.status])).toEqual([
        ['משפחה 1','success'],['משפחה 2','failed'],['משפחה 3','blocked']]);
      expect(config.data.rows[1].reason).toBeTruthy();
      return {afterClosed:()=>of(true)};
    });
    await page.openChargeSelectedDialog();
    expect(page.selectedRows().map(c=>c.id)).toEqual(['3']);
    await page.openChargeSelectedDialog();
    expect(rpc.calls.mostRecent().args[1].p_rows.map((r:any)=>r.chargeId)).toEqual(['3']);
    expect(manual.calls.allArgs().map(([r])=>r.chargeId)).toEqual(['1','2']);
  });

  it('keeps rejected import exclusions across refresh, requires subset consent and ignores foreign IDs',async()=>{
    data[0].id=id;
    data[1].id=id2;
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    await page.importFile(input('chargeId,expectedRemainingAgorot\n'+id+',10000\n'+id2+',10000'));
    let first=true;
    const rpc=jasmine.createSpy('rpc').and.callFake(async (name,{p_rows})=>{
      expect(name).toBe('preview_collection');
      const rows=p_rows.map((r:any)=>r.chargeId===id?heldRow(r):readyRow(r));
      if (first) rows[0].chargeId=id3;
      first=false;
      return {data:rows};
    });
    Object.assign(db,{rpc});
    try {
      await page.openChargeSelectedDialog();
      expect(page.blockedSelection()).toEqual([]);
      expect(page.error()).toBeTruthy();
      await page.openChargeSelectedDialog();
      open.calls.reset();
      page.removeBlockedCharge(id);
      await page.loadCharges();
      expect(page.selectedRows().map(c=>c.id)).toEqual([id2]);
      expect(page.importErrors().length).toBe(1);
      await page.openChargeSelectedDialog();
      expect(open).not.toHaveBeenCalled();
      page.acceptSubset.set(true);
      await page.openChargeSelectedDialog();
      expect(open.calls.mostRecent().args[1].data.charges.map((c:any)=>c.chargeId)).toEqual([id2]);
      expect(rpc).toHaveBeenCalledTimes(3);
    } finally {delete (db as any).rpc;}
  });

  it('filters by instructor across pages without changing the charge or the selection', async ()=>{
    page.toggleChargeSelection('2',true);
    await page.searchInstructors('טל');
    expect(page.filteredCharges().map(c=>c.id)).toEqual(['1','26']);
    await page.searchInstructors('יעל');
    expect(page.filteredCharges().map(c=>c.id)).toEqual(['1']);
    expect(page.chargesSummary().balance).toBe(10000);
    expect(page.selectedRows().map(r=>r.id)).toEqual(['2']);
    page.resetFilters();
    expect(page.instructorFilter()).toBe('');
  });

  it('retains page-one selections, including two different charges for one parent, through review and cancel', async () => {
    expect(page.charges().length).toBe(32);
    const tick = () => fixture.nativeElement.querySelector('.tick input') as HTMLInputElement;
    tick().click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.pager button:last-child').click();
    fixture.detectChanges();
    expect(page.pageIndex()).toBe(1);
    tick().click();
    page.toggleChargeSelection('27', true);
    fixture.detectChanges();
    expect(page.selectedOffPage()).toBe(1);
    expect(page.selectedParentsCount()).toBe(2);
    expect(page.selectedTotal()).toBe(27000);
    page.goToPage(0);
    fixture.detectChanges();
    expect(tick().checked).toBeTrue();
    expect(list).toHaveBeenCalledTimes(3);
    page.onPageSizeChange(50);
    page.parentNameFilter.set('משפחה 27');
    expect(page.visibleCharges().length).toBe(1);
    const collect = spyOn(page, 'collectSelectedPayments');
    await page.openChargeSelectedDialog();
    expect(open.calls.mostRecent().args[0]).toBe(CollectPaymentsDialogComponent);
    const charges = open.calls.mostRecent().args[1].data.charges;
    expect(charges.map((c: any) => c.chargeId)).toEqual(['1', '26', '27']);
    expect(charges.map((c: any) => c.amountAgorot)).toEqual([10000, 10000, 7000]);
    expect(collect).not.toHaveBeenCalled();
    expect(page.selectedRows().length).toBe(3);
  });

  it('only toggles the current page and never offers paid or cancelled rows', () => {
    page.onTabChange('all');
    page.toggleSelectAllVisible(true);
    expect(page.selectedRows().length).toBe(25);
    page.goToPage(1);
    expect(page.allVisibleSelected()).toBeFalse();
    page.toggleSelectAllVisible(true);
    expect(page.selectedRows().length).toBe(30);
    expect(page.isSelected('29')).toBeFalse();
    expect(page.isSelected('30')).toBeFalse();
    page.toggleSelectAllVisible(false);
    expect(page.selectedRows().length).toBe(25);
    page.onTabChange('selected');
    page.toggleChargeSelection('1', false);
    expect(page.visibleCharges().length).toBe(24);
    page.clearSelection();
    expect(page.activeTab()).toBe('all');
    expect(page.pageIndex()).toBe(1);
  });

  it('filters all pages by office notes, child, balance, method and card and keeps the selection', async () => {
    page.toggleChargeSelection('1', true);
    page.quick.set('notes');
    expect(page.visibleCharges().map(c => c.id)).toEqual(['27']);
    expect(page.chargesSummary().balance).toBe(7000);
    page.quick.set('failed');
    expect(page.visibleCharges().map(c => c.id)).toEqual(['28']);
    page.resetFilters();
    page.cardFilter.set('expired');
    expect(page.visibleCharges().map(c => c.id)).toEqual(['2']);
    page.resetFilters();
    await page.searchChildren('נועם');
    page.methodFilter.set('cash');
    page.creditsOnly.set(true);
    expect(page.visibleCharges().map(c => c.id)).toEqual(['27']);
    page.minimumDue.set(71);
    expect(page.visibleCharges().length).toBe(0);
    page.onTabChange('selected');
    expect(page.visibleCharges().map(c => c.id)).toEqual(['1']);
  });

  it('passes exactly the confirmed cross-page charges to the collection handler once', async () => {
    const collect = spyOn(page, 'collectSelectedPayments').and.resolveTo();
    page.toggleChargeSelection('1', true);
    page.goToPage(1);
    page.toggleChargeSelection('27', true);
    open.and.callFake((_component, config) => {
      const close = jasmine.createSpy('close');
      const review = new CollectPaymentsDialogComponent({ close } as any, config.data);
      expect(review.total).toBe(17000);
      expect(review.parentCount).toBe(2);
      expect(review.manualCount).toBe(1);
      review.confirm();
      return { afterClosed: () => of(close.calls.mostRecent().args[0]) };
    });
    await Promise.all([page.openChargeSelectedDialog(), page.openChargeSelectedDialog()]);
    expect(collect).toHaveBeenCalledTimes(1);
    const confirmed = collect.calls.mostRecent().args[0];
    expect(confirmed.map(c => c.chargeId)).toEqual(['1', '27']);
    expect(confirmed.map(c => c.paymentMethod)).toEqual(['credit_card', 'cash']);
  });

  it('rechecks stale balances and removes settled charges before any review', async () => {
    page.toggleChargeSelection('1', true);
    page.toggleChargeSelection('26', true);
    data[0] = { ...data[0], paid_agorot: 10000, status: 'paid' };
    data[25] = { ...data[25], credits_agorot: 3000 };
    await page.openChargeSelectedDialog();
    expect(open).not.toHaveBeenCalled();
    expect(page.error()).toBeTruthy();
    expect(page.selectedRows().map(c => c.id)).toEqual(['26']);
    expect(page.selectedTotal()).toBe(7000);
  });

  it('asks before clearing a selection on period changes and clears on tenant switch', async () => {
    page.toggleChargeSelection('1', true);
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    const original = page.dateFrom();
    await page.setMonth('2020-04');
    expect(page.dateFrom()).toBe(original);
    expect(page.anySelected()).toBeTrue();
    confirm.and.returnValue(true);
    await page.setMonth('2020-04');
    expect(page.dateFrom()).toBe('2020-04-01');
    expect(page.anySelected()).toBeFalse();
    page.toggleChargeSelection('1', true);
    (page['currentSchema'] as jasmine.Spy).and.returnValue('another_billing');
    await page['changeFarm']('another_billing');
    expect(page.selectedChargeIds().size).toBe(0);
  });

  it('restricts Bereshit edits to the raw current monthly draft even when the view shows paid', async () => {
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const now = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
    const c: ParentChargeRow = {...charge(1),raw_status:'draft',status:'paid',charge_kind:'monthly',billing_month:now.slice(0,7)+'-01'};
    expect(page.canRecalculateParentCharge(c)).toBeTrue();
    for (const patch of [{raw_status:'failed'}, {raw_status:'paid'}, {billing_month:'2024-01-01'},
      {charge_kind:'missing_lessons'}, {paid_agorot:100}]) {
      expect(page.canRecalculateParentCharge({...c,...patch})).toBeFalse();
    }
    page.charges.set([c]);
    page.detailsOpenFor.set('1');
    expect(page.canRemoveDraftItem({occur_date:now})).toBeTrue();
    expect(page.canRemoveDraftItem({occur_date:'2024-01-01'})).toBeFalse();
    expect(page.canRemoveDraftItem({item_code:'prior_month_lesson_credit'})).toBeFalse();
  });

  it('distinguishes an unpaid zero draft from settlement without collection and real payment', async () => {
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const zero: ParentChargeRow = {...charge(1), raw_status:'draft',status:'paid',
      charge_amount_agorot:0,items_amount_agorot:0,remaining_agorot:0};
    expect(page.formatStatus(zero)).toBe('טיוטה בסכום אפס');
    expect(page.filterStatus(zero)).toBe('draft');
    expect(page.formatStatus({...zero,raw_status:'paid'})).toBe('נסגר ללא גבייה');
    expect(page.filterStatus({...zero,charge_amount_agorot:4500,credits_agorot:4500})).toBe('closed');
    expect(page.formatStatus({...zero,charge_amount_agorot:4500,paid_agorot:4500})).toBe('שולם');
  });

  it('requires both separate cancellations and renewed confirmation when one is unchecked', () => {
    const line={source:'a',day:'2026-11-24',childName:'ילד',original:4500,prior:0,amount:4500,manual:0};
    dialogData={parentName:'בדיקה',date:'2026-12-23',before:22500,after:13500,requiresApproval:true,
      history:[],changes:[],issues:[],closingTotal:9000,closing:[line,{...line,source:'b',childName:'ילדה'}]};
    const review=TestBed.createComponent(BillingReviewDialog);
    review.detectChanges();
    const boxes=Array.from(review.nativeElement.querySelectorAll('input')) as HTMLInputElement[];
    const save=review.nativeElement.querySelector('footer button:last-child');
    expect(boxes.length).toBe(3);
    expect(save.disabled).toBeTrue();
    boxes[0].click(); review.detectChanges();
    expect(boxes[2].disabled).toBeTrue();
    boxes[1].click(); review.detectChanges();
    boxes[2].click(); review.detectChanges();
    expect(save.disabled).toBeFalse();
    boxes[0].click(); review.detectChanges();
    expect(save.disabled).toBeTrue();
    expect(boxes[2].checked).toBeFalse();
    review.destroy();
  });

  it('records only the reported lesson and invalidates pending reviews without money calls', async () => {
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const rpc=jasmine.createSpy('rpc').and.resolveTo({error:null});
    setDbTenantForTests(()=>({...db,rpc}));
    const row={source:'line',sourceCharge:'nov',original:4500,day:'2026-11-29',childName:'ילדה',
      bankRef:null,bankDate:null,bankAmount:0,reason:null,note:null,prior:0,pending:true};
    await page.documentTransfer('family','בדיקה',row);
    expect(rpc).not.toHaveBeenCalled();
    open.and.returnValue({afterClosed:()=>of({reference:'3377',day:'2026-12-10'})});
    page.historyApproved.set(true);
    await page.documentTransfer('family','בדיקה',row);
    expect(open).toHaveBeenCalledWith(ClosingTransferDialog,jasmine.anything());
    expect(rpc).toHaveBeenCalledOnceWith('record_closing_transfer',{p_parent_uid:'family',p_charge_id:'nov',
      p_item:'line',p_amount:4500,p_reference:'3377',p_date:'2026-12-10'});
    expect(page.historyApproved()).toBeFalse();
    expect(page.successMessage()).toContain('היתרה לא השתנתה');
  });

  it('saves a reviewed family only after approval and refreshes open details', async () => {
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const now = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
    const draft: ParentChargeRow = { ...charge(1), raw_status: 'draft', charge_kind: 'monthly',
      billing_month: now.slice(0,7)+'-01', charge_amount_agorot: 22500, remaining_agorot: 22500 };
    data[0] = draft;
    page.toggleChargeSelection(draft.id,true);
    page.toggleChargeSelection('2',true);
    page.detailsOpenFor.set(draft.id);
    const rpc = jasmine.createSpy('rpc').and.callFake(async (_: string, args: any) => {
      if (args.p_mode === 'single_preview') return {data: {chargeId: draft.id, parentUid: draft.parent_uid,
        token: 'review', date: now, requiresApproval: true, history: [{month:'2026-11-01',before:0,after:9000}]}};
      data[0] = {...draft, charge_amount_agorot: 18000, remaining_agorot: 18000};
      return { data: {chargeId:draft.id,parentUid:draft.parent_uid,remaining:18000,
        collectionReview:readyRow({chargeId:draft.id,parentUid:draft.parent_uid,
          sourceStatus:'draft',viewStatus:'draft',expectedRemainingAgorot:18000})}, error: null };
    });
    setDbTenantForTests(() => ({...db, rpc}));
    const details = spyOn(page, 'openChargeDetails').and.resolveTo();
    await page.recalculateParentCharge(draft);
    expect(rpc.calls.count()).toBe(1);
    expect(rpc).toHaveBeenCalledOnceWith('reconcile_parent_month', {
      p_parent_uid:draft.parent_uid, p_billing_date:now, p_mode:'single_preview',
    });
    expect(open).toHaveBeenCalledOnceWith(jasmine.any(Function), jasmine.objectContaining({
      data: jasmine.objectContaining({chargeId:draft.id, requiresApproval:true,
        history:[{month:'2026-11-01',before:0,after:9000}]}),
    }));
    open.and.returnValue({ afterClosed: () => of(true) });
    await page.recalculateParentCharge(draft);
    expect(rpc.calls.count()).toBe(3);
    expect(rpc).toHaveBeenCalledWith('reconcile_parent_month', {p_parent_uid:draft.parent_uid,
      p_billing_date:now,p_mode:'single_apply',p_expected:'review',p_approve_history:true});
    expect(page.charges().find(c => c.id === draft.id)?.remaining_agorot).toBe(18000);
    expect(page.selectedRows().map(c=>c.id)).toEqual([draft.id,'2']);
    expect(page.checkAgain()).toBeTrue();
    expect(details).toHaveBeenCalledOnceWith(draft.id);
    expect(page.successMessage()).toContain('בדיקת הגבייה עברה');
    expect(page.error()).toBeNull();
  });

  it('shows the two dates and the result of verification without starting collection',async()=>{
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
    const draft={...data[0],raw_status:'draft',charge_kind:'monthly',billing_month:day.slice(0,7)+'-01'};
    page.toggleChargeSelection('1',true);
    const plan={chargeId:'1',parentUid:'p1',date:day,token:'t',requiresApproval:false,
      history:[],before:10000,after:10000,remaining:10000,issues:[],changes:[
        {kind:'reprice',childName:'ילד',day:'2026-12-28',fromDay:'2026-12-29',amount:0,oldPrice:4500,newPrice:4500},
        {kind:'reprice',childName:'ילד',day:'2026-12-30',status:'סיום סדרה',amount:-4500,oldPrice:4500,newPrice:0,
          slot:'12:00–12:30 · מדריכה א'},
        {kind:'lesson',childName:'ילד',day:'2026-12-30',amount:4500,slot:'13:00–13:30 · מדריכה ב · מסלול חדש'}
      ]};
    const check=heldRow(previewRow(draft),'מופע חסר');
    const rpc=jasmine.createSpy('rpc').and.callFake(async (_,args)=>({data:args.p_mode==='single_preview'
      ? plan : {...plan,collectionReview:check}}));
    setDbTenantForTests(()=>({...db,rpc}));
    open.and.callFake((component,config)=>{
      dialogData=config.data;
      const dialog=TestBed.createComponent(component);
      dialog.detectChanges();
      const text=dialog.nativeElement.textContent;
      expect(text).toContain('הזזת שיעור מ־29.12 ל־28.12');
      expect(text).toContain('איפוס השיעור');
      expect(text).toContain('הוספת שיעור');
      expect(text).toContain('12:00–12:30 · מדריכה א');
      expect(text).toContain('13:00–13:30 · מדריכה ב · מסלול חדש');
      expect(text).toContain('שמירה ללא סליקה');
      dialog.destroy();
      return {afterClosed:()=>of(true)};
    });
    await page.recalculateParentCharge(draft);
    expect(page.error()).toContain('הגבייה עדיין חסומה');
    expect(page.blockedSelection()[0].action).toBe('details');
    expect(rpc.calls.allArgs().map(([name])=>name)).toEqual(['reconcile_parent_month','reconcile_parent_month']);
  });

  it('directs a secretary to manual review when the draft cannot be mapped safely',async()=>{
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    page.toggleChargeSelection('1',true);
    spyOn(page,'canRecalculateParentCharge').and.returnValue(true);
    const rpc=jasmine.createSpy('rpc').and.resolveTo({data:{blockedCancellation:'חסום',issues:[
      {source:{day:'2026-12-29',childName:'ילד'},reason:'יש לבדוק הזזה כפולה בלוח'}]}});
    setDbTenantForTests(()=>({...db,rpc}));
    await page.recalculateParentCharge(data[0]);
    expect(page.error()).toContain('ילד');
    expect(page.error()).toContain('הזזה כפולה');
    expect(page.blockedSelection()[0].action).toBe('details');
    expect(open).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('previews Bereshit without saving, then requires a matching review for the same billing day', async () => {
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const date = '2026-12-10';
    const rpc = jasmine.createSpy('rpc').and.callFake(async () => ({
      data: { date, parentUid: 'p1', parentName: 'משפחה', token: 'v1', expiresAt: new Date(Date.now()+1800000).toISOString(), requiresApproval: true, before: 4500, after: 0, remaining: 0,
        history: [{month:'2026-11-01',chargeId:'draft1',before:0,after:9000,
          lines:[{day:'2026-11-10',childName:'ילדה',reason:'שינוי מסלול',oldPrice:0,newPrice:4500},
            {day:'2026-11-17',childName:'ילדה',reason:'שינוי מסלול',oldPrice:0,newPrice:4500}]}],
        changes: [{ day: '2026-11-22', amount: -4500, kind: 'offset' }], issues: [] },
    }));
    setDbTenantForTests(() => ({
      rpc, from(name: string) {
        if (name !== 'parents') return db.from(name);
        return {
          select() { return this; }, eq() { return this; }, order() { return this; },
          range() { return { data: [{ uid: 'p1' }], count: 1, error: null }; },
        };
      },
    }));
    page.billingRunDate.set(date);
    page.billingToolsOpen.set(true);
    await page.runbilling();
    fixture.detectChanges();
    expect(rpc).toHaveBeenCalledOnceWith('reconcile_parent_month', jasmine.objectContaining({
      p_parent_uid: 'p1', p_mode: 'preview', p_expected: null,
    }));
    expect(fixture.nativeElement.querySelector('.monthly-preview').textContent).toContain('קיזוז שיעור ששולם');
    expect(fixture.nativeElement.querySelector('.monthly-preview details').open).toBeTrue();
    expect(fixture.nativeElement.querySelector('.monthly-preview').textContent).toContain('שינוי מסלול');
    expect(page.historyDelta()).toBe(9000);
    page.billingRunDate.set('2026-12-11');
    await page.calculateMonthly(true);
    expect(rpc.calls.count()).toBe(1);
    page.billingRunDate.set(date);
    await page.calculateMonthly(true);
    expect(rpc.calls.count()).toBe(1);
    fixture.nativeElement.querySelector('.monthly-preview input[type=checkbox]').click();
    await page.calculateMonthly(true);
    expect(page.historyApproved()).toBeFalse();
    expect(rpc.calls.mostRecent().args[1]).toEqual(jasmine.objectContaining({ p_expected: 'v1', p_mode: 'apply', p_approve_history: true }));
    expect(page.monthlyRun()?.mode).toBe('apply');
    expect(open).not.toHaveBeenCalled();
  });

  it('keeps Bereshit rows compact and all four actions together across screen sizes',async()=>{
    const root=fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.billing-compact')).toBeNull();
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    spyOn(page,'isCurrentDraft').and.returnValue(true);
    page.filtersExpanded.set(true);
    page.toggleChargeSelection('1',true);
    fixture.detectChanges();
    await fixture.whenStable();
    const billing=root.querySelector<HTMLElement>('.billing-compact')!;
    const row=billing.querySelector<HTMLElement>('tbody tr')!;
    const actions=Array.from(row.querySelectorAll<HTMLButtonElement>('.actions button'));
    expect(actions.length).toBe(4);
    for (const width of [360,768,851,950,1150,1280,1920]) {
      root.style.width=width+'px';
      const context='width '+width;
      expect(billing.clientWidth).withContext(context).toBeLessThanOrEqual(1280);
      expect(billing.scrollWidth).withContext(context).toBeLessThanOrEqual(billing.clientWidth+2);
      const centers=actions.map(button=>button.getBoundingClientRect().top+button.offsetHeight/2);
      expect(Math.max(...centers)-Math.min(...centers)).withContext(context).toBeLessThan(2);
      if(width>=1150) {
        expect(row.offsetHeight).withContext(context).toBeLessThanOrEqual(60);
        expect(billing.querySelector<HTMLElement>('.summaries')!.offsetHeight).withContext(context).toBeLessThanOrEqual(52);
      }
    }
  });

  it('fits the filters, charge rows and selection controls on phone and desktop', async () => {
    page.filtersExpanded.set(true);
    page.toggleChargeSelection('1', true);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    for (const width of [360, 768, 950, 1280]) {
      root.style.width = width + 'px';
      const card = root.querySelector('.billing-tab-panel .ui-tabs-frame')!;
      expect(card.scrollWidth).withContext('card ' + width).toBeLessThanOrEqual(card.clientWidth + 2);
      expect(root.scrollWidth).withContext('page ' + width).toBeLessThanOrEqual(width + 2);
    }
  });
});
