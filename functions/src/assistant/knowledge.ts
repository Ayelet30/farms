import type { Screen } from './contracts';
import type { Topic } from './privacy';

interface Article { title:string; text:string; target:Screen; revision:string; source:string; }
const child = {
  title:'שיעורים בכרטיס ילד', target:'children',revision:'1 · 31.12.2026',
  source:'secretary-children.component.html',
  text:'בכרטיס הילד בחרי את תקופת השיעורים ואתרי את השיעור לפי התאריך. הסימון ״מחויב״ מציין אם יש לחייב. בעמודות ״חיוב מקורי״ ו״מצב כספי״ אפשר לבדוק את שורת החיוב ואת מצב החיוב המשפחתי. סימון לחיוב אינו אישור שהתשלום התקבל.',
} satisfies Article;
const articles:Partial<Record<Topic,Article>> = {
  refuse:{...child,title:'פעולות כספיות',text:'אין לי אפשרות לבצע חיוב, זיכוי או החזר. אפשר לבדוק את פירוט החיוב הקיים.'},
  invoice:{...child,title:'מסמכי תשלום',source:'secretary-payments.component.html',target:'billing',
    text:'פתחי את מסך התשלומים, אתרי את התשלום לפי ההורה והתאריך ובדקי אם צורף מסמך. סימון סגירה בזיכוי לבדו אינו מעיד שנגבה כסף.'},
  check:child, parent:child, farm:child,
  cancel:{title:'ביטול שיעור בלוח',target:'schedule',revision:'1 · 31.12.2026',
    source:'secretary-schedule.html',
    text:'אין לי אפשרות לבצע ביטול. בלוח השיעורים בחרי את המופע המתאים ופתחי ״ביטול שיעור״. בדקי את התאריך, הילד וסימוני החיוב וההשלמה לפני אישור ידני.'},
  collect:{title:'ניהול חיובים',target:'billing',revision:'1 · 31.12.2026',
    source:'secretary-parent-billing.component.html',
    text:'אין לי אפשרות לחייב או לגבות תשלום. בניהול חיובים בחרי ״חישוב חיובים״ ובדקי את תאריך החישוב ואת המשפחות הכלולות. כשיש תצוגה מקדימה, בדקי אותה לפני אישור. שמירת החישוב וגבייה הן פעולות נפרדות.'},
  makeups:{...child,title:'בדיקת סימון להשלמה',
    text:'בכרטיס הילד בדקי את הסימון ״ניתן להשלמה״ לכל מופע. רשימת המועמדים לשיבוץ עלולה להחסיר ביטולי חווה ולכן אינה מספקת יתרת זכאות כוללת.'},
  help:{...child,title:'עזרה למזכירות',
    text:'אפשר לשאול על מדיניות ביטולים, על סימון ״מחויב״ בכרטיס ילד ועל השלבים לביטול ידני. אם השיעורים אינם נטענים, בדקי את טווח התאריכים ולחצי על ״רענון״.'},
};
export function searchSystemDocumentation(topic:Topic, billing:boolean):Article {
  if ((topic==='collect'||topic==='invoice') && !billing) return {...child,title:'הרשאות',text:'אין לי אפשרות לבצע חיוב. הדרכת גבייה אינה זמינה בהרשאות הנוכחיות.'};
  return articles[topic] ?? articles.help!;
}
