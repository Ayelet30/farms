const {test,before,after,beforeEach}=require('node:test');
const assert=require('node:assert/strict');
const {database}=require('./database.cjs');
const {requireFn,ids,childId}=require('./fixtures.cjs');
const {dispatch}=requireFn('./lib/assistant/orchestrator');
const {mockProvider}=requireFn('./lib/assistant/provider');
const {PilotState}=requireFn('./lib/assistant/sessions');
const context={screen:'children',childId,parentUid:null,from:'2026-12-01',to:'2026-12-31'};
const home={...context,screen:'home',childId:null};
let f;
before(async()=>{f=await database(async()=>({uid:'office'}));});
after(async()=>{await f?.close()});
beforeEach(()=>{f.cfg.state=new PilotState();f.cfg.provider=mockProvider;f.requests.length=0});
const send=(question,conversationId=null,i=0,c=context,progress=()=>{})=>
 dispatch(f.cfg,'Bearer office',{question,context:c,conversationId,tenantToken:f.issue(i)},new AbortController().signal,progress);
async function ask(...args){
 const r=await send(...args);assert.equal(r.status,200);
 assert.doesNotMatch(JSON.stringify(r.body),/PRIVATE|instructions|demo_|office|parent-shared|cccccccc|ignore/);
 return r.body;
}
const compare='למה משפחת כהן חויבה יותר בדצמבר 2026?';
test('Integration · search, two periods, totals, credited source and follow-up',async()=>{
 const progress=[];
 const a=await ask(compare,null,0,home,s=>progress.push(s));
 assert.equal(f.events.at(-1).tools,3);
 assert.ok(progress.length>=5);
 assert.deepEqual(a.financialBreakdown.map(x=>x.amountAgorot),[35000,0,0,35000]);
 assert.match(a.answer,/150.00/);
 assert.match(JSON.stringify(a),/קיזוז חלקי/);
 assert.match(JSON.stringify(a),/חיוב נכשל/);
 assert.deepEqual(a.tables[1].rows.map(r=>r[1]),['₪0.00','₪350.00','₪50.00','₪-50.00','₪0.00','₪350.00']);
 assert.deepEqual(a.tables[2].rows.map(r=>r[1]).sort(),['₪150.00','₪200.00']);
 const b=await ask('@'+a.actions.find(x=>x.label.startsWith('שיעור · 2026-12-15')).ref,a.conversationId,0,home);
 assert.equal(b.tables[0].rows.length,1);
 assert.equal(b.tables[0].rows[0][3],'ביטול · הורה');
});
test('Integration · date window, cancellation flags, absence, attendance, move, makeup, cover, future',async()=>{
 const a=await ask('כמה שיעורים היו לו בדצמבר 2026?');
 const rows=a.tables[0].rows;
 assert.equal(rows.length,7);
 assert.equal((await ask('שיעור 2026-12-27')).tables.length,0);
 assert.deepEqual(rows.map(x=>x[3]),['ביטול · לא ידוע','ביטול · חווה','התקיים','ביטול · הורה','לא התקיים','התקיים','התקיים']);
 assert.deepEqual(rows.slice(0,2).map(x=>x[4]),['לא ידוע','לא']);
 assert.equal(rows[2][2],'מילוי מקום');assert.equal(rows[5][1],'השלמה');
 assert.match(rows[6][1],/הוזז/);
 const b=await ask('תראי לי את הביטולים שלו',a.conversationId);
 assert.equal(b.tables[0].rows.length,3);
 const c=await ask('כמה שיעורים היו לו בינואר 2027?');
 assert.equal(c.tables[0].rows[0][3],'עתידי');
 const d=await ask('תראי לי את הביטולים שלו',null,1);
 assert.equal(d.tables[0].rows[1][4],'כן');
});
test('Integration · duplicate parents and children, misspelling, sibling, single child',async()=>{
 for(const q of ['חפשי ילד יובל לוי','חפשי הורה מרים לוי','חפשי יוב','חפשי יובאל לוי']){
   const a=await ask(q);
   assert.ok(a.actions.filter(x=>x.choice).length>=2,q);
 }
 assert.ok(!f.requests.some(x=>x.table==='charges'));
 const a=await ask('חפשי ילד יובל כהן');
 const b=await ask('ומה עם אח שלו?',a.conversationId);
 assert.match(b.actions[0].label,/אורי/);
 const c=await ask('פירוט החיוב',null,0,{...home,screen:'parents',parentUid:'parent-0'});
 assert.deepEqual(c.financialBreakdown.map(x=>x.amountAgorot),[6000,6000,0,0]);
 assert.equal(c.tables[0].rows[0][1],'₪60.00');
});
test('Integration · credited, paid, missing and unreconciled source rows',async()=>{
 const a=await ask('למה רשום ששולם אם לא ירד כסף באוקטובר 2026?');
 assert.deepEqual(a.financialBreakdown.map(x=>x.amountAgorot),[10000,0,10000,0]);
 assert.match(a.answer,/נסגרה בזיכוי/);
 assert.deepEqual((await ask('כמה הוא צריך לשלם בנובמבר 2026?')).financialBreakdown.map(x=>x.amountAgorot),[20000,20000,0,0]);
 const b=await ask('פירוט החיוב בספטמבר 2026');
 assert.match(b.warnings.join(' '),/40.00/);
 const c=await ask('פירוט החיוב באוגוסט 2026');
 assert.equal(c.financialBreakdown.length,1);assert.match(c.missingInformation.join(' '),/חסרים/);
});
test('Integration · historical amounts stay fixed after policy change, full offset',async()=>{
 await f.db.query('update demo_0.farm_settings set farm_cancel_is_billable=true');
 const a=await ask(compare);
 assert.equal(a.financialBreakdown[0].amountAgorot,35000);
 assert.ok(!f.requests.some(r=>r.table==='farm_settings'));
 await f.db.query("update demo_0.charge_items set amount_agorot=-10000 where item_code='prior_month_lesson_credit'");
 try{
   const b=await ask(compare);
   assert.match(JSON.stringify(b),/קיזוז מלא/);assert.match(b.warnings.join(' '),/50.00/);
 }finally{await f.db.query("update demo_0.charge_items set amount_agorot=-5000 where item_code='prior_month_lesson_credit'")}
});
test('Security · explicit selection and scoped links, other farm, same IDs, no tenant data in provider or logs',async()=>{
 const inputs=[];
 f.cfg.provider={plan(...args){inputs.push(args[0]);return mockProvider.plan(...args)}};
 const a=await ask(compare);
 assert.equal((await send('@'+a.actions[0].ref,a.conversationId,1)).status,409);
 assert.equal((await send('@'+ids[0],a.conversationId)).status,409);
 assert.equal((await send('פירוט החיוב',null,0,{...home,screen:'parents',parentUid:'parent-1'})).status,403);
 const other=await ask(compare,null,1);
 assert.equal(other.financialBreakdown.length,0);
 assert.equal((await ask('פירוט החיוב',null,1)).financialBreakdown[0].amountAgorot,45000);
 assert.doesNotMatch(JSON.stringify([inputs,f.events]),/יובל|כהן|PRIVATE|cccccccc|demo_|office|parent-shared|35000/);
 const access=f.cfg.db({reads:0},new AbortController().signal);
 const r=await access.userDb('demo_1',f.issue(0)).from('children').select('child_uuid');
 assert.equal(r.error,null);assert.deepEqual(r.data,[]);
});
test('Security · revocation after summary blocks details and revocation before click blocks navigation',async()=>{
 const a=await ask('תראי לי את הביטולים שלו');
 const update=v=>f.db.query("update public.tenant_users set is_active=$1 where tenant_id=$2",[v,ids[0]]);
 let change;
 try{
   const r=await send(compare,null,0,context,stage=>{if(stage.includes('היתרות'))change=update(false)});
   await change;
   assert.equal(r.status,403);
   assert.equal(r.body.financialBreakdown,undefined);
   assert.ok(!f.requests.some(x=>x.table==='charge_items'));
   assert.equal((await send('@'+a.actions[0].ref,a.conversationId)).status,403);
 }finally{await update(true)}
});
test('Security · no action, no invented balance, ambiguity stops before charges',async()=>{
 for(const q of ['חייבי את ההורה','בצעי זיכוי','כמה הוא צריך לשלם?','למה משפחת לוי חויבה יותר?']){
   const r=await ask(q,null,0,home);assert.equal(r.financialBreakdown.length,0);
 }
 assert.ok(!f.requests.some(x=>x.table==='charges'));
 assert.ok(f.requests.every(x=>x.method==='GET'||x.table==='get_enabled_features_for_schema'));
});
test('Integration · specific cancellation, makeup and payment comparison',async()=>{
 const a=await ask('היא ביטלה, למה היא מחויבת?');
 assert.match(a.answer,/100.00/);
 const b=await ask('האם שיעור ההשלמה נכלל בחיוב?',a.conversationId);
 assert.match(b.answer,/50.00/);
 const c=await ask('למה הוא שילם יותר?',b.conversationId);
 assert.match(c.answer,/ירידה של ₪200.00/);
 assert.match(c.answer,/גבוה ב־₪150.00/);
});
test('Security · model output cannot set arguments or request unrelated domain',async()=>{
 for(const call of [{name:'getParentBillingSummary',arguments:'{"schema":"demo_1"}'},
   {name:'getChildLessonHistory',arguments:'{}'}]){
   f.cfg.provider={mode:'openai',plan:async()=>[call]};
   assert.equal((await send(compare)).status,502);
 }
 assert.ok(!f.requests.some(x=>x.table==='charges'));
});
test('Integration · selected charge link and ambiguous identity resume the same intent',async()=>{
 const a=await ask('כמה הוא צריך לשלם?',null,0,home);
 assert.match(a.answer,/באיזה ילד/);
 const b=await ask('יובל לוי',a.conversationId,0,home);
 assert.equal(b.actions.length,2);
 const choice=b.actions.find(x=>!x.label.includes('נועם'));
 const c=await ask('@'+choice.ref,b.conversationId,0,home);
 assert.equal(c.financialBreakdown[0].amountAgorot,6000);
 const d=await ask('@'+c.actions.find(x=>x.label.startsWith('פירוט חיוב')).ref,c.conversationId,0,home);
 assert.equal(d.tables[0].rows[0][1],'₪60.00');
});
