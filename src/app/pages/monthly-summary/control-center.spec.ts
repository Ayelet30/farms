import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import * as XLSX from 'xlsx';
import { buildPayroll, summarizePay, payRows } from '../../../../functions/src/payroll-engine';
import { createPayrollWorkbook } from '../../services/instructor-payroll-report.service';
import { PayrollApiService } from '../../services/payroll-api.service';
import { DASHBOARD_SESSION } from '../secretary/secretary-dashboard';
import { ControlCenterComponent } from './control-center';

const base={lesson_id:'a',child_id:'x',lesson_date:'2026-12-01',start_time:'10:00',end_time:'10:30',status:'אושר',instructor_id:'1'};
const rates=[{id:'v1',instructor_id:'1',payment_type_id:'a',effective_from:'2026-01-01',hourly_agorot:7500},
  {id:'v2',instructor_id:'1',payment_type_id:'a',effective_from:'2026-12-15',hourly_agorot:9000},
  {id:'v3',instructor_id:'1',payment_type_id:'b',effective_from:'2026-01-01',hourly_agorot:10000}];
function source(lessons:any[]){
  return {month:'2026-12',lessons,reference:{instructors:[{id:'1',name:'מדריך'},{id:'2',name:'סודי'}],
    rates,paymentRules:[],paymentTypes:[{id:'a',name:'פרטי'},{id:'b',name:'זוגי'}]}};
}
describe('shared payroll',()=>{
  it('reconciles historical rates, the home tile, forecast and actual workbook formulas',()=>{
    const input=source([base,{...base,lesson_date:'2026-12-25',lesson_type:'השלמה'}]);
    const farm=buildPayroll(input), personal=buildPayroll(input,'1');
    const data=summarizePay(personal.lines,'2026-12-2012:00');
    expect([data.total,data.earned,data.future,data.forecast]).toEqual([1,3750,4500,8250]);
    expect(personal.salary).toEqual(farm.salary);
    expect(farm.salary[0]['סה״כ שכר']).toBe(82.5);
    expect(farm.summary[0]['סה״כ שכר']).toBe(82.5);
    const book=createPayrollWorkbook(XLSX,farm,2026,12);
    const copy=XLSX.read(XLSX.write(book,{bookType:'xlsx',type:'array'}),{type:'array'});
    const accountant=copy.Sheets['דוח לרואה חשבון'];
    expect(accountant['P9'].v).toBe(1);
    expect(accountant['P9'].f).toContain("'חישוב שכר'!");
  });
  it('includes 45 unclassified minutes in the accountant total after recalculation',()=>{
    const report=buildPayroll(source([{...base,end_time:'10:45'}, {...base,end_time:'10:45',lesson_id:'b',child_id:'y'},
      {...base,end_time:'10:45',lesson_id:'c',child_id:'z'}]));
    const book=createPayrollWorkbook(XLSX,report,2026,12);
    const cell=book.Sheets['דוח לרואה חשבון']['P9'];
    expect(cell.v).toBe(0.75);
    const address=cell.f.split('!')[1];
    expect(book.Sheets['חישוב שכר'][address].v).toBe(0.75);
    expect(report.salary[0]['סה״כ שכר']).toBe('לבירור');
  });
  it('keeps a partial substitution out of both totals before projecting',()=>{
    const data=source([base,{...base,lesson_id:'b',child_id:'y',external_id:'e'}, {...base,lesson_date:'2026-12-05'},
      {...base,lesson_id:'q',instructor_id:'2'}]);
    const mine=buildPayroll(data,'1'), farm=buildPayroll(data);
    expect(JSON.stringify(mine)).not.toContain('סודי');
    expect(mine.lines[0].reason).toContain('החלפה חלקית');
    expect(summarizePay(mine.lines).forecast).toBe(3750);
    expect(summarizePay(farm.lines).forecast).toBe(3750);
    expect(summarizePay(mine.lines).review).toBe(1);
  });
  it('does not pay the original instructor or reveal the external payee for a full cover',()=>{
    const cover={...base,external_id:'other',original_instructor_id:'1',cover_start:'10:00',cover_end:'10:30'};
    const data=source([cover]);
    const report=buildPayroll(data,'1');
    expect(report.lines[0].state).toBe('excluded');
    expect(summarizePay(report.lines).forecast).toBe(0);
    expect(JSON.stringify(report)).not.toContain('other');
    expect(buildPayroll(data).lines.some(l=>l.state==='external')).toBeTrue();
    expect(buildPayroll(source([{...cover,cover_start:'09:00'}]),'1').lines[0].state).toBe('review');
  });
  it('quarantines conflicting rates on the same effective date',()=>{
    const data=source([base]);
    data.reference.rates=[...rates,{...rates[0],id:'duplicate',hourly_agorot:8000}];
    expect(summarizePay(buildPayroll(data).lines).forecast).toBeNull();
  });
  it('groups children once and ignores billing flags',()=>{
    const data=source([base,{...base,lesson_id:'c',child_id:'y',status:'בוטל',canceller_role:'parent',is_billable:false},
      {...base,lesson_date:'2026-12-02',status:'בוטל',canceller_role:'secretary',is_billable:true}]);
    const pay=summarizePay(buildPayroll(data).lines,'2027-01-0100:00');
    expect([pay.total,pay.eligible,pay.excluded,pay.forecast,pay.minutes]).toEqual([1,1,1,5000,30]);
  });
  it('applies the exact metric before paging and preserves the salary cutoff',()=>{
    const input=source([base,{...base,lesson_date:'2026-12-27',lesson_type:'מילוי מקום'},
      {...base,lesson_date:'2026-12-02',status:'בוטל',canceller_role:'secretary'}]);
    const rows=buildPayroll(input,'1',false).lines;
    const at='2026-12-1512:00',summary=summarizePay(rows,at);
    for(const metric of ['forecast','earned','future'] as const){
      expect(summary[metric]).toBe(payRows(rows,metric,at).reduce((n,r)=>n+(r.amount??0),0));
    }
    expect(payRows(rows,'excluded',at).length).toBe(summary.excluded);
    expect(payRows(rows,'tile',at).length).toBe(summary.total);
    expect(payRows(rows,'future',at)[0].kind).toBe('מילוי מקום');
  });
  it('counts a group and a repeated break only once and drops breaks overlapping a lesson',()=>{
    const b={instructor_id_number:'1',break_date:base.lesson_date,start_time:'11:00',end_time:'11:15'};
    const input={...source([base,{...base,child_id:'y',lesson_id:'b'}]),breaks:[b,b,{...b,start_time:'10:15',end_time:'10:45'}]};
    const mine=buildPayroll(input,'1',false).lines;
    expect(mine).toEqual(buildPayroll(input).lines);
    expect(mine.length).toBe(2);
    expect(summarizePay(mine).minutes).toBe(45);
    expect(summarizePay(mine).forecast).toBe(6875);
  });
  it('does not convert missing rates or duplicate occurrences into zero',()=>{
    for(const lessons of [[{...base,instructor_id:'2'}],[base,base]]){
      const report=buildPayroll(source(lessons));
      const pay=summarizePay(report.lines);
      expect(pay.forecast).toBeNull();
      expect(pay.review).toBe(1);
      expect(pay.reviewAmount).toBeNull();
    }
  });
});
describe('control center routes',()=>{
  for(const own of [true,false]) it('scopes and lazily pages '+(own?'personal':'farm')+' data',async()=>{
    const call=jasmine.createSpy().and.callFake(async()=>({forecast:1000,receipts:9000,review:0,types:[],rows:[]}));
    TestBed.configureTestingModule({imports:[ControlCenterComponent],providers:[provideRouter([]),
      {provide:ActivatedRoute,useValue:{snapshot:{data:{personal:own},queryParamMap:{get:()=>null}}}},
      {provide:PayrollApiService,useValue:{call}},
      {provide:DASHBOARD_SESSION,useValue:{onTenantChange:()=>()=>{},ensureTenantContextReady:async()=>{},requireTenant:()=>({id:'one'})}}]});
    const f=TestBed.createComponent(ControlCenterComponent);
    const c=f.componentInstance;
    await c.load();
    expect(call.calls.count()).toBe(6);
    expect(call.calls.allArgs().every(([a])=>own?a.startsWith('own'):!a.startsWith('own'))).toBeTrue();
    expect(c.current['afterPay']).toBeUndefined();
    await c.open('pay');await c.open('pay');
    expect(call.calls.count()).toBe(7);
    expect(call.calls.mostRecent().args[0]).toBe(own?'ownDetail':'monthDetail');
    c.current['available']=false;
    await c.open('pay',0,'future');
    expect(c.rows).toEqual([]);
    expect(call.calls.count()).toBe(7);
  });
});
