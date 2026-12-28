import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SecretaryChildrenComponent } from './secretary-children.component';
import { collectDirectory, directoryFilters, recipientEmails } from './child-directory';

const result = (start = 1, count = 75) => ({
  rows: Array.from({length: Math.min(25,Math.max(0,count-start+1))}, (_,i) =>
    ({child_uuid:String(i+start),first_name:'בדיקה',last_name:String(i+start),status:'Active',has_parent:true})),
  count, stats:{total:300, pending:5, activeChildren:75, withoutParent:6, recipients:10}, unavailable:false,
});
const pause = (ms=0) => new Promise(resolve => setTimeout(resolve,ms));

describe('Secretary children directory', () => {
  let fixture: ComponentFixture<SecretaryChildrenComponent>;
  let list: SecretaryChildrenComponent;
  let host: HTMLElement;
  let read: jasmine.Spy;
  beforeEach(async () => {
    spyOn(SecretaryChildrenComponent.prototype,'ngOnInit').and.resolveTo();
    await TestBed.configureTestingModule({
      imports:[SecretaryChildrenComponent],providers:[provideRouter([]),provideNoopAnimations()],
    }).compileComponents();
    fixture = TestBed.createComponent(SecretaryChildrenComponent);
    host = fixture.nativeElement;
    list = fixture.componentInstance;
    read = spyOn<any>(list,'readDirectory').and.callFake(async (args:any) => result(1+(args.page-1)*args.size));
    Object.assign(list,{scope:'test'});
    fixture.detectChanges();
  });

  it('renders the skeleton then one projected page, including global totals and page sizes',async()=>{
    expect(host.querySelector('.skeleton-row')).toBeTruthy();
    const details=spyOn<any>(list,'dbc').and.rejectWith('unexpected eager read');
    await list.loadChildren();
    fixture.detectChanges();
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.calls.first().args[0]).toEqual(jasmine.objectContaining({
      size:25,page:1,filters:{status:'active',mode:'name'},
      fields:['first_name','last_name','gov_id','status','parent_status'],
    }));
    expect(details).not.toHaveBeenCalled();
    expect(host.querySelectorAll('.clickable-row').length).toBe(25);
    expect(host.querySelector('.directory-pager')!.textContent).toContain('עמוד 1 מתוך 3');
    expect(list.resultCountLabel).toBe('75 מתוך 300 ילדים');
    await list.goToPage(2);
    expect(list.children[0].child_uuid).toBe('26');
    list.changePageSize(50);
    await pause();
    expect(read.calls.mostRecent().args[0].size).toBe(50);
    expect(list.page).toBe(1);
    expect(list.pageCount).toBe(2);
    list.changePageSize(100);
    await pause();
    expect(list.pageCount).toBe(1);
    const pager=host.querySelector<HTMLElement>('.directory-pager')!;
    pager.style.width='290px';
    expect(pager.scrollWidth).toBeLessThanOrEqual(pager.clientWidth+1);
  });

  it('cancels a late request at the first keystroke, merges search terms and resets page',async()=>{
    let release!: (data:unknown)=>void;
    read.and.returnValue(new Promise(resolve => release=resolve));
    const late=list.loadChildren(3);
    const signal=read.calls.first().args[1];
    list.advancedFilters.instructorIds=['a','b'];
    list.advancedFilters.parentSearch='משפחה';
    list.advancedFilters.paymentPlanId='plan';
    list.advancedFilters.referral='missing';
    list.advancedFilters.series='active';
    read.and.resolveTo(result(1,1));
    const input=host.querySelector<HTMLInputElement>('input[aria-label="חיפוש ילדים"]')!;
    for(const text of ['ד','דנ','דנה']) {
      input.value=text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }
    expect(signal.aborted).toBeTrue();
    expect(read).toHaveBeenCalledTimes(1);
    await pause(360);
    expect(read).toHaveBeenCalledTimes(2);
    expect(read.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({page:1,filters:{
      status:'active',mode:'name',search:'דנה',parentSearch:'משפחה',instructorIds:['a','b'],
      paymentPlanId:'plan',referral:'missing',series:'active',
    }}));
    release(result(51));
    await late;
    expect(list.total).toBe(1);
    expect(list.page).toBe(1);
  });

  it('retains an off-page navigation origin, filters and table scroll without another list read',async()=>{
    list.searchText='בדיקה';
    list.parentFilter='withParent';
    await list.loadChildren(2);
    fixture.detectChanges();
    const table=host.querySelector<HTMLElement>('.table-container')!;
    table.scrollTop=150;
    const position=table.scrollTop;
    spyOn<any>(list,'loadDrawerData').and.resolveTo();
    read.and.resolveTo({previous:'49',next:'51',index:49,total:75});
    await list.openDetails('50');
    fixture.detectChanges();
    expect(list.neighbours.next).toBe('51');
    expect(read.calls.mostRecent().args[0].action).toBe('navigate');
    await list.openDetails('51');
    list.returnToList();
    fixture.detectChanges();
    await pause(20);
    expect(list.page).toBe(2);
    expect(list.parentFilter).toBe('withParent');
    expect(list.searchText).toBe('בדיקה');
    expect(host.querySelector('.table-container')!.scrollTop).toBe(position);
    expect(read).toHaveBeenCalledTimes(3);
  });

  it('invalidates same-schema role changes, switches farms and ignores identical token refreshes',async()=>{
    const change=(id:string,role:string)=> (list as any).switchDirectory({id,schema:'farm_'+id},role,'u');
    let release!: (rows:unknown)=>void;
    read.and.returnValue(new Promise(resolve=>release=resolve));
    const first=change('a','secretary');
    list.searchText='פרטי';
    read.and.resolveTo(result(1,2));
    await change('b','secretary');
    await change('b','secretary');
    expect(read).toHaveBeenCalledTimes(2);
    expect(list.searchText).toBe('');
    expect(list.children.length).toBe(2);
    await change('b','parent');
    release(result());
    await first;
    expect(list.children).toEqual([]);
    expect(list.total).toBe(0);
    expect(list.directoryReady).toBeFalse();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('retries a failed read, refreshes after the wizard and clamps the last page after a removal',async()=>{
    read.and.rejectWith('internal');
    await list.loadChildren();
    fixture.detectChanges();
    expect(host.querySelector('.error-state')?.textContent).toContain('ניסיון חוזר');
    read.and.resolveTo(result());
    host.querySelector<HTMLButtonElement>('.error-state button')!.click();
    await pause();
    expect(list.error).toBeNull();
    list.page=3;
    read.and.returnValues(Promise.resolve(result(51,50)),Promise.resolve(result(26,50)));
    await list.loadChildren();
    expect(list.page).toBe(2);
    read.and.resolveTo(result(26,51));
    list.handleChildAddedFromWizard();
    await pause();
    expect(list.total).toBe(51);
    expect(read.calls.mostRecent().args[0].page).toBe(2);
    expect(read).toHaveBeenCalledTimes(5);
  });

  it('refreshes the current filtered page after an edit without merging card details into its rows', async () => {
    list.searchText = 'בדיקה';
    await list.loadChildren(2);
    const child = { ...list.children[2], last_name:'קטן' };
    Object.assign(list, { drawerChild:child, selectedId:child.child_uuid });
    (list as any).buildChildForm(child);
    list.childForm!.patchValue({ last_name:'גדול' });
    const eq = jasmine.createSpy('eq').and.resolveTo({error:null});
    const update = jasmine.createSpy('update').and.returnValue({eq});
    spyOn<any>(list,'dbc').and.resolveTo({from:()=>({update})});
    await list.saveChildEdits();
    expect(update).toHaveBeenCalledWith(jasmine.objectContaining({last_name:'גדול'}));
    expect(eq).toHaveBeenCalledWith('child_uuid','28');
    expect(read).toHaveBeenCalledTimes(2);
    expect(read.calls.mostRecent().args[0].page).toBe(2);
    expect(read.calls.mostRecent().args[0].filters.search).toBe('בדיקה');
    expect(list.children[2].last_name).toBe('28');
  });

  it('collects all pages for export and parents, deduplicates siblings and refuses a partial result',async()=>{
    const query={fields:['status'],today:'2026-12-28',filters:directoryFilters({status:'active',instructorIds:[],terms:'all'})};
    expect(query.filters).toEqual({status:'active',instructorIds:[]});
    const signal=new AbortController().signal;
    const rows=Array.from({length:205},(_,i)=>({child_uuid:String(i),first_name:'א',last_name:'ב',parent_uid:String(i%120),email:i%120+'@example.test'}));
    read.and.callFake(async (args:any)=>({count:205,rows:rows.slice((args.page-1)*100,args.page*100)}));
    expect(await collectDirectory('export',query,205,signal,read)).toEqual(rows);
    const emails=recipientEmails(await collectDirectory('email',query,205,signal,read));
    expect(emails.length).toBe(120);
    expect(emails).toContain('119@example.test');
    expect(read).toHaveBeenCalledTimes(6);
    read.and.resolveTo({count:205,rows:rows.slice(0,100)});
    await expectAsync(collectDirectory('email',query,205,signal,read)).toBeRejected();
  });
});
