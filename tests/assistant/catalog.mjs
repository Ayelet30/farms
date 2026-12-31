import ts from 'typescript';
import {parseTemplate} from '@angular/compiler';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='src/app/',read=f=>{const bytes=fs.readFileSync(f);return bytes.toString(bytes[0]===255&&bytes[1]===254?'utf16le':'utf8').replace(/^\uFEFF/,'')};
const files=fs.readdirSync('src',{recursive:true}).map(f=>'src/'+f.replaceAll('\\','/')).sort();
const tree=f=>ts.createSourceFile(f,read(f).replace(/^\uFEFF/,''),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
const prop=(o,n)=>o?.properties?.find(p=>p.name?.getText()===n)?.initializer;
const clean=s=>s?.replace(/\s+/g,' ').trim()??'';
const modules=new Map(), selectors=new Map(), pages=new Map(), links=[], problems=[];
const menu=new Map([...read(root+'shared/slider/slider.ts').matchAll(/path:\s*'([^']+)',\s*label:\s*'([^']+)'[^}]*?featureKey:\s*'([^']+)'/gs)].map(m=>[m[1],{title:m[2],feature:m[3]}]));
for(const f of files.filter(f=>f.endsWith('.ts')&&!f.endsWith('.spec.ts'))){
 const src=tree(f);
 for(const c of src.statements.filter(ts.isClassDeclaration)){
  const options=ts.getDecorators(c)?.find(d=>d.expression.expression?.getText()==='Component')?.expression.arguments[0];
  if(!options)continue;

  const url=prop(options,'templateUrl')?.text,inline=prop(options,'template');
  const file=url?path.posix.join(path.posix.dirname(f),url):f;
  const html=url?read(file):inline?.text;
  if(html==null)continue;
  const selector=prop(options,'selector')?.text;
  const item={f,file,selector,component:c.name.text,code:c.getText(),children:new Set(),actions:[],routes:new Set(),dialogs:[],forms:[],fields:[]};
  modules.set(f+'#'+item.component,item);
  if(selector)selectors.set(selector,item);
  const emitted=new Map();
  const parsed=parseTemplate(html,file,{preserveWhitespaces:false});
  if(parsed.errors?.length)problems.push(file);
  const innerText=x=> typeof x.value==='string'?x.value:x.name==='mat-icon'||x.attributes?.some(y=>y.name==='aria-hidden')?'':x.children?.map(innerText).join(' ')??'';
  const labels=new Map();
  for(const m of html.matchAll(/<label\b[^>]*\bfor="([^"]+)"[^>]*>([^<{}]{2,70})</gi))labels.set(m[1],clean(m[2]));
  function visit(nodes,guards=[],container='',depth=0,field=''){
   if(depth>90)throw Error(file);
   let previous;
   for(const n of nodes??[]){
    const preceding=previous;
    previous=n;
    const tag=n.name??n.tagName??'';
    const element=!!n.name;
    if(tag.includes('-'))item.children.add(tag);
    const a=Object.fromEntries([...(n.attributes??[]),...(n.inputs??[]),...(n.templateAttrs??[])].map(a=>[a.name,clean(a.value?.source??a.value)]));
    const loc=(inline?src.getLineAndCharacterOfPosition(inline.getStart()).line:0)+n.sourceSpan.start.line+1;
    const branch=n.expression?.source??a.ngIf;
    const conditions=[...guards,...(branch?[clean(branch)]:[])];
    const dialog=a.role==='dialog'||/(?:modal|dialog|drawer)[-_ ]?(?:box|content|panel)?(?: |$)/i.test(a.class??'');
    const fields=['input','select','textarea','mat-select'];
    const labelText=x=>x&&(x.name==='label'||x.name==='mat-label'||x.attributes?.some(t=>t.name==='class'&&/\bfield-label\b/.test(t.value)))?
       clean(x.children?.filter(y=>typeof y.value==='string').map(y=>y.value).join(' ')):'';
    const sibling=labelText(preceding)||((preceding?.name==='span'||preceding?.name==='strong')&&fields.includes(tag)?clean(innerText(preceding)):'');
    const own=tag==='label'?labelText(n)||n.children?.map(labelText).find(Boolean):'';
    const enclosing=own||((fields.includes(tag)||tag==='label')&&sibling)||field;
    const parent=dialog?'חלונית '+loc:tag==='form'?'טופס '+loc:container;
    if(element&&dialog)item.dialogs.push(loc);
    if(element&&tag==='form')item.forms.push(loc);
    if(element&&fields.includes(tag))item.fields.push({loc,container:parent,name:a.placeholder||a['aria-label']||a.formControlName||a.name||a.ngModel||a.type,required:'required' in a});
    const events=(n.outputs??[]).filter(e=>!['mouseenter','mouseleave','mousemove','mouseover','mouseout','scroll','focus'].includes(e.name));
    if((events.length&&!events.every(e=>e.handler.source==='$event.stopPropagation()'))||tag==='button'||a.routerLink||tag==='a'&&a.href){
     const expr=a['attr.aria-label']||a['attr.title']||a['aria-label']||a.title||a.matTooltip||labels.get(a.id)||enclosing||a.placeholder||(!fields.includes(tag)?innerText(n):'');
     const simple=clean(expr).replace(/^'([^']+)'$/,'$1');
     const dynamic=(n.children??[]).filter(x=>x.value?.source).map(x=>x.value.source).join(' ');
     const variants=[...(simple+' '+dynamic).matchAll(/'([^']*[א-ת][^']*)'/g)].map(m=>m[1].trim()).filter(x=>x.length>1&&x.length<60&&!/[.]{2}|…|[<>]/.test(x));
     const label=/[א-ת]/.test(simple)&&!/[?+={}]/.test(simple)?simple:variants.length===1?variants[0]:'';
     const handler=events.map(e=>e.handler.source).join(' / ');
     const key=JSON.stringify([n.sourceSpan.start.offset,tag,handler]);
     const duplicate=emitted.get(key);
     if(duplicate!==undefined)item.actions[duplicate]=null; // structural directive wrapper and its element
     emitted.set(key,item.actions.length);
     const methods=c.members.filter(m=>m.body&&m.name&&handler.includes(m.name.getText()+'('));
     const effects=methods.map(m=>m.getText()).join('\n');
     const errors=[...effects.matchAll(/(?:error|throw|alert|warn|invalid|message|toast|snack)[^\n]{0,50}?['"]([^'"\n]*[א-ת][^'"\n]{2,140})['"]/gi)].map(m=>m[1]).slice(0,6);
     const ops=[...effects.matchAll(/\.(insert|update|upsert|delete|rpc|navigate|open|invoke|send)\s*\(/g)].map(m=>m[1]);
     const constraints=Object.fromEntries(['type','min','max','step','minlength','maxlength','pattern','required','readonly','accept','multiple'].filter(k=>k in a).map(k=>[k,a[k]||true]));
     item.actions.push({loc,tag,...(Object.keys(constraints).length?{constraints}:{}),label,variants,handler,events:events.map(e=>e.name),container:parent,conditions,disabled:a.disabled,link:a.routerLink||a.href?.startsWith('/')&&a.href||undefined,errors,ops:[...new Set(ops)],methods:methods.map(m=>src.getLineAndCharacterOfPosition(m.getStart()).line+1)});
    }
    for(const group of [n.children,n.branches,n.cases,n.empty?.children])if(Array.isArray(group))visit(group,conditions,parent,depth+1,enclosing);
   }
  }
  visit(parsed.nodes);
  item.actions=item.actions.filter(Boolean);
 }
}
const routes=tree(root+'app.routes.ts');
const imports=new Map(routes.statements.filter(ts.isImportDeclaration).flatMap(s=>(s.importClause?.namedBindings?.elements??[]).map(i=>[i.name.text,s.moduleSpecifier.text])));
function attach(f,route){
 const m=[...modules.values()].find(x=>x.f===f);
 if(!m||m.routes.has(route))return;
 m.routes.add(route);
 for(const selector of m.children)if(selectors.has(selector))attach(selectors.get(selector).f,route);
 for(const other of modules.values()){
  if(other===m||other.routes.has(route)||!m.code.includes(other.component))continue;
  if(other.f!==m.f)attach(other.f,route);
  else other.routes.add(route);
 }
}
function scan(list,base='',role='',guards=[]){
 for(const r of list.elements){
  const p=prop(r,'path')?.text;
  if(p==null)continue;
  const route=[base,p].filter(Boolean).join('/');
  const redirect=prop(r,'redirectTo')?.text;
  if(redirect){links.push({route,redirect});continue}
  const who=prop(prop(r,'data'),'role')?.text||role;
  const check=[...guards,...(prop(r,'canActivate')?.elements?.map(e=>e.getText())??[])];
  const source=prop(r,'loadComponent')?.getText().match(/import\(['"](.+?)['"]\)/)?.[1]??imports.get(prop(r,'component')?.getText());
  const f=source&&path.posix.join(root,source+'.ts');
  const kids=prop(r,'children');
  if(kids){attach(f,route+'/*');scan(kids,route,who,check);continue}
  if(pages.has(route)){links.push({route,duplicate:true});continue}
  const meta={route,role:who||'לפי שומר הנתיב',guards:check,f,...menu.get(route)};
  pages.set(route,meta);
  if(![...modules.values()].some(x=>x.f===f))problems.push(route);
  attach(f,route);
  if(p==='schedule')attach(root+'pages/schedule/'+who+'-schedule/'+who+'-schedule.ts',route);
 }
}
scan(routes.statements.find(s=>s.declarationList?.declarations[0].name.getText()==='routes').declarationList.declarations[0].initializer);
const actions=[],help=[],components=[];
for(const m of modules.values()){
 const routes=[...m.routes];
 const {file,f,forms,dialogs,fields}=m;
 components.push({file,f,routes,forms,dialogs,fields});
 for(const a of m.actions){
  const peers=m.actions.filter(other=>a.loc===other.loc);
  const id=file+'#L' +a.loc+(peers.length>1?'-'+(peers.indexOf(a)+1):'');
  const visible=!a.tag.startsWith('app-')&&!['form','ng-container','ng-template','dialog'].includes(a.tag)&&/[א-ת]/.test(a.label)&&a.label.length<86&&!/[{}<>=$|?+]/.test(a.label);
  const verb=a.constraints?.type==='checkbox'?'סמני או הסירי את הסימון ליד':a.constraints?.type==='file'?'בחרי קובץ בשדה':a.events.includes('ngSubmit')?'שלחי את הטופס':a.tag==='select'||a.tag==='mat-select'?'בחרי ערך בשדה':a.tag==='input'||a.tag==='textarea'?'עדכני את השדה':'לחצי על';
  const shortcuts=[[/^onFilesSelected\(/,'בחרי את הקבצים הרצויים בבורר הקבצים.'],[/^onApprovalFileSelected\(/,'בחרי את קובץ האישור בבורר הקבצים.'],[/^answers\[q.key\]/,'מלאי את התשובה המתאימה לשאלה המוצגת.'],[/^goToNextDay\(/,'לחצי על החץ למעבר ליום הבא.'],[/^close|\.close\(|\.open = false|^dismiss/,'לסגירה השתמשי בלחצן הסגירה בחלונית.'],[/^openDay\./,'בחרי את היום הרצוי לפתיחת הפירוט.'],[/^toggleInstructor\(/,'בחרי במדריך כדי להחליף את מצב הבחירה שלו.'],[/^goToPrevMonth/,'לחצי על החץ למעבר לחודש הקודם.'],[/^goToNextMonth/,'לחצי על החץ למעבר לחודש הבא.'],[/^goBack/,'לחצי על לחצן החזרה.'],[/^toggleChildSelection/,'בחרי בילד כדי להחליף את מצב הבחירה שלו.']];
  shortcuts.push([/^clearFilters\(/,'השתמשי באיפוס המסננים לניקוי הבחירה.'],[/^onReferralFileSelected\(/,'לבחירת מסמך הפניה פתחי את בורר הקבצים ובחרי את הקובץ המתאים.'],[/^selectChild\(/,'בחרי את שורת הילד הרצוי ברשימה.'],[/^onSeriesCalendarDayClick\(/,'בחרי יום בלוח הסדרה.'],[/^openDetails\(/,'בחרי את הרשומה כדי לפתוח את הפירוט.'],[/^toggleExpanded\(/,'בחרי בשורה כדי להרחיב או לכווץ את הפירוט.'],[/^setReportFilter\(/,'בחרי את המסנן הרצוי בדוח.'],[/^toggleDay\(/,'סמני או בטלי את בחירת היום המתאים.']);
  const choices=a.variants.filter(x=>!/[{}<>=$|?+]/.test(x));
  const helpText=a.tag==='app-filter-panel'&&a.events.includes('clear')?'השתמשי באיפוס המסננים לניקוי הבחירה.':a.tag==='button'&&choices.length>1&&choices.length<=3?
    'בדקי את מצב הכפתור. התווית משתנה בין '+choices.map(x=>'״'+x+'״').join(' ובין ')+'.':
    a.tag==='form'&&a.events.some(e=>['ngSubmit','submit'].includes(e))?
    'בדקי את השדות בטופס לפני השליחה.'+(
      fields.some(x=>x.container===a.container&&x.required)?' יש למלא את השדות המסומנים כחובה.':''):
    shortcuts.find(([re])=>re.test(a.handler))?.[1];
  const instruction=routes.length? (visible?verb+' ״'+a.label+'״'+(a.disabled!==undefined?' כשהפעולה זמינה':'')+'.':helpText??null):null;
  const consequences=[];
  if(a.ops.some(x =>['delete','insert','update','upsert'].includes(x)))consequences.push('הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור.');
  if(a.ops.includes('rpc'))consequences.push('יש לבדוק את השלכות קריאת השרת במימוש הפעולה.');
  if(a.ops.includes('send'))consequences.push('יש לוודא את יעד השליחה.');
  if(a.ops.includes('navigate')||a.link)consequences.push('הפעולה כוללת ניווט.');
  actions.push({id,routes,...a,instruction,consequences});
  if(visible&&instruction&&!a.variants.length&&a.events.includes('click')&&!['input','textarea','select','form'].includes(a.tag)&&(!a.ops.some(x=>['delete','insert','update','upsert','invoke','rpc','send'].includes(x)))){
   for(const r of routes.filter(r=>r.startsWith('secretary/')&&menu.has(r))){
    help.push([r.split('/')[1],a.label,instruction,id]);
   }
  }
 }
}
const rows=[...pages.values()].map(p=>{
 const list=actions.filter(a=>a.routes.includes(p.route));
 return {...p,actions:list.length,labeled:list.filter(a=>a.instruction).length};
});
const stats={secretaryRoutes:rows.filter(r=>r.route==='secretary'||r.route.startsWith('secretary/')).length,linked:actions.filter(a=>a.routes.length).length,forms:components.flatMap(m=>m.forms).length,dialogs:components.flatMap(m=>m.dialogs).length,fields:components.flatMap(m=>m.fields).length,routes:pages.size,templates:components.length,actions:actions.length,instructions:actions.filter(a=>a.instruction).length,unresolved:actions.filter(a=>!a.instruction).length,issues:problems};
assert.equal(new Set(actions.map(a=>a.id)).size,actions.length);
const directory='docs/bereshit-ai-catalog';
fs.mkdirSync(directory,{recursive:true});
const save=(file,content)=>{
 if(process.argv.includes('--check'))assert.equal(read(file).replaceAll('\r','')===content,true,'Regenerate '+file);
 else fs.writeFileSync(file,content);
};
save(directory+'/actions.json',JSON.stringify({stats,pages:rows,links,components,actions},null,1)+'\n');
save('functions/src/assistant/controls.json',JSON.stringify(help)+'\n');
const md=['# כיסוי פעולות בראשית','',
'מקור הנתיבים הוא app.routes.ts. כל נתיב יעד ייחודי נספר פעם אחת. הפניות ונתיב כפול מפורטים בקטלוג. הרשאות תפריט מגיעות מ־slider.ts.','',
'נסרקו '+stats.templates+' תבניות ו־'+stats.routes+' מסכים. נמצאו '+stats.actions+' פקדים עם אירוע, כפתורים וקישורים. ל־'+stats.instructions+' זוהו מסך ותווית או מטפל אירוע המאפשרים הוראת ממשק בסיסית. ל־'+stats.unresolved+' חסרה הוראה כזו. אלה ספירות פקדים בקוד. מספר הפעולות העסקיות הייחודיות אינו ידוע.','',
'זוהו '+stats.secretaryRoutes+' נתיבי מזכירות, '+stats.forms+' טפסים, '+stats.fields+' שדות ו־'+stats.dialogs+' מופעים אפשריים של חלוניות. ל־'+(stats.actions-stats.linked)+' פקדים לא זוהה נתיב. תוויות משתנות דורשות בדיקה מול מצב המסך.','',
'[הוראות לפי מסך](instructions.he.md) · [קטלוג מלא](actions.json) כולל מקור, שורה, מסך, תפקיד, טפסים, חלוניות, תנאי תצוגה, חסימות, מתודות, פעולות ישירות והודעות שזוהו. instruction ריק מסמן פער. הודעות ותלויות מזוהות סטטית ודורשות אימות. אין להסיק מהיעדר זיהוי שאין תנאי או השפעה. רכיב משותף נספר פעם אחת בסיכום ויכול להופיע במספר מסכים.','',
'| נתיב | תפקיד | מודול בתפריט | פקדים | עם הוראת ממשק | חסר |','|---|---|---|---:|---:|---:|',
...rows.map(r=>'| /'+r.route+' | '+r.role+' | '+(r.feature??'—')+' | '+r.actions+' | '+r.labeled+' | '+(r.actions-r.labeled)+' |'),
'','## פערי תיעוד לפי קובץ','',...components.flatMap(m=>{
 const gaps=actions.filter(a=>a.id.startsWith(m.file+'#')&&!a.instruction);
 return gaps.length?['- '+m.file+' · שורות '+gaps.map(a=>a.loc).join(', ')]:[];
}),'','בעיות מיפוי או פענוח · '+(problems.join(', ')||'לא זוהו'),''];
save(directory+'/README.he.md',md.join('\n'));
const guide=['# הוראות ממשק לפי מסך','',
 'הוראות בסיסיות שחולצו מהתבניות. בדקי את ההרשאה ואת מצב הרשומה במסך לפני כל שינוי. תוויות ותנאים דינמיים עשויים להשתנות. תוצאת פעולה עסקית טעונה בדיקה. השורות מקשרות לקוד לצורך בקרת התיעוד.',''];
const cell=s=>clean(s).replace(/[|]/g,' / ').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(const page of rows){
 guide.push('## '+(page.title??page.route),'','מסלול `/'+page.route+'` · '+page.role+(page.feature?' · מודול `'+page.feature+'`':''),'',
   '| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |','|---|---|---|');
 for(const a of actions.filter(a=>a.routes.includes(page.route)&&a.instruction)){
  const source=a.id.split('#')[0];
  const checks=[a.container,a.conditions.length?'התצוגה מותנית במצב המסך או הרשומה':'',a.constraints?.required?'שדה חובה':'',
    ...['min','max','step'].flatMap(k=>/^-?\d+(?:\.\d+)?$/.test(a.constraints?.[k])?[({min:'מינימום',max:'מקסימום',step:'קפיצה'})[k]+' '+a.constraints[k]]:[]),
    ...a.consequences,...a.errors.filter(s=>!s.includes('$')).map(s=>'הודעה אפשרית ״'+s+'״')].filter(Boolean);
  guide.push('| ['+path.posix.basename(source)+' '+a.loc+'](../../'+source+'#L'+a.loc+') | '+cell(a.instruction)+' | '+cell(checks.join(' · '))+' |');
 }
 guide.push('');
}
save(directory+'/instructions.he.md',guide.join('\n'));
console.log(stats);
