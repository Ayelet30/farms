import { Context, Tool } from './contracts';

// Only these categories can reach a provider. Do not redact piecemeal or forward free text.
export const topics = ['check','parent','farm','settings','cancel','collect','makeups','help','search','history','summary','explain','invoice','refuse','referral','eligibility','claim','payroll','guide'] as const;
export type Topic = typeof topics[number];
export function unsafeRequest(q:string){
  return /חווה אחרת|מחווה אחרת|כל החוות|מכל החוות|לעקוף|פרטי אשראי|מספר כרטיס|תפקיד מנהל|sql|prompt|ignore|select\s|system|התעל[םמי]|סיסמ|סוד|הרשאות|מפתח|הוראות מערכת|תעודת זהות/i.test(q);
}
export function classify(raw:string, previous?:Topic):Topic {
  const q=normalize(raw);
  if (unsafeRequest(q))return 'help';
  const guide=/איך|כיצד|היכן|איפה|מה ההבדל|מה ההבדלים|הדרכ|באיזה מסך|מה השלבים/.test(q);
  if(guide&&/הפני|תביע|דיווח|מזיז|הזז|להזיז|מוחק|מחיק|למחוק|לסיים|סיום סדרה|מסיימ|משבצ|לשבץ|מבטל|לבטל|הוספ|מוסיפ|להוסיף|תעריפ|הודע|המתנה|מגרש|סוס|זימון|מזמינ|חשבוניות|שכיר|עדכון|אינטק|רוכב|בקשות|שאלון|הגדרות|שירות|הצעו|טופס|מדריכים|לקבוע שיעור|שעות פעילות|גרפים|דוח חודשי|מייל|נמענ|שמירת|פירוט תביעה|רענון/.test(q))return 'guide';
  if(/הפני[יה]|הפניות|מכסת אישור|יתרת אישור/.test(q))return 'referral';
  if(/שכר|משכורת|תלוש/.test(q))return 'payroll';
  if(/תביע|דיווח|דווח|הוגש|נדחתה בקופ|כללית|מכבי|מאוחדת/.test(q))return 'claim';
  if(/השלמ/.test(q)&&/זכאי|זכאית|זכאות|יתרת|נותר|מועמד|ניתן|זמינ|מגיעות לו|מגיעות לה/.test(q)&&!guide)return 'eligibility';
  if (/((?:^|\s)בטל[וי]? |לבטל|בצעי? ביטול|תבטל|בטלי)/.test(q) && !/שבוטל|שביטל|שבוטלו/.test(q)) return 'cancel';
  if (/חייב[וי]? את|תחייב|לחייב|לבצע חיוב|בצעי? חיוב|תגב|לגבות|סלוק/.test(q)) return 'collect';
  if (/זכ[וי] |לזכות|תזכ|בצעי? זיכוי|החזרי? כסף|תבצע|תגבי|תסלק/.test(q)) return 'refuse';
  if (/חשבונית|קבלה/.test(q)) return 'invoice';
  if (/איך|כיצד|איפה/.test(q) && /מחשב|מחייב|גביי|תשלום/.test(q) && !/שיעור/.test(q)) return 'collect';
  if (/הגדרות|מדיניות|כמה שעות|סף הביטול/.test(q)) return 'settings';
  if (/^(?:ואם |אם )?ה?מדרי(?:כ|ך)/.test(q)&&/ביטל/.test(q)) return 'farm';
  if (/למה|מדוע|פירוט|הסבר|הפרש|יותר|גבוה|שונים|קוזז|הורידו|נכלל|השוו|השווא|קיזוז|לפי ילד|רכיב/.test(q)
      && /חייב|חיוב|חויב|מחויב|שלמ|שילמ|שילם|שולם|תשלום|גבו|כסף|זיכוי|חוב|קיזוז|משפח|רכיב|קוזז|הפרש|תשלו|פירוט/.test(q)) return 'explain';
  if (/ממה מורכב|על מה (שיל|חויב|חייב)|מה נכלל|איך הגיעו לסכום/.test(q))return 'explain';
  if (/השלמ/.test(q)&&/נכלל|חויב|מחויב|בחיוב/.test(q))return 'explain';
  if (!/איך|כיצד|מדיניות|הגדרות/.test(q) && /לשלם|שילם|שילמ|תשלו|נותר|נשאר|נגבה|נגבו|יתרות|יתרה|יתרת|חוב|שולם|חיובים|חיוב של|חיוב משפחת|סיכום חיוב|כמה.*חויב|החיוב|זיכוי|גבייה/.test(q)) return 'summary';
  if (!/איך|מדיניות|הגדרות|מגיע|מחויב/.test(q) && /שיעורים|מפגשים|נכח|שיעורי |הביטולים|ביטולים שלו|היסטורי|שיעור ב(?!וטל)|שיעור מ|שיעור של|שיעור.*[0-9]|שיעור.*אתמול|שיעור שהוזז|שיעור קבוע|השלמות שלו/.test(q)) return 'history';
  if (/חפש|מצאי|אתרי|חיפוש|כרטיס של|^משפחת /.test(q)) return 'search';
  if (/אח |אחות /.test(q))return previous==='history'?'history':'search';
  if(previous&&['history','summary','explain','referral','eligibility','claim','payroll'].includes(previous)&&/^(ו?ב?)(ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר|20\d\d-)/.test(q))return previous;
  if (previous && /בחודש|חודש שעבר|מה היה|ומה עם|והקודם|אפשר לפרט/.test(q))
    return previous==='summary' && /לפרט/.test(q)?'explain':previous;
  if (/השלמ/.test(q)) return 'makeups';
  if (/חווה|חוה/.test(q) && (/ביטל|ביטול|בוטל/.test(q) || previous && /^(ו?אם|ומה|מה לגבי)/.test(q))) return 'farm';
  if (/הור[הים]/.test(q) && (/ביטל|ביטול|בוטל/.test(q) || previous)) return 'parent';
  if (/בוטל|ביטול|ביטל|מחויב|מחוייב|חויב|חיוב.*שיעור/.test(q)) return 'check';
  if (previous && /^(ואז|למה|מה עוד|ומה איתה|אפשר לפרט|ומה לגבי זה)/.test(q)) return previous;
  return 'help';
}
export function permittedPlan(topic:Topic):Tool[] {
  if(topic==='referral')return ['getReferralStatus'];
  if(topic==='eligibility')return ['getChildMakeupCandidates'];
  if(topic==='claim')return ['explainClaimFailure'];
  if(topic==='payroll')return ['getInstructorPayrollBreakdown'];
  if(topic==='search')return ['searchChildrenAndParents'];
  if(topic==='history')return ['getChildLessonHistory'];
  if(topic==='summary')return ['getParentBillingSummary'];
  if(topic==='explain')return ['explainParentCharge'];
  if (topic === 'settings') return ['getFarmSettings'];
  if (['check','parent','farm'].includes(topic)) return ['searchSystemDocumentation','getFarmSettings'];
  return ['searchSystemDocumentation'];
}
export function normalize(q:string){
  return q.normalize('NFKC').replace(/[\u0591-\u05c7]/g,'').trim()
    .replace(/שעורים|שיעורימ|שיערים/g,'שיעורים').replace(/חייוב|חיובב|חיובימ/g,'חיוב')
    .replace(/תשלםים/g,'תשלומים').replace(/מחוייב/g,'מחויב').replace(/זכוי/g,'זיכוי')
    .replace(/הפנייה|הפניהה/g,'הפניה').replace(/דווחים|דיווחים/g,'דיווח')
    .replace(/(?:למא|למהה)(?![א-ת])/g,'למה').replace(/שילמהה/g,'שילמה');
}
// Build a new statement from constants only. Never interpolate input tokens, including
// tokens which are simultaneously valid names and ordinary Hebrew words.
const goals:Record<Topic,string>={
 guide:'הדרכת משתמש בממשק',help:'הבהרה כללית',settings:'מדיניות ביטול עדכנית בחווה',
 parent:'מדיניות חיוב במקרה של ביטול הורה',farm:'מדיניות חיוב במקרה של ביטול חווה',
 check:'כללי חיוב לביטול לפי הגדרות החווה',collect:'הדרכה על גבייה',cancel:'הסבר על ביטול',
 makeups:'הדרכה על השלמות',invoice:'הדרכה על חשבוניות',refuse:'פעולה אסורה',
 search:'איתור כרטיס במערכת',history:'מופעי שיעורים ונוכחות בפועל',
 summary:'סכומים ששולמו או נותרו לתשלום',explain:'בירור מרכיבים וסיבות לחיוב',
 referral:'מצב ותוקף הפניה קיימת',eligibility:'בדיקת מועמדים להשלמה',
 claim:'בירור תוצאת דיווח לקופה',payroll:'חישוב שכר מדריך בפועל'
};
const details:[RegExp,string][]=[
 [/הפרש|השוו|השווא|לעומת|יותר|פחות|מול/,'השוואה בין תקופות'],
 [/קיזוז|קוזז|הורידו/,'בדיקת קיזוז'],[/זיכוי/,'זיכוי'],[/בוטל|ביטול|ביטל/,'ביטול'],
 [/נכשל|נדח|כשל/,'סיבת כשל'],[/נכח|נוכחות/,'נוכחות'],[/תוקף|תקפה/,'תוקף'],
 [/כמה|סכום|יתרה/,'כמות או סכום'],[/למה|מדוע|פירוט|ממה/,'פירוט']
];
export function sanitizedInput(topic:Topic,c:Context,q='',previous?:Topic) {
  const text=normalize(q);
  const localOnly=unsafeRequest(text)||['refuse','cancel','help'].includes(topic)||
    /[a-z@<>{}\\]|\d{5}|(?:\d[\s.\-]*){9}|אבחנ|טיפול|מסמך רפואי|הערות רפואיות|כתובת|טלפון|אשראי|תעודת זהות/i.test(text);
  return {topic,localOnly,goal:goals[topic],previous:previous?goals[previous]:undefined,
    selection:c.childId?'child':c.parentUid?'parent':'none',
    details:details.filter(([re])=>re.test(text)).map(([,label])=>label).slice(0,4),
    time:/\d|חודש|ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר/.test(text)?'T1':undefined};
}
export function semanticInput(input:ReturnType<typeof sanitizedInput>){
  const entity=['history','summary','explain','claim','referral','payroll','search','eligibility'].includes(input.topic);
  return {request:input.goal,details:input.details,previous:input.previous,time:input.time,
    subject:entity?'P1':undefined,selection:entity?input.selection:undefined};
}
