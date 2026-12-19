# ביטולי חווה — בדיקת תלויות ב־Supabase והצעה לשלב הבא

השאילתות לקריאה בלבד. יש להריץ כל שאילתה בנפרד כדי לקבל את כל התוצאות בעורך SQL של Supabase. הן מיועדות לסכמה `bereshit_farm` ולפונקציות משותפות. אין כאן מיגרציה.

## הגדרות הפונקציות הקיימות וכל החתימות שלהן

```sql
SELECT n.nspname AS schema_name, p.proname AS function_name,
       pg_get_function_identity_arguments(p.oid) AS arguments,
       pg_get_functiondef(p.oid) AS definition
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname IN ('bereshit_farm', 'public')
  AND p.prokind IN ('f','p')
  AND (p.proname IN ('create_farm_day_off_and_cancel_lessons', 'payroll_cancel_for_dayoff')
       OR p.prosrc ILIKE '%payroll_cancel_for_dayoff%'
       OR p.prosrc ILIKE '%lesson_occurrence_exceptions%')
ORDER BY 1, 2, 3;
```

## טריגרים ומימושיהם, גם אם פונקציית הטריגר בסכמה אחרת

```sql
SELECT c.relname, t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) AS trigger_definition,
       pg_get_functiondef(t.tgfoid) AS function_definition
FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'bereshit_farm' AND NOT t.tgisinternal
  AND c.relname IN ('instructor_unavailability', 'farm_days_off', 'lessons',
                    'instructors', 'secretarial_requests', 'lesson_occurrence_exceptions')
ORDER BY 1, 2;
```

## תצוגת המופעים, האינדקס הייחודי והרשאות

```sql
SELECT c.relname, pg_get_viewdef(c.oid, true) AS definition
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'bereshit_farm' AND c.relname = 'lessons_occurrences'
  AND c.relkind IN ('v','m');
```

```sql
SELECT indexname, indexdef FROM pg_indexes
WHERE schemaname = 'bereshit_farm' AND tablename = 'lesson_occurrence_exceptions';
```

```sql
SELECT c.relname, c.relrowsecurity, p.policyname, p.roles, p.cmd, p.qual, p.with_check
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_policies p ON p.schemaname = n.nspname AND p.tablename = c.relname
WHERE n.nspname = 'bereshit_farm' AND c.relname IN ('lesson_occurrence_exceptions', 'farm_settings');
```

## שמות השדות וההגדרות של החווה

```sql
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'bereshit_farm'
  AND table_name IN ('farm_settings', 'lesson_occurrence_exceptions', 'lessons_occurrences')
  AND (column_name LIKE '%makeup%' OR column_name LIKE '%cancel%'
       OR column_name IN ('is_billable', 'status', 'original_occur_date', 'occur_date', 'updated_at'))
ORDER BY 1, 2;
```

```sql
SELECT kv.key, kv.value
FROM (SELECT * FROM bereshit_farm.farm_settings ORDER BY updated_at DESC LIMIT 1) AS s
CROSS JOIN LATERAL jsonb_each(to_jsonb(s)) AS kv
WHERE kv.key LIKE '%makeup%' OR kv.key LIKE 'farm_cancel%'
ORDER BY 1;
```

## הצעה בלבד, בכפוף להגדרות שיתקבלו

1. לאמת שקיים אינדקס ייחודי שאפשר להשתמש בו עם `ON CONFLICT (lesson_id, occur_date)` בכל סכמה. אם חסר, לבדוק קודם כפילויות בנפרד. אין למזג רשומות היסטוריות אוטומטית.
2. לרכז את רישום ההיעדרות וביטול המופעים בטרנזקציה אחת בסכמה המורשית. כל מסלול מתחרה יצטרך להשתמש באותו מנעול לפי חווה, שיעור ותאריך מקורי. אחרי הנעילה יש לאמת מחדש את הילד, המדריך, התאריך בפועל, הסטטוס, בקשות פעילות וניצול קודם. במקרה של תאריכים דו־משמעיים יש לדווח על דילוג.
3. לוודא מול הטריגרים מי אחראי ליצירת הביטול. לקבוע את שני הדגלים רק ביצירה ולהחזיר מזהי מופעים שנוצרו באותה פעולה, גם אם טריגר יצר אותם. כך ניתן לתאם הודעות בלי לשלוח פעמיים. לשמור על מנגנון השכר הקיים.
4. בתצוגה לתת קדימות לערכים השמורים, גם לערכי false ובחופשת חווה. אם חופשה מיוצגת רק על ידי חישוב בזמן קריאה, לשמור במועד יצירת ביטול חדש את ערכי אותה עת. לבדוק מה קורה בהסרת חופשה כשקיימת החלטה ידנית.
5. בשמירה ידנית לאכוף במסד הרשאת חווה ותפקיד, לוודא זהות וסטטוס תחת אותה נעילה ולעדכן רק את העמודה שנבחרה בתנאי שהערך הקודם עדיין תואם. אין לחשב מחדש מדיניות בשמירה.
6. לאמת בסביבת בדיקות עם שני חיבורים מקבילים, שתי חוות והגדרות הפוכות. לבדוק ביטול כפול, הזזה, ניצול או בקשה פעילה, שמירה ידנית במקביל וקריאה חוזרת אחרי שינוי ההגדרות. לוודא גם שמספר ההודעות תואם לביטולים החדשים.
