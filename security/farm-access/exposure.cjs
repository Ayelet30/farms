// Reviewed dashboard settings. Deliberately separate from pg_settings and from install.sql.
// Update only after checking the active project. Never reuse this list to GRANT privileges.
const assert=require('node:assert/strict');
const exposed=['bereshit_farm','good_point_farm','graphql_public','moacha_atarim_app','public','raanana_farm','toranto_farm'];
const privateSchemas=['bereshit_billing_private','bereshit_schedule_private','billing_reopen_audit','new_farm'];
const search=['public','extensions'];
const setup=['apply_tenant_rls','clone_schema_from_template','create_farm_from_template','create_farm_schema',
 'grant_farm_permissions','seed_new_farm_system_options','setup_new_farm_schema'];
function status(s){
 if(exposed.includes(s))return 'כן';
 if(privateSchemas.includes(s))return 'לא';
 return '?';
}
function summarize(rows,targets){
 assert.equal(new Set([...exposed,...privateSchemas]).size,11);
 assert(!exposed.includes('farm_guard_v1'));
 const found=new Set(rows.map(r=>r.schema_name));
 const unknown=[...found].filter(s=>status(s)==='?');
 assert.deepEqual(unknown,[],'New schema requires explicit review');
 const conflicts=new Set();
 for(const x of rows){
  const list=x.db_schemas?.trim();
  if(list&&list!=='null'&&list.split(',').map(v=>v.trim()).sort().join()!==[...exposed].sort().join())conflicts.add(list);
 }
 const target=new Set(targets.map(x=>x.schema_name+'.'+x.object_name));
 assert.equal(target.size,151);
 assert(targets.every(x=>status(x.schema_name)==='כן'));
 const out=['','## התאמה להגדרות Data API שנבדקו ב־29.12.2026','',
 'תצוגת המערכת דיווחה על 389 מתוך 581 טבלאות ו־219 מתוך 998 פונקציות. הייצוא מוגבל לסכמות הרשומות בחוות ול־public ומכיל גם חתימות וטריגרים. הספירות להלן הן ספירות קטלוג. היכולת להחזיר שורות תלויה גם בהרשאות, במדיניות ובקוד הפונקציה.',
 '','|סכמה|חשופה בהגדרות|טבלאות|תצוגות|חתימות|בטיפול|טבלאות מחוץ לתיקון עם SELECT אנונימי ו־RLS כבוי|פונקציות בעלים עם EXECUTE אנונימי|','|---|---|---:|---:|---:|---:|---:|---:|'];
 for(const s of [...exposed,...privateSchemas]){
  const rr=rows.filter(x=>x.schema_name===s),num=pred=>rr.filter(pred).length;
  const vals=rr.length?['r','v','routine'].map(k=>num(x=>x.kind===k)).concat([
   num(x=>target.has(s+'.'+x.object_name)),
   num(x=>x.kind==='r'&&!target.has(s+'.'+x.object_name)&&!x.data.rls&&x.data.roles.anon.usage&&x.data.roles.anon.grants.includes('SELECT')),
   num(x=>x.kind==='routine'&&x.data.definer&&x.data.roles.anon.usage&&x.data.roles.anon.execute)
  ]):Array(6).fill('לא בייצוא');
  out.push('|'+[s,status(s),...vals].join('|')+'|');
 }
 out.push('','מיקום שמות נוסף לפי הגדרות ה־API הוא '+search.join(', ')+'. הגדרה זו אינה מוסיפה סכמה לרשימת החשיפה. כפתור החשיפה האוטומטית פעיל.',
 conflicts.size?'נמצאה סתירה בין הגדרת בסיס הנתונים לבין הדיווח מלוח הבקרה. נדרש אימות חוזר.':'לא נמצאה סתירה מפורשת עם הגדרת בסיס הנתונים. ערך ריק בקטלוג אינו קובע חשיפה.',
 '','## מסלול הקמת חווה','',
 '|חתימת פונקציה ב־public|בהרשאות בעלים|anon|authenticated|service_role|נתיב מקובע|SQL דינמי|','|---|---|---|---|---|---|---|');
 const rpc=rows.filter(x=>x.kind==='routine'&&x.schema_name==='public'&&setup.includes(x.object_name.split('(')[0]));
 assert.deepEqual(rpc.map(x=>x.object_name.split('(')[0]).sort(),[...setup].sort());
 for(const x of rpc){
  const d=x.data;
  out.push('|'+[x.object_name,+d.definer,...['anon','authenticated','service_role'].map(k=>+(d.roles[k].usage&&d.roles[k].execute)),d.search_path.join(', ')||'לא קבוע',+d.dynamic].join('|')+'|');
 }
 return out;
}
module.exports={exposed,privateSchemas,search,status,summarize};
