import {activeJob,claimKey,collectJobStates,JobState,reportingStage} from '../automation/clalit-stage';
import {RequestTools,Person,Intent,day} from './business';
import {check,uuid} from './contracts';

export async function explainClaimFailure(t:RequestTools,p:Person,intent:Intent){
  await t.start('explainClaimFailure');
  check(p.child);
  const {reply,access:{db}}=t;
  const {from,to}=intent.period;
  const fund=intent.fund;
  reply.navigationLinks.push('claims');
  reply.suggestedQuestions=['איך בודקים מצב דיווח?'];
  if(!fund||fund==='unknown'){
    reply.answer='צייני קופה ותאריך שיעור. אפשר לבדוק כללית, מכבי או מאוחדת.';
    return;
  }
  const view={כללית:'claims_lessons_clalit_v',מכבי:'claims_lessons_maccabi_v',מאוחדת:'claims_lessons_meuhedet_v'}[fund];
  const result=await t.rows(()=>{
    const query=db.from(view).select('lesson_id,child_id,occur_date,claim_status,claim_opened,claim_submitted,'+
    (fund==='כללית'?'claim_id,manually_submitted_at,clalit_claim_number':'display_status'),{count:'exact'})
    .eq('child_id',p.child!).gte('occur_date',from).lte('occur_date',to).limit(26);
    return intent.lessonId?query.eq('lesson_id',intent.lessonId):query;
  },25);
  reply.sourceReferences.push('מסך תביעות · '+fund);
  if(result.length!==1){
    reply.answer=result.length?'נמצאו מספר מופעים. צייני תאריך של שיעור יחיד ובדקי את הבחירה במסך התביעות.':'לא נמצא דיווח תואם בקופה ובטווח שנבחרו. אין בכך הוכחה לכשל.';
    return;
  }
  const r=result[0];
  check(r.child_id===p.child&&uuid(r.lesson_id)&&day(r.occur_date)&&typeof r.claim_opened==='boolean'&&typeof r.claim_submitted==='boolean',502);
  reply.answer=fund+' · '+r.occur_date+' · ';
  if(fund!=='כללית'){
    reply.answer+=r.claim_status==='REJECTED'?'נדחה':r.claim_status==='APPROVED'?'אושר':r.claim_submitted?'הוגש':'אין הכרעה מאומתת';
    reply.missingInformation.push('אין מיפוי מאומת של סיבת הכשל בקופה זו.');
    return;
  }
  check(!r.claim_id||uuid(r.claim_id),502);
  const rev=r.claim_id?await t.rows(()=>db.from('lesson_claims').select('id,reporting_revision').eq('id',r.claim_id).limit(2),1):[];
  if(r.claim_id&&rev.length!==1){reply.answer+='חסרה גרסת דיווח. נדרש בירור.';return}
  const key=claimKey({child_id:p.child,lesson_id:r.lesson_id,occur_date:r.occur_date});
  await t.access.recheck('explainClaimFailure');
  const jobs=await db.from('automation_jobs').select('id,status,lessons:payload->lessons,checkpoints:result->checkpoints',{count:'exact'})
    .eq('provider','CLALIT').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(101);
  check(!jobs.error&&Array.isArray(jobs.data),503);
  if(jobs.data.length>100||jobs.count!==jobs.data.length||jobs.data.some(j=>!Array.isArray(j.lessons))){
    reply.answer+='היסטוריית הדיווח חלקית. נדרש בירור לפני ניסיון נוסף.';return;
  }
  const states=new Map<string,JobState>();
  collectJobStates(jobs.data.map(j=>({...j,payload:{lessons:j.lessons},result:{checkpoints:j.checkpoints}})),
    new Map([[key,rev[0]?.reporting_revision??null]]),states);
  const job=states.get(key);
  const stage=reportingStage({claim_status:r.claim_status,claim_opened:r.claim_opened,claim_submitted:r.claim_submitted,
    manually_submitted_at:r.manually_submitted_at,clalit_claim_number:r.clalit_claim_number},job);
  const status=activeJob(job)?job?.status==='pending'?'בתור לדיווח':stage.opened?'בהגשה':'בפתיחה':
    r.claim_status==='REJECTED'?'נדחתה בכללית':stage.submitted?r.claim_status==='APPROVED'?'אושרה בכללית':r.manually_submitted_at?'דווחה ידנית':'הוגשה לכללית':
    job?.phase==='uncertain'?'נדרש בירור מול כללית':stage.opened?stage.number?'נפתחה ונותר להגיש':'נפתחה וחסר מספר':
    job?'הדיווח נעצר':'טרם נפתחה';
  reply.answer+=status+'.';
  if(!activeJob(job)&&!stage.submitted&&job?.phase!=='uncertain'&&r.claim_status!=='REJECTED'&&job?.missingInvoice)
    reply.answer+=' במשימה האחרונה לא נמצאה חשבונית מתאימה.';
  else if(!activeJob(job)&&(!stage.submitted||r.claim_status==='REJECTED'))reply.missingInformation.push('לא אומתה סיבה נוספת. בדקי את מצב הדיווח לפני פעולה נוספת.');
  reply.sourceReferences.push('גרסת התביעה ושלבי הדיווח בכללית');
}
