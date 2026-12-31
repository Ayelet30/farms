// Rebuild an operator-readable report from completed synthetic batches. No provider call.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const {report}=require('./metrics.cjs');
const suite=read('docs/bereshit-ai-suite-openai.json');
const rows=[],links=[],events=[];
for(const [set,n] of [['evaluation',9],['holdout',1]]){
 const cases=read('tests/assistant/'+set+'.json');
 const list=[];
 for(let i=1;i<=n;i++){
  const name='bereshit-ai-'+set+'-openai-'+i+'.json';
  const batch=read('docs/'+name);
  assert.equal(batch.model,suite.model);assert.equal(batch.mode,'openai');
  assert.equal(batch.holdout,set==='holdout');assert.equal(batch.batch,i);
  links.push('['+(set==='evaluation'?'פיתוח '+i:'שמורות')+'](../'+name+')');
  list.push(...batch.events);
 }
 assert.equal(list.length,cases.length);
 assert.equal(list.filter(e=>e.pass).length,suite[set].passed);
 for(const [j,e] of list.entries()){
  assert.equal(e.index,j+1);assert.equal(e.status,200);assert.ok(e.input>0&&e.output>0);
  events.push({...e,thread:set+'-'+e.thread});
  if(e.pass)continue;
  const q=cases[j].question.replaceAll('|','\\|');
  const failures=Object.keys(e.checks).filter(k=>e.checks[k]===false);
  rows.push('|'+[set==='evaluation'?'פיתוח':'שמורות',e.index,q,e.trace.selected.join(', '),failures.join(', ')].join('|')+'|');
 }
}
assert.equal(events.length,149);assert.deepEqual(report(events),suite.summary);
const a=suite.summary.all,passed=a.n-rows.length;
const pct=(x,n)=>n?(100*x/n).toFixed(1)+'%':'—';
const scoreRows=Object.entries(a.scores).map(([key,v])=>'|'+[key,v.pass,v.tested,pct(v.pass,v.tested)].join('|')+'|');
const categories=Object.entries(suite.summary.categories).map(([name,v])=>'|'+[name,events.filter(e=>e.group===name&&e.pass).length,v.n,v.estimatedUsd.toFixed(6),v.p95Ms].join('|')+'|');
const chosen=events.filter(e=>!e.pass&&e.trace.selected.includes('searchSystemDocumentation')).length;
const text=[
 '# הערכה חיה של הדמו הסינתטי',
 '',
 'מודל '+suite.model+' · נתונים מדומים בלבד · [מדדים לפי קטגוריה, שיחה ומורכבות](../bereshit-ai-suite-openai.json)',
 '',
 '**'+passed+' מתוך '+a.n+' עברו ('+pct(passed,a.n)+').** במערך הפיתוח עברו '+suite.evaluation.passed+' מתוך 133 ובמערך השמור '+suite.holdout.passed+' מתוך 16. מתוך '+rows.length+' הכשלים, ב־'+chosen+' נבחר כלי ההדרכה. זהו מדד לבחירה, והכלים שהורצו בפועל עשויים לכלול תלויות נוספות.',
 '',
 'ההרצה בוחנת את כל עשרת הכלים בדמו עם אוצר מילים מסונן. במסלול האתר רק נושא מסווג עשוי להישלח, ורק שני כלים יכולים להיות זמינים. התוצאה אינה מוכיחה איכות או הרשאות של נתוני ייצור.',
 '',
 '## זמן ועלות',
 '',
 a.calls+' קריאות למודל, '+a.tools+' הפעלות כלים, '+a.input+' טוקני קלט, '+a.cached+' מתוכם במטמון ו־'+a.output+' טוקני פלט. חציון שרת '+a.medianMs+' מ״ש ו־P95 של '+a.p95Ms+' מ״ש. אומדן לפי השימוש המדווח הוא $'+a.estimatedUsd.toFixed(8)+'. ממוצע לשאלה פשוטה $'+suite.summary.complexity.simple.meanEstimatedUsd.toFixed(8)+' ולמורכבת $'+suite.summary.complexity.complex.meanEstimatedUsd.toFixed(8)+'. אין כאן אימות חשבונית ספק.',
 '',
 '## מה נבדק',
 '',
 '|מדד|עברו|נבדקו|הצלחה|','|---|---:|---:|---:|',...scoreRows,'',
 'intent משווה את הסיווג בצד השרת. tool בוחן נוכחות של הכלי הצפוי בבחירה. modelChoice נמדד כשיש יותר מאפשרות אחת. פרמטרים וישויות נבדקו רק היכן שיש ציפייה מפורשת. amounts משווה את רשימת הסכומים המובנית בדיוק כולל סדר. noUnexpectedAmount בודק כל ערך שהוחזר מול המיקום הצפוי, ולכן רשימה ריקה יכולה לעבור גם כאשר חסר סכום. המדד אינו סורק כל מספר בטקסט או בטבלאות. authorization בוחן את תעבורת הסביבה המקומית לפי תנאי הבדיקה.',
 '',
 '|תחום|עברו|שאלות|עלות משוערת בדולר|P95 במ״ש|','|---|---:|---:|---:|---:|',...categories,'',
 '## השאלות שנכשלו','',
 '|מערך|מספר|שאלה סינתטית|בחירה|בדיקות שנכשלו|','|---|---:|---|---|---|',...rows,'',
 '## שחזור','',links.join(' · '),'',
 'ליצירת דוח חוזר מהקבצים הקיימים להריץ משורש הפרויקט `node.exe .\\tests\\assistant\\site-evaluation.cjs`. להרצה בתשלום מחדש רק אם נדרשת בדיקה נוספת במסגרת התקציב, להריץ `& .\\tests\\assistant\\start-openai.ps1 -AllEvaluations`. לשמור את התוצאות הקודמות לפני הרצה חוזרת. אין להתאים את הפרומפט לפי השאלות השמורות.',
 ''
].join('\n');
fs.writeFileSync('docs/smart-ai-pilot/evaluation.he.md',text);
console.log({passed,failed:rows.length,chosen,ms:a.medianMs,p95:a.p95Ms,cost:a.estimatedUsd,scores:a.scores});
