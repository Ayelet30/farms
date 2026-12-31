const {test,before,after,beforeEach}=require('node:test');
const assert=require('node:assert/strict');
const {database}=require('./database.cjs');
const {requireFn,childId}=require('./fixtures.cjs');
const {dispatch}=requireFn('./lib/assistant/orchestrator');
const {PilotState}=requireFn('./lib/assistant/sessions');
const {mockProvider}=requireFn('./lib/assistant/provider');
const context={screen:'children',childId,parentUid:null,from:'2026-12-01',to:'2026-12-31'};
let f,db;
before(async()=>{f=await database(async()=>({uid:'office'}));db=f.cfg.db;});
after(async()=>{await f?.close()});
beforeEach(()=>{f.cfg.state=new PilotState();f.cfg.provider=mockProvider;f.cfg.db=db;f.requests.length=0});
async function ask(question,options={},status=200){
 const {farm=0,c=context,conversationId=null}=options;
 const r=await dispatch(f.cfg,'Bearer office',{question,context:c,conversationId,tenantToken:f.issue(farm)},new AbortController().signal);
 assert.equal(r.status,status);
 assert.doesNotMatch(JSON.stringify([r.body,f.events]),/PRIVATE|private-doc|private-old|instructions|demo_|office|parent-shared|cccccccc|ignore|checkpoints|id_number/);
 if(status!==200)assert.deepEqual(Object.keys(r.body).sort(),['error','requestId']);
 return r.body;
}
const payroll='מה השכר של רוני גל בדצמבר 2026?',claim='למה הדיווח לכללית נכשל?',offset='האם הזיכוי קוזז?';
test('Referral · expiry, missing dates, missing documents, approval and balance are distinct',async()=>{
 const a=await ask('מה סטטוס ההפניה שלו?');
 assert.deepEqual(a.tables[0].rows.map(r=>r[2]).sort(),['אין מסמך מתועד','אין מסמך מתועד','פג תוקף','בתוקף לפי תאריך הסיום','תוקף לא ידוע'].sort());
 assert.equal(a.tables[1].rows[0][3],'3');
 assert.match(a.warnings[0],/נפרדים/);
});
test('Makeups · farm flag without candidate, waiting, completed and no balance',async()=>{
 const q='מה יתרת ההשלמות שלו?';
 const a=await ask(q);
 assert.deepEqual(a.tables[0].rows[1],['2026-12-05','חווה','כן','לא הוצע במסלול המהיר']);
 assert.equal(a.tables[0].rows[2][3],'מועמד ביומן');
 await f.db.query("update demo_0.lesson_occurrence_exceptions set status=case when canceller_role='farm' then 'הושלם' else 'נשלחה בקשה להשלמה' end");
 const b=await ask(q);
 assert.equal(b.tables[0].rows[1][3],'סומן כהושלם');
 assert.equal(b.tables[0].rows[2][3],'בקשה ממתינה');
 assert.match(b.missingInformation[0],/אין יתרת/);
 assert.equal(b.financialBreakdown.length,0);
});
test('Claims · bound revision, manual submission, active job, uncertain state and truncated history',async()=>{
 assert.match((await ask(claim)).answer,/חשבונית/);
 const sql=s=>f.db.query(s);
 await sql("update demo_0.lesson_claims set reporting_revision='other'");
 assert.doesNotMatch((await ask(claim)).answer,/חשבונית|נעצר/);
 await sql("update demo_0.claim_rows set manually_submitted_at=now()");
 assert.match((await ask(claim)).answer,/דווחה ידנית/);
 await sql("update demo_0.automation_jobs set status='running'");
 assert.match((await ask(claim)).answer,/בהגשה/);
 await sql("update demo_0.claim_rows set manually_submitted_at=null;update demo_0.lesson_claims set reporting_revision='current';update demo_0.automation_jobs set status='failed',result=replace(result::text,'\"error\"','\"phase\":\"uncertain\",\"error\"')::jsonb");
 assert.match((await ask(claim)).answer,/נדרש בירור/);
 await sql("insert into demo_0.automation_jobs select a.* from demo_0.automation_jobs a, generate_series(1,100)");
 assert.match((await ask(claim)).answer,/חלקית/);
});
test('Payroll · engine, two farms, missing rate, access denial',async()=>{
 const a=await ask(payroll);
 assert.equal(a.financialBreakdown.at(-1).amountAgorot,18000);
 assert.equal(a.tables[0].rows.filter(r=>r[5]==='מוחרג').length,1);
 assert.equal((await ask(payroll,{farm:1})).financialBreakdown.at(-1).amountAgorot,19500);
 await ask(payroll,{farm:1,conversationId:a.conversationId},409);
 await f.db.query("update demo_1.pay_fixture set info=jsonb_set(info,'{reference,rates}','[]')");
 const review=await ask(payroll,{farm:1});
 assert.equal(review.financialBreakdown.length,0);
 assert.match(review.missingInformation[0],/לבירור/);
 await f.db.query('update demo_1.pay_fixture set permitted=false');
 f.requests.length=0;await ask(payroll,{farm:1},403);
 assert.ok(!f.requests.some(x=>x.table==='payroll_month_data'));
});
test('Sensitive tools require specific grant and recheck it before releasing a response',async()=>{
 for(const q of [claim,payroll]){
  f.cfg.db=(...args)=>({...db(...args),sensitiveRead:()=>false});
  await ask(q,{},403);
  assert.equal(f.events.at(-1).calls,0);
  f.requests.length=0;
  f.cfg.db=(...args)=>({...db(...args),sensitiveRead:()=>!f.requests.some(x=>['payroll_month_data','automation_jobs'].includes(x.table))});
  await ask(q,{},403);
  f.requests.length=0;
 }
});
test('Selected card scope is validated, changing UID invalidates previous session',async()=>{
 const c={...context,childId:null,screen:'instructors',focus:{instructorUid:'synthetic-instructor'}};
 const q='מה השכר בדצמבר?';
 const a=await ask(q,{c});
 assert.equal(a.financialBreakdown.at(-1).amountAgorot,18000);
 await ask(q,{c:{...c,focus:{instructorUid:'other'}},conversationId:a.conversationId},409);
 await ask(q,{c:{...c,focus:{instructorUid:'other',role:'secretary'}}},400);
 await ask(q,{c:{...c,screen:'parents'}},400);
});
test('Guidance · linked steps, farm thresholds, no writes, authorized navigation only',async()=>{
 const q='מה ההבדל בין ביטול שיעור, מחיקת שיעור, הזזה וסיום סדרה?';
 const a=await ask(q,{farm:1});
 assert.match(a.answer,/המופע הראשון/);assert.match(a.answer,/בלתי הפיך/);assert.match(a.answer,/הזז לזמן/);
 assert.match(a.tables[0].rows[0][0],/12 שעות/);
 const b=await ask('@schedule',{farm:1,conversationId:a.conversationId});
 assert.equal(b.destination.screen,'schedule');
 await ask('@claims',{farm:1,conversationId:a.conversationId},409);
});
test('Mixed cash and credit, inconsistent totals and excess offsets fail closed',async()=>{
 const q='כמה שולם בנובמבר 2026?';
 await f.db.query("update demo_0.statements set credits_agorot=7000, paid_agorot=13000 where id=md5('month11')::uuid");
 const mixed=await ask(q);
 assert.deepEqual(mixed.financialBreakdown.map(x=>x.amountAgorot),[20000,13000,7000,0]);
 await f.db.query("update demo_0.statements set credits_agorot=8000 where id=md5('month11')::uuid");
 assert.equal((await ask(q)).financialBreakdown.length,1);
 await f.db.query("insert into demo_0.charge_items select gen_random_uuid(),charge_id,parent_uid,child_id,item_code,item_type,-6000,source_table,source_id,quantity,item_date,office_note from demo_0.charge_items where source_id is not null");
 const a=await ask(offset);
 assert.ok(!a.verifiedFacts.some(row=>/קיזוז מלא|קיזוז חלקי/.test(row.label)));
 assert.match(a.missingInformation.join(' '),/מקור לא אומתה/);
});
