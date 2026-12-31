# Smart AI · משימות המשך לפיילוט הדרכה

31.12.2026 · הפריסה נעצרה לפני כל כתיבה לייצור. לא בוצעה בדיקה לאחר פריסה. אין להשתמש בעותק הבנייה הקודם להפצה. האישור הנוכחי מוגבל להדרכה בלבד ומחליף את סדר ההפעלה הרחב ב[נוהל הקודם](operations.he.md).

## מצב מעודכן לאחר בדיקות Firebase

- [x] סקריפט האימות משתמש בהתחברות Firebase CLI הקיימת. הבדיקות עברו ללא שינוי הרשאות, כללים או גרסאות. הסקריפט הקודם השתמש ב־gcloud והחזיר 403. מקור ההבדל בזכויות החשבונות לא הוכח.
- [x] ההשוואה בוצעה בקריאה בלבד. יש לאמת מחדש את הגרסה הפעילה ואת נקודת השחזור לפני כל חידוש של תהליך פריסה.
- [x] [בדיקת תוכן הבנייה](../../tests/assistant/match-hosting-build.cjs) על עותק נקי של 54fa711 אימתה גם את גרסת מסך התביעות הכוללת את b18dedc. בהשוואה ישירה התאימו 53 קבצים ולכן AllFilesMatch נשאר False. לאחר מיפוי חד־חד־ערכי של 131 שמות קבצים שנוצרו בבנייה והחלפת הפניות לשמות הממופים התאימו גיבובי 186 נכסים. גיבוב ngsw.json הציבורי אומת מול המטמון. תוכנו הושווה בנפרד לאחר התאמת זמן הבנייה, רשימות נכסים ממוינות וגיבובי הנכסים. מדובר בשקילות התוצר הנבדק, אין מזהה Git רשמי ב־Hosting. אין להחזיר את גרסת da7ca38.
- [x] כללי Firestore הפעילים במסד ברירת המחדל תואמים לקובץ שנבדק. [באמולטור](firestore-local.json) נחסמו 100 מתוך 100 ניסיונות לקוח. כיבוי בזמן שאלה חסם את המשכה. נבדקו גם כניסות מתחרות, שמירת שריון ישן וחסימת הוצאה.
- [x] בשרת רק searchSystemDocumentation מותר גם כשהדגלים האחרים דלוקים. הוסר נתיב הגדרות החווה. מותרות רק קריאות GET לאימות חווה, חברות ומודולים. אין חיבור למודל או תלות בסוד OpenAI בפונקציית ההדרכה. [מצב עשרת הכלים](payloads.json). הוקצה בעבר דולר אחד מתוך חמישה ונשארו 3.354945 דולר מקומיים. אין לבצע הקצאה חדשה.
- [x] בדיקת הגישה מתבצעת לפני הצגת לחצן בטא, בהמשך אחת לדקה ובכל שאלה. כיבוי חוסם את השרת מייד בבדיקת התצורה הבאה. הכפתור מוסתר בשלילת גישה, פקיעה או החלפת חשבון. בדיקת הגישה נספרת במגבלת הקצב. בדפדפן אין UID של בודקת בתצורה. הכניסה המיועדת היא דרך `/secretary#smart-ai`.
- [x] בדיקת הקיום של גרסאות הסודות החזירה ENABLED ל־SUPABASE_URL ול־SUPABASE_JWT_SECRET. לא נקראו ערכי הסודות. אין גרסה זמינה בשם SUPABASE_ANON_KEY. הממשק מעביר את מפתח anon הציבורי הקיים של האתר. השרת מאמת חתימה, תוקף, תפקיד ופרויקט, ומשתמש באסימון המשתמש להרשאות. אין שימוש במפתח שירות.
- [x] עברו 12 בדיקות שרת, 5 בדיקות השוואה ו־3 בדיקות ממשק. המועמד המקומי `tmp/smart-ai-uCSDXP` נבנה מארכיון 54fa711 עם רשימת קובצי העוזר בלבד ותלויות מקומיות קיימות. קובצי התביעות נבדקו מול Git. [רשימת המקורות](guidance-manifest.json) ו[גיבובי הבנייה](guidance-artifacts.json) שייכים למועמד בלבד. 190 קובצי Hosting ו־29 קובצי שרת ותצורה, יצוא יחיד. טעינת אתר ללא כניסה עברה ב־1440 וב־390 פיקסלים. לא נבדקה כניסה חיה. דגל productionVerified של המועמד נשאר כבוי משום שטרם פורסם ונבדק באתר.

### מצב בהקפאה

הפיילוט חסום עד לסגירת משימת P0 בתיקיית security/tenant-membership. התקבל אימות ראשוני לחשבון ולחווה. הבדיקה המשלימה אישרה שהרשאות הטבלה והמודולים רחבות מדי. אין לשמור כאן מזהי חשבון, מסמכי הגדרות אמיתיים או תוצאות גולמיות.

האישור הנקודתי הקודם ל־roles/run.invoker חל על הפונקציה החדשה בלבד ובכפוף לאימות זהות והרשאה בשרת. לא הוחל שינוי. בשלב זה לא מבצעים פריסה, הפעלה, שינוי הרשאות או התקנת SQL. ההנחיות בהמשך הן תיעוד היסטורי.

### Supabase

אם ממצאי הבדיקה הקודמת אינם זמינים, להריץ ב־SQL Editor את הבדיקה המצומצמת הבאה. היא קוראת מטא־נתונים של שני מקורות הזדהות ופונקציית מודולים אחת, ללא הפעלתה. אין צורך לקרוא טבלאות של ילדים, תביעות או חיובים.

```sql
WITH required(rel, cols) AS (VALUES
  ('farms', ARRAY['id','schema_name']),
  ('tenant_users', ARRAY['tenant_id','uid','is_active','role_in_tenant'])
), relations AS (
  SELECT r.rel, c.relrowsecurity AS rls, c.relkind,
    has_schema_privilege('authenticated','public','USAGE') AS schema_ok,
    NOT EXISTS (
      SELECT 1 FROM unnest(r.cols) AS col(k)
      LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=k
        AND a.attnum>0 AND NOT a.attisdropped
      WHERE a.attnum IS NULL OR
        has_column_privilege('authenticated',c.oid,a.attnum,'SELECT') IS NOT TRUE
    ) AS readable,
    has_any_column_privilege('authenticated',c.oid,'INSERT,UPDATE')
      OR has_table_privilege('authenticated',c.oid,'DELETE') AS write_grants,
    (SELECT count(*) FROM pg_policies
     WHERE schemaname='public' AND tablename=r.rel) AS policies
  FROM required r LEFT JOIN pg_class c ON c.relnamespace='public'::regnamespace
    AND c.relname=r.rel
), features AS (
  SELECT pg_get_function_identity_arguments(p.oid) AS args,
    pg_get_function_result(p.oid) AS result_type, p.provolatile, p.prosecdef,
    has_function_privilege('authenticated',p.oid,'EXECUTE') AS executable,
    md5(pg_get_functiondef(p.oid)) AS definition_hash
  FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.prokind='f'
    AND p.proname='get_enabled_features_for_schema'
)
SELECT (SELECT jsonb_agg(r) FROM relations r) AS access_sources,
       (SELECT jsonb_agg(f) FROM features f) AS modules_rpc,
       (SELECT rolsuper OR rolbypassrls FROM pg_roles
        WHERE rolname='authenticated') AS bypass_rls;
```

ספירת מדיניות ומענקים אינה מוכיחה שמירת גבולות החווה. לבדוק מקומית שהמדיניות מונעת שינוי עצמי של תפקיד או שיוך, ושהפונקציה ותלויותיה קוראות רק מודולים מורשים. לאחר בדיקת המדיניות, לאמת את החשבון המיועד ב[מקטע 5 בלבד](verify-readonly.sql) עם ה־UID בממשק המוגן. נדרשות חווה אחת וחברות פעילה אחת בתפקיד מזכירה. אין לשתף את ה־UID, מזהה החווה, תנאי המדיניות או גוף הפונקציה בצ׳אט.

## סדר המשך לאחר הסרת החסמים

- [ ] לבדוק שהמהדורה הפעילה לא השתנתה. הפקודה `& .\tests\assistant\verify-production-readonly.ps1 -Scope All | Format-List *` קוראת מטא־נתונים ומצב מסמכי הפיילוט בפרויקט הקבוע. להשוות מחדש לפני הפצה, כולל כללים, נתיבים וגיבובים. בעותק המקומי הנוכחי בדיקת השקילות הנפרדת היא `node.exe tests/assistant/match-hosting-build.cjs tmp/smart-reference-sxJal7 tmp/assistant-ngsw-<verified-version>.json`. אין להשתמש בה אם המטמון, המהדורה או קובצי הבסיס השתנו.
- [ ] לאחר אימות המשתמשת בלבד להכין במסוף המוגן [תצורה כבויה](config.example.json) ו[מונה](meter.example.json) אם עדיין חסרים. לשמור שם בלבד את מזהי החווה והחשבון. לא לדרוס מונה, לא להפעיל modelEnabled, funded או settingsVerified. להגדיר פקיעה קצרה ורק את כלי ההדרכה. אין להפעיל לפני אימות הרשאות מלא.
- [ ] לארוז בעותק מבודד ללא קישורי תיקיות פיתוח ולוודא התאמה לרשימת התוצרים. לפרסם קודם את הפונקציה כשהפיילוט כבוי, לבדוק סירוב ללא הרשאה ורק אז לפרסם Hosting. אין להפעיל את סקריפט הפריסה הכללי של הפרויקט.
- [ ] לאמת לאחר הפעלה הדרכה וקישור, היעדר גישה דרך משתמשת אחרת או חווה אחרת, חסימת מידע עסקי, תקינות תביעות, כיבוי מרחוק ואפס שימוש במודל. במקרה תקלה לכבות ולחזור למהדורה המאומתת.

## לאחר הפיילוט

- [ ] לחזור ל[ניתוח הניתוב והפרטיות](routing.he.md), לפתור את שני כשלי ההכללה ולבחון את רף 95% עם מערך עיוור חדש ועם OpenAI על דוגמאות סינתטיות בלבד. לשמור על [תוצאות המקור](baseline/SHA256SUMS) ועל [ההרצות החוזרות](rerun/report-mock.he.md).
- [ ] להשלים את 355 הפקדים ללא הדרכה בבסיס הקודם, לעדכן ספירה לפי הגרסה הפעילה ולאמת הוראות, תנאים וקישורים במסכים משולבים.
- [ ] לחזור ל[טבלאות האימות](tools.he.md) לכל אחד מתשעת הכלים. להשלים בנפרד בדיקות RLS, התאמה למקורות, חיובים וקיזוזים, הפניות, דיווחים ושכר. אין להציג יתרת השלמות ללא מקור מוסמך.
- [ ] להשלים בדיקת פרטיות ואישור לפני הרחבת המידע לספק, בדיקות אותנטיות של עלות, זמני תגובה, שריונים ומשוב ללא תוכן אישי. להשלים בדיקות שירות ברקע, טעינה אחרי עדכון ונייד. כל הרחבת תפקיד או כלי תיבחן בנפרד.
