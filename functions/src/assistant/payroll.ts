import {buildPayroll,israelCutoff,summarizePay,PayLine} from '../payroll-engine';
import {RequestTools,Period,month,day,personName,Row} from './business';
import {terms} from './people';
import {check} from './contracts';

const display=(v:number|null)=>v===null?'לא אומת':Number.isSafeInteger(v)?'₪'+(v/100).toFixed(2):'לבירור';
const labels={excluded:'מוחרג',review:'לבירור',verified:'מחושב',external:'חיצוני'};
const reasons=new Set(['הפסקה מזכה','שיעור מאושר או שהושלם','כולל ביטול הורה המזכה בשכר','תעריף חסר או לא חד־משמעי',
  'שיוך תשלום חסר או כפול','כפילות מופע','הועבר למחליף חיצוני','החלפה חלקית במשבצת','פרטי שיבוץ חסרים','ביטול שאינו מסומן כביטול הורה לפי דוח השכר']);
export async function getInstructorPayrollBreakdown(t:RequestTools,q:string,period:Period){
  const tool='getInstructorPayrollBreakdown';
  await t.start(tool);
  const {access,reply,memory}=t;
  const {db}=access;
  const date=month(period.from);
  if(date!==month(period.to)||period.compare){reply.answer='בחרי חודש שכר אחד.';return}
  const gate=async()=>{
    await access.recheck(tool);
    const {data,error}=await db.rpc('control_center_activity',{p_uid:access.uid,p_role:access.role,p_tenant:access.tenantId,p_month:date,p_section:'payAccess'},{get:true});
    check(!error&&data?.allowed===true&&data.unavailable!==true);
  };
  await gate();
  const words=terms(q);
  if(!words.length&&!memory.instructor){reply.answer='מה השם המלא של המדריך או המדריכה?';return}
  const staff=await t.rows(()=>db.from('instructors').select('uid,id_number,first_name,last_name',{count:'exact'}).limit(501),500);
  const matches=staff.filter(s=>words.length?personName(s)!=='שם חסוי'&&words.join(' ')===personName(s):s.uid===memory.instructor);
  if(matches.length!==1){
    memory.instructor=undefined;
    reply.answer='לא זוהה מדריך יחיד. בדקי שם מלא בכרטיס המדריך.';return;
  }
  const staffMember=matches[0],id=staffMember.id_number;
  check(typeof id==='string'&&!!id&&typeof staffMember.uid==='string'&&!!staffMember.uid&&staff.filter(s=>s.id_number===id).length===1);
  const {data,error}=await db.rpc('payroll_month_data',{p_month:date},{get:true});
  check(!error&&['lessons','covers','breaks','absences'].every(k=>Array.isArray(data?.[k]))&&
    Array.isArray(data.reference?.rates)&&Array.isArray(data.reference?.instructors)&&
    data.reference.instructors.filter((s:Row)=>String(s.id)===id).length===1&&
    data.lessons.every((s:Row)=>day(s.lesson_date)&&month(s.lesson_date)===date&&
      (String(s.instructor_id)!==id||!Object.hasOwn(s,'instructor_uid')||s.instructor_uid===staffMember.uid)),503);
  const {lines}=buildPayroll({...data,month:date.slice(0,7)},id,false);
  await gate();
  memory.instructor=staffMember.uid;
  memory.period=period;
  reply.sourceReferences.push('סיכום וגרפים · מנוע השכר החודשי');
  reply.navigationLinks.push('monthly-summary','instructors');
  reply.verifiedFacts.push({label:'מדריך',value:personName(staffMember)});
  if(!lines.length){reply.answer='לא נמצאו שורות שכר לחודש שנבחר.';return}
  const cutoff=israelCutoff();
  const sum=summarizePay(lines,cutoff);
  reply.answer='שכר מחושב לחודש '+date.slice(0,7)+' עד חתך '+cutoff.slice(0,10)+' '+cutoff.slice(10)+'. החישוב מבוסס על דקות ותעריף שעתי בתוקף לפי מנוע השכר.';
  reply.warnings.push('לא אומתו אישור שכר או תשלום בפועל. שורות מוחרגות אינן נכללות בצפי.');
  if(sum.review)reply.missingInformation.push('יש שורות לבירור. הסכומים החלקיים אינם סך שכר מאומת.');
  else for(const [label,n] of [['נצבר',sum.earned],['עתידי',sum.future],['צפי',sum.forecast]] as const){
    if(n!==null)reply.financialBreakdown.push({label,amountAgorot:n});
  }
  if(lines.length>50)reply.warnings.push('מוצגות 50 השורות הראשונות בלבד. הסיכום מתייחס לכל החודש.');
  reply.tables.push({columns:['יום','התחלה','דקות','תעריף לשעה','סכום','מצב','סיבה'],rows:lines.slice(0,50).map((l:PayLine)=>{
    check(day(l.date)&&month(l.date)===date&&/^\d\d:\d\d$/.test(l.start),502);
    return [l.date,l.start,l.minutes===null?'—':String(l.minutes),display(l.rate),display(l.amount),labels[l.state],
      reasons.has(l.reason)?l.reason:'בדקי בדוח השכר'];
  })});
  reply.suggestedQuestions=['איך בודקים תעריפי שכר?'];
}
