import {RequestTools,Row,Person,Intent,day,month,personName} from './business';
import {check,uuid} from './contracts';

function amount(v:unknown):number{check(Number.isSafeInteger(v),502);return v as number;}
const money=(n:number)=>'₪'+(amount(n)/100).toFixed(2);
const ym=(v:string)=>v.slice(0,7);
function closure(c:Row,v?:Row){
  if(c.status==='draft')return 'טיוטה';
  if(c.status==='failed')return 'חיוב נכשל';
  if(['cancelled','canceled','void'].includes(c.status))return 'מבוטל';
  if(!v)return 'סגירה לא אומתה';
  if(v.remaining_agorot>0)return 'יתרה פתוחה';
  if(v.remaining_agorot===0&&v.credits_agorot>0)return v.paid_agorot>0?'תשלום וזיכוי':'נסגר בזיכוי';
  return v.remaining_agorot===0&&v.paid_agorot>0?'שולם':'סגירה לא אומתה';
}
export async function getParentBillingSummary(t:RequestTools,p:Person,intent:Intent){
  await t.start('getParentBillingSummary');
  const {access:{db},reply}=t;
  const {from,to,compare}=intent.period;
  const start=month(from),end=month(to);
  const charges=await t.rows(()=>{
    let q=db.from('charges').select('id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind',{count:'exact'}).eq('parent_uid',p.parent);
    if(intent.charge)q=q.eq('id',intent.charge);
    else if(compare)q=q.in('billing_month',[start,compare]);
    else q=q.gte('billing_month',start).lte('billing_month',end);
    return q.order('billing_month',{ascending:false}).order('id').limit(26);
  },25);
  reply.sourceReferences.push('חיובים לפי חודש חיוב');
  reply.answer='חיובים משפחתיים · '+ym(start)+(end!==start&&!compare?' עד '+ym(end):'');
  if(!charges.length){
    reply.answer+=' · לא נמצאו חיובים רשומים לתקופה. אין תחזית מאומתת.';
    return [];
  }
  check(charges.every(c=>uuid(c.id)&&c.parent_uid===p.parent&&day(c.billing_month)&&c.currency==='ILS'),502);
  const ids=charges.map(c=>c.id);
  const views=await t.rows(()=>db.from('v_parent_charges').select(
    'id,parent_uid,charge_amount_agorot,paid_agorot,credits_agorot,remaining_agorot')
    .eq('parent_uid',p.parent).in('id',ids).limit(26),25);
  const statuses:string[][]=[];
  if(compare)charges.sort((a,b)=>Number(b.billing_month===start)-Number(a.billing_month===start));
  const summary=charges.map((c,i)=>{
    const matches=views.filter(v=>v.id===c.id&&v.parent_uid===p.parent);
    const total=amount(c.amount_agorot);
    const v=matches.length===1&&matches[0].charge_amount_agorot===total&&
      ['paid_agorot','credits_agorot','remaining_agorot'].every(k=>Number.isSafeInteger(matches[0][k])&&matches[0][k]>=0)&&
      matches[0].paid_agorot+matches[0].credits_agorot+matches[0].remaining_agorot===total?matches[0]:undefined;
    if(!v)reply.missingInformation.push(ym(c.billing_month)+' · נתוני הסגירה חסרים או סותרים.');
    const state=closure(c,v);
    statuses.push([ym(c.billing_month),money(total),...['paid_agorot','credits_agorot','remaining_agorot']
      .map(k=>v?money(v[k]):'לא ידוע'),state]);
    if(!i&&(!compare||c.billing_month===start)){
      reply.financialBreakdown.push({label:ym(c.billing_month)+' · חויב',amountAgorot:total});
      if(v)for(const [label,k] of [['שולם בפועל','paid_agorot'],['זיכוי','credits_agorot'],['יתרה רשומה','remaining_agorot']])
        reply.financialBreakdown.push({label,amountAgorot:v[k]});
      reply.verifiedFacts.push({label:'מצב החיוב',value:state});
      if(state==='נסגר בזיכוי')reply.answer+='. היתרה נסגרה בזיכוי. לא רשום תשלום כספי.';
      if(state==='חיוב נכשל')reply.warnings.push('החיוב מסומן כנכשל. אין כאן היסטוריית ניסיונות סליקה.');
    }
    t.action('פירוט חיוב '+ym(c.billing_month)+' · '+money(total)+' · '+(i+1),{person:p,
      intent:{...intent,topic:'explain',charge:c.id,period:{from:c.billing_month,to:c.billing_month}}});
    return {c,v,total};
  });
  if(charges.length>1)reply.tables.push({columns:['חודש','חויב','שולם','זיכוי','יתרה','מצב'],rows:statuses});
  reply.suggestedQuestions=['פירוט החיוב לפי ילד','למה החיוב גבוה מהחודש הקודם?','האם הזיכוי קוזז?'];
  reply.sourceReferences.push('יתרות הורים · v_parent_charges');
  t.progress('סכומי החיוב והיתרות התקבלו');
  return summary;
}
type Summary=Awaited<ReturnType<typeof getParentBillingSummary>>;
const categories=['סכום בסיס','שיעורים','השלמות','קיזוז מחודש קודם','התאמות נוספות'];
function split(c:Row,lessons:Row[],items:Row[]){
  const parts=categories.map(()=>0);
  const lines=[...lessons.map(row=>({row,index:row.makeup===true?2:1})),
    ...items.map(row=>({row,index:row.item_code==='prior_month_lesson_credit'&&row.source_table==='lesson_billing_items'&&
      uuid(row.source_id)&&row.quantity===1&&row.amount_agorot<0&&day(row.item_date)&&row.item_date<c.billing_month?3:
      row.item_type==='base'?0:4}))];
  check(new Set(lines.map(l=>l.row.id)).size===lines.length,502);
  for(const {row,index} of lines){
    check(uuid(row.id)&&(!row.child_id||uuid(row.child_id)),502);
    parts[index]=amount(parts[index]+amount(row.amount_agorot));
  }
  const gap=amount(c.amount_agorot-parts.reduce((a,b)=>a+b,0));
  return {parts,lines,gap};
}
export async function explainParentCharge(t:RequestTools,p:Person,intent:Intent,summary:Summary){
  const {reply,access:{db}}=t;
  const compare=intent.period.compare;
  if(!summary.length)return;
  const current=summary.find(s=>ym(s.c.billing_month)===ym(intent.period.from));
  const prior=summary.find(s=>s.c.billing_month===compare);
  if(!current||compare&&!prior||summary.length!==(compare?2:1)){
    reply.missingInformation.push('נדרש חיוב יחיד בכל חודש להשוואה או לפירוט. בחרי חיוב קיים או צייני שני חודשים עם חיוב אחד בכל חודש.');
    return;
  }
  await t.start('explainParentCharge');
  const ids=summary.map(x=>x.c.id);
  const lessons=await t.rows(()=>db.from('lesson_billing_items').select(
    'id,charge_id,child_id,lesson_id,occur_date,amount_agorot,is_cancelled_billable',{count:'exact'})
    .in('charge_id',ids).order('occur_date').limit(101),100);
  const extras=await t.rows(()=>db.from('charge_items').select(
    'id,charge_id,parent_uid,child_id,item_code,item_type,amount_agorot,source_table,source_id,quantity,item_date',{count:'exact'})
    .eq('parent_uid',p.parent).in('charge_id',ids).limit(101),100);
  check(lessons.every(l=>uuid(l.lesson_id)&&uuid(l.child_id)&&day(l.occur_date)),502);
  if(lessons.length){
    const dates=lessons.map(l=>l.occur_date).sort();
    const occurrences=await t.rows(()=>db.from('lessons_occurrences')
      .select('lesson_id,child_id,occur_date,lesson_type,is_makeup_target',{count:'exact'})
      .in('lesson_id',[...new Set(lessons.map(l=>l.lesson_id))])
      .in('child_id',[...new Set(lessons.map(l=>l.child_id))])
      .gte('occur_date',dates[0]).lte('occur_date',dates.at(-1)).limit(501),500);
    let unknown=0;
    for(const line of lessons){
      const linked=occurrences.filter(o=>o.child_id===line.child_id&&o.lesson_id===line.lesson_id&&o.occur_date===line.occur_date);
      if(linked.length===1)line.makeup=linked[0].is_makeup_target===true||linked[0].lesson_type==='השלמה';
      else unknown++;
    }
    if(unknown)reply.missingInformation.push('סוג השיעור חסר ב־'+unknown+' שורות. הן נכללו בסעיף השיעורים הכללי.');
    reply.sourceReferences.push('סוג שיעור לפי מופע מקושר');
  }
  const breakdown=(c:Row)=>split(c,lessons.filter(l=>l.charge_id===c.id),extras.filter(i=>i.charge_id===c.id));
  const now=breakdown(current.c);
  check(now.lines.length<=50,413);
  const before=prior&&breakdown(prior.c);
  const verified=!now.gap&&now.lines.length&&(!before||!before.gap&&before.lines.length);
  if(!verified){
    reply.warnings.push('לא ניתן לאמת את מלוא הפירוט. הפער בין החיוב לשורות הוא '+money(now.gap)+
      (before?' ובחודש ההשוואה '+money(before.gap):'')+'.');
  }else reply.verifiedFacts.push({label:'בדיקת רכיבים',value:'הסכומים תואמים לחיוב'});
  const details=categories.map((label,i)=>[label,money(now.parts[i]),...(before?
    [money(before.parts[i]),money(now.parts[i]-before.parts[i])]:[])]);
  details.push(['סכום סופי',money(current.total),...(prior?[money(prior.total),money(current.total-prior.total)]:[])]);
  reply.tables.push({columns:['רכיב',ym(current.c.billing_month),...(prior?[ym(prior.c.billing_month),'הפרש']:[])],rows:details});
  if(prior&&before){
    const delta=current.total-prior.total;
    reply.answer='החיוב המשפחתי ב־'+ym(current.c.billing_month)+(delta===0?' זהה לחיוב':
      (delta>0?' גבוה':' נמוך')+' ב־'+money(Math.abs(delta))+' מהחיוב')+' ב־'+ym(prior.c.billing_month)+'.';
    if(verified)reply.answer+=' '+categories.flatMap((label,i)=>{
      const diff=now.parts[i]-before.parts[i];
      return diff?[label+' '+(diff>0?'בתוספת ':'בהפחתה של ')+money(Math.abs(diff))]:[];
    }).join(' · ');
  }
  if(prior&&intent.focus==='paid'){
    if(current.v&&prior.v){
      const diff=amount(current.v.paid_agorot-prior.v.paid_agorot);
      reply.answer='בתשלום בפועל '+(diff===0?'לא היה שינוי':diff>0?'הייתה עלייה של '+money(diff):'הייתה ירידה של '+money(-diff))+'. '+reply.answer;
    }else reply.missingInformation.push('חסרים נתונים להשוואת התשלומים בפועל.');
  }
  if(current.v&&intent.focus==='debt'){
    reply.answer+=' · היתרה הרשומה היא '+money(current.v.remaining_agorot)+
      ', התשלום הרשום הוא '+money(current.v.paid_agorot)+' והזיכוי הוא '+money(current.v.credits_agorot)+'.';
  }
  const offsets=now.lines.filter(l=>l.index===3);
  if(offsets.length){
    const sources=await t.rows(()=>db.from('lesson_billing_items').select('id,charge_id,child_id,amount_agorot,occur_date')
      .in('id',offsets.map(l=>l.row.source_id)).limit(51),50);
    const originals=sources.length?await t.rows(()=>db.from('charges').select('id,billing_month')
      .eq('parent_uid',p.parent).in('id',sources.map(s=>s.charge_id)).limit(51),50):[];
    const combined=new Map<string,number>();
    for(const {row} of offsets)combined.set(row.source_id,amount((combined.get(row.source_id)??0)-row.amount_agorot));
    const verified=new Set<string>();
    for(const {row} of offsets){
      if(verified.has(row.source_id))continue;
      verified.add(row.source_id);
      const source=sources.find(s=>s.id===row.source_id&&s.child_id===row.child_id&&s.occur_date===row.item_date&&
        originals.some(c=>c.id===s.charge_id&&c.billing_month<current.c.billing_month));
      const n=combined.get(row.source_id)!;
      if(source&&offsets.every(l=>l.row.source_id!==row.source_id||l.row.child_id===source.child_id&&l.row.item_date===source.occur_date)&&Number.isSafeInteger(source.amount_agorot)&&source.amount_agorot>=n){
        reply.verifiedFacts.push({label:'קיזוז '+(n===source.amount_agorot?'מלא':'חלקי')+' לשורת '+row.item_date,
          value:money(n)+' מתוך '+money(source.amount_agorot)});
      }else reply.missingInformation.push('קיים קיזוז רשום. שורת המקור לא אומתה.');
    }
    reply.warnings.push('הקיזוז כבר כלול בסכום הסופי. העברה ידנית או יתרה לקיזוז נוסף לא אומתו.');
  }else if(intent.offset)reply.missingInformation.push('לא נמצא קיזוז מזוהה מחודש קודם בחיוב זה.');
  const family=intent.byChild||!p.child||intent.family;
  const shown=now.lines.filter(l=>family||l.row.child_id===p.child);
  if(intent.focus==='cancel'||intent.focus==='makeup'){
    const cancel=intent.focus==='cancel';
    const matched=shown.filter(l=>(cancel?l.row.is_cancelled_billable===true:l.index===2)&&
      (intent.period.from!==intent.period.to||intent.charge||l.row.occur_date===intent.period.from));
    if(matched.length){
      reply.answer+=' · '+(cancel?'נמצאו שורות ביטול שסומנו לחיוב':'נמצאו שורות השלמה בחיוב')+
        ' בסך '+money(matched.reduce((sum,l)=>sum+l.row.amount_agorot,0))+'.';
      if(cancel)reply.warnings.push('השורות מתעדות את ההחלטה שנשמרה. הסיבה להחלטה אינה מוכחת בהן.');
    }else reply.missingInformation.push('אין בשורות שנבדקו הוכחה לחיוב עבור '+(cancel?'הביטול':'ההשלמה')+'.');
  }
  const children=[...new Set(shown.map(l=>l.row.child_id).filter(Boolean))];
  const people=children.length?await t.rows(()=>db.from('children').select('child_uuid,first_name,last_name')
    .eq('parent_uid',p.parent).in('child_uuid',children).limit(51),50):[];
  const names=new Map(people.map(r=>[r.child_uuid,personName(r)]));
  const totals=new Map<string,number>();
  const rows=shown.map(({row,index})=>{
    const name=names.get(row.child_id)??'ללא שיוך מאומת';
    totals.set(row.child_id,amount((totals.get(row.child_id)??0)+row.amount_agorot));
    const date=row.occur_date??row.item_date;
    const cancel=row.is_cancelled_billable===true?' · ביטול שסומן לחיוב':'';
    if(day(date)&&uuid(row.lesson_id)&&names.has(row.child_id)&&row.makeup!==undefined){
      t.action('שיעור · '+date+' · '+name,{person:{parent:p.parent,child:row.child_id},
        intent:{...intent,charge:undefined,topic:'history',cancelOnly:false,period:{from:date,to:date}}});
    }
    return [day(date)?date:'—',name,categories[index]+cancel,money(row.amount_agorot)];
  });
  if(totals.size>1)reply.tables.push({columns:['שיוך','סכום שורות'],rows:[...totals].map(([id,n])=>[names.get(id)??'ללא שיוך מאומת',money(n)])});
  if(rows.length)reply.tables.push({columns:['מועד','שם','רכיב','סכום'],rows});
  if(!family)reply.warnings.push('הסיכום משפחתי. בשורות מוצגים רק רכיבי הילד שנבחר.');
  reply.sourceReferences.push('שורות שיעור ופריטי חיוב שמורים');
  t.progress('הפירוט הושווה לסכום הרשמי');
}
