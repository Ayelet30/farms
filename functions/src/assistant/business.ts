import {randomUUID} from 'node:crypto';
import {Access,canOpen} from './access';
import {Answer,Context,Destination,Tool,Usage,check,uuid} from './contracts';
import {Topic,normalize} from './privacy';

export type Person={child?:string;parent:string};
export type Period={from:string;to:string;compare?:string};
export type Intent={topic:Topic;period:Period;cancelOnly:boolean;family:boolean;byChild:boolean;offset:boolean;focus?:'cancel'|'makeup'|'paid'|'debt';lessonId?:string;fund?:'כללית'|'מכבי'|'מאוחדת'|'unknown';charge?:string};
export type Action={ref:string;person:Person;intent?:Intent;destination?:Destination};
export type Memory={person?:Person;period?:Period;actions:Action[];instructor?:string;pending?:Intent};
export type Row=Record<string,any>;
export const day=(v:unknown):v is string=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&
  Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function today(){
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
}
export function month(d:string,delta=0){
  check(day(d),400);
  return new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1+delta,1)).toISOString().slice(0,10);
}
export const last=(d:string)=>new Date(Date.parse(month(d,1))-86400000).toISOString().slice(0,10);
const months='ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר'.split(' ');
export function mentionsPeriod(q:string){
  return /[0-9]|חודש|היום|אתמול|שבוע|השנה|עתידי/.test(q)||months.some(m=>q.includes(m));
}
export function period(raw:string,c:Context,previous?:Period):Period|undefined{
  const q=normalize(raw);
  const dates=q.match(/20\d\d-\d\d(?:-\d\d)?|\d{1,2}[./]\d{1,2}[./]20\d\d/g)??[];
  const parsed=dates.map(x=>x.includes('-')?x:x.split(/[./]/).reverse().map(p=>p.padStart(2,'0')).join('-'));
  const named=[...q.matchAll(new RegExp('('+months.join('|')+')(?: (20[0-9]{2}))?','g'))];
  for(const [,m,y] of named)parsed.push((y||c.from?.slice(0,4)||today().slice(0,4))+'-'+String(months.indexOf(m)+1).padStart(2,'0'));
  if(parsed.length>2||parsed.some(x=>!day(x.length===7?x+'-01':x)))return;
  const base=month(today());
  let from=previous?.from||c.from||base,to=previous?.to||c.to||last(from);
  const compare=/יותר|גבוה|מהחודש הקודם|לעומת|מול|השוו|השווא|הפרש/.test(q);
  let other:string|undefined;
  if(parsed.length){
    const [a,b]=parsed.map(x=>x.length===7?x+'-01':x);
    from=a;to=parsed[0].length===7?last(a):a;
    if(b&&compare){other=month(a<b?a:b);from=month(a>b?a:b);to=last(from);}
    else if(b)to=parsed[1].length===7?last(b):b;
  }else if(/החודש|חודש הנוכחי|חודש שעבר|חודש הקודם|חודש הבא|עתידי|היום/.test(q)){
    from=month(compare&&previous&&!/יותר החודש|החודש הנוכחי/.test(q)?previous.from:base,/הבא|עתידי/.test(q)?1:!compare&&/שעבר|הקודם/.test(q)?-1:0);
    to=last(from);
    if(/היום/.test(q))from=to=today();
  }else if(/\d|אתמול|שבוע|השנה/.test(q))return;
  if(!day(from)||!day(to)||from>to||Date.parse(to)-Date.parse(from)>366*86400000)return;
  return {from,to,compare:compare?other??month(from,-1):undefined};
}
export function personName(r:Row){
  const label=[r.first_name,r.last_name].filter(x=>typeof x==='string').join(' ').trim();
  return /^[א-תA-Za-z׳' -]{2,60}$/.test(label)&&!/ignore|private|prompt|system|instructions|התעל|הוראות|מערכת|סיסמ|חשוף/i.test(label)?label:'שם חסוי';
}
export class RequestTools {
  current:Tool='searchChildrenAndParents';
  constructor(readonly access:Access,readonly reply:Answer,readonly memory:Memory,
    readonly usage:Usage,readonly signal:AbortSignal,readonly progress:(stage:string)=>void){}
  async start(name:Tool){
    check(this.usage.tools<3,502);
    await this.access.recheck(name);
    this.current=name;
    this.usage.tools++;
  }
  // Only fixed queries built in the server-side tools are accepted here.
  async rows(query:()=>PromiseLike<{data:unknown;error:any;count?:number|null}>,max:number,optional=false):Promise<Row[]>{
    await this.access.recheck(this.current);
    this.signal.throwIfAborted();
    const {data,error,count}=await query();
    this.signal.throwIfAborted();
    if(optional&&error&&['42P01','PGRST205','42703','PGRST204'].includes(error.code)){
      this.reply.missingInformation.push('מידע על מילוי מקום חסר בחווה זו.');
      return [];
    }
    check(!error&&Array.isArray(data),503);
    check(data.length<=max&&(count==null||data.length===count),413);
    return data;
  }
  action(label:string,action:Omit<Action,'ref'>,choice=false){
    const ref=randomUUID();
    this.memory.actions.push({ref,...action});
    (this.reply.actions??=[]).push({ref,label,choice});
  }
  async navigate(a:Action){
    const d=a.destination!;
    const {db}=this.access;
    check(canOpen(this.access.active,d.screen));
    if(this.access.pilot){
      check(!d.childId&&!d.parentUid&&!d.lessonId&&Object.keys(d).length===1);
      await this.start('searchSystemDocumentation');
    }else await this.start(d.screen==='schedule'?'getChildLessonHistory':d.screen==='billing'?'getParentBillingSummary':'searchChildrenAndParents');
    if(d.parentUid)check((await this.rows(()=>db.from('parents').select('uid').eq('uid',d.parentUid!).limit(2),1)).length===1);
    if(d.childId)check((await this.rows(()=>db.from('children').select('child_uuid').eq('child_uuid',d.childId!)
      .eq('parent_uid',a.person.parent).limit(2),1)).length===1);
    if(d.lessonId)check((await this.rows(()=>db.from('lessons_occurrences').select('lesson_id')
      .eq('lesson_id',d.lessonId!).eq('child_id',d.childId!).eq('occur_date',d.date!).limit(2),1)).length===1);
    this.reply.destination=d;
    this.reply.answer='הגישה אומתה.';
  }
}
export function person(r:Row):Person{
  const parent=r.parent_uid??r.uid;
  check(typeof parent==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(parent)&&(!('child_uuid' in r)||uuid(r.child_uuid)),502);
  return {parent,child:r.child_uuid};
}
