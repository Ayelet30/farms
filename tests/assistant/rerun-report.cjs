const fs=require('node:fs'),assert=require('node:assert/strict');
const root='docs/smart-ai-pilot/rerun/';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function writeReport(mode){
 const suite=read(root+'suite-'+mode+'.json');
 assert.equal(suite.mode,mode);
 const live=mode==='openai',rows=[],all=[];
 for(const [set,n] of [['evaluation',9],['holdout',1],['generalization',2]]){
  const cases=read('tests/assistant/'+set+'.json');
  const events=[];
  for(let i=1;i<=(live?n:1);i++){
   const batch=read(root+set+'-'+mode+(live?'-'+i:'')+'.json');
   assert.equal(batch.mode,mode);assert.equal(batch.model,suite.model);
   events.push(...batch.events);
  }
  assert.equal(events.length,cases.length);
  for(const [i,e] of events.entries()){
   assert.equal(e.index,i+1);
   if(e.trace.local)assert.equal(e.calls,0);
   if(live&&!e.trace.local)assert.ok(e.input&&e.output);
   if(!e.pass)rows.push('|'+[set,e.index,cases[i].question.replaceAll('|','\\|'),e.trace.selected?.join(', '),
    Object.keys(e.checks).filter(k=>e.checks[k]===false).join(', ')].join('|')+'|');
  }
  all.push(...events.map(e=>({...e,thread:set+'-'+e.thread})));
 }
 assert.deepEqual(require('./metrics.cjs').report(all),suite.summary);
 const summarize=(name,stats,count)=>{
  const {n,scores,medianMs,p95Ms}=stats.all;
  const result=s=>s.tested?s.pass+'/'+s.tested:'—';
  return '|'+[name,count+'/'+n,(100*count/n).toFixed(1)+'%',result(scores.intent),result(scores.tool),
   result(scores.modelChoice),result(scores.amounts),result(scores.authorization),medianMs,p95Ms].join('|')+'|';
 };
 const a=suite.summary.all;
 const lines=['# '+(live?'בדיקה חוזרת עם OpenAI ונתונים סינתטיים':'בדיקה חוזרת עם ספק מדומה'),'',
  '|מערך|עברו|שיעור|סיווג מקומי|כלי|בחירת מודל בין חלופות|סכומים|הרשאות|חציון מ״ש|P95 מ״ש|',
  '|---|---|---|---|---|---|---|---|---|---|',
  summarize('פיתוח',suite.evaluation.summary,suite.evaluation.passed),
  summarize('שמורות קודמות',suite.holdout.summary,suite.holdout.passed),
  summarize('מקוריות יחד',suite.original,suite.evaluation.passed+suite.holdout.passed),
  summarize('הכללה חדשה',suite.generalization.summary,suite.generalization.passed),'',
  live?'מודל '+suite.model+' · '+a.calls+' קריאות · '+all.filter(e=>e.trace.local).length+' שאלות נשארו בשרת לפי מסנן הפרטיות · עלות משוערת $'+a.estimatedUsd.toFixed(8):
   'אין קריאות בתשלום. הספק המדומה מחזיר את תכנית השרת, ולכן אין כאן מדד עצמאי לבחירת המודל.',
  '','הצלחה מצריכה מעבר של כל הבדיקות הרלוונטיות לשאלה. ציון כלי כולל בחירה מקומית. בחירת מודל נמדדת רק בבקשות שנשלחו עם חלופות. בדיקת הסכומים מוגבלת לשדות המובנים. המערך החדש מדווח בנפרד.','','## כשלים','',
  '|מערך|מספר|שאלה סינתטית|בחירה|מדדים שנכשלו|','|---|---|---|---|---|',...rows,'',
  '[תוצאות לפי שיחה, קטגוריה ומורכבות](suite-'+mode+'.json)',''];
 fs.writeFileSync(root+'report-'+mode+'.he.md',lines.join('\n'));
}
module.exports={writeReport};
if(require.main===module)for(const mode of ['mock','openai'])if(fs.existsSync(root+'suite-'+mode+'.json'))writeReport(mode);
