# ביטולים, השלמות והפרדה בין חוות | שלב שני | 17.12.2026

עדכון לאחר בדיקות ההשלמה זמין ב[דוח האימות המקומי](stage-two-verification.he.md). הדוח המעודכן כולל את שינויי ההרשאות, בדיקות הדיוור, מגבלות התשלום החד־פעמי והצעת הדחייה האטומית. התוצאות בהמשך מתארות את הסבב הקודם.

העבודה בוצעה בקוד המקומי בלבד. כל קובצי ה־SQL נמצאים בתיקיית התיעוד ומחוץ למסלול המיגרציות. לא בוצעה פריסה, לא הורץ SQL ולא נוצרו חיובים, זיכויים או הודעות אמיתיות. 141 הרשומות ההיסטוריות, מנגנון השכר ופונקציות החיוב החודשי נשארו ללא שינוי.

## מה יקרה בביטול חדש

| מצבו של הביטול | חיוב המקור | זכאות | חיוב של השלמה |
|---|---|---|---|
| הורה בבראשית אחרי הגדרה מפורשת של false | מסומן לחיוב גם לפני וגם אחרי הסף לפי הערכים שסופקו | כבויה, אלא אם המזכירה בחרה אחרת | לפי parent_makeup_is_billable |
| הורה בבראשית לפני עדכון הסכמה | מסומן לחיוב | בביטול בזמן ייתכן שתינתן זכאות מכוח מנגנון התאימות | לפי parent_makeup_is_billable |
| חופשה, מחלה, אישור היעדרות, שינוי זמינות והשבתה במסלולי הקוד המקומי של בראשית | פטור לפי farm_cancel_is_billable | יש זכאות לפי השדה החדש, ובתאימות לפי המכסה החיובית | לפי farm_makeup_is_billable |
| יום חופש של החווה | תלוי ב־create_farm_day_off_and_cancel_lessons | דרושה בדיקת הפונקציה והטריגרים | דרוש אימות במסד |

הטבלה מבוססת על הערכים שנמסרו. היא מתארת את סימון החריגה והמדיניות. גבייה בפועל, העברת חיוב למועד השלמה וזיכוי לאחר תשלום תלויים במנגנון החיובים וב־SQL.

- `functions/src/parent-cancellation.ts` מאחד את ההחלטה ביומן ובאישור בקשה. מועד הגשת הבקשה נלקח מ־created_at. ביומן המועד הקובע הוא קבלת פעולת האישור בשרת. התצוגה המקדימה משתמשת בשעון הדפדפן והשרת בודק מחדש. שוויון לסף נחשב ביטול בזמן. אם חל שינוי בערך שלא סומן ידנית, נדרש אישור מחדש. מועד שיעור מקומי שאינו קיים או דו־משמעי במעבר שעון נעצר לבדיקה.
- השדה החדש של ההורה חל כברירת מחדל על ביטול בזמן. נשמר הכלל הקיים שלפיו לביטול מאוחר אין זכאות אוטומטית. במצב תאימות בלבד משתמשים בהצעת ההשלמה ובמכסה חיובית של שיעורי השלמה של הילד לפי המופעים מתאריך תחילת החלון. אפס אינו שולל זכאות אוטומטית. את הגדרת החלון בפונקציות המסד נדרש עדיין לבדוק.
- כאשר parent_cancel_charge_timing הוא at_makeup, הסימון בעת הביטול הוא false וההודעה מתארת דחייה אם נקבע חיוב. לא נוספה פעולה פיננסית. נחוץ לבדוק כיצד נשמר ההבדל בין דחייה לבין פטור ידני לאחר שינוי הגדרות.
- `functions/src/farm-cancellation.ts` מעדיף את דגל החיוב המפורש, גם כשהוא false. היעד הישן משמש גיבוי. זכאות חווה מפורשת גוברת על המכסה. בסכמה ישנה נשמרה התאימות למכסה חיובית ולברירת המחדל הקודמת כאשר חסרות שתי המכסות. אם המכסה האפקטיבית אפס או אינה תקינה ואין דגל זכאות, הכנת הביטול המרוכז נעצרת לפני הכתיבה. בחווה כזו נדרשת הכרעה מפורשת.
- מסך הגדרות החווה מציג כל שדה רק כשהעמודה קיימת בתוצאה. NULL משאיר מצב תאימות. עדכון ההגדרות אינו משנה חריגות קיימות. מניעת דריסה בעת יצירת ביטול תלויה גם באינדקס ייחודי על lesson_id ו־occur_date. שיעור שהוזז או חריגה קיימת מופנים לבדיקת מזכירה.
- `functions/src/replacement-request.ts` מאמת את מזהי הילד, השיעור, החריגה וסוג הסטטוס הממתין. אם נשלח תאריך מקור, גם הוא חייב להתאים. דחייה משנה סטטוס בלבד. בקשה ללא מזהה מקור מדויק דורשת בירור. באישור נבדקת הזכאות מחדש בעדכון מותנה לפני ניצולה.
- `appointment-scheduler` טוען מחדש הגדרות, מדריכים, ילדים ותוכניות תשלום ומסנן תוצאות שחזרו מחווה קודמת. למזכירה יש טווח חיפוש הניתן לשינוי. חיפוש ריק אינו כותב לחריגה. שמירת הזכאות אינה הוכחה לכך שכל פונקציות השיבוץ יכבדו אותה.
- הודעות ביטול משתמשות בדגלים שנשמרו. במיילים מרוכזים ההחלטה נקראת בנפרד לכל מופע. כשאין החלטה ודאית ההודעה מפנה למזכירות. הוסרו הבטחות גורפות לפטור ולחיוב שיעור חלופי.

## בקרת גישה

`functions/src/tenant-access.ts` מיישם את עקרונות resolveTenantAccess של השכר בקובץ נפרד. הוא בודק אסימון Firebase בקריאות HTTP, חברות פעילה ותפקיד, ומוודא התאמה לרשומת החווה ב־public.farms. אם נשלח רק שם סכמה נדרשת התאמה חד־משמעית לחווה הרשומה ולחברות הפעילה. קריאות פנימיות ממשיכות להשתמש באימות הסוד הקיים ובאימות הסכמה. ב־onCall נעשה שימוש בזהות המאומתת של Firebase.

| פעולה | הרשאה שנבחרה |
|---|---|
| אישורים ודחיות, ביטולי מדריך, הודעות משרד, גבייה מרוכזת וחשבוניות | secretary או admin |
| תביעות | גם manager, בדומה למסלול כללית הקיים |
| הקמת אמצעי תשלום | מזכירות ומנהל, הורה עבור עצמו או רוכב עצמאי עבור עצמו בהתאם לפעולה |
| חיבורי Gmail וקופות חולים | admin בחווה ובנוסף מגבלת המנהלים הקיימת |
| בדיקת מכבי | admin בחווה |
| הרשמה פומבית | נותרה מוגבלת למיפוי קודי החוות הקיים. פעולות ההחלטה דורשות הרשאה לחווה |
| עבודות מתוזמנות וסוכני אוטומציה | משתמשים בהקשר שרת או התקנת סוכן. לא שונה מנגנון השכר או החישוב החודשי |

קריאות מדפדפן או לקוחות ישנים שאינן שולחות אסימון, או פעולה של משתמש ללא תפקיד מתאים, עלולות להיחסם. נדרשת בדיקת הרשאות בסביבת בדיקות לשתי חוות כולל משתמש רב־תפקידי, תפקיד לא פעיל, החזרת אסימון מבוטל והחלפת חווה בזמן בקשה. הבדיקות המקומיות אינן בודקות את פריסת הסודות, RLS, או אימות עסקאות מול ספק הסליקה.

## SQL מוצע ותלויות

1. [שאילתות קריאה](00-cancellation-inspection.select.sql) מוציאות את ההגדרות הקיימות של הפונקציות, המבט, הטריגרים, העמודות, האינדקסים וההרשאות.
2. [הגדרות זכאות](01-cancellation-settings.proposed.sql) מוסיפות שתי עמודות ללא ערך גורף ומאתחלות רק ערכים ריקים בסכמת בראשית. בחוות נוספות יש לבחון רק את הוספת העמודות ולקבוע את הערכים בנפרד.
3. [תיעוד אישור ידני](02-manual-makeup.proposed.sql) הוא הצעה לאישור נפרד. דגל בודד אינו מספק מידע מי החליט ומתי. מוצע לשמור רשומה מוגנת לפי מזהה חריגה, עם החלטה, מזהה המזכירה וזמן. אסור להסיק מההגדרות של היום מי אישר בעבר. יש לשלב את ההחלטה בחיפוש ובשיבוץ לאחר אימות הבעלות. ההחרגה תחול רק על מכסה וחלון זכאות.
4. [אישור אטומי](03-replacement-approval.proposed.sql) הוא טיוטה לשני סוגי הבקשות, עם נעילה, קריאה לפונקציית השיבוץ המתאימה, אימות יצירת השיעור, שמירת חיוב המקור ועדכון הבקשה. יש לאמת טיפוסים, התנהגות בסטטוס ממתין, החזרת מזהה ואופן קביעת תפוסת היעד. יש לוודא שכל המסלולים חולקים מנגנון נעילה ומונעים חפיפה, מדריך לא זמין ושיבוץ כפול. אין להפעיל את הטיוטה כפי שהיא.

לפני שילוב ה־RPC יש לבדוק גם כשל אחרי כל אחת מהכתיבות, שני אישורים בו־זמנית, דחייה מול אישור במקביל, ביטול זכאות בזמן בקשה והזמנת המקום האחרון. פעולות האישור, הדחייה, יצירת הבקשה וביטול באמצעות בקשה עדיין כוללות מספר כתיבות. כשל ביניהן עלול להשאיר בקשה ממתינה לאחר שינוי מקור או מקור מנוצל ללא שיעור. לא בוצעה השלמה אוטומטית של פעולות כאלה.

## אימות מקומי

| בדיקה | תוצאה |
|---|---|
| TypeScript לאפליקציה עם noEmit | עבר |
| בניית Firebase Functions | עברה |
| בדיקות Node של מדיניות ביטול, ביטולי חווה, חיובים ותביעות | 43 מתוך 43 עברו |
| בדיקות Angular ב־ChromeHeadless בתשע חבילות בדיקה | 68 מתוך 68 עברו |
| בניית Angular מלאה | עברה. אזהרות תקציב CSS קיימות במסך הילדים וביומן |
| git diff --check | עבר. Git דיווח על המרת סופי שורה עתידית בקובץ הבדיקות של ההערות |

הבדיקות כוללות חציית שעון קיץ וחורף בירושלים, סף מדויק, דחיית חיוב, הגדרה חסרה מול false מפורש, שינוי חווה בזמן טעינה, דחיית בקשה לפי מזהה, שמירת בחירה ידנית ותחרות בין פעולות. בדיקות השלב הראשון שייחסו למכסה אפס משמעות של היעדר זכאות הותאמו לאפיון החדש. הן בודקות כעת שלילה מפורשת לצד אפס. אין כאן אימות מול Supabase, Firebase פרוס, ספק דיוור או סליקה.

## קבצים שנערכו בשלב השני

- [docs/00-cancellation-inspection.select.sql](../docs/00-cancellation-inspection.select.sql)
- [docs/01-cancellation-settings.proposed.sql](../docs/01-cancellation-settings.proposed.sql)
- [docs/02-manual-makeup.proposed.sql](../docs/02-manual-makeup.proposed.sql)
- [docs/03-replacement-approval.proposed.sql](../docs/03-replacement-approval.proposed.sql)
- [functions/src/approve-add-child-and-notify.ts](../functions/src/approve-add-child-and-notify.ts)
- [functions/src/approve-instructor-day-off-and-notify.ts](../functions/src/approve-instructor-day-off-and-notify.ts)
- [functions/src/approve-remove-child-and-notify.ts](../functions/src/approve-remove-child-and-notify.ts)
- [functions/src/approveCancelOccurrenceAndNotify.ts](../functions/src/approveCancelOccurrenceAndNotify.ts)
- [functions/src/approveFillInAndNotify.ts](../functions/src/approveFillInAndNotify.ts)
- [functions/src/approveMakeupLessonAndNotify.ts](../functions/src/approveMakeupLessonAndNotify.ts)
- [functions/src/auto-reject-and-notify.ts](../functions/src/auto-reject-and-notify.ts)
- [functions/src/automation/clalitjobs.ts](../functions/src/automation/clalitjobs.ts)
- [functions/src/automation/maccabiJobs.ts](../functions/src/automation/maccabiJobs.ts)
- [functions/src/cancellation-policy.spec.ts](../functions/src/cancellation-policy.spec.ts)
- [functions/src/clalit-claims.ts](../functions/src/clalit-claims.ts)
- [functions/src/connectGmailForFarm.ts](../functions/src/connectGmailForFarm.ts)
- [functions/src/connectHmoForFarm.ts](../functions/src/connectHmoForFarm.ts)
- [functions/src/deactivate-instructor-and-cancel-future-lessons.ts](../functions/src/deactivate-instructor-and-cancel-future-lessons.ts)
- [functions/src/email-builders/send-availability-lesson-action-email.ts](../functions/src/email-builders/send-availability-lesson-action-email.ts)
- [functions/src/email-builders/send-cancel-occurrence-decision-email.ts](../functions/src/email-builders/send-cancel-occurrence-decision-email.ts)
- [functions/src/email-builders/send-instructor-day-off-decision-email.ts](../functions/src/email-builders/send-instructor-day-off-decision-email.ts)
- [functions/src/email-builders/send-secretary-cancel-occurrence-email.ts](../functions/src/email-builders/send-secretary-cancel-occurrence-email.ts)
- [functions/src/email.ts](../functions/src/email.ts)
- [functions/src/farm-cancellation-mail.ts](../functions/src/farm-cancellation-mail.ts)
- [functions/src/farm-cancellation.spec.ts](../functions/src/farm-cancellation.spec.ts)
- [functions/src/farm-cancellation.ts](../functions/src/farm-cancellation.ts)
- [functions/src/index.ts](../functions/src/index.ts)
- [functions/src/notify-availability-lesson-action.ts](../functions/src/notify-availability-lesson-action.ts)
- [functions/src/notify-single-lesson-approved.ts](../functions/src/notify-single-lesson-approved.ts)
- [functions/src/notify-single-lesson-rejected.ts](../functions/src/notify-single-lesson-rejected.ts)
- [functions/src/notifySeriesApproved.ts](../functions/src/notifySeriesApproved.ts)
- [functions/src/notifySeriesRejected.ts](../functions/src/notifySeriesRejected.ts)
- [functions/src/notifyUser.ts](../functions/src/notifyUser.ts)
- [functions/src/parent-cancellation.ts](../functions/src/parent-cancellation.ts)
- [functions/src/preview-instructor-deactivation-impact.ts](../functions/src/preview-instructor-deactivation-impact.ts)
- [functions/src/publicSignup.ts](../functions/src/publicSignup.ts)
- [functions/src/reject-add-child-and-notify.ts](../functions/src/reject-add-child-and-notify.ts)
- [functions/src/reject-instructor-day-off-and-notify.ts](../functions/src/reject-instructor-day-off-and-notify.ts)
- [functions/src/rejectCancelOccurrenceAndNotify.ts](../functions/src/rejectCancelOccurrenceAndNotify.ts)
- [functions/src/rejectFillInAndNotify.ts](../functions/src/rejectFillInAndNotify.ts)
- [functions/src/rejectMakeupLessonAndNotify.ts](../functions/src/rejectMakeupLessonAndNotify.ts)
- [functions/src/rejectRemoveChildAndNotify.ts](../functions/src/rejectRemoveChildAndNotify.ts)
- [functions/src/replacement-request.ts](../functions/src/replacement-request.ts)
- [functions/src/rider-service-request-decision.ts](../functions/src/rider-service-request-decision.ts)
- [functions/src/secretary-cancel-occurrence-and-notify.ts](../functions/src/secretary-cancel-occurrence-and-notify.ts)
- [functions/src/secretary-create-instructor-day-off-and-notify.ts](../functions/src/secretary-create-instructor-day-off-and-notify.ts)
- [functions/src/send-farm-day-off-cancellation-emails.ts](../functions/src/send-farm-day-off-cancellation-emails.ts)
- [functions/src/tenant-access.ts](../functions/src/tenant-access.ts)
- [functions/src/tranzila.ts](../functions/src/tranzila.ts)
- [functions/src/tranzilaInvoices.ts](../functions/src/tranzilaInvoices.ts)
- [src/app/appointment-scheduler/appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html)
- [src/app/appointment-scheduler/appointment-scheduler.component.ts](../src/app/appointment-scheduler/appointment-scheduler.component.ts)
- [src/app/core/http/auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts)
- [src/app/pages/Notes/note.component.spec.ts](../src/app/pages/Notes/note.component.spec.ts)
- [src/app/pages/claims-page/claims-page.component.spec.ts](../src/app/pages/claims-page/claims-page.component.spec.ts)
- [src/app/pages/claims-page/claims-page.component.ts](../src/app/pages/claims-page/claims-page.component.ts)
- [src/app/pages/farm-settings/farm-settings.component.html](../src/app/pages/farm-settings/farm-settings.component.html)
- [src/app/pages/farm-settings/farm-settings.component.ts](../src/app/pages/farm-settings/farm-settings.component.ts)
- [src/app/pages/schedule/secretary-schedule/secretary-schedule.html](../src/app/pages/schedule/secretary-schedule/secretary-schedule.html)
- [src/app/pages/schedule/secretary-schedule/secretary-schedule.ts](../src/app/pages/schedule/secretary-schedule/secretary-schedule.ts)
- [src/app/pages/secretary-payments/secretary-payments.component.ts](../src/app/pages/secretary-payments/secretary-payments.component.ts)
- [src/app/services/farm-settings.service.spec.ts](../src/app/services/farm-settings.service.spec.ts)
- [src/app/services/farm-settings.service.ts](../src/app/services/farm-settings.service.ts)
