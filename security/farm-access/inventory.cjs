// Run from the project root. Reports contain identifiers and derived flags only.
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const {catalog,access,extra=[]}=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
const key=x=>x.schema_name+'.'+x.object_name, bool=x=>x===true||x==='true',name=x=>x.object_name.split('(')[0];
const targets=access.filter(x=>x.kind==='v'||(x.kind==='r'&&!JSON.parse(x.access).rls&&JSON.parse(x.access).anon_select));
assert.deepEqual(['r','v'].map(k=>targets.filter(x=>x.kind===k).length),[39,40]);
const meta=extra.map(x=>({...x,data:JSON.parse(x.info)}));
const {status,summarize}=require('./exposure.cjs');
const names=[...new Set(targets.map(name))].sort();
const more=["charge_items","charge_details_with_office_note","charges_with_office_notes","lessons_occurrences_with_resources","lessons_schedule_view_core","lessons_with_children","monthly_lessons_report","parent_charges_view","v_child_approval_balances","v_secretarial_requests","v_secretary_payments","v_secretary_payoaents","lesson_billing_items_with_note"];
const scan=new Set([...names,...more,'booking_instructors_v1','get_farms_with_riding_type','publicCreateParentSignupRequest'.toLowerCase(),'publicCreateIndependentSignupRequest'.toLowerCase(),...access.filter(x=>x.kind==='routine').map(name),'tenant_users','lesson_attendance','payments','lessons','charges','lesson_billing_items']);
const refs=new Map([...scan].map(n=>[n,[]]));
function walk(dir){
 if(!fs.existsSync(dir))return;
 for(const x of fs.readdirSync(dir,{withFileTypes:true})){
  const f=dir+'/'+x.name;
  if(x.isDirectory()){if(!/^(node_modules|dist|build|lib|local|\.git|\.angular)$/.test(x.name))walk(f);continue}
  if(!/\.(?:ts|js|cjs|sql|py)$/.test(f)||/\.spec\.|\.test\.|\/test[s]?\//.test(f))continue;
  if(f.endsWith('.sql')&&/bereshit-december|\/local\//.test(f))continue;
  const lines=fs.readFileSync(f,'utf8').split(/\r?\n/);
  const hits={};
  lines.forEach((line,i)=>{
   if(/^\s*(?:\/\/|--|\*)/.test(line))return;
   for(const m of line.matchAll(/[a-zA-Z_][a-zA-Z_0-9]*/g)){
    const n=m[0].toLowerCase();
    if(!scan.has(n)||(!f.endsWith('.sql')&&!/['"`]/.test(line)&&!/\b(from|join|update|into|table)\b/i.test(line)))continue;
    (hits[n]??=new Set()).add(i+1);
   }
  });
  for(const [n,h] of Object.entries(hits))refs.get(n).push(f+'#L'+[...h].join(','));
 }
}
for(const d of ['src','functions/src','sql','supabase','automation','agent'])walk(d);
const rules={
 children:'פרטי ילד ורקע רפואי / הורה בעלים או מדריך משויך',
 instructors:'פרופיל מדריך / עצמי, ספרייה מצומצמת להזמנה',
 farm_working_hours:'שעות פתיחה / חבר פעיל',
 instructor_weekly_availability:'זמינות / חבר פעיל, עריכת עצמי מותנית',
 payment_plans:'מסלולים / חבר פעיל',
 riding_types:'סוגי רכיבה / חבר פעיל, נדרש אימות RPC הזמנה',
 lesson_notes_simple:'דיווח / מדריך במופע המדויק',
 secretarial_requests:'בקשות / יוצר בתפקיד המקורי',
 parent_credits:'זיכויים / הורה בעלים',
 lesson_claims:'תביעות / צוות תביעות',
 instructor_break_occurrences:'הפסקות / חבר פעיל',
 v_parent_charges:'חיובים / הורה בעלים',
 lesson_billing_items_with_office_note:'פריטי חיוב והערות משרד / משרד',
 lessons_occurrences:'מופעים / הורה בעלים או מדריך בפועל',
 lessons_occurrences_with_attendance:'נוכחות / הורה בעלים או מדריך בפועל',
 lessons_schedule_view:'לו״ז / משרד או מדריך בפועל, הערות למשרד'
};
const out=['# מיפוי מקומי לפי סכמה ואובייקט','','סדר שלשות ההרשאות הוא anon, authenticated, service_role. המספרים מציינים USAGE ו־SELECT לפני סינון שורות. העמודה האחרונה היא יעד מותנה בהתקנה ובבדיקות. סימן שאלה מציין שחסרה ראיה.','','|סכמה|אובייקט|סוג|שימוש|קריאה|RLS / מספר מדיניות קריאה|עקיפת בעלים|סכמה חשופה לפי Data API|יעד בנוסף למשרד מורשה ושירות קיים|','|---|---|---|---|---|---|---|---|---|'];
for(const x of targets){
 const e=JSON.parse(x.access),n=name(x),s=x.schema_name;
 const bits=f=>['anon','authenticated','service'].map(r=>+bool(f(r))).join('/');
 const data=rules[n]??'דיווח לקופה / צוות תביעות';
 out.push('|'+[s,n,x.kind,bits(r=>x[r+'_usage']),bits(r=>e[r+'_select']),[+e.rls,e.policies?.length||0].join('/'),+e.owner_bypass_rls,status(s),data].join('|')+'|');
}
out.push('','## פונקציות בקטלוג','','הרשאות EXECUTE לפי אותו סדר. הגדרת search_path נבחנת בנפרד עבור כל חתימה.','','|חתימה|בעלים מואצל|הרצה|נתיב מקובע|','|---|---|---|---|');
for(const x of access.filter(x=>x.kind==='routine')){
 const e=JSON.parse(x.access),d=catalog.find(y=>y.schema_name===x.schema_name&&name(y)===name(x))?.definition;
 out.push('|'+[key(x),+e.definer,[e.anon_execute,e.authenticated_execute,e.service_execute].map(Number).join('/'),d?+/\bSET\s+search_path/i.test(d):'?'].join('|')+'|');
}
out.push('','## תלויות ישירות ומועמדות לבדיקה','','סריקה סטטית של שמות ומחרוזות, כולל SQL מקומי. אזכור עשוי להיות גם מפתח ממשק או קוד היסטורי. שאילתות דינמיות דורשות בדיקה נוספת. תלויות SQL מהקטלוג רשומות לפי סכמה. אין כאן גופי פונקציות או נתוני משתמשים.');
out.push('','## מקורות התצוגות לפי הקטלוג','');
for(const v of targets.filter(x=>x.kind==='v')){
 const d=catalog.find(y=>key(v)===key(y))?.definition;
 const sources=[...new Set((d?.match(/\b[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*/gi)||[]).filter(z=>z.startsWith(v.schema_name+'.')||z.startsWith('public.')))];
 out.push('- '+key(v)+' — '+(sources.join(', ')||'חסרה הגדרה מלאה'));
}
out.push('','## אזכורים בקוד','');
for(const [n,h] of refs){
 out.push('','### '+n,'',...h.map(f=>'- `'+f+'`'));
 for(const x of catalog)if(x.definition&&name(x)!==n&&new RegExp('\\b'+n+'\\b','i').test(x.definition))out.push('- SQL • '+key(x));
 for(const x of meta){
  const info=x.data;
  if(info.ref_names?.includes(n)||info.dependencies?.some(d=>d.endsWith('.'+n)))out.push('- DB • '+key(x));
 }
}
assert(meta.length,'Missing full security catalog');
{
 const targets2=meta.filter(x=>x.kind!=='routine'&&(names.includes(name(x))||more.includes(name(x))||['tenant_users','lessons','payments','lesson_attendance','charges','lesson_billing_items'].includes(name(x))));
 assert.equal(targets2.length,151);
 out.push(...summarize(meta,targets2));
 out.push('','## הרשאות לפני ואחרי עבור רשימת ההתקנה המלאה','',
 'העמודות מציינות מענקי טבלה אפקטיביים בקטלוג והיעד המתוכנן. האותיות S I U D T R G מסמנות SELECT INSERT UPDATE DELETE TRUNCATE REFERENCES TRIGGER. סימן – מציין שאין הרשאה. הגבלות השורות והעמודות מפורטות במטריצה. שירות שומר על מצבו. תא הרשאות אינו מוכיח גישת HTTP.','','|יחס|סכמה חשופה|anon לפני ← אחרי|authenticated לפני ← אחרי|service_role|בעלים|RLS לפני ← אחרי|מדיניות קיימת|טריגרים|','|---|---|---|---|---|---|---|---|---|');
 const bit=g=>g.map(p=>({TRIGGER:'G'})[p]||p[0]).join('')||'–';
 for(const x of targets2){
  const d=x.data;
  assert.equal(d.owner,'postgres');assert.equal(d.column_acl,null);
  const roles=d.roles, a=roles.authenticated.grants;
  out.push('|'+[key(x),status(x.schema_name),bit(roles.anon.grants)+' ← –',bit(a)+' ← '+bit(a.filter(k=>x.kind==='v'?k==='SELECT':['SELECT','INSERT','UPDATE','DELETE'].includes(k))),bit(roles.service_role.grants),d.owner,x.kind==='v'?'מחסום וסינון':Number(d.rls)+' ← 1',(d.policies||[]).map(p=>p.cmd+' '+p.permissive).join(', ')||'–',d.triggers?.join(', ')||'–'].join('|')+'|');
 }
 out.push('','## תלויות תצוגות לפי pg_depend','');
 for(const x of targets2.filter(x=>x.kind==='v'))out.push('- '+key(x)+' — '+x.data.dependencies.join(', '));
 out.push('','## פונקציות בעלים עם הרשאת הרצה אנונימית ואזכור אפשרי של אובייקט בטיפול','',
 'הבדיקה מבוססת על התאמת שמות בגוף הפונקציה. אין להסיק ממנה שהפונקציה מאפשרת פעולה אנונימית. ייתכנו פונקציות טריגר, בדיקות פנימיות או תלות עקיפה. הרשאות אלה לא שונו באופן גורף.','','|חתימה|נתיב חיפוש|SQL דינמי|אזכור תפקיד|','|---|---|---|---|');
 for(const x of meta.filter(x=>x.kind==='routine'&&x.data.definer&&x.data.roles.anon.execute&&x.data.ref_names?.some(n=>scan.has(n)))){
  out.push('|'+[key(x),x.data.search_path.join(', ')||'לא קבוע',+x.data.dynamic,+x.data.role_reference].join('|')+'|');
 }
}
fs.writeFileSync(__dirname+'/inventory.he.md',out.join('\n')+'\n');
console.log(targets.length,extra.length,refs.size);
