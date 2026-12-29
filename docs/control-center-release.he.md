# חבילת מרכזי בקרה · הוראות התקנה ופריסה

 **גרסת מועמדת בלבד.** הושלמה [בדיקת 147 רשומות קטלוג הייצור](control-center-compatibility.he.md). הבדיקה המשלימה זיהתה הרשאות קריאה ישירה החוסמות אישור פריסה. נדרש טיפול נפרד בהרשאות, אישור מפורש להתקנה ואימות תקין. אין לכלול פלט קטלוג עם הגדרות ייצור ב־Git.

## בדיקת המקורות והתקנה

1. לפני התקנה יש להריץ את [בדיקת ההרשאות לקריאה בלבד](control-center-access.sql) ולהשוות את הרשאות השימוש בסכמה, הקריאה הישירה ומדיניות השורות לממצאים. אין לכלול את קובץ הפלט ב־Git. היעדר מנגנון שכר בחווה משאיר את המדד לא זמין. אין להעתיק לחווה מנגנון מחווה אחרת.
2. לאחר אישור להתקנה להריץ את [קובץ ההתקנה היחיד](../sql/control-center.sql) ב־SQL Editor כיחידה אחת. הוא יוצר או מחליף את control_center_activity בלבד בסכמות עם מודול תפעולי מתאים. החווה ללא מודול נשארת ללא שינוי. ההרשאות בקובץ נוגעות לפונקציה זו בלבד. אין התקנה מחדש של מיגרציות 11–17.
3. להריץ את [שאילתת האימות לקריאה בלבד](../sql/control-center-verify.sql). להשוות את מספר השורות למספר החוות. OK מציין שבדיקות הקטלוג עברו. INACTIVE הוא דילוג על סכמה לא פעילה, CHECK_SERVICE_ACCESS מצביע על היעדר הרשאת שימוש בסכמה פעילה, CHECK_SCHEMA מצביע על סכמה חסרה או משותפת, CHECK_INSTALLATION על חתימה, שיוך או הרשאות שאינם תואמים, CHECK_DIRECT_READ על מסלול קריאה ישירה המחייב בירור, BLOCK_PAYROLL על מקור שכר פרטי שזמין לתפקיד לקוח, PAYROLL_UNAVAILABLE על מקור שכר חסר ו־CHECK_SOURCES על מקורות חסרים לפי המודולים. לברר כל חריגה לפני פריסה. בדיקת הקטלוג אינה בודקת נתוני אמת.
4. לוודא שהסודות SUPABASE_URL ו־SUPABASE_SERVICE_KEY לפי הקישור הקיים ב־gmail/email-core והסוד SUPABASE_JWT_SECRET של loginBootstrap זמינים לסביבת הפונקציה. אין להדפיס סודות. בדף ההתחברות נדרש אסימון חווה תואם למשתמש ולתפקיד הפעיל.
5. בגרסה זו הוסרו קריאות הדיווח הישנות month ו־ownMonth לטובת תמציות ופירוט מסונן. יש לפרוס פונקציה ואז Hosting באותו חלון הפצה, ולרענן לשוניות ישנות. גרסת לקוח ישנה עלולה לקבל שגיאה בדוח עד לרענון.

## הכנת Git ובנייה מקומית

[רשימת הקבצים](control-center-files.txt) מכילה נתיב אחד בכל שורה. יש להשתמש במפורש ברשימה ולבדוק את הקבצים המוכנים לפני יצירת commit. תוצרי dist, קובצי functions/lib וקובצי ייצור גולמיים אינם חלק מהרשימה.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\user1\MoachSites\chavat-bereshit'
$files = @(Get-Content -LiteralPath '.\docs\control-center-files.txt' -Encoding UTF8 | Where-Object { $_.Trim() })
foreach ($file in $files) {
  if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing $file" }
}
git add -- $files
if ($LASTEXITCODE -ne 0) { throw 'git add failed' }
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Review staged changes' }
git diff --cached --name-only
$extra = @(git diff --cached --name-only | Where-Object { $_ -notin $files })
if ($extra.Count) { throw "Review unrelated staged files $extra" }
npm.cmd --prefix functions run build
if ($LASTEXITCODE -ne 0) { throw 'Functions build failed' }
node.exe tests/control-center-api.cjs
if ($LASTEXITCODE -ne 0) { throw 'API tests failed' }
& .\node_modules\.bin\ng.cmd test --watch=false --browsers=ChromeHeadless --progress=false --ts-config=tsconfig.schedule.spec.json --include=src/app/pages/monthly-summary/**/*.spec.ts --include=src/app/pages/instructor-dashboard/instructor-dashboard.spec.ts --include=src/app/pages/secretary/secretary.component.spec.ts --include=src/app/pages/claims-page/claims-page.component.spec.ts --include=src/app/pages/secretary-children/child-card.spec.ts --include=src/app/pages/schedule/secretary-schedule/staff-overview.spec.ts --include=src/app/pages/secretary-parent-billing/secretary-parent-billing.component.spec.ts --karma-config=tests/control-center.karma.cjs
if ($LASTEXITCODE -ne 0) { throw 'Angular tests failed' }
npm.cmd run build -- --configuration production --progress=false
if ($LASTEXITCODE -ne 0) { throw 'Angular build failed' }
```

בדיקת המסד המקומית דורשת PGlite. אין צורך להתקין תלות זו בשרת. פקודות נפרדות לסביבת הפיתוח שבה נבדקה הגרסה.

```powershell
Set-Location -LiteralPath 'C:\Users\user1\MoachSites\chavat-bereshit'
$env:NODE_PATH = Join-Path $env:TEMP 'bereshit-collection-1223-local\node_modules'
node.exe tests/control-center-db.cjs
if ($LASTEXITCODE -ne 0) { throw 'Database fixture failed' }
```

## פריסה רק אחרי אישור

הפרויקט והאתר מוגדרים ב־.firebaserc וב־firebase.json. פונקציה אחת בלבד נדרשת, bereshitPayrollApi ב־us-central1. מנוע השכר מיובא לתוכה. את הפקודות יש להריץ מעותק המכיל רק את גרסת ההפצה שנבדקה, עם Firebase CLI מחובר. הפקודה השנייה תפרסם את כל חבילת האתר שנבנתה.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\user1\MoachSites\chavat-bereshit'
$projectId = 'bereshit-ac5d8'
$config = Get-Content -Raw -LiteralPath '.\firebase.json' | ConvertFrom-Json
if ($config.hosting.site -ne $projectId -or $config.hosting.public -ne 'dist/chavat-bereshit/browser') { throw 'Hosting target mismatch' }
npm.cmd --prefix functions run build
if ($LASTEXITCODE -ne 0) { throw 'Functions build failed' }
npm.cmd run build -- --configuration production --progress=false
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath '.\dist\chavat-bereshit\browser\index.html')) { throw 'Hosting build failed' }
firebase.cmd deploy --config firebase.json --project $projectId --only 'functions:bereshitPayrollApi'
if ($LASTEXITCODE -ne 0) { throw 'Function deployment failed. Hosting was not started.' }
firebase.cmd deploy --config firebase.json --project $projectId --only 'hosting'
if ($LASTEXITCODE -ne 0) { throw 'Hosting deployment failed. Check the active client version.' }
```

## בדיקות עשן לאחר הפריסה המאושרת

להשוות בחודש סגור ובחודש שוטף את פירוט המדריך, דוח המזכירה, סיכום אישי וגיליון רואה החשבון. מונה דף הבית כולל שיעורים מזכים שהסתיימו בלבד. לבדוק החלפת חווה ותפקיד באותו דפדפן, זמני תגובה, התאמה בין יתרה לבין הרשימה שנפתחת והיעדר תוצאות כספיות ניהוליות בתפקיד מדריך. אין לבצע חיוב או שינוי שיבוץ במסגרת הבדיקות.

## תוצאות הגרסה המקומית · 29.12.2026

- עברו 124 בדיקות Angular וחמש בדיקות שרת מבודדות. בניית Functions והפקת Angular Production הצליחו. נותרו שתי אזהרות גודל CSS קיימות בלו״ז. בגרסת הפיתוח הקודמת בדיקת Chrome ופתיחת פירוט שכר עברו במחשב ובנייד עם נתוני דוגמה.
- במסד PGlite נבדקו שתי סכמות עם מודולים שונים, התקנה כפולה, שאילתת אימות אחרי התקנה, סירוב להרשאת שכר ציבורית שגויה, חברות בשתי חוות עם תפקיד שונה, תשלומים חלקיים וזיכויים. סכום יתרות הפירוט הותאם למדד. ב־52 חלונות בשני עמודים הותאמו 3,090 דקות פנויות ללא כפילויות.
- מדידת EXPLAIN ANALYZE מקומית נפרדת בגרסת הפיתוח הקודמת על 10,004 מופעים נתנה כ־79 מ״ש לסיכום וכ־18 מ״ש לתפוסה. משך הבדיקות משתנה תחת עומס. אין אישור ליעד טעינה ברשת הייצור.
- הקטלוג עבר בדיקת מבנה מקומית מול חמש סכמות. בגרסת המודולים של הייצור נבדקו ארבע חוות פעילות, 16 צירופי חוות שאינם תואמים ודילוג על החווה החמישית. אין באישור התאימות הוכחה לבידוד המשתמשים דרך טבלאות ותצוגות קיימות.
- להרצה חוזרת של בדיקת התאימות לאחר הגדרת NODE_PATH, משורש הפרויקט, ללא כתיבה למסד חיצוני

```powershell
[Console]::OutputEncoding = $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$env:NODE_PATH=Join-Path $env:TEMP 'bereshit-collection-1223-local/node_modules'; $metadata=@{catalog=@(Import-Csv -LiteralPath 'docs/control-center-catalog-production.csv' -Encoding UTF8); access=@(Import-Csv -LiteralPath 'docs/control-center-catalog-access.csv' -Encoding UTF8)}; $metadata | ConvertTo-Json -Depth 5 -Compress | node.exe tests/control-center-catalog.cjs
if ($LASTEXITCODE -ne 0) { throw 'Catalog fixture failed' }
```
