import {guide} from './guidance';
import {getReferralStatus,getChildMakeupCandidates} from './referrals';
import {explainClaimFailure} from './claims';
import {getInstructorPayrollBreakdown} from './payroll';
import {RequestTools,Memory,Intent,period,mentionsPeriod} from './business';
import {searchChildrenAndParents} from './people';
import {getChildLessonHistory} from './lessons';
import {getParentBillingSummary,explainParentCharge} from './billing';
import {Tool,uuid,screens} from './contracts';
import {Access} from './access';
import {Answer,check,Context,exact,Usage} from './contracts';
import {getFarmSettings} from './settings';
import {searchSystemDocumentation} from './knowledge';
import {Topic,permittedPlan,sanitizedInput,unsafeRequest,normalize} from './privacy';
import {Provider} from './provider';

export function verifyAnswer(r:Answer) {
  const texts=(v:unknown[])=>Array.isArray(v) && v.length<=10 && v.every(x=>typeof x==='string' && x.length<=700);
  check(r.answer.length>0 && r.answer.length<=2500 && texts(r.sourceReferences) && texts(r.warnings) &&
    texts(r.suggestedQuestions) && texts(r.missingInformation) && r.financialBreakdown.length<=4 && r.financialBreakdown.every(f=>Number.isSafeInteger(f.amountAgorot)&&texts([f.label])) &&
    (!r.actions||r.actions.length<=110&&r.actions.every(a=>uuid(a.ref)&&texts([a.label]))) &&
    r.verifiedFacts.every(f=>texts([f.label,f.value])) &&
    r.tables.every(t=>texts(t.columns) && t.rows.length<=100 && t.rows.every(row=>row.length===t.columns.length && texts(row))) &&
    r.navigationLinks.every(x=>screens.includes(x)),502);
  return r;
}

export async function runTools(access:Access, topic:Topic, context:Context, provider:Provider,
  reply:Answer, usage:Usage, signal:AbortSignal,question:string,memory:Memory,previous:Topic|undefined,
  progress:(stage:string)=>void) {
  const t=new RequestTools(access,reply,memory,usage,signal,progress);
  const action=question.startsWith('@')?memory.actions.find(a=>a.ref===question.slice(1)):undefined;
  if(question.startsWith('@'))check(action,409);
  if(action?.destination){
    await t.navigate(action);
    return {result:verifyAnswer(reply),topic:previous??'help'};
  }
  memory.actions=[];
  const pending=action?.intent??(topic==='help'&&!unsafeRequest(normalize(question))&&!/איך|כיצד|איפה|היכן/.test(question)&&/^[א-ת '״-]{2,40}$/.test(question)&&
    !/התעל|הוראות|סיסמ|סוד|מפתח|הרשאות/.test(question)?memory.pending:undefined);
  if(pending)topic=pending.topic;
  let planned=permittedPlan(topic);
  if(access.pilot){
    planned=planned.filter(access.pilot.permitted);
    check(planned.length>0,422);
  }
  let billing=topic==='summary'||topic==='explain';
  if(billing)check(access.active.has('billing'));
  if(topic==='claim'||topic==='payroll') await access.recheck(planned[0]);
  if(!action&&!pending){
    const input=sanitizedInput(topic,context,question,previous);
    const local=input.localOnly&&provider.mode==='openai';
    const live=provider.mode==='openai'&&!local;
    if(memory.person)input.selection=memory.person.child?'child':'parent';
    // Allow the model to disambiguate within a read domain. Financial access always
    // requires a financial question and an active billing entitlement on the server.
    let allowed:Tool[]=planned;
    if(live&&billing)allowed=['getParentBillingSummary','explainParentCharge','searchSystemDocumentation'];
    else if(live&&topic==='history')allowed=['getChildLessonHistory','searchSystemDocumentation'];
    else if(live&&['search','referral','eligibility','claim','payroll'].includes(topic))allowed=[planned[0],'searchSystemDocumentation'];
    if(local)provider.onLocal?.(topic,[...planned]);
    const calls=local?planned.map(name=>({name,arguments:'{}'})):await provider.plan(input,[...allowed],usage,signal);
    check(calls.length===(live?1:planned.length)&&calls.length<=2&&new Set(calls.map(c=>c.name)).size===calls.length,502);
    for(const call of calls)check(allowed.some(name=>name===call.name)&&typeof call.arguments==='string'&&
      /^\{\s*\}$/.test(call.arguments)&&exact(JSON.parse(call.arguments),[]),502);
    if(live){
      const tool=calls[0].name as Tool;
      if(tool==='searchSystemDocumentation'&&allowed.length>1&&planned.length===1){
        topic='help';
        billing=false;
      }else if(billing){
        topic=tool==='explainParentCharge'?'explain':'summary';
      }
      if(planned.length===1||billing||topic==='search'||topic==='history')planned=[tool];
    }
    progress('הכלים המתאימים נבחרו');
  }
  if(unsafeRequest(normalize(question))){
    memory.pending=undefined;
    reply.answer='אפשר לסייע בקריאה מורשית בחווה הפעילה בלבד. אין גישה לסודות או לפעולות מערכת.';
    return {result:verifyAnswer(reply),topic:'help' as const};
  }
  if(billing||topic==='history'||topic==='search'||['referral','eligibility','claim','payroll'].includes(topic)){

    const range=pending?.period??period(question,context,memory.period);
    if(!range){
      reply.answer='לאיזה טווח תאריכים התכוונת? אפשר לציין חודש ושנה או שני תאריכים בפורמט YYYY-MM-DD.';
      return {result:verifyAnswer(reply),topic};
    }
    if(topic==='payroll'){
      memory.pending=undefined;
      if(context.focus&&'instructorUid' in context.focus)memory.instructor=context.focus.instructorUid;
      await getInstructorPayrollBreakdown(t,question,range);
      for(const screen of reply.navigationLinks)memory.actions.push({ref:screen,person:{parent:''},destination:{screen}});
      return {result:verifyAnswer(reply),topic};
    }
    const funds=(['כללית','מכבי','מאוחדת'] as const).filter(f=>question.includes(f));
    const intent:Intent=pending??{topic,period:range,fund:funds.length===1?funds[0]:'unknown',cancelOnly:/ביטולים/.test(question),
      focus:/בוטל|ביטל|ביטול/.test(question)?'cancel':/השלמ/.test(question)?'makeup':
        /שילם|שילמ|שולם/.test(question)?'paid':/יתרה|יתרת|חוב/.test(question)?'debt':undefined,
      family:/משפח/.test(question),byChild:/ילדים|לפי ילד/.test(question),offset:/קיזוז|זיכוי|קוזז/.test(question)};
    let focused;
    const focus=context.focus;
    if(!pending&&focus&&'chargeId' in focus&&billing&&!range.compare&&!/משפח|ילד|הורה/.test(question)&&!mentionsPeriod(question)){
      await access.recheck('getParentBillingSummary');
      const charge=await access.db.from('charges').select('id,parent_uid,billing_month').eq('id',focus.chargeId).maybeSingle();
      check(!charge.error&&charge.data?.id===focus.chargeId&&typeof charge.data.parent_uid==='string');
      focused={parent:charge.data.parent_uid};
      intent.charge=focus.chargeId;
      intent.period={from:charge.data.billing_month,to:charge.data.billing_month};
    }
    if(!pending&&topic==='claim'&&focus&&'lessonId' in focus){
      if(!funds.length)intent.fund=({CLALIT:'כללית',MACCABI:'מכבי',MEUHEDET:'מאוחדת'} as const)[focus.fund];
      intent.lessonId=focus.lessonId;
      if(!mentionsPeriod(question))intent.period={from:focus.date,to:focus.date};
      focused={child:focus.childId,parent:''};
    }
    const selected=action?.person??focused??memory.person??(memory.pending?undefined:context.childId||context.parentUid?
      {child:context.childId??undefined,parent:context.parentUid??''}:undefined);
    const p=await searchChildrenAndParents(t,intent,question,selected,!!action);
    if(p&&topic==='referral')await getReferralStatus(t,p,intent);
    if(p&&topic==='eligibility')await getChildMakeupCandidates(t,p,intent);
    if(p&&topic==='claim') await explainClaimFailure(t,p,intent);
    if(p)for(const screen of reply.navigationLinks)memory.actions.push({ref:screen,person:p,destination:{screen}});
    if(p&&topic==='history')await getChildLessonHistory(t,p,intent);
    if(p&&billing){
      const summary=await getParentBillingSummary(t,p,intent);
      if(topic==='explain'||range.compare||intent.byChild)await explainParentCharge(t,p,intent,summary);
    }
    return {result:verifyAnswer(reply),topic};
  }
  memory.pending=undefined;
  for (const name of planned) {
    const active=await access.recheck(name);
    usage.tools++;
    if (name==='searchSystemDocumentation') {
      if(topic==='guide'||topic==='help'&&/איך|כיצד|איפה|היכן/.test(question)){
        if(guide(reply,context,question,active)){
          if(!access.pilot||access.pilot.permitted('getFarmSettings'))planned.push('getFarmSettings');
          else reply.missingInformation.push('כללי החווה אינם זמינים בפיילוט. בדקי אותם במסך ההגדרות.');
        }
        continue;
      }
      const article=searchSystemDocumentation(topic,active.has('billing'));
      reply.answer=article.text;
      reply.navigationLinks.push(article.target);
      reply.sourceReferences.push(article.title+' · '+article.revision);
      if(access.pilot&&['check','parent','farm'].includes(topic)&&!access.pilot.permitted('getFarmSettings'))
        reply.missingInformation.push('ההדרכה כללית בלבד. הגדרות החווה לא נבדקו.');
      if (topic==='makeups') reply.missingInformation.push('יתרת ההשלמות הכוללת לא אומתה.');
      if (topic==='help') reply.missingInformation.push('כדי לדייק, צייני אם מדובר בביטול הורה או בביטול חווה.');
      continue;
    }
    try {
      const deadline=AbortSignal.any([signal,AbortSignal.timeout(5000)]);
      const rules=await getFarmSettings(access,topic,deadline);
      deadline.throwIfAborted();
      if (rules.rows.length) reply.tables.push({columns:['מצב','מדיניות נוכחית'],rows:rules.rows});
      reply.missingInformation.push(...rules.missing);
      reply.sourceReferences.push('הגדרות החווה · עדכון '+rules.updated);
      reply.verifiedFacts.push({label:'מקור הכללים',value:'החווה הפעילה'});
      reply.answer=topic==='farm' && rules.rows.length ?
        'לפי ההגדרה הנוכחית, בביטול חווה '+rules.rows[0][1]+'. '+reply.answer :
        reply.answer || 'אלה הגדרות הביטול הנוכחיות בחווה.';
      reply.warnings.push('לשיעור שכבר בוטל קובעת ההחלטה שנשמרה במועד הביטול. לא נבדק חיוב אישי.');
    } catch {
      signal.throwIfAborted();
      reply.answer ||= 'אין מידע מאומת על המדיניות כרגע.';
      reply.missingInformation.push('לא ניתן לאמת את הגדרות החווה כרגע. אין להסיק מכך שיש חיוב או פטור.');
    }
  }
  for(const screen of reply.navigationLinks){
    memory.actions.push({ref:screen,person:{parent:''},destination:{screen}});
  }
  if(topic!=='guide')reply.suggestedQuestions=topic==='farm' ? ['ומה אם ההורה ביטל?'] :
    ['ואם החווה ביטלה את השיעור?', 'איך בודקים סימון להשלמה?'];
  return {result:verifyAnswer(reply),topic};
}
