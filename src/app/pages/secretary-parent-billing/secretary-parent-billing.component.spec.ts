import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { bindAttempts, parseVerified, checkChoices } from './verified-selection';
import { SecretaryParentBillingComponent } from './secretary-parent-billing.component';
import { CollectPaymentsDialogComponent } from './collect-payments-dialog.component';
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
      imports: [SecretaryParentBillingComponent],
      providers: [provideRouter([]), { provide: PaymentsService, useValue: { listParentCharges: list } },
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
    response.rows[0].expectedRemainingAgorot++;
    expect(()=>bindAttempts([row],response)).toThrow();
  });

  it('sends only the imported ID and approved amount after confirmation and a matching server ticket', async () => {
    data[0].id=id; data[25].id=id2;
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const approval = jasmine.createSpy('rpc').and.callFake(async (name, payload) => {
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
        expect(approval).not.toHaveBeenCalled();
        return {afterClosed:()=>of({confirmed:true,rows:[{...config.data.charges[0],paymentMethod:'credit_card'}]})};
      });
      await page.openChargeSelectedDialog();
      expect(approval).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledOnceWith(jasmine.objectContaining({chargeIds:[id],chargeId:id,
        tenantSchema:'bereshit_farm',expectedRemainingAgorot:10000,attemptId:id3,approvalId:id2,parentUid:'p1'}));
      expect(page.anySelected()).toBeFalse();
    } finally { delete (db as any).rpc; }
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

  it('saves a reviewed family only after approval and refreshes open details', async () => {
    (page['currentSchema'] as jasmine.Spy).and.returnValue('bereshit_farm');
    await page['changeFarm']('bereshit_farm');
    const now = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
    const draft: ParentChargeRow = { ...charge(1), raw_status: 'draft', charge_kind: 'monthly',
      billing_month: now.slice(0,7)+'-01', charge_amount_agorot: 22500, remaining_agorot: 22500 };
    data[0] = draft;
    page.detailsOpenFor.set(draft.id);
    const rpc = jasmine.createSpy('rpc').and.callFake(async (_: string, args: any) => {
      if (args.p_mode === 'single_preview') return {data: {chargeId: draft.id, parentUid: draft.parent_uid,
        token: 'review', date: now, requiresApproval: true, history: [{month:'2026-11-01',before:0,after:9000}]}};
      data[0] = {...draft, charge_amount_agorot: 18000, remaining_agorot: 18000};
      return { data: draft.id, error: null };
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
    expect(details).toHaveBeenCalledOnceWith(draft.id);
    expect(page.error()).toBeNull();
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
