import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ChildInvoice, ChildLedger, readChildLedger, readAllPages } from './child-ledger';
import { SecretaryChildrenComponent } from './secretary-children.component';
import { matchLessonCovers } from './child-lesson-covers';

const item = { child_id: 'a', lesson_id: 'series', occur_date: '2026-12-03', charge_id: 'family', amount_agorot: 4500 };
const invoice: ChildInvoice = {
  id: 'document',
  child_id: 'a', charge_id: 'family', payment_id: 'tx', document_number: '12345',
  amount_agorot: 4500, created_at: '2026-12-04T12:00:00Z', invoice_url: null, tranzila_pdf_url: null,
  invoice_storage_bucket: null, invoice_storage_path: null,
};
const paid = { id: 'family', paid_agorot: 99000, status: 'paid', remaining_agorot: 0, credits_agorot: 0 };
const key = 'series_2026-12-03';
const child = { child_uuid: 'a', first_name: 'בדיקה', last_name: 'אחת', status: 'Active' };
const second = { ...child, child_uuid: 'b', last_name: 'שתיים' };
const lesson = { lessonId: 'series', childId: 'a', occurDate: '2026-12-03', status: 'מאושר', attendanceStatus: 'present',
  startTime: '13:00', endTime: '13:45', intakeType: 'REGULAR', isBillable: true };

describe('Child ledger', () => {
  it('matches a cover only to the effective slot and instructor, including same-day moves', () => {
    const slot = { ...item, instructor_id: 'original', start_time: '19:00:00', end_time: '19:30:00' };
    const cover = { ...slot, original_instructor_id: 'original', external_substitutes: { full_name: 'שקד' } };
    expect(matchLessonCovers([cover], [slot]).get(key)).toBe('שקד');
    for (const changed of [{ start_time: '17:30:00' }, { end_time: '18:00:00' },
      { instructor_id: 'another' }, { occur_date: '2026-12-10' }, { is_cancellation: true }]) {
      expect(matchLessonCovers([cover], [{ ...slot, ...changed }]).size).toBe(0);
    }
    expect(matchLessonCovers([cover], [slot, slot]).size).toBe(0);
  });

  it('never uses a sibling invoice, a different occurrence, or family amounts', () => {
    const ledger = new ChildLedger('a', [item, { ...item, child_id: 'b' }, { ...item, occur_date: '2026-12-10' }],
      [invoice, { ...invoice, child_id: 'b' }], [paid]);
    expect(ledger.invoices).toEqual([invoice]);
    expect(ledger.byOccurrence.get(key)).toEqual({ state: 'paid', label: 'שולם', amount: 45, invoices: [invoice] });
    expect(ledger.byOccurrence.size).toBe(2);
    expect(ledger.byCharge.get('family')?.length).toBe(2);
  });

  it('distinguishes drafts, failed, partly paid and credited charges', () => {
    for (const status of ['open', 'draft', 'failed', 'partial']) {
      const result = new ChildLedger('a', [item], [], [{ ...paid, status, paid_agorot: 0, remaining_agorot: 1 }]);
      expect(result.byOccurrence.get(key)?.state).toBe('open');
    }
    const credited = new ChildLedger('a', [item], [], [{ ...paid, credits_agorot: 2000 }]);
    expect(credited.byOccurrence.get(key)?.state).toBe('settled');
  });

  it('matches payment details by payment ID and charge, using net balance after credits', () => {
    const tx = { id: 'tx', charge_id: 'other', date: '2026-12-04', payment_method: 'cash' };
    const ledger = new ChildLedger('a', [item], [invoice], [{ ...paid, charge_amount_agorot: 100000,
      credits_agorot: 1000, remaining_agorot: 1000 }], false, false, false, [tx]);
    expect(ledger.payments.has(invoice)).toBeFalse();
    expect(ledger.byOccurrence.get(key)?.state).toBe('settled');
  });

  it('does not guess when multiple charges exist, but ignores superseded charges', () => {
    const lines = [item, { ...item, charge_id: 'other' }];
    const ambiguous = new ChildLedger('a', lines, [], [paid, { ...paid, id: 'other' }]);
    expect(ambiguous.byOccurrence.get(key)?.state).toBe('review');
    expect(ambiguous.byOccurrence.get(key)?.amount).toBeNull();
    const replaced = new ChildLedger('a', lines, [], [paid, { ...paid, id: 'other', status: 'cancelled' }]);
    expect(replaced.byOccurrence.get(key)?.amount).toBe(45);
  });

  it('continues after a short page and isolates invoice read failures', async () => {
    const data = await readAllPages(() => ({ range: (n: number) => ({ data: [n], count: 3 }) }));
    expect(data).toEqual([0, 1, 2]);
    const db = { from(table: string) {
      return {
        select() { return this; }, order() { return this; },
        in(field: string, ids: string[]) { expect(ids).toEqual(['family']); return this; },
        eq(field: string, value: string) { if (field === 'child_id') expect(value).toBe('a'); return this; },
        range() { return table === 'payment_invoices' ? { error: 'denied' } :
          { data: table === 'v_parent_charges' ? [paid] : [item], count: 1 }; },
      };
    } };
    const ledger = await readChildLedger(db, 'a', async () => { throw new Error('denied'); });
    expect(ledger.invoicesError).toBeTrue();
    expect(ledger.byOccurrence.get(key)?.state).toBe('paid');
  });
});

describe('Secretary child workspace', () => {
  let fixture: ComponentFixture<SecretaryChildrenComponent>;
  let card: SecretaryChildrenComponent;
  let host: HTMLElement;
  beforeEach(async () => {
    spyOn(SecretaryChildrenComponent.prototype, 'ngOnInit').and.resolveTo();
    await TestBed.configureTestingModule({
      imports: [SecretaryChildrenComponent], providers: [provideRouter([]), provideNoopAnimations()],
    }).compileComponents();
    fixture = TestBed.createComponent(SecretaryChildrenComponent);
    host = fixture.nativeElement;
    card = fixture.componentInstance;
    Object.assign(card, { isLoading: false, children: [child, second], drawerChild: child, selectedId: 'a',
      lessonsHistory: [{ ...lesson }], ledger: new ChildLedger('a', [item], [invoice], [paid]) });
    (card as any).buildChildForm(child);
    fixture.detectChanges();
  });

  it('links the parent name to that parent even when another parent has the same name', () => {
    card.drawerChild = { ...child, parent_uid: 'parent-a',
      parent: { uid: 'parent-a', first_name: 'הורה', last_name: 'אחד', phone: null, email: null } };
    fixture.detectChanges();
    const link = host.querySelector<HTMLAnchorElement>('.profile .parent-card-link')!;
    expect(new URL(link.href).pathname).toBe('/secretary/parents');
    expect(new URL(link.href).searchParams.get('parentUid')).toBe('parent-a');
    expect(link.textContent).toContain('הורה אחד');
  });

  it('shows a substitute tooltip on tap without upgrading an unconfirmed assignment to a held lesson', () => {
    const row = card.lessonsHistory[0];
    Object.assign(row, { instructorName: 'ליהי', substituteName: 'שקד', attendanceStatus: null });
    fixture.detectChanges();
    expect(card.substituteBadge(row)?.label).toContain('שיבוץ');
    row.officeNotes = 'לחייב שקד העבירה את השיעור';
    fixture.detectChanges();
    const button = host.querySelector<HTMLButtonElement>('.cover-indicator')!;
    expect(button.getAttribute('aria-label')).toBe('התקיים ע"י מחליף חיצוני – שקד');
    button.click();
    fixture.detectChanges();
    expect(document.querySelector('.cdk-overlay-container')?.textContent).toContain('שקד');
    row.officeNotes = null;
    row.attendanceStatus = 'present';
    expect(card.substituteBadge(row)?.label).toContain('התקיים');
    row.isCancellation = true;
    fixture.detectChanges();
    expect(host.querySelector('.cover-indicator')).toBeNull();
  });

  it('reads the child documents independently of payment and lesson visibility', async () => {
    const db = { from: () => ({
      select() { return this; }, order() { return this; }, eq() { return this; }, in() { return this; },
      range() { return { data: [], count: 0 }; },
    }) };
    spyOn<any>(card, 'dbc').and.resolveTo(db);
    const documents = spyOn<any>(card, 'childRecords').and.resolveTo([invoice, { ...invoice, child_id: 'b' }]);
    await card.loadLedger();
    card.tab = 'invoices';
    fixture.detectChanges();
    expect(documents).toHaveBeenCalledOnceWith('a', 'invoices');
    expect(host.querySelectorAll('.invoice-summary').length).toBe(1);
    expect(host.querySelector('.invoice-summary')?.textContent).toContain('12345');
    documents.and.resolveTo([invoice, { ...invoice, id: 'second', document_number: '12346' }]);
    host.querySelector<HTMLButtonElement>('.invoices .section-bar button')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(host.querySelectorAll('.invoice-summary').length).toBe(2);
  });

  it('opens the associated document in the card and preserves lesson and directory filters', () => {
    card.searchText = 'בדיקה';
    card.lessonsHistoryFrom = '2026-12-01';
    card.setLessonFilter('paid');
    expect(host.querySelector('tbody')?.textContent).toContain('שולם');
    host.querySelector<HTMLButtonElement>('.doc-link')!.click();
    fixture.detectChanges();
    expect(host.querySelector('.invoice-focus')?.textContent).toContain('03/12/2026');
    expect(host.querySelector('.profile')?.textContent).toContain('בדיקה');
    host.querySelector<HTMLButtonElement>('nav button')!.click();
    fixture.detectChanges();
    expect(card.paymentFilter).toBe('paid');
    expect(card.lessonsHistoryFrom).toBe('2026-12-01');
    card.returnToList();
    fixture.detectChanges();
    expect(card.searchText).toBe('בדיקה');
    expect(host.querySelectorAll('.clickable-row').length).toBe(2);
  });

  it('renders every tab and stacks lessons on a narrow screen', () => {
    host.style.width = '375px';
    for (const tab of card.tabs) {
      card.tab = tab.key;
      fixture.detectChanges();
      expect(host.querySelector('nav .current')?.textContent).toContain(tab.label);
      expect(host.scrollWidth).withContext(tab.key).toBeLessThanOrEqual(host.clientWidth + 1);
    }
    card.tab = 'lessons';
    fixture.detectChanges();
    expect(getComputedStyle(host.querySelector('tbody tr')!).display).toBe('grid');
    host.style.width = '1450px';
    expect(getComputedStyle(host.querySelector('tbody tr')!).display).toBe('table-row');
  });

  it('never infers attendance from elapsed time or payment from a flag', () => {
    const past = (card as any).getLessonHistoryStatus({ occur_date: '2000-01-01' }, false);
    expect(past).not.toBe('התקיים');
    expect(card.displayStatus({ ...lesson, status: 'בוטל' } as any)).toBe('בוטל');
    expect(card.payment({ ...lesson, lessonId: 'different' } as any).state).toBe('none');
    card.lessonsHistoryFrom = '2027-01-01';
    expect(card.filteredLessonsHistory.length).toBe(0);
    card.invoiceSearch = '03/12';
    expect(card.filteredInvoices).toEqual([invoice]);
    card.invoiceMonth = '2026-11';
    expect(card.filteredInvoices).toEqual([]);
  });

  it('discards late financial responses when the child changes', async () => {
    let release!: (db: unknown) => void;
    spyOn<any>(card, 'dbc').and.returnValue(new Promise(resolve => release = resolve));
    const pending = card.loadLedger();
    spyOn<any>(card, 'loadDrawerData').and.resolveTo();
    await card.openDetails('b');
    release({});
    await pending;
    expect(card.selectedId).toBe('b');
    expect(card.ledger).toBeNull();
    expect(card.filteredInvoices).toEqual([]);
    expect(card.lessonsHistory).toEqual([]);
  });
});
