// Compile a derived review only. Never evaluate user-supplied SQL or publish definitions.
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const {farms}=require('./fixture.cjs');
const {exposed}=require('./exposure.cjs');
const files=['services/booking-data.service','appointment-scheduler/appointment-scheduler.component',
 'pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component','services/matching-booking.service',
 'pages/schedule/secretary-schedule/secretary-schedule','pages/schedule/parent-schedule/parent-schedule',
 'pages/schedule/instructor-schedule/instructor-schedule','services/series-requests.service'];
const scopes=['public',...farms];
const esc=x=>String(x).replaceAll('|','／').replace(/[\r\n]+/g,' ');
function calls(file){
 const src=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const out=[];
 function parse(obj,at,branch){
  if(!obj)return [];
  if(ts.isIdentifier(obj)){
   for(let block=at;block;block=block.parent){
    if(!ts.isBlock(block))continue;
    const decl=block.statements.filter(st=>st.pos<at.pos&&ts.isVariableStatement(st))
     .flatMap(st=>[...st.declarationList.declarations]).find(d=>d.name.getText(src)===obj.text);
    if(decl){obj=decl.initializer;break}
   }
  }
  if(!obj||!ts.isObjectLiteralExpression(obj))return null;
  const fields=[];
  for(const p of obj.properties){
   if(ts.isSpreadAssignment(p)&&ts.isParenthesizedExpression(p.expression)&&ts.isConditionalExpression(p.expression.expression)){
    const cond=p.expression.expression;
    const items=parse(branch?cond.whenTrue:cond.whenFalse,at,branch);
    if(!items)return null;
    fields.push(...items);
   }else if(p.name&&!ts.isComputedPropertyName(p.name))fields.push(p.name.text);
   else return null;
  }
  return fields.sort();
 }
 function visit(node){
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='rpc'){
   const [n,params]=node.arguments;
   const first=parse(params,node,false), second=parse(params,node,true);
   const variants=ts.isConditionalExpression(n)||JSON.stringify(first)!==JSON.stringify(second)?[false,true]:[false];
   for(const branch of variants){
    const id=ts.isConditionalExpression(n)?(branch?n.whenTrue:n.whenFalse):n;
    out.push({file,line:src.getLineAndCharacterOfPosition(node.getStart(src)).line+1,
     name:id&&ts.isStringLiteralLike(id)?id.text:null,args:branch?second:first,public:file.includes('booking-data.service')});
   }
  }
  ts.forEachChild(node,visit);
 }
 visit(src);return out;
}
function build({catalog,extra}){
 const records=extra.map(r=>({...r,d:JSON.parse(r.info),name:r.object_name.split('(')[0]}));
 const functions=records.filter(r=>r.kind==='routine');
 const def=functions.filter(r=>r.d.definer);
 const definitions=new Set(catalog.filter(r=>r.kind==='routine'&&r.definition&&JSON.parse(r.execution).security_definer)
  .map(x=>x.schema_name+'.'+x.object_name));
 const hasBody=x=>definitions.has(x.schema_name+'.'+x.object_name);
 const can=(x,role)=>x.d.roles[role].usage&&x.d.roles[role].execute;
 const trigs=new Set(records.flatMap(x=>x.d.triggers??[]).map(s=>s.includes('.')?s:'public.'+s));
 const key=x=>x.schema_name+'.'+x.object_name;
 const sum=(a,p)=>a.filter(p).length;
 const rows=['# פונקציות בעלים, הרשמה ושיבוץ','',
 'הנתונים מבוססים על שני ייצואי SQL, ללא הפעלת פונקציות בייצור. ספירת EXECUTE מותנית גם ב־USAGE. טריגר מזוהה לפי הפניה בקטלוג. הרשאה כזו אינה מוכיחה אפשרות להפעיל את הפונקציה דרך HTTP או להשלים פעולה.',
 '','|סכמה|חתימות בעלים|anon|authenticated|service_role|ללא search_path מקובע|גוף זמין|מוזכר כטריגר|','|---|---:|---:|---:|---:|---:|---:|---:|'];
 for(const s of [...scopes,'סך הכול']){
  const a=def.filter(x=>s==='סך הכול'||x.schema_name===s);
  rows.push('|'+[s,a.length,...['anon','authenticated','service_role'].map(r=>sum(a,x=>can(x,r))),sum(a,x=>!x.d.search_path.length),sum(a,hasBody),sum(a,x=>trigs.has(key(x)))].join('|')+'|');
 }
 rows.push('','## התאמת קריאות הלקוח לסכמות','',
 'לצד שם הקריאה מצוין מספר הפרמטרים שנשלח. הקריאות המותנות מפוצלות לפי חלופות הקוד. בכל תא נבדקו שמות הפרמטרים מהקוד מול החתימות בקטלוג. סימן שוויון מציין התאמה מלאה בשמות, תת מציין התאמה חלקית שדורשת בדיקת פרמטרי ברירת מחדל, ? מציין אובייקט ארגומנטים שלא פוענח. בעלים או קורא מציינים את מצב ההרצה. המספר בסוגריים מציין כמה חלופות נשארו. קריאות ההזמנה הציבורית נבדקו עבור anon, יתר הקריאות עבור authenticated. הכיסוי אינו מוכיח התאמה לטיפוסים, עסקאות, תלות פנימית או הפעלת מודול בחווה.',
 '','|קריאה|קובץ ושורה|'+scopes.join('|')+'|','|---|---|'+'---|'.repeat(scopes.length));
 const used=files.flatMap(f=>calls('src/app/'+f+'.ts'));
 for(const call of used){
  const cells=scopes.map(s=>{
   if(call.name==='move_lesson_occurrence_reviewed'&&s!=='bereshit_farm')return '·';
   if(call.public!==(s==='public'))return '·';
   if(!call.name)return 'דינמי';
   const candidates=functions.filter(x=>x.schema_name===s&&x.name===call.name);
   if(!candidates.length)return 'חסר';
   const args=x=>x.object_name.slice(x.name.length+1,-1).split(',').filter(Boolean).map(arg=>arg.trim().replace(/^(?:IN |INOUT |VARIADIC )/i,'').split(/\s/)[0]);
   const subset=candidates.filter(x=>!call.args||call.args.every(n=>args(x).includes(n)));
   if(!subset.length)return 'אין התאמה';
   const mode=call.args===null?'?':subset.some(x=>args(x).length===call.args.length)?'=':'תת';
   const types=[...new Set(subset.map(x=>can(x,call.public?'anon':'authenticated')?x.d.definer?'בעלים':'קורא':'אין הרצה'))];
   return mode+' '+types.join('/')+(subset.length>1?' ('+subset.length+')':'');
  });
  rows.push('|'+[(call.name??'דינמי')+' ('+(call.args?.length??'?')+')',call.file+'#L'+call.line,...cells].join('|')+'|');
 }
 rows.push('','## תלויות הדורשות בדיקת שקילות לאחר שינוי RLS','',
 'נכללו רק פונקציות קורא מהמסלולים שנסרקו שבהן הקטלוג מזהה אזכורים אפשריים של מקורות שסוננו. התאמת טקסט לבדה אינה קובעת אם הפונקציה קוראת, כותבת או נעזרת בפונקציית בעלים נוספת. התלויות בתוצאה ובזמינות דורשות בדיקה בעותק תואם.',
 '','|סכמה|פונקציה|אזכורי מקורות רלוונטיים|','|---|---|---|');
 const relevant=['instructors','lessons_occurrences','lessons','children','secretarial_requests','lesson_attendance','lesson_notes_simple','instructor_weekly_availability','lessons_schedule_view','lessons_with_children'];
 const pending=new Set();
 for(const x of functions.filter(x=>!x.d.definer&&used.some(c=>c.name===x.name))){
  const deps=x.d.ref_names.filter(t=>relevant.includes(t));
  if(deps.length)pending.add('|'+[x.schema_name,x.name,deps.join(', ')].join('|')+'|');
 }
 rows.push(...pending);
 rows.push('','## בקרה לפי חתימה','',
 'המספרים בעמודת הפעלה מתייחסים לפי הסדר ל־anon, authenticated, service_role. אזכור תפקיד ו־SQL דינמי נגזרו מהקטלוג. שדה תפקיד אינו הוכחת אימות. נדרש לעיין בגוף ולבדוק את מקורות ההרשאה גם אם הנתיב קבוע.',
 '','|חתימה|כתובת סכמה ב־API|הפעלה|search_path|SQL דינמי|אזכור תפקיד|טריגר מזוהה|גוף זמין|','|---|---|---|---|---|---|---|---|');
 for(const x of def)rows.push('|'+[key(x),+exposed.includes(x.schema_name),['anon','authenticated','service_role'].map(r=>+can(x,r)).join('/'),x.d.search_path.join(', ')||'לא קבוע',+x.d.dynamic,+x.d.role_reference,+trigs.has(key(x)),+hasBody(x)].map(esc).join('|')+'|');
 assert(def.length&&used.length);
 fs.writeFileSync(__dirname+'/routine-review.he.md',rows.join('\n')+'\n');
 console.log({functions:functions.length,definers:def.length,bodies:sum(def,hasBody),calls:used.length});
}
if(require.main===module)build(JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')));
module.exports={build};
