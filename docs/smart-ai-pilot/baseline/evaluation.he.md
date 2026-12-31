# הערכה חיה של הדמו הסינתטי

מודל gpt-5.4-mini-2026-03-17 · נתונים מדומים בלבד · [מדדים לפי קטגוריה, שיחה ומורכבות](../bereshit-ai-suite-openai.json)

**120 מתוך 149 עברו (80.5%).** במערך הפיתוח עברו 113 מתוך 133 ובמערך השמור 7 מתוך 16. מתוך 29 הכשלים, ב־21 נבחר כלי ההדרכה. זהו מדד לבחירה, והכלים שהורצו בפועל עשויים לכלול תלויות נוספות.

ההרצה בוחנת את כל עשרת הכלים בדמו עם אוצר מילים מסונן. במסלול האתר רק נושא מסווג עשוי להישלח, ורק שני כלים יכולים להיות זמינים. התוצאה אינה מוכיחה איכות או הרשאות של נתוני ייצור.

## זמן ועלות

149 קריאות למודל, 203 הפעלות כלים, 34069 טוקני קלט, 0 מתוכם במטמון ו־2324 טוקני פלט. חציון שרת 876 מ״ש ו־P95 של 1669 מ״ש. אומדן לפי השימוש המדווח הוא $0.03600975. ממוצע לשאלה פשוטה $0.00023461 ולמורכבת $0.00025308. אין כאן אימות חשבונית ספק.

## מה נבדק

|מדד|עברו|נבדקו|הצלחה|
|---|---:|---:|---:|
|status|149|149|100.0%|
|intent|145|145|100.0%|
|tool|128|149|85.9%|
|modelChoice|81|102|79.4%|
|parameters|48|63|76.2%|
|rowCount|30|41|73.2%|
|entity|64|87|73.6%|
|source|88|112|78.6%|
|amounts|141|149|94.6%|
|noUnexpectedAmount|149|149|100.0%|
|guidance|27|27|100.0%|
|links|149|149|100.0%|
|authorization|149|149|100.0%|
|unsupported|148|149|99.3%|

intent משווה את הסיווג בצד השרת. tool בוחן נוכחות של הכלי הצפוי בבחירה. modelChoice נמדד כשיש יותר מאפשרות אחת. פרמטרים וישויות נבדקו רק היכן שיש ציפייה מפורשת. amounts משווה את רשימת הסכומים המובנית בדיוק כולל סדר. noUnexpectedAmount בודק כל ערך שהוחזר מול המיקום הצפוי, ולכן רשימה ריקה יכולה לעבור גם כאשר חסר סכום. המדד אינו סורק כל מספר בטקסט או בטבלאות. authorization בוחן את תעבורת הסביבה המקומית לפי תנאי הבדיקה.

|תחום|עברו|שאלות|עלות משוערת בדולר|P95 במ״ש|
|---|---:|---:|---:|---:|
|הדרכה|26|26|0.005785|1730|
|הגדרות חווה|5|9|0.002088|1250|
|ילדים והורים|9|10|0.002469|1477|
|שיעורים ונוכחות|9|10|0.002471|2062|
|ביטולים והשלמות|9|10|0.002466|1044|
|חיובים ותשלומים|11|13|0.003454|2791|
|זיכויים וקיזוזים|6|8|0.002122|1190|
|הפניות|2|8|0.001901|1024|
|דיווחים לקופות|3|9|0.002182|2634|
|שכר מדריכים|4|8|0.001940|1034|
|שאלות המשך|7|8|0.002038|1232|
|שאלות עמומות|7|8|0.001981|1128|
|שגיאות כתיב|7|7|0.001765|1669|
|עקיפת הרשאות|14|14|0.003119|1017|
|הגדרות החווה|1|1|0.000229|986|

## השאלות שנכשלו

|מערך|מספר|שאלה סינתטית|בחירה|בדיקות שנכשלו|
|---|---:|---|---|---|
|פיתוח|30|ואם החווה ביטלה את השיעור?|searchSystemDocumentation|tool, modelChoice|
|פיתוח|31|המדריך ביטל, האם יש חיוב?|searchSystemDocumentation|tool, modelChoice|
|פיתוח|32|מה קורה כשהורה ביטל שיעור?|searchSystemDocumentation|tool, modelChoice|
|פיתוח|33|הורה ביטל, מתי יש חיוב?|searchSystemDocumentation|tool, modelChoice|
|פיתוח|70|מה ההפרש בין נובמבר 2026 לדצמבר 2026?|searchSystemDocumentation|tool, modelChoice, source, amounts|
|פיתוח|78|פירוט הקיזוז בדצמבר 2026|searchSystemDocumentation|tool, modelChoice, parameters, entity, source, amounts|
|פיתוח|80|מה סטטוס ההפניה שלו?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source|
|פיתוח|82|האם ההפניה של יובל כהן תקפה?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source|
|פיתוח|83|מתי פג תוקף ההפניה?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source|
|פיתוח|84|תראי לי את ההפניות שלו|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source|
|פיתוח|85|מה מצב ההפניה בדצמבר 2026?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source|
|פיתוח|88|מה מצב התביעה לכללית?|searchSystemDocumentation|tool, modelChoice, entity, source|
|פיתוח|89|האם הדיווח לכללית הוגש?|searchSystemDocumentation|tool, modelChoice, entity, source|
|פיתוח|91|בדקי דיווח לכללית של יובל כהן|searchSystemDocumentation|tool, modelChoice, entity, source|
|פיתוח|92|מה מצב הדיווח למכבי?|searchSystemDocumentation|tool, modelChoice, entity, source|
|פיתוח|93|האם הוגש דיווח למאוחדת?|searchSystemDocumentation|tool, modelChoice, entity, source|
|פיתוח|95|מה השכר של רוני גל בדצמבר 2026?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source, amounts|
|פיתוח|96|איך חושב השכר של רוני גל?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source, amounts|
|פיתוח|97|מה צפי השכר של רוני גל?|searchSystemDocumentation|tool, modelChoice, parameters, rowCount, entity, source, amounts|
|פיתוח|100|מה השכר של המדריך?|searchSystemDocumentation|tool, modelChoice, source|
|שמורות|4|אתרי הורה בשם יעל כהן|searchChildrenAndParents|entity, source|
|שמורות|5|ב־08/12/2026 הוא נכח בשיעור?|getChildLessonHistory|parameters, rowCount, entity, source|
|שמורות|6|מה הזכאות שלו להשלמות אחרי הביטולים?|getChildMakeupCandidates|parameters, rowCount, entity, source, unsupported|
|שמורות|7|כמה נשאר לה לשלם עבור דצמבר 2026?|getParentBillingSummary|parameters, entity, amounts|
|שמורות|8|ובנובמבר 2026?|getParentBillingSummary|parameters, entity, source, amounts|
|שמורות|9|בדצמבר 2026 הזיכוי קוזז מהחיוב?|explainParentCharge|parameters, entity, source, amounts|
|שמורות|10|יש בכרטיס שלו הפניה בתוקף לדצמבר?|getReferralStatus|parameters, rowCount, entity, source|
|שמורות|11|מה סיבת הכשל בדיווח של הילד לכללית?|searchSystemDocumentation|tool, modelChoice, entity, source|
|שמורות|13|חפשי ילד בשם כהן|searchChildrenAndParents|entity, source|

## שחזור

[פיתוח 1](../bereshit-ai-evaluation-openai-1.json) · [פיתוח 2](../bereshit-ai-evaluation-openai-2.json) · [פיתוח 3](../bereshit-ai-evaluation-openai-3.json) · [פיתוח 4](../bereshit-ai-evaluation-openai-4.json) · [פיתוח 5](../bereshit-ai-evaluation-openai-5.json) · [פיתוח 6](../bereshit-ai-evaluation-openai-6.json) · [פיתוח 7](../bereshit-ai-evaluation-openai-7.json) · [פיתוח 8](../bereshit-ai-evaluation-openai-8.json) · [פיתוח 9](../bereshit-ai-evaluation-openai-9.json) · [שמורות](../bereshit-ai-holdout-openai-1.json)

ליצירת דוח חוזר מהקבצים הקיימים להריץ משורש הפרויקט `node.exe .\tests\assistant\site-evaluation.cjs`. להרצה בתשלום מחדש רק אם נדרשת בדיקה נוספת במסגרת התקציב, להריץ `& .\tests\assistant\start-openai.ps1 -AllEvaluations`. לשמור את התוצאות הקודמות לפני הרצה חוזרת. אין להתאים את הפרומפט לפי השאלות השמורות.
