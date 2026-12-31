import {RequestTools,Intent,Person,Row,person,personName} from './business';
import {normalize} from './privacy';
import {check} from './contracts';

const common=new Set((
  'הכרטיס שנותר ההפרש מה מצב סטטוס תוקף ההפניה הפניה הפניות ההפניות תוקף בתוקף תוקפה פג פגה מסמך מסמכים אישור האישור האישורים אישורים מכסת יתרת עד מתי תקפה בתוקף תקף '+
  'הדיווח דיווח לכללית כללית למכבי מכבי למאוחדת מאוחדת בקופה קופה בקופת חולים בקופות לקופה לקופת תביעה התביעה נכשלה לדווח דיווחו דווח דווחה הוגש הוגשה נדחתה נעצר נכשל כשל סיבת '+
  'מדריך מדריכה המדריך המדריכה למדריך למדריכה משכורת השכר שכר נצבר צפי חישוב חושב חושבה מרוויח מגיע זכאי זכאית הזכאות זכאות להשלמה להשלמות השלמות עוד נותרו נשארו מגיעות מועמדים מועמד ניתן זמינות ישנן בדקי בדוק תציגי הציגי לי '+
  'ממה מורכב על שילמנו שילמו מה הגיעו לסכום נגבה נגבו נשאר נותר נכח מפגשים ' +
  'החוב ביטלו לחיוב בכמה סיבה כמה מהו מהי בכלל גם עשו כבר רק לשיעור ' +
  'להסביר אפשר בבקשה מראה לי היסטוריית חפשו ששולם שהשיעור באותה בטווח מתאריך תאריך עד ' +
  'בין בתאריך מהמועד הקודמת המשפחתי מאת חויבנו שעברו ששילמתי איך תראי הראה הראי את ' +
  'מצאי חפש חפשי אתרי חיפוש כרטיס אחר למהה תשלום הורה וילדים והורים נותנים נכללה ' +
  'הייתה היה שעבר התשלומים שילמת ההשלמות כלול הקודם האחרונים הסבר בוטלה מבוטל הקיזוז הקודמים ' +
  'וגם אבל אחרת בכרטיס הנוכחי ילדים הילד ילד הילדה ילדה הורים ההורה משפחה המשפחה ' +
  'משפחת למשפחה למשפחת של למה מדוע מהם כל היו יש צריך צריכה הוא היא ' +
  'לו לה שלו שלה הם להורה חויב חויבה חויבו חויבתי מחויב מחויבת יותר פחות ' +
  'שולם שילמה שילם לשלם גבו ממנה ממנו כסף חוב יתרת יתרה גובה הסכום הזה ' +
  'שונה שונים בסכומים סכום ההיסטוריה היסטוריה פירוט חיובים חיוב החיוב החיובים שיעור שיעורים שיעורי ' +
  'השיעורים השיעור ביטולים הביטולים בוטל ביטלה למרות השלמה ההשלמה בחיוב נכלל החודש בחודש חודש ' +
  'מהחודש האחרון קודם הבא השנה עתידיים זיכוי הזיכוי הורידו קוזז קיזוז האם כשל נכשל ' +
  'התשלום תשלומים תשלומי שלם עם ואם אח אחות ומה לפי שני שניים להשוות השווה ' +
  'השוואה מול לעומת בסכום גבוה נדרש עלתה הסבירי רכיב קבלות נרשם רשום אם לא ' +
  'ירד במסגרת היום ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר ' +
  'דצמבר לגבי אצל שעור חודשיים לילד לילדה לילדים בחווה עוד אתמול היתה בחודשיים הראו ' +
  'תגידי ההורים אתו איתה איתו משלם הסכומים מי מקודם וכמה בשני החודשים שנכשלו שהיו ' +
  'במחיר חשבון הפעילה סיכום שהוזז קבוע לפני אחרי בעקבות עבור בזמן מתוך במהלך בגלל בנוגע לגבי דרך עדכון '+
  'החל מאז אצל בשם מסוג בתאריך בתאריכים עדיין בדיוק בקשה פירוט יתרת לאחר לפני האחרון ורק לפי באיזה מתי איפה האם כי ומה'
).split(' '));
// Strip Hebrew prefixes only for known business nouns. Unknown names still require
// a directory match. Explicit name spans take precedence over UI context.
const nouns=new Set('שיעור שיעורים כשל דיווח חיוב חיובים תשלום תשלומים קיזוז זיכוי ביטול ביטולים מפגש מפגשים תביעה נוכחות אישור הפניה מדריך מדריכה השלמות השלמה הורה הורים ילד ילדה חודש יתרה שכר חוב תקופה חשבון זכאות'.split(' '));
function domainWord(w:string){
  return common.has(w)||nouns.has(w)||[1,2,3].some(n=>/^ו?[בלכמש]?ה?$/.test(w.slice(0,n))&&nouns.has(w.slice(n)));
}
export function terms(raw:string){
  const q=normalize(raw);
  const explicit=q.match(/(?:^|\s)בשם\s+([א-ת]+(?:[ -][א-ת]+)?)(?=$|[?.!,])/);
  if(explicit)return explicit[1].split(/[ -]/);
  return q.replace(/(?:^|\s)ו?[בלמ]?(ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר)(?=$|[^א-ת])/g,' ')
    .split(/[^א-ת]+/).filter(w=>w.length>=2&&!domainWord(w)).slice(0,4);
}
function near(a:string,b:string){
  if(a.length<3||Math.abs(a.length-b.length)>1)return false;
  for(let i=0;i<a.length;i++){
    if(a.slice(0,i)+a.slice(i+1)===b||b.slice(0,i)+b.slice(i+1)===a||
      (a.slice(0,i)===b.slice(0,i)&&a.slice(i+1)===b.slice(i+1))||
      a.slice(0,i)+a[i+1]+a[i]+a.slice(i+2)===b)return true;
  }
  return false;
}
export async function searchChildrenAndParents(t:RequestTools,intent:Intent,q:string,
  selected?:Person,forced=false):Promise<Person|undefined>{
  await t.start('searchChildrenAndParents');
  const {reply,memory,access:{db}}=t;
  const sibling=!forced&&/אח |אחות /.test(q);
  const words=forced||sibling?[]:terms(q);
  if(!forced&&!sibling&&!words.length&&/(?:^|\s)(?:חפש[יו]?|מצאי|אתרי|משפחת|כרטיס\s+של)(?=\s|$|[?!])/.test(normalize(q))){
    reply.answer='מה שם הילד או ההורה לחיפוש?';
    memory.person=undefined;
    memory.pending=intent;
    return;
  }
  const lookup=words.length>0;
  const history=['history','referral','eligibility','claim'].includes(intent.topic);
  const onlyParents=/משפח[הת]|הור[הים]/.test(q)&&!history;
  const onlyChildren=history||/ילד/.test(q)&&!onlyParents;
  if(!lookup&&!selected){
    reply.answer='באיזה ילד או הורה מדובר? כתבי שם או פתחי כרטיס.';
    memory.pending=intent;
    return;
  }
  const found:{person:Person;name:string;exact:boolean}[]=[];
  const accept=(r:Row)=>{
    const name=personName(r);
    const parts=name.split(/[ -]/);
    const exact=words.every(w=>parts.includes(w));
    const prefixed=words.length>=2&&words.every((w,i)=>parts.includes(w)||i===0&&/^ל[א-ת]{2,}$/.test(w)&&parts.includes(w.slice(1)));
    if(!lookup||name!=='שם חסוי'&&(prefixed||words.every(w=>parts.some(p=>p.includes(w)||near(w,p))))){
      found.push({person:person(r),name,exact:exact||prefixed});
    }
  };
  const childQuery=()=>db.from('children').select('child_uuid,parent_uid,first_name,last_name',{count:'exact'});
  const parentQuery=()=>db.from('parents').select('uid,first_name,last_name',{count:'exact'});
  reply.sourceReferences.push('ספר החווה · ילדים והורים');
  if(lookup){
    // Bounded pilot directory. A truncated set must never yield a unique match.
    if(!onlyParents)(await t.rows(()=>childQuery().limit(501),500)).forEach(accept);
    if(!onlyChildren)(await t.rows(()=>parentQuery().limit(501),500)).forEach(accept);
  }else if(sibling||history&&!selected!.child){
    let family=selected!.parent;
    if(sibling&&selected!.child){
      const current=await t.rows(()=>childQuery().eq('child_uuid',selected!.child!).limit(2),1);
      check(current.length===1&&(!family||current[0].parent_uid===family));
      family=person(current[0]).parent;
    }
    const rows=await t.rows(()=>childQuery().eq('parent_uid',family).limit(21),20);
    rows.filter(r=>!sibling||r.child_uuid!==selected!.child).forEach(accept);
  }else{
    const rows=selected!.child?await t.rows(()=>childQuery().eq('child_uuid',selected!.child!).limit(2),1):
      await t.rows(()=>parentQuery().eq('uid',selected!.parent).limit(2),1);
    check(rows.length===1&&(!selected!.parent||person(rows[0]).parent===selected!.parent));
    accept(rows[0]);
  }
  t.progress('החיפוש בחווה הסתיים');
  const matches=found.some(x=>x.exact)?found.filter(x=>x.exact):found;
  if(matches.length!==1||!matches[0].exact||sibling){
    memory.pending=intent;
    if(!sibling)memory.person=undefined;
    reply.answer=!matches.length?'לא נמצאה התאמה בחווה הפעילה. נסי שם אחר.':
      matches.length>10?'נמצאו יותר מעשר התאמות. כתבי שם מלא.':'בחרי את הכרטיס המתאים כדי להמשיך.';
    if(matches.length>0&&matches.length<=10){
      const parents=[...new Set(matches.map(m=>m.person.parent))];
      const companions=await t.rows(()=>childQuery().in('parent_uid',parents).limit(101),100);
      for(const [i,m] of matches.entries()){
        const family=companions.filter(r=>r.parent_uid===m.person.parent&&r.child_uuid!==m.person.child)
          .slice(0,2).map(personName).join(', ');
        t.action((i+1)+' · '+(m.person.child?'ילד · ':'הורה · ')+m.name+(family?' · במשפחה '+family:''),
          {person:m.person,intent},true);
      }
    }
    return;
  }
  const {person:p,name}=matches[0];
  memory.person=p;
  memory.pending=undefined;
  memory.period=intent.period;
  if(p.child)t.action('כרטיס ילד · '+name,{person:p,destination:{screen:'children',childId:p.child}});
  t.action('כרטיס הורה'+(!p.child?' · '+name:''),{person:p,destination:{screen:'parents',parentUid:p.parent}});
  reply.verifiedFacts.push({label:p.child?'ילד':'הורה',value:name});
  reply.answer='נמצא כרטיס מתאים בחווה הפעילה.';
  reply.suggestedQuestions=['כמה שיעורים היו לו החודש?','כמה הוא צריך לשלם?'];
  return p;
}
