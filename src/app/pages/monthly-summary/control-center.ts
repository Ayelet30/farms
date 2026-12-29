import { Component, ChangeDetectorRef, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PayrollApiService } from '../../services/payroll-api.service';
import { InstructorPayrollReportService } from '../../services/instructor-payroll-report.service';
import { DASHBOARD_SESSION, farmTime } from '../secretary/secretary-dashboard';
import { MonthlySummaryComponent } from './monthly-summary';
import type { PayLine } from '../../../../functions/src/payroll-engine';

type Section = 'pay'|'activity'|'capacity'|'trend'|'children'|'billing'|'legacy';
type Metric = [key:string,title:string,section:Section,hint:string];
type Values = Record<string,any>;
const salary:Metric[]=[
  ['forecast','צפי שכר חודשי','pay','תחזית לפי תעריפים זמינים'],
  ['earned','נצבר עד עכשיו','pay','משבצות שהסתיימו'],
  ['future','צפוי בהמשך','pay','משבצות שטרם הסתיימו'],
  ['minutes','שעות מזכות','pay','כולל הפסקות מזכות']
];
const business:Metric[]=[
  ['receipts','תקבולי הורים','trend','תשלומים שנרשמו בתקופה'],
  ['balance','יתרה לגבייה','billing','חיובי התקופה ללא טיוטות'],
  ['occupancy','תפוסת החווה','capacity','מתוך שעות מדריכים זמינות'],
  ['forecast','עלות שכר צפויה','pay','ללא תשלומים חיצוניים'],
  ['active','ילדים פעילים','children','תמונת מצב להיום'],
  ['done','שיעורים שבוצעו','activity','משבצות עם נוכחות'],
  ['reports','דיווחים חסרים','activity','נוכחות שנרשמה ללא דיווח נדרש'],
  ['cancelled','ביטולים','activity','לפי מופעי ילדים']
];
const personal:Metric[]=[
  ['active','ילדים בסדרות שלי','children','פעילים היום'],
  ['occupancy','תפוסה אישית','capacity','מתוך השעות הזמינות'],
  ['eligible','משבצות מזכות','pay','ללא הפסקות'],
  ['excluded','ללא זכאות','pay','מקרים שאינם משולמים לי']
];
const tasks:Metric[]=[
  ['missing','השלמת נוכחות','activity','מופעי ילדים שהסתיימו ללא סימון ברור'],
  ['reports','השלמת דיווחים','activity','נוכחות שסומנה ללא דיווח נדרש'],
  ['free','שעות פנויות לשיבוץ','capacity','חלונות עתידיים שנותרו בחודש'],
  ['review','בירור שכר','pay','הסכום שבבירור אינו נכלל בתחזית'],
  ['noSeries','מעקב שימור','children','ילדים פעילים ללא סדרה פעילה היום'],
  ['debts','מעקב גבייה','billing','חיובים עם יתרה פתוחה בחודש']
];
const money = new Set(['receipts','balance','forecast','future','earned','credits','applied','billed','reviewAmount','pending','approved','paid']);
const ils = new Intl.NumberFormat('he-IL',{style:'currency',currency:'ILS',minimumFractionDigits:0,maximumFractionDigits:2});

@Component({
  standalone:true,selector:'app-control-center',imports:[RouterLink,MonthlySummaryComponent],
  templateUrl:'./control-center.html',styleUrl:'./control-center.scss'
})
export class ControlCenterComponent implements OnInit,OnDestroy {
  private route=inject(ActivatedRoute);
  private session=inject(DASHBOARD_SESSION);
  private api=inject(PayrollApiService);
  private excel=inject(InstructorPayrollReportService);
  private cd=inject(ChangeDetectorRef);
  private version=0;
  private off?:()=>void;
  private requests=new Map<string,Promise<Values>>();
  readonly own=this.route.snapshot.data['personal']===true;
  readonly cards=this.own ? [...salary,...personal] : business;
  readonly tasks=this.own ? tasks.slice(0,4) : tasks;
  readonly states:Metric[]=[['pending','ממתין לאישור','pay',''],['approved','אושר','pay',''],['paid','שולם','pay','']];
  readonly today=farmTime(new Date()).date;
  month=this.today.slice(0,7);
  previous='';
  current:Values={};
  past:Values={};
  errors:string[]=[];
  loading=true;
  exporting=false;
  message='';
  section:Section|null=null;
  detail:Values={};
  busy=false;
  failed=false;
  offset=0;
  metric='';
  get metricLabel(){
    return [...this.cards,...this.tasks].find(c=>c[0]===this.metric)?.[1] ||
      (this.metric==='tile'?'שיעורים לשכר עד עכשיו':'כל המשבצות');
  }
  get days(){
    const key=this.metric;
    const rows=this.detail[key==='reports'?'reportDays':'days'] ?? [];
    return ['done','cancelled','missing'].includes(key) ? rows.filter((d:Values)=>d[key]>0) : rows;
  }
  get rows():PayLine[]{return this.detail['rows']??[]}
  get stamp(){
    const v=this.current['updated'];
    return v ? new Date(v).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem',dateStyle:'short',timeStyle:'short'}) : '';
  }
  ngOnInit(){
    this.off=this.session.onTenantChange(ctx=>{this.reset(); if(ctx) void this.load()});
    void this.load(this.route.snapshot.queryParamMap.get('section')==='pay');
  }
  ngOnDestroy(){this.version++;this.off?.()}
  private reset(){
    this.version++;
    this.requests.clear();
    this.current={};this.past={};this.errors=[];this.detail={};this.section=null;this.message='';
    this.loading=true;this.exporting=false;this.cd.markForCheck();
  }
  private read(month:string,part:string,offset=0,metric=''){
    const key=[month,part,offset,metric].join('/');
    let promise=this.requests.get(key);
    if(!promise){
      const pay=part==='Summary'||part==='Detail';
      const action=pay?(this.own?'own':'month')+part:this.own?'ownActivity':'farmActivity';
      promise=this.api.call<Values>(action,{month:month+'-01',section:part,offset,metric,cutoff:this.current['cutoff']});
      this.requests.set(key,promise);
      const batch=this.version;
      promise.catch(()=>{if(batch===this.version)this.requests.delete(key)});
    }
    return promise;
  }
  change(month:string){
    if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)||month===this.month)return;
    this.month=month;void this.load();
  }
  shift(n:number){
    const d=new Date(this.month+'-01T12:00Z');d.setUTCMonth(d.getUTCMonth()+n);
    return d.toISOString().slice(0,7);
  }
  async load(pay=false){
    this.reset();
    const id=this.version;
    this.previous=this.shift(-1);
    const fill=async (part:string,month:string,values:Values)=>{
      try{
        const data=await this.read(month,part);
        if(id!==this.version)return;
        Object.assign(values,data);
      }catch{if(id===this.version)this.errors.push(part==='Summary'?'שכר':part==='capacity'?'תפוסה':'פעילות')}
      if(id===this.version)this.cd.markForCheck();
    };
    try{await this.session.ensureTenantContextReady();this.session.requireTenant()}
    catch{if(id===this.version){this.errors=['חיבור לחווה'];this.loading=false;this.cd.markForCheck()}return}
    if(id!==this.version)return;
    const first=['main','Summary'].map(k=>fill(k,this.month,this.current));
    if(pay)void first[1].then(()=>{if(id===this.version&&!this.section)void this.open('pay',0,'tile')});
    await Promise.all(first);
    if(id!==this.version)return;
    this.loading=false;this.cd.markForCheck();
    if(!this.own && this.current['legacy'] && this.route.snapshot.queryParamMap.get('fromChild')==='true'
        && this.route.snapshot.queryParamMap.get('childId')) void this.open('legacy');
    await fill('capacity',this.month,this.current);
    if(id===this.version)await Promise.all(['main','Summary','capacity'].map(k=>fill(k,this.previous,this.past)));
  }
  value(k:string,n:any=this.current[k]):string{
    if(n==null||!Number.isFinite(n))return 'לא זמין';
    if(money.has(k))return ils.format(n/100);
    if(['free','minutes','capacity'].includes(k))return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')+' ש׳';
    return n.toLocaleString('he-IL')+(k==='occupancy'?'%':'');
  }
  async open(section:Section,offset=0,metric=''){
    if (section==='pay' && this.current['available']===false){
      this.section=section;this.busy=false;this.failed=false;this.detail={};this.offset=0;
      this.cd.markForCheck();return;
    }
    if(section==='legacy' && (this.own || !this.current['legacy']))return;
    const id=this.version;
    this.metric=metric;this.section=section;this.offset=offset;this.busy=true;this.failed=false;this.detail={};
    const live=()=>id===this.version&&this.section===section&&offset===this.offset&&this.metric===metric;
    setTimeout(()=>{if(live())document.getElementById('center-detail')?.focus()},0);
    try {
      const part=section==='pay'?'Detail':section==='capacity'?'openings':section;
      const data=section==='legacy'||(section==='children'&&!this.own)
        ? {} : await this.read(this.month,part,offset,section==='pay'?metric:'');
      if(live())this.detail=data;
    }catch{if(live())this.failed=true}
    finally{if(live()){this.busy=false;this.cd.markForCheck()}}
  }
  async download(){
    const id=this.version;
    this.exporting=true;this.message='';
    try{
      const n=await this.excel.exportMonth(+this.month.slice(0,4),+this.month.slice(5),this.own);
      if(id===this.version)this.message=n?n+' התראות בגיליון הבדיקות':'הדוח הוכן';
    }catch{if(id===this.version)this.message='הייצוא לא הושלם'}
    finally{if(id===this.version){this.exporting=false;this.cd.markForCheck()}}
  }
  width(row:Values){
    return Math.max(0,100*row['receipts']/Math.max(1,...this.detail['trend'].map((t:Values)=>t['receipts'])));
  }
}
