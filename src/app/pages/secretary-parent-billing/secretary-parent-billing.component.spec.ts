import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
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

  it('fits the filters, charge rows and selection controls on phone and desktop', async () => {
    page.filtersExpanded.set(true);
    page.toggleChargeSelection('1', true);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    for (const width of [360, 768, 950, 1280]) {
      root.style.width = width + 'px';
      const card = root.querySelector('.card')!;
      expect(card.scrollWidth).withContext('card ' + width).toBeLessThanOrEqual(card.clientWidth + 2);
      expect(root.scrollWidth).withContext('page ' + width).toBeLessThanOrEqual(width + 2);
    }
  });
});
