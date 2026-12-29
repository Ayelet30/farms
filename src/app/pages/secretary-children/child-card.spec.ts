import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { createClient } from '@supabase/supabase-js';
import type { Evidence } from './lesson-settlements';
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

function settlementFixture() {
  const first = { ...item, id: '00000000-0000-0000-0000-000000000001', occur_date:'2026-11-15' };
  const next = { ...first, id: '00000000-0000-0000-0000-000000000002', occur_date:'2026-11-22' };
  const rows = [first,next].map(i => ({ ...lesson, occurDate:i.occur_date, isCancellation:true, status:'בוטל', isBillable:false }));
  const charges = ['family','december'].map((id,index) => ({
    id, parent_uid:'p', status:'paid', amount_agorot:18000, currency:'ILS', billing_month:index ? '2026-12-01' : '2026-11-01',
  }));
  const views = charges.map(c => ({ ...paid, id:c.id, parent_uid:'p', charge_amount_agorot:18000, paid_agorot:18000, paymentVerified:true }));
  const evidence: Evidence = {
    charges, missing:[], credits:[], receipts:[],
    adjustments:[first,next].map((i,k) => ({ id:'offset'+k, source_id:i.id, source_table:'lesson_billing_items',
      parent_uid:'p', child_id:'a', charge_id:'december', item_date:i.occur_date, related_lesson_id:'series',
      item_code:'prior_month_lesson_credit', quantity:1, amount_agorot:-4500 })),
  };
  const receipts = [first,next].map(i => ({ source:i.id, sourceCharge:'family', child:'a', lesson:'series',
    day:i.occur_date, original:4500, prior:4500, reason:'בדיקת משרד' }));
  const ledger = () => new ChildLedger('a',[first,next],[invoice],views,false,false,false,[],evidence);
  return { evidence, first, next, rows, views, receipts, ledger, result: () => ledger().forLesson(rows[0])! };
}

describe('Lesson settlement evidence', () => {
  it('distinguishes verified, partial, recorded and draft offsets even when the view says paid', () => {
    const { evidence, result } = settlementFixture();
    expect(result().net).toBe(0);
    evidence.adjustments[0].amount_agorot = -1500;
    expect(result()).toEqual(jasmine.objectContaining({ state:'partialOffset', net:30 }));
    expect(result().settlement?.remaining).toBe(30);
    evidence.charges[1].status = 'draft';
    expect(result().state).toBe('draftOffset');
    expect(result().settlement?.offset).toBe(0);
    expect(result().settlement?.remaining).toBe(45);
    evidence.charges[1].status = 'pending';
    expect(result().state).toBe('recorded');
    evidence.charges[1].status = 'cancelled';
    expect(result().state).toBe('pending');
    evidence.charges[0].status = 'cancelled';
    expect(result().state).toBe('none');
  });

  it('keeps a normal paid lesson and an open charge distinct from a non-billable cancellation', () => {
    const { evidence, result, rows, views } = settlementFixture();
    evidence.adjustments = [];
    expect(result().state).toBe('pending');
    rows[0].isBillable = true;
    expect(result().state).toBe('paid');
    evidence.charges[0].status = views[0].status = 'partial';
    views[0].paid_agorot = views[0].remaining_agorot = 9000;
    expect(result().state).toBe('open');
    expect(result().net).toBeNull();
  });

  it('uses only the matching verified transfer and does not count a reported one', () => {
    const { evidence, result, receipts } = settlementFixture();
    evidence.adjustments = [];
    evidence.receipts = [{ ...receipts[0], prior:0, reason:'', pending:true }];
    expect(result().state).toBe('reported');
    expect(result().settlement?.bank).toBe(0);
    Object.assign(evidence.receipts[0],{ pending:false, bankAmount:4500, bankDate:'2026-12-20' });
    expect(result().state).toBe('bank');
    expect(result().net).toBe(0);
    evidence.receipts[0].day = '2026-11-22';
    expect(result().state).toBe('review');
    expect(result().settlement?.bank).toBe(0);
  });

  it('does not infer a credit by price, free-text dates or family charge', () => {
    const { evidence, result, views, first } = settlementFixture();
    evidence.adjustments = [];
    const credit = { id:'credit', parent_uid:'p', child_id:'a', amount_agorot:4500, related_charge_id:'december', reason:'15/11' };
    evidence.credits.push(credit);
    views[1].credits_agorot = 4500;
    views[1].paid_agorot = 13500;
    expect(result().state).toBe('review');
    expect(result().net).toBeNull();
    credit.reason = 'lesson_billing_item_id=' + first.id;
    expect(result().state).toBe('credit');
    credit.amount_agorot = views[1].credits_agorot = 2000;
    views[1].paid_agorot = 16000;
    expect(result().state).toBe('partialCredit');
    expect(result().settlement?.remaining).toBe(25);
    credit.child_id = 'b';
    expect(result().state).toBe('pending');
  });

  it('rejects wrong dates, families, siblings, duplicated amounts and mismatched payments', () => {
    const { evidence, result, views } = settlementFixture();
    const a = evidence.adjustments[0];
    a.parent_uid = 'other';
    expect(result().state).toBe('review');
    a.parent_uid = 'p';
    a.child_id = 'b';
    expect(result().state).toBe('pending');
    a.child_id = 'a';
    a.item_date = '2026-11-22';
    expect(result().state).toBe('review');
    a.item_date = '2026-11-15';
    evidence.adjustments.push({ ...a });
    expect(result().settlement?.offset).toBe(45);
    evidence.adjustments.push({ ...a, id:'other' });
    expect(result().state).toBe('review');
    expect(result().net).toBeNull();
    views[1].paymentVerified = false;
    expect(result().settlement?.offset).toBe(0);
  });

  it('does not turn a missing private API or a prior total into a verified payment or open entitlement', () => {
    const { evidence, result, receipts } = settlementFixture();
    evidence.missing = ['החזרים'];
    expect(result().state).toBe('offset');
    expect(result().settlement?.warnings.length).toBeGreaterThan(0);
    evidence.adjustments = [];
    expect(result().state).toBe('review');
    evidence.missing = [];
    evidence.receipts = receipts;
    expect(result().state).toBe('review');
    expect(result().settlement?.offset).toBe(0);
  });

  it('uses a unique moved source, keeps draft and original amounts separate and invalidates edited flags', () => {
    const { evidence, rows, ledger } = settlementFixture();
    evidence.charges[1].status = 'draft';
    const moved = { ...rows[0], exceptionDate:rows[0].occurDate, occurDate:'2026-11-16' };
    expect(ledger().forLesson(moved)?.state).toBe('draftOffset');
    expect(ledger().forLesson({ ...moved,occurDate:rows[1].occurDate })?.state).toBe('review');
    evidence.adjustments = [];
    const snapshot = ledger();
    expect(snapshot.forLesson(moved)?.state).toBe('pending');
    moved.isBillable = true;
    expect(snapshot.forLesson(moved)?.state).toBe('paid');
    expect(snapshot.forLesson({ ...moved,childId:'b' })).toEqual(jasmine.objectContaining({
      state:'review',amount:null,invoices:[],
    }));
  });

  it('separates a verified bank payment from a partial offset and warns on conflicting totals', () => {
    const { evidence, receipts, result } = settlementFixture();
    evidence.adjustments[0].amount_agorot = -2500;
    evidence.receipts = [{ ...receipts[0], reason:'', prior:2500, bankAmount:2000, bankDate:'2026-12-20' }];
    expect(result().state).toBe('combined');
    expect(result().settlement?.offset).toBe(25);
    expect(result().settlement?.bank).toBe(20);
    expect(result().net).toBe(0);
    evidence.receipts[0].bankAmount = 4500;
    expect(result().state).toBe('review');
    expect(result().net).toBeNull();
  });

  it('loads both months once per source, verifies payments and calls only the child-scoped API', async () => {
    const { evidence, first, next, views, rows, receipts } = settlementFixture();
    const tables: Record<string,unknown[]> = {
      lesson_billing_items:[first,next], charges:evidence.charges, charge_items:evidence.adjustments,
      parent_credits:[], v_parent_charges:views, payments:views.map(v => ({ id:v.id,charge_id:v.id,parent_uid:'p',amount:180 })),
    };
    const reads:string[] = [];
    const db = { rpc:jasmine.createSpy().and.resolveTo({ data:receipts }), from(name:string) {
      let data = tables[name];
      reads.push(name);
      return { select(){return this;}, eq(){return this;}, lt(){return this;}, or(){return this;}, order(){return this;},
        in(field:string,ids:string[]){data=data.filter((r:any) => ids.includes(r[field]));return this;},
        range(){return { data,count:data.length };} };
    }};
    const ledger = await readChildLedger(db,'a',async () => [invoice],() => 'bereshit_farm');
    expect(db.rpc).toHaveBeenCalledOnceWith('child_lesson_receipts',{ p_child_id:'a' });
    expect(reads.length).toBe(7);
    expect(rows.map(r => ledger.forLesson(r)?.state)).toEqual(['offset','offset']);
  });
});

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

  it('shows two November offsets with separate warnings, December charge, original invoice and a single 90 total', () => {
    const { evidence, rows, ledger, receipts } = settlementFixture();
    evidence.receipts = receipts;
    Object.assign(card,{ lessonsHistory:rows, ledger:ledger() });
    fixture.detectChanges();
    expect(card.lessonSummary.offset).toBe(90);
    expect(card.lessonSummary.paid).toBe(0);
    expect(host.querySelectorAll('[data-state="offset"]').length).toBe(2);
    expect(host.querySelectorAll('.financial-warning').length).toBe(2);
    expect(host.querySelector('.financial-warning')?.textContent).toContain('בדיקת משרד');
    expect(host.querySelector('.financial-summary')?.textContent).toContain('90');
    const summary = host.querySelector<HTMLElement>('.financial-cell summary')!;
    expect(summary.textContent).toContain('45');
    expect(summary.textContent).toContain('12/2026');
    summary.click();
    fixture.detectChanges();
    expect(host.querySelector('details[open]')?.textContent).toContain('180');
    expect(host.querySelector('.doc-link')?.textContent).toContain('12345');
    card.setLessonFilter('paid');
    expect(card.filteredLessonsHistory.length).toBe(0);
    card.setLessonFilter('offset');
    expect(card.filteredLessonsHistory.length).toBe(2);
    Object.assign(card,{ lessonsHistory:[...rows,rows[0]] });
    expect(card.lessonSummary.offset).toBe(90);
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

  describe('cancellation source in the lessons tab', () => {
    const day = '2026-12-03';
    const moved = '2026-12-05';
    const occurrence = { lesson_id: 'series', child_id: 'a', occur_date: day, status: 'בוטל', is_cancellation: true };
    const parent = { id: 'p', lesson_id: 'series', occur_date: day, status: 'בוטל',
      canceller_role: 'parent', note: 'בוטל על ידי ההורה - פרטי', is_billable: false, is_makeup_allowed: true };
    const closure = { ...parent, id: 'f', canceller_role: 'secretary', note: 'בוטל עקב יום השבתה בחווה: חג' };
    const exceptionReads: URLSearchParams[] = [];
    let onRead: (() => void) | undefined;
    let connection: jasmine.Spy;

    beforeEach(() => {
      card.tab = 'lessons';
      connection = spyOn<any>(card, 'dbc');
      spyOn<any>(card, 'childRecords').and.resolveTo([]);
      exceptionReads.length = 0;
    });

    function farm(schema: string, rows: object[], exceptions: object[] | Promise<object[]>, denyNotes = false) {
      return createClient('https://fixture.invalid', 'test', {
        db: { schema }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: async (url, options) => {
          const { pathname, searchParams } = new URL(String(url));
          expect(new Headers(options?.headers).get('accept-profile')).toBe(schema);
          expect(options?.method).toBe('GET');
          let data: object[] = [];
          if (pathname.endsWith('/lessons_occurrences')) {
            expect(searchParams.get('child_id')).toBe('eq.a');
            data = rows.map(row => ({ ...row }));
          } else if (pathname.endsWith('/lesson_occurrence_exceptions')) {
            exceptionReads.push(searchParams);
            onRead?.();
            if (denyNotes && searchParams.get('select')?.includes('note')) {
              return new Response(JSON.stringify({ code: '42501' }), { status: 403 });
            }
            data = await exceptions;
          } else {
            expect(pathname).toMatch(/(lesson_attendance|lesson_notes_simple|lesson_occurrence_metadata)$/);
          }
          return new Response(JSON.stringify(data), { headers: { 'content-range': '0-0/' + data.length } });
        } },
      });
    }

    async function render(rows: object[], exceptions: object[], denyNotes = false) {
      connection.and.resolveTo(farm('first', rows, exceptions, denyNotes));
      await card.loadChildLessonsHistory();
      expect(card.lessonsHistoryError).toBeNull();
      fixture.detectChanges();
      return Array.from(host.querySelectorAll('.lesson-status-chip'), el => el.textContent?.trim());
    }

    for (const [scenario, record, label] of [
      ['approved parent request', parent, 'ההורה'],
      ['secretary acting for the parent', { ...parent, note: 'בוטל על ידי המזכירות' }, 'ההורה'],
      ['farm holiday', closure, 'החווה'],
      ['SICK registered by the office', { ...closure, note: 'בוטל עקב היעדרות מדריך' }, 'החווה'],
      ['approved instructor holiday', { ...closure, canceller_role: 'instructor', note: 'בוטל עקב חופש מדריך' }, 'החווה'],
    ] as const) {
      it('renders ' + scenario + ' without exposing notes or changing the cancelled filter', async () => {
        card.lessonsHistoryStatus = 'בוטל';
        expect(await render([occurrence], [record])).toEqual(['בוטל – ' + label]);
        expect(host.textContent).not.toContain(record.note);
        expect('note' in card.lessonsHistory[0].cancellation!).toBeFalse();
        expect(card.lessonsHistory[0].isBillable).toBeFalse();
        expect(card.lessonsHistory[0].isMakeupAllowed).toBeTrue();
      });
    }

    it('uses the original date or a unique legacy target date and rejects conflicting or shared keys', async () => {
      const row = { ...occurrence, occur_date: moved, original_occur_date: day };
      const legacy = { ...parent, occur_date: moved };
      expect(await render([row], [closure])).toEqual(['בוטל – החווה']);
      expect(exceptionReads[0].getAll('occur_date')).toEqual(['gte.' + day, 'lte.' + moved]);
      expect(await render([row], [legacy])).toEqual(['בוטל – ההורה']);
      expect(await render([row], [closure, legacy])).toEqual(['בוטל – מקור לא ידוע']);
      expect(await render([row, { ...occurrence, occur_date: moved }], [legacy]))
        .toEqual(['בוטל – מקור לא ידוע', 'בוטל – מקור לא ידוע']);
    });

    it('clears the source when a lesson is restored even if an old timestamp remains', async () => {
      expect(await render([occurrence], [parent])).toEqual(['בוטל – ההורה']);
      const restored = { ...occurrence, status: 'אושר', is_cancellation: false, canceled_at: '2026-12-01' };
      expect(await render([restored], [])).toEqual(['מאושר']);
      expect(card.lessonsHistory[0].cancellationSource).toBeNull();
      expect(exceptionReads.length).toBe(1);
    });

    it('does not treat a pending CANCEL_OCCURRENCE request as a cancellation', async () => {
      const pending = { ...occurrence, status: 'אושר', is_cancellation: false, hasPendingCancel: true };
      expect(await render([pending], [])).toEqual(['מאושר']);
      expect(card.lessonsHistory[0].cancellationSource).toBeNull();
      expect(exceptionReads.length).toBe(0);
    });

    it('does not guess from missing history, staff role, payment, makeup or conflicting evidence', async () => {
      host.style.width = '375px';
      const unknown = ['בוטל – מקור לא ידוע'];
      expect(await render([{ ...occurrence, is_billable: true, is_makeup_allowed: false }], [])).toEqual(unknown);
      expect(await render([occurrence], [{ ...closure, note: null }])).toEqual(unknown);
      expect(await render([occurrence], [{ ...closure, canceller_role: 'instructor', note: 'חופש' }])).toEqual(unknown);
      expect(await render([{ ...occurrence, canceller_role: 'parent' }], [closure])).toEqual(unknown);
      expect(await render([occurrence], [parent, closure])).toEqual(unknown);
      expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth + 1);
    });

    it('uses one batched read across lessons, including distinct dates of the same series', async () => {
      const rows = [occurrence, { ...occurrence, occur_date: moved }, { ...occurrence, lesson_id: 'second' }];
      await render(rows, [parent, { ...closure, occur_date: moved }]);
      expect(card.lessonsHistory.map(row => row.cancellationSource)).toEqual(['parent', 'farm', 'unknown']);
      expect(exceptionReads.length).toBe(1);
      expect(exceptionReads[0].get('select')).toContain('canceller_role,note');
      expect(exceptionReads[0].get('lesson_id')).toBe('in.(series,second)');
    });

    it('preserves existing flags when optional columns are restricted', async () => {
      const { note, canceller_role, ...flags } = parent;
      expect(await render([occurrence], [flags], true)).toEqual(['בוטל – מקור לא ידוע']);
      expect(card.lessonsHistory[0].isMakeupAllowed).toBeTrue();
      expect(exceptionReads.length).toBe(2);
      expect(exceptionReads[1].get('select')).not.toContain('note');
    });

    it('discards a delayed response after switching farms with identical child, lesson and date', async () => {
      let release!: (rows: object[]) => void;
      const delayed = new Promise<object[]>(resolve => release = resolve);
      connection.and.resolveTo(farm('first', [occurrence], delayed));
      const started = new Promise<void>(resolve => onRead = resolve);
      const pending = card.loadChildLessonsHistory();
      await started;
      onRead = undefined;
      expect(exceptionReads.length).toBe(1);
      card.closeDetails();
      card.drawerChild = child;
      connection.and.resolveTo(farm('second', [occurrence], [closure]));
      await card.loadChildLessonsHistory();
      release([parent]);
      await pending;
      expect(card.lessonsHistory.map(row => row.cancellationSource)).toEqual(['farm']);
    });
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
