import {Intent,Person,RequestTools,Row,day,personName,today} from './business';
import {check,uuid} from './contracts';

const cancelled=(r:Row)=>r.is_cancellation===true||['בוטל','מבוטל','cancelled','canceled'].includes(r.status);
const key=(r:Row)=>r.lesson_id+'|'+r.occur_date;
const flag=(v:unknown)=>v===true?'כן':v===false?'לא':'לא ידוע';

export async function getChildLessonHistory(t:RequestTools,p:Person,intent:Intent){
  await t.start('getChildLessonHistory');
  const {reply,access:{db}}=t;
  const {from,to}=intent.period;
  check(p.child);
  const raw=await t.rows(()=>db.from('lessons_occurrences').select(
    'lesson_id,child_id,instructor_id,lesson_type,status,occur_date,start_time,is_cancellation,is_makeup_target,canceller_role,is_billable,is_makeup_allowed,is_single_occurrence_move,original_occur_date',{count:'exact'})
    .eq('child_id',p.child!).gte('occur_date',from).lte('occur_date',to).order('occur_date').limit(101),100);
  check(raw.every(r=>r.child_id===p.child&&uuid(r.lesson_id)&&day(r.occur_date)&&
    (r.original_occur_date===null||day(r.original_occur_date))),502);
  const origins=new Set(raw.filter(r=>r.is_single_occurrence_move&&r.original_occur_date!==r.occur_date)
    .map(r=>r.lesson_id+'|'+r.original_occur_date));
  // Include moves whose effective date falls outside this window.
  const candidates=raw.filter(r=>!r.is_single_occurrence_move&&!origins.has(key(r)));
  if(candidates.length){
    const moves=await t.rows(()=>db.from('lessons_occurrences').select('lesson_id,original_occur_date',{count:'exact'})
      .eq('child_id',p.child!).eq('is_single_occurrence_move',true)
      .in('lesson_id',[...new Set(candidates.map(r=>r.lesson_id))])
      .gte('original_occur_date',from).lte('original_occur_date',to).limit(101),100);
    for(const m of moves)origins.add(m.lesson_id+'|'+m.original_occur_date);
  }
  const rows=raw.filter(r=>(r.is_single_occurrence_move||!origins.has(key(r)))&&(!intent.cancelOnly||cancelled(r)));
  check(rows.length<=50,413);
  check(new Set(rows.map(key)).size===rows.length,502);
  reply.sourceReferences.push('מופעי שיעורים בפועל');
  reply.suggestedQuestions=['תראי לי את הביטולים שלו','מה היה בחודש שעבר?'];
  if(!rows.length){reply.answer='לא נמצאו '+(intent.cancelOnly?'ביטולים':'מופעים')+' בטווח '+from+' עד '+to+'.';return;}
  const ids=[...new Set(rows.map(r=>r.lesson_id))];
  const dates=rows.flatMap(r=>[r.occur_date,r.original_occur_date].filter(Boolean)).sort();
  const attendance=await t.rows(()=>db.from('lesson_attendance').select('lesson_id,occur_date,attendance_status')
    .eq('child_id',p.child!).in('lesson_id',ids).gte('occur_date',from).lte('occur_date',to).limit(101),100);
  const exceptions=rows.some(cancelled)?await t.rows(()=>db.from('lesson_occurrence_exceptions')
    .select('lesson_id,occur_date,canceller_role,is_billable,is_makeup_allowed,status')
    .in('lesson_id',ids).gte('occur_date',dates[0]).lte('occur_date',dates.at(-1)).limit(101),100):[];
  const covers=await t.rows(()=>db.from('lesson_payroll_covers').select('lesson_id,occur_date')
    .in('lesson_id',ids).gte('occur_date',from).lte('occur_date',to).limit(101),100,true);
  const instructors=[...new Set(rows.map(r=>r.instructor_id).filter(Boolean))];
  check(instructors.every(id=>typeof id==='string'&&/^[\w-]{1,64}$/.test(id)),502);
  const names=instructors.length?await t.rows(()=>db.from('instructors').select('id_number,first_name,last_name')
    .in('id_number',instructors).limit(51),50):[];
  const now=today();
  let held=0;
  const data=rows.map(r=>{
    const isCancelled=cancelled(r);
    const saved=exceptions.filter(x=>x.lesson_id===r.lesson_id&&[r.original_occur_date,r.occur_date].includes(x.occur_date));
    const e=saved.length===1&&cancelled(saved[0])?saved[0]:undefined;
    const role=e&&(!r.canceller_role||r.canceller_role===e.canceller_role)?e.canceller_role:null;
    const origin=role==='parent'?'הורה':role==='farm'?'חווה':'לא ידוע';
    const marks=attendance.filter(x=>key(x)===key(r));
    const mark=marks.length===1?marks[0].attendance_status:'';
    const done=['present','V','attended','הגיע'].includes(mark)||['completed','done','התקיים','בוצע','הושלם'].includes(r.status);
    const missed=['לא התקיים','not_held'].includes(r.status);
    const state=isCancelled?'ביטול · '+origin:missed?'לא התקיים':r.occur_date>now?'עתידי':
      done?'התקיים':mark==='absent'?'לא נכח/ה':'ביצוע לא אומת';
    if(state==='התקיים')held++;
    const cover=covers.some(x=>key(x)===key(r));
    const kind=r.is_makeup_target||r.lesson_type==='השלמה'?'השלמה':
      ['סידרה','סדרה','קבוע','regular'].includes(r.lesson_type)?'קבוע':'אחר';
    const instructor=names.find(n=>n.id_number===r.instructor_id);
    const flags=isCancelled?(saved.length?e:r):r;
    const time=/^([01]\d|2[0-3]):[0-5]\d/.test(r.start_time)?r.start_time.slice(0,5):'';
    t.action('בלוח · '+r.occur_date+' '+time,{person:p,destination:{screen:'schedule',childId:p.child,lessonId:r.lesson_id,date:r.occur_date}});
    return [r.occur_date+' '+time,kind+(r.is_single_occurrence_move?' · הוזז מ־'+(r.original_occur_date||'לא ידוע'):''),
      cover?'מילוי מקום':instructor?personName(instructor):'לא ידוע',state,flag(flags?.is_billable),flag(flags?.is_makeup_allowed)];
  });
  reply.answer=from+' עד '+to+' · '+rows.length+' '+(intent.cancelOnly?'ביטולים':'מופעים, מהם '+held+' עם תיעוד ביצוע')+'.';
  reply.tables.push({columns:['מועד','סוג','מדריך','מצב','לחיוב','ניתן להשלים'],rows:data});
  reply.warnings.push('סימון לחיוב הוא החלטה על המופע. אפשר לבדוק גבייה בפירוט המשפחתי.');
  reply.sourceReferences.push('נוכחות, מדריכים וכיסויים');
  if(rows.some(cancelled))reply.sourceReferences.push('חריגי סדרות');
  t.progress('נתוני המופעים והנוכחות נבדקו');
}
