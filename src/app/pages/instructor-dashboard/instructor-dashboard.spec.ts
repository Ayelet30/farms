import { TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { PayrollApiService } from '../../services/payroll-api.service';
import { DASHBOARD_SESSION } from '../secretary/secretary-dashboard';
import { endingChildren, loadAgenda, missingTasks, payrollBreakdown } from './dashboard-data';
import { InstructorAgendaComponent } from '../../custom-widget/schedule/instructor-agenda';
import { InstructorMessage } from '../../secretarial-requests-page/instructor-message';
import { setDbTenantForTests, resetDbForTests } from '../../services/supabaseClient.service';
import { InstructorDashboard } from './instructor-dashboard';

describe('Instructor dashboard', () => {
  const now = {date:'2026-12-20',time:'12:00',label:''};
  const lesson = {
    lesson_id:'one',child_id:'a',child_name:'דנה',occur_date:now.date,start_time:'10:30',end_time:'11:00',
    status:'אושר',is_cancellation:false,attendance_status:'present',
  };

  it('matches reports by occurrence and skips future, absent, pending and cancelled children', () => {
    const tasks = missingTasks([
      lesson, {...lesson,child_id:'b'}, {...lesson,child_id:'c',attendance_status:'absent'},
      {...lesson,lesson_id:'past',occur_date:'2025-01-02',attendance_status:'unknown'},
      {...lesson,lesson_id:'future',start_time:'13:00'}, {...lesson,lesson_id:'cancel',is_cancellation:true},
      {...lesson,lesson_id:'pending',status:'ממתין לאישור'},
    ],[lesson],now);
    expect(tasks.map(t => [t.child_id,t.kind])).toEqual([['b','חסר דיווח'],['a','חסרה נוכחות']]);
  });

  it('skips optional reports but keeps missing attendance tasks', () => {
    expect(missingTasks([lesson,{...lesson,child_id:'b',attendance_status:null}],[],now,false)
      .map(t=>t.child_id)).toEqual(['b']);
  });

  it('counts remaining active sessions only and suppresses a farewell for a continuing series', () => {
    const series = {id:'one',child_id:'a',lesson_type:'סדרה',status:'אושר',is_open_ended:false,series_end_date:'2026-12-29'};
    const rows = [lesson,{...lesson,occur_date:'2026-12-21'},{...lesson,occur_date:'2026-12-27'},
      {...lesson,occur_date:'2026-12-29',status:'בוטל'}];
    expect(endingChildren([series],rows,now)).toEqual([jasmine.objectContaining({
      remaining:2,farewell:true,occur_date:'2026-12-27',
    })]);
    expect(endingChildren([series,{...series,id:'other',is_open_ended:true}],rows,now)).toEqual([]);
  });

  it('shows parent cancellations separately and counts simultaneous children as one session', async () => {
    const next = {...lesson,start_time:'12:30',end_time:'13:00'};
    const cancelled = {...lesson,lesson_id:'cancel',status:'בוטל',canceller_role:'parent'};
    const q = {
      select(){return this;},eq(){return this;},order(){return this;},lte(){return this;},gte(){return this;},
      range:async()=>({data:[next,{...next,child_id:'b',child_name:'רון'},cancelled,
        {...cancelled,lesson_id:'staff',canceller_role:'secretary'}]}),
    };
    const day = await loadAgenda({from:()=>q},'1',now);
    expect(day.count).toBe(1);
    expect(day.names).toBe('דנה · רון');
    expect(day.cancellations).toEqual([cancelled]);
  });

  it('uses payroll grouping and parent cancellations, excluding breaks and later lessons', () => {
    const base = {...lesson,lesson_date:now.date,instructor_id:'1'};
    const report = payrollBreakdown({
      reference:{instructors:[{id:'1',name:'מדריך'}],paymentTypes:[{id:'type',name:'זוגי'}],paymentRules:[],rates:[]},
      lessons:[base,{...base,lesson_id:'second',child_id:'b',status:'בוטל',canceller_role:'parent'},
        {...base,lesson_id:'third',start_time:'13:00',end_time:'13:30'}],
      breaks:[{instructor_id_number:'1',occur_date:now.date,start_time:'09:00',end_time:'09:30'}],
    },now);
    expect(report).toEqual({total:1,types:[{name:'זוגי',count:1}]});
  });

  it('offers touch-sized buttons in the mobile agenda and a shared group action', () => {
    const fixture = TestBed.createComponent(InstructorAgendaComponent);
    const host:HTMLElement = fixture.nativeElement;
    host.style.width = '320px';
    const item = {id:'one',title:'דנה',status:'אושר',meta:{child_id:'a',lesson_id:'one'},
      start:'2024-03-10T09:30:00',end:'2024-03-10T10:00:00'};
    fixture.componentRef.setInput('day',new Date('2024-03-10T09:00:00'));
    fixture.componentRef.setInput('items',[item]);
    const emit = spyOn(fixture.componentInstance.attendance,'emit');
    fixture.detectChanges();
    const buttons = host.querySelectorAll<HTMLButtonElement>('.marks button');
    expect(buttons.length).toBe(2);
    expect(buttons[0].offsetHeight).toBeGreaterThanOrEqual(44);
    buttons[0].click();
    expect(emit).toHaveBeenCalledWith(jasmine.objectContaining({status:'present'}));
    fixture.componentRef.setInput('items',[item,{...item,id:'two',meta:{child_id:'b',lesson_id:'two'}}]);
    fixture.detectChanges();
    expect(host.querySelector('.marks')?.textContent).toContain('לקבוצה');
    const other = host.querySelectorAll<HTMLElement>('.entry')[1];
    other.querySelectorAll<HTMLButtonElement>('.marks button')[1].click();
    expect(emit.calls.mostRecent().args[0]?.status).toBe('absent');
    expect(emit.calls.mostRecent().args[0]?.item.id).toBe('two');
    fixture.componentRef.setInput('items',[{...item,meta:{...item.meta,attendance_status:'present'}},
      {...item,id:'two',meta:{child_id:'b',lesson_id:'two'}}]);
    fixture.detectChanges();
    host.querySelector<HTMLButtonElement>('.progress button')!.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('.entry').length).toBe(1);
    expect(host.querySelector('progress')!.value).toBe(1);
    expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth + 1);
    fixture.destroy();
  });

  it('only lets the office close a pending message and records the reply', async () => {
    const update = jasmine.createSpy('update');
    const q = {update,eq(){return this;},select(){return this;},maybeSingle:async()=>({data:{id:'1'}})};
    update.and.returnValue(q);
    setDbTenantForTests(()=>({from:()=>q}));
    try {
      const message = new InstructorMessage();
      message.request = {id:'1',status:'PENDING',requestType:'OTHER_REQUEST',requesterRole:'instructor'} as any;
      message.decidedByUid = 'office';
      message.reply = 'טופל';
      await message.resolve();
      expect(update).not.toHaveBeenCalled();
      message.isSecretary = true;
      await message.resolve();
      expect(update).toHaveBeenCalledWith(jasmine.objectContaining({status:'APPROVED',decision_note:'טופל'}));
    } finally { resetDbForTests(); }
  });

  it('renders at phone width, scopes the office message and retains a failed draft', fakeAsync(() => {
    const me = {uid:'uid',role:'instructor',role_in_tenant:'instructor',id_number:'123',farm_id:'farm'};
    const insert = jasmine.createSpy('insert').and.resolveTo({error:true});
    const q = {
      select(){return this;},eq(){return this;},order(){return this;},lte(){return this;},gte(){return this;},lt(){return this;},
      or(){return this;},limit(){return {data:[]};}, range(){return {data:[]};}, insert,
    };
    const session = {ensureTenantContextReady:async()=>{},onTenantChange:()=>()=>{},requireTenant:()=>({id:'farm'}),
      dbTenant:()=>({from:()=>q})};
    TestBed.configureTestingModule({imports:[InstructorDashboard],providers:[
      provideRouter([]),{provide:DASHBOARD_SESSION,useValue:session},
      {provide:CurrentUserService,useValue:{current:me,loadUserDetails:async()=>me}},
      {provide:PayrollApiService,useValue:{call:async()=>({reference:{paymentTypes:[],paymentRules:[]}})}},
    ]});
    const fixture = TestBed.createComponent(InstructorDashboard);
    const page = fixture.componentInstance;
    const host:HTMLElement = fixture.nativeElement;
    host.style.width = '320px';
    fixture.detectChanges();
    flushMicrotasks();
    expect(page.error()).toBeFalse();
    page.tasks.set([{...lesson,kind:'חסרה נוכחות',key:'1'}]);
    fixture.detectChanges();
    expect(host.querySelector('a.row')?.getAttribute('href')).toContain('lesson=one');
    expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth + 1);
    page.message = '  עדכון למשרד  ';
    void page.send();
    flushMicrotasks();
    expect(page.message.trim()).toBe('עדכון למשרד');
    insert.and.resolveTo({error:null});
    void page.send();
    flushMicrotasks();
    expect(insert.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({
      requested_by_uid:'uid',instructor_id:'123',requested_by_role:'instructor',request_type:'OTHER_REQUEST',
      payload:jasmine.objectContaining({note:'עדכון למשרד'}),
    }));
    expect(page.message).toBe('');
    fixture.destroy();
  }));
});
