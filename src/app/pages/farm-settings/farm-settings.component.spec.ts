// src/app/pages/farm-settings/farm-settings.component.spec.ts
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { instructorNoteRequired } from '../../services/farm-settings.service';
import { TestBed } from '@angular/core/testing';
import { FarmSettingsComponent } from './farm-settings.component';
import { UiDialogService } from '../../services/ui-dialog.service';
import { setDbTenantForTests, resetDbForTests } from '../../services/supabaseClient.service';

function createQueryMock() {
  const q: any = {
    schema: jasmine.createSpy('schema').and.callFake(() => q),
    from: jasmine.createSpy('from').and.callFake(() => q),
    select: jasmine.createSpy('select').and.callFake(() => q),
    order: jasmine.createSpy('order').and.callFake(() => q),
    eq: jasmine.createSpy('eq').and.callFake(() => q),
    maybeSingle: jasmine.createSpy('maybeSingle').and.callFake(() => q),
    insert: jasmine.createSpy('insert').and.callFake(() => q),
    update: jasmine.createSpy('update').and.callFake(() => q),
    delete: jasmine.createSpy('delete').and.callFake(() => q),
    upsert: jasmine.createSpy('upsert').and.callFake(() => q),
    rpc: jasmine.createSpy('rpc').and.resolveTo({ data: null, error: null }),
    single: jasmine.createSpy('single').and.resolveTo({ data: null, error: null }),
  };

  // ברירת מחדל: מחזירים "הכל בסדר ואין נתונים"
  q.then = undefined; // שלא יתבלבלו עם Promise
  return q;
}

function createSupabaseMock() {
  const q = createQueryMock();

  // נרצה להחזיר תוצאות שונות לפי הטבלה
  q.select.and.callFake((_: any) => q);

  // ברירת מחדל לכל הקריאות: {data:[], error:null}
  q.order.and.callFake(() => q);

  // helper: להגדיר מה יחזור מהקריאה האחרונה (single/maybeSingle/insert וכו')
  const setResolve = (methodName: string, value: any) => {
    (q as any)[methodName].and.resolveTo(value);
  };

  // ברירות מחדל
  setResolve('maybeSingle', { data: null, error: null });
  setResolve('single', { data: null, error: null });

  // insert/update/delete/upsert לרוב לא קוראים directly resolve, אז נחזיר אובייקט עם select().single()
  q.insert.and.callFake(() => ({
    select: () => ({
      single: () => Promise.resolve({ data: { id: 999, note: 'x' }, error: null }),
    }),
  }));

  q.update.and.callFake(() => ({
    eq: () => ({
      select: () => ({
        single: () => Promise.resolve({ data: { id: 1, note: 'updated' }, error: null }),
      }),
    }),
  }));

  q.delete.and.callFake(() => ({
    eq: () => Promise.resolve({ error: null }),
  }));

  q.upsert.and.callFake(() => ({
    select: () => ({
      single: () => Promise.resolve({ data: {}, error: null }),
    }),
  }));

  const supabase: any = {
    schema: (name: string) => {
      return {
        from: (_table: string) => q,
      };
    },
    from: (_table: string) => q,
    rpc: q.rpc,
  };

  return { supabase, q };
}

describe('FarmSettingsComponent', () => {
  let ui: jasmine.SpyObj<UiDialogService>;
  let supa: ReturnType<typeof createSupabaseMock>;

  beforeEach(async () => {
    supa = createSupabaseMock();

    setDbTenantForTests(() => supa.supabase);

    ui = jasmine.createSpyObj<UiDialogService>('UiDialogService', ['alert', 'confirm']);
    ui.alert.and.resolveTo();
    ui.confirm.and.resolveTo(true);

    await TestBed.configureTestingModule({
      imports: [FarmSettingsComponent],
      providers: [{ provide: UiDialogService, useValue: ui },
        { provide: SupabaseTenantService, useValue: { requireTenant: () => ({schema:'test_farm'}) } }],
    }).compileComponents();
  });

  afterEach(() => {
    resetDbForTests();
  });


  it('filters topics by related words and supports an empty result', () => {
    const cmp = TestBed.createComponent(FarmSettingsComponent).componentInstance;
    cmp.search.set(' שעות משרד ');
    expect(cmp.visibleGroups().flatMap(group => group.items.map(item => item.id))).toEqual(['hours']);
    cmp.search.set('xyz');
    expect(cmp.visibleGroups()).toEqual([]);
    cmp.search.set('');
    expect(cmp.visibleGroups().flatMap(group => group.items).length).toBe(13);
  });

  it('shows one topic at a time and preserves edits and validation across topics', async () => {
    spyOn(FarmSettingsComponent.prototype, 'ngOnInit').and.resolveTo();
    const fixture = TestBed.createComponent(FarmSettingsComponent);
    const cmp = fixture.componentInstance;
    const host: HTMLElement = fixture.nativeElement;
    await cmp.loadSettings();
    cmp.workingHours.set([{
      day_of_week: 1, is_open: true, farm_start: '08:00', farm_end: '18:00',
      is_offical_open: false, office_start: null, office_end: null,
    }]);
    fixture.detectChanges();
    await fixture.whenStable();
    const topicButtons = Array.from(host.querySelectorAll<HTMLButtonElement>('.topic-group button'));
    expect(topicButtons.length).toBe(13);
    for (const width of [375, 1280]) {
      host.style.width = width + 'px';
      for (const button of topicButtons) {
        button.click();
        fixture.detectChanges();
        const visible = host.querySelectorAll<HTMLElement>('.settings-card:not([hidden])');
        expect(visible.length).toBe(1);
        expect(visible[0].scrollWidth).withContext(cmp.activeTopic().id + ' at ' + width)
          .toBeLessThanOrEqual(visible[0].clientWidth + 1);
      }
    }
    const open = (title: string) => {
      topicButtons.find(button => button.textContent?.includes(title))!.click();
      fixture.detectChanges();
    };
    open('הגדרות שיעורים');
    const price = host.querySelector<HTMLInputElement>('[name="default_lesson_price"]')!;
    price.value = '-1';
    price.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    open('חיובים והנחות');
    expect(cmp.dirtyTopics().has('lessons')).toBeTrue();
    expect(cmp.invalidTopic()?.id).toBe('lessons');
    host.querySelector<HTMLButtonElement>('.sticky-actions .danger')!.click();
    fixture.detectChanges();
    expect(cmp.activeTopic().id).toBe('lessons');
    expect(price.value).toBe('-1');
  });

  it('persists the instructor note switch and keeps a strict default without readable settings', async () => {
    spyOn(FarmSettingsComponent.prototype,'ngOnInit').and.resolveTo();
    const fixture = TestBed.createComponent(FarmSettingsComponent);
    const cmp=fixture.componentInstance;
    await cmp.loadSettings();
    fixture.detectChanges();
    const selector='input[name="require_instructor_note_on_presence"]';
    expect(fixture.nativeElement.querySelector(selector)).toBeNull();
    expect(await instructorNoteRequired(supa.supabase)).toBeTrue();
    const data={...cmp.settings(),require_instructor_note_on_presence:true};
    supa.q.maybeSingle.and.resolveTo({data});
    await cmp.loadSettings();
    fixture.detectChanges();
    await fixture.whenStable();
    const checkbox=fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    expect(checkbox.checked).toBeTrue();
    checkbox.click();
    await cmp.saveSettings();
    expect(supa.q.upsert.calls.mostRecent().args[0].require_instructor_note_on_presence).toBeFalse();
    supa.q.maybeSingle.and.resolveTo({data:{require_instructor_note_on_presence:false}});
    expect(await instructorNoteRequired(supa.supabase)).toBeFalse();
    supa.q.maybeSingle.and.resolveTo({error:{code:'42501'}});
    expect(await instructorNoteRequired(supa.supabase)).toBeTrue();
  });

  it('saves general settings without modifying special charges or clearing hour edits', async () => {
    const cmp = TestBed.createComponent(FarmSettingsComponent).componentInstance;
    await cmp.loadSettings();
    cmp.dirtyTopics.set(new Set(['lessons', 'hours']));
    cmp.specialCharges.set([{ ...cmp.newSpecialCharge(), id: 'example', item: 'ציוד', amount: 30 }]);
    const updateCharge = spyOn(cmp, 'updateSpecialCharge');
    await cmp.saveSettings();
    expect(supa.q.upsert).toHaveBeenCalledTimes(1);
    expect(updateCharge).not.toHaveBeenCalled();
    expect([...cmp.dirtyTopics()]).toEqual(['hours']);
  });

  it('loadListNotes: טוען הערות מהטבלה list_notes', async () => {
    // מסדרים שהשאילתה תחזיר רשימה
    const list = [
      { id: 1, note: 'התקדמת יפה' },
      { id: 2, note: 'היה מצוין' },
    ];

    // נגרום ל- select/order להחזיר Promise בסוף השרשרת
    supa.q.order.and.callFake(() => Promise.resolve({ data: list, error: null }));

    const fixture = TestBed.createComponent(FarmSettingsComponent);
    const cmp = fixture.componentInstance;

    await cmp.loadListNotes();

    expect(cmp.listNotes().length).toBe(2);
    expect(cmp.listNotes()[0].note).toBe('התקדמת יפה');
  });

  it('addListNote: מוסיף הודעה ומעדכן את ה-signal', async () => {
    const fixture = TestBed.createComponent(FarmSettingsComponent);
    const cmp = fixture.componentInstance;

    cmp.newListNoteText.set('הודעה חדשה');

    // insert כבר מחזיר {id:999,note:'x'} אבל נעדכן שיהיה תואם
    supa.q.insert.and.callFake(() => ({
      select: () => ({
        single: () => Promise.resolve({ data: { id: 3, note: 'הודעה חדשה' }, error: null }),
      }),
    }));

    await cmp.addListNote();

    expect(cmp.listNotes().some(x => x.note === 'הודעה חדשה')).toBeTrue();
    expect(ui.alert).not.toHaveBeenCalledWith('הוספת הודעה נכשלה.', 'שגיאה');
  });

  it('addListNote: אם ריק — מציג alert', async () => {
    const fixture = TestBed.createComponent(FarmSettingsComponent);
    const cmp = fixture.componentInstance;

    cmp.newListNoteText.set('   ');

    await cmp.addListNote();

    expect(ui.alert).toHaveBeenCalled();
    expect(cmp.listNotes().length).toBe(0);
  });

  it('deleteListNote: מוחק ומסיר מהרשימה', async () => {
    const fixture = TestBed.createComponent(FarmSettingsComponent);
    const cmp = fixture.componentInstance;

    cmp.listNotes.set([
      { id: 1, note: 'א' },
      { id: 2, note: 'ב' },
    ]);

    await cmp.deleteListNote({ id: 1, note: 'א' });

    expect(cmp.listNotes().length).toBe(1);
    expect(cmp.listNotes()[0].id).toBe(2);
  });
});
