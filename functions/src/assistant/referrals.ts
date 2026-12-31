import {RequestTools,Person,Intent,day,Row,today} from './business';
import {check,uuid} from './contracts';

export async function getReferralStatus(t:RequestTools,p:Person,intent:Intent){
  await t.start('getReferralStatus');
  check(p.child);
  const {reply,access:{db}}=t;
  const asOf=intent.period.to;
  const series=await t.rows(()=>db.from('lessons').select('id,child_id,start_date,payment_docs_url,payment_docs_history',{count:'exact'})
    .eq('child_id',p.child!).lte('start_date',asOf).order('start_date',{ascending:false}).limit(11),10);
  const evidence=series.map((r,i)=>{
    check(uuid(r.id)&&day(r.start_date)&&r.child_id===p.child,502);
    const history:Row[]=Array.isArray(r.payment_docs_history)?r.payment_docs_history:[];
    const docs=history.filter(d=>typeof d?.url==='string'&&d.url.trim());
    const legacy=!!r.payment_docs_url&&!docs.some(d=>d.url===r.payment_docs_url);
    const dates=docs.map(d=>d.validUntil).filter(day).sort();
    const end=dates.at(-1);
    const unknown=legacy||dates.length<docs.length||docs.length!==history.length||
      (r.payment_docs_history!=null&&!Array.isArray(r.payment_docs_history));
    const state=end&&end>=asOf?'בתוקף לפי תאריך הסיום':unknown?'תוקף לא ידוע':end?'פג תוקף':'אין מסמך מתועד';
    return [String(i+1),r.start_date,state,end??'לא מתועד'];
  });
  reply.answer='הפניות לפי סדרה · תאריך בדיקה '+asOf+'. התאריך המוצג הוא מועד הסיום המאוחר המתועד. המסמכים עצמם לא נפתחו.';
  if(evidence.length)reply.tables.push({columns:['סדרה','תחילת סדרה','מסמך','סיום תוקף'],rows:evidence});
  else reply.missingInformation.push('לא נמצאה סדרה עד תאריך הבדיקה.');
  reply.sourceReferences.push('מסמכי סדרות · כרטיס ילד');
  const approvals=await t.rows(()=>db.from('health_approvals').select('id,child_id,valid_from,valid_to,status',{count:'exact'})
    .eq('child_id',p.child!).limit(11),10);
  const balances=approvals.length?await t.rows(()=>db.from('v_child_approval_balances').select('approval_id,child_id,remaining_lessons')
    .eq('child_id',p.child!).in('approval_id',approvals.map(r=>r.id)).limit(11),10):[];
  if(approvals.length){
    reply.tables.push({columns:['אישור','מתאריך','עד תאריך','יתרה באישור כעת'],rows:approvals.map(r=>{
      check(uuid(r.id)&&r.child_id===p.child,502);
      const matches=balances.filter(b=>b.approval_id===r.id&&b.child_id===p.child);
      const n=matches.length===1?matches[0].remaining_lessons:null;
      const status=r.status==='approved'?'מאושר':r.status==='rejected'?'נדחה':r.status==='pending'?'בהמתנה':'לא ידוע';
      return [status,day(r.valid_from)?r.valid_from:'חסר',day(r.valid_to)?r.valid_to:'חסר',Number.isSafeInteger(n)&&n>=0?String(n):'לא אומתה'];
    })});
    reply.sourceReferences.push('אישורים ויתרות מאושרות לילד');
  }else reply.missingInformation.push('לא נמצא אישור נפרד לילד.');
  reply.warnings.push('מסמך הפניה, אישור, מכסה ויתרת השלמות הם נתונים נפרדים. מועד הוספת המסמך לא נבדק.');
  reply.navigationLinks.push('children');
  reply.suggestedQuestions=['איך מעלים הפניה?','מה סטטוס ההפניה היום?'];
}

export async function getChildMakeupCandidates(t:RequestTools,p:Person,intent:Intent){
  await t.start('getChildMakeupCandidates');
  check(p.child);
  const {access:{db},reply}=t;
  const {from,to}=intent.period;
  const lessons=await t.rows(()=>db.from('lessons').select('id,child_id',{count:'exact'}).eq('child_id',p.child!).limit(101),100);
  check(lessons.every(r=>r.child_id===p.child&&uuid(r.id)),502);
  const exceptions=lessons.length?await t.rows(()=>db.from('lesson_occurrence_exceptions')
    .select('id,lesson_id,occur_date,is_makeup_allowed,canceller_role,status',{count:'exact'})
    .in('lesson_id',lessons.map(r=>r.id)).gte('occur_date',from).lte('occur_date',to).order('occur_date').limit(26),25):[];
  const candidates=await t.rows(()=>db.rpc('get_quick_makeup_candidates',{p_child_id:p.child},{get:true,count:'exact'})
    .select('lesson_occ_exception_id,lesson_id,occur_date,status').limit(101),100);
  check(new Set(exceptions.map(e=>e.id)).size===exceptions.length,502);
  const rows=exceptions.map(e=>{
    check(uuid(e.id)&&day(e.occur_date)&&lessons.some(l=>l.id===e.lesson_id),502);
    const hits=candidates.filter(c=>c.lesson_occ_exception_id===e.id);
    const conflict=hits.some(h=>h.lesson_id!==e.lesson_id||h.occur_date!==e.occur_date||h.status!==e.status)||hits.length&&e.is_makeup_allowed!==true;
    const pending=['נשלחה בקשה להשלמה','נשלחה בקשה למילוי מקום'].includes(e.status);
    const state=conflict?'סתירה · לבירור':pending?'בקשה ממתינה':e.status==='הושלם'?'סומן כהושלם':
      hits.length?'מועמד ביומן':'לא הוצע במסלול המהיר';
    return [e.occur_date,e.canceller_role==='parent'?'הורה':e.canceller_role==='farm'?'חווה':'לא ידוע',
      e.is_makeup_allowed===true?'כן':e.is_makeup_allowed===false?'לא':'לא ידוע',state];
  });
  reply.answer='בדיקה חלקית של חריגות מ־'+from+' עד '+to+'. רשימת המועמדים ליום '+today()+' אינה מספקת יתרת זכאות מאומתת.';
  if(rows.length)reply.tables.push({columns:['תאריך מקור','מקור הביטול','סימון להשלמה','מצב'],rows});
  reply.missingInformation.push('אין יתרת השלמות מאומתת. ביטול חווה עשוי להיעדר מהיומן. לא אומתו חלון הזכאות, מכסה או מימוש בפועל.');
  reply.sourceReferences.push('חריגות שיעור לפי שיוך ילד','מועמדי שיבוץ מהיר');
  reply.navigationLinks.push('children','appointment');
  reply.suggestedQuestions=['איך משבצים השלמה?','תראי לי את הביטולים שלו'];
}
