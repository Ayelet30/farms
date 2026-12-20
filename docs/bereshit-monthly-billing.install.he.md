# סדר בדיקה והתקנה | חוות בראשית 17

## עכשיו, לקריאה בלבד

ב־SQL Editor של הפרויקט המתאים הריצי רק את תוכן `bereshit-monthly-billing.preflight.select.sql`. אין בו קריאת פונקציית חיוב. הוא מחזיר טבלה אחת. בדקי גם את מסוף הספק ואת תור עבודות השרת מול בקשות שכבר נשלחו. שאילתת SQL לבדה אינה רואה בקשה שנמצאת ברשת או אצל הספק. אין להתחיל תיקון כספי כשיש חיוב בתהליך, בקשה ממתינה, תוצאה לא ברורה או פער בסכומים. חשבונית ממתינה דורשת בירור נפרד מתשלום ממתין.

```powershell
Set-Location C:\Users\user1\MoachSites\chavat-bereshit
$release = (Resolve-Path ..\chavat-bereshit-release-artifacts\17-bereshit-monthly-billing).Path
Get-Content -Raw -Encoding UTF8 "$release\sql\bereshit-monthly-billing.preflight.select.sql" | Set-Clipboard
```

בפלט ודאי התאמה להגדרת המחולל המיוחד, סוגים, הרשאות, טריגרים, תורי תשלום, טבלאות והתלויות בפונקציות המחיר. `api_writers` כולל גם הרשאות שרת ותצוגות שיש לבדוק אם הן ניתנות לעדכון. לאחר ההתקנה אין לאפשר כתיבה מהדפדפן דרך טבלאות מוגנות, תצוגות עוקפות או RPC ישן. אין לתת הרשאות לסכמה הפרטית דרך PostgREST. אין לכבות טריגרים או RLS כדי לעבור בדיקה. אם יש תור פעיל נוסף, יש לחבר אותו לבדיקת החסימה לפני אישור.

## עותק מבודד בלבד

נדרש עותק Supabase נפרד הכולל את התלויות, הפונקציות, הטריגרים, ההרשאות, RLS והחברויות הרלוונטיות ב־public. יש להפריד מפתחות וכתובות, לנתק סליקה, חשבוניות, דואר, משימות מתוזמנות ו־webhooks ולחסום תעבורה יוצאת. הפקודות מניחות Supabase מקומי בפורטים 54322 ו־54321, מסד postgres ולקוח psql. אין להשתמש בהעברה של פורט לייצור. אימות דצמבר מחייב שעון שרת בדצמבר 2026 לפי ישראל. אין לשנות שעון ייצור או לבטל את מגבלת החודש.

```powershell
$ErrorActionPreference = 'Stop'
$env:PGCLIENTENCODING = 'UTF8'
$clone = @('-X','-h','127.0.0.1','-p','54322','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1')
function Invoke-BillingClone([string[]]$Params) {
  & psql @clone @Params
  if ($LASTEXITCODE -ne 0) { throw 'Clone SQL failed' }
}
$source = "$release\sql\bereshit-monthly-billing.rollback.sql"
$preflight = "$release\sql\bereshit-monthly-billing.preflight.select.sql"
$snapshot = "$release\sql\bereshit-monthly-billing.snapshot.select.sql"
Invoke-BillingClone @('-c',"select current_database(),inet_server_addr(),now() at time zone 'Asia/Jerusalem'")
Invoke-BillingClone @('-f',$preflight)
Invoke-BillingClone @('-f',$source)
```

ודאי שהפקודה האחרונה הסתיימה ב־ROLLBACK. זו בדיקת התקנה בלבד. רק בעותק המבודד שומרים את ההגדרות לצורך הבדיקות הבאות.

```powershell
$body = Get-Content -Raw -Encoding UTF8 $source
if ($body -cnotmatch 'ROLLBACK;\s*\z') { throw 'Unexpected script ending' }
$work = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
$install = Join-Path $work.FullName 'clone-only.sql'
[IO.File]::WriteAllText($install,($body -creplace 'ROLLBACK;\s*\z','COMMIT;'),[Text.UTF8Encoding]::new($false))
Invoke-BillingClone @('-f',$install)
Invoke-BillingClone @('-f',$preflight)
Invoke-BillingClone @('-c','SELECT count(*) FROM bereshit_billing_private.payment_in_progress')
Invoke-BillingClone @('-At','-f',$snapshot,'-o',"$work\before.txt")
```

הטבלה הפרטית צריכה להיות ריקה. בדקי שהגישה לתצוגת המשפחות מותרת למזכירה וש־anon אינו מורשה. לבדיקת PostgREST חשפי רק את סכמת החווה הנדרשת והשתמשי ב־JWT קצר מועד שהופק בעותק עבור מזכירה פעילה עם role=authenticated, מזהה sub, מזהה tenant_id ותפקיד role_in_tenant=secretary. מפתחות הבדיקה ייטענו מקומית למשתני הסביבה CLONE_ANON_KEY ו־CLONE_SECRETARY_JWT. אין לשתף מפתחות או להשתמש באסימון שירות.

```powershell
npm.cmd --prefix functions run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
node tests/bereshit-billing-clone.cjs
$previewCode = $LASTEXITCODE
Invoke-BillingClone @('-At','-f',$snapshot,'-o',"$work\preview.txt")
if ((Get-FileHash "$work\before.txt").Hash -ne (Get-FileHash "$work\preview.txt").Hash) { throw 'Preview changed business data' }
if ($previewCode -ne 0) { throw 'Review the December differences before saving' }
```

הבדיקה קוראת רק ל־127.0.0.1 ומבצעת תצוגה. היא משווה גם את חתימת קבוצת 26 המזהים לקובץ 15 ואת מזהה ההסרה לדוח המקורי. אם השתנו משפחות, מחירים או זיכויים, מבררים את הפער מול הנתונים העדכניים. אין לאלץ את התוצאה הישנה.

באתר בדיקה שמחובר **רק לעותק** היכנסי כמזכירה לניהול חיובי הורים, פתחי חישוב חיובים, בחרי 10.12.2026 ולחצי על תצוגה מקדימה. בחירת שורות ברשימה אינה מצמצמת את הריצה. פתחי את המשפחות עם תיקונים ובדקי גם פריטים לבירור. ודאי 26 קיזוזים, 19 משפחות, שתי יתרות אפס, הסרה אחת ב־45 ש״ח וללא זיכוי נוסף לאורן. היתרה 2,430 מתייחסת רק לקבוצת הקיזוזים. היתרה הכוללת באתר כוללת את כל היום. אין ללחוץ על כפתורי גבייה.

לפני השמירה בעותק בצעי גם את בדיקות הנעילה וההרשאה הבאות, כל אחת בתצוגה חדשה.

1. בחיבור SQL נוסף לעותק פתחי עסקה באמצעות `BEGIN; LOCK TABLE bereshit_farm.charge_items IN ROW EXCLUSIVE MODE;`. תצוגה צריכה להצליח בזמן הנעילה. בדקי שמירת משפחת בדיקה בודדת עם כרטיס תקף דרך PostgREST. צפויה שגיאת נעילה ללא שינוי. סיימי את החיבור הנוסף ב־`ROLLBACK;`. שינוי נתון אחרי תצוגה, כרטיס מנוצל או כרטיס שפג חייבים להידחות.
2. נסי בעותק בקשת שמירה בלי אישור עבר, עם תפקיד הורה, עם חווה אחרת ובתפקיד שירות. כולן חייבות להידחות. נסי גם עדכון ישיר של ארבע הטבלאות המוגנות. בדקי שהוספת חיוב, הוספת זיכוי, מחיקתו, הסרה ושחזור שוטפים תקינים דרך המסך. החזירי את העותק לנקודת הבסיס לאחר בדיקות שמשנות נתונים.
3. עם ספק מדומה בלבד בדקי שבקשה פעילה חוסמת תיקון, שגם תשובה לא ודאית נשארת חסומה, ושאישור סופי משחרר את החסימה. אל תפעילי אמצעי תשלום אמיתי. בדקי זמן כולל, שגיאות נעילה והשלמת השמירה בזמן חיי הכרטיסים כולל זמן הבדיקה האנושית.
4. רק לאחר בדיקה מפורשת של התוכנית בעותק סמני את אישור ההיסטוריה ולחצי **שמירת החישוב ללא סליקה**. דרשי אפס כשלים. הריצי תצוגה חדשה ושמירה חוזרת בעותק בלבד. לא יופיעו שוב אותם תיקונים. השווי את היתרות, ההנחות, החרגות, פריטים מיוחדים, מצב החיוב המיוחד ומועדי החיוב. בדקי שהגיבובים של חיובים ששולמו ושורותיהם, תשלומים, חשבוניות וזיכויים נשמרו.

```powershell
Invoke-BillingClone @('-At','-f',$snapshot,'-o',"$work\after.txt")
Compare-Object (Get-Content "$work\before.txt") (Get-Content "$work\after.txt")
```

## רק אחרי אישור נפרד לייצור

1. השווי את גרסאות Hosting ו־Functions לבסיסים בדוח. אם יש הבדל, עצרי ובני חבילה על הבסיס המאושר. שמרי גיבוי של המסד, ההרשאות, הפונקציות וגרסאות האתר והשרת. השהי גבייה וכתיבות לחווה בזמן המעבר, מחוץ לשעת המשימה היומית. ודאי שאין בקשות פעילות גם בספק. אל תעלי קובצי בדיקה, דוחות או קובצי סביבה לחבילת Hosting.
2. התקיני את אותה גרסת SQL שנבדקה. בעותק נפרד המיועד להתקנה בלבד החליפי את פקודת ROLLBACK האחרונה ב־COMMIT אחרי אישור מסד מפורש. אין בקובץ הפעלה חודשית. הריצי את שאילתת הבקרה מחדש ובדקי את טעינת PostgREST. ROLLBACK בסוף הקובץ המקורי אינו מסיר התקנה שכבר נשמרה.
3. בחרי תיקיית שרת חדשה ונקייה עם בסיס מאושר ותצורת Firebase של הפרויקט. הפקודות הבאות מיועדות לשלב הפריסה המאושר בלבד. לא להריץ מהעץ המקומי שכבר מכיל את השינויים.

```powershell
Set-Location $env:APPROVED_BILLING_SERVER_ROOT
if ((git rev-parse HEAD) -ne 'ee2ac4048393328e8e07d2ce2d745ffc226bf65e' -or (git status --porcelain)) { throw 'Wrong server baseline' }
git apply --check "$release\functions.patch"
if ($LASTEXITCODE -ne 0) { throw 'Patch mismatch' }
git apply "$release\functions.patch"
if ($LASTEXITCODE -ne 0) { throw 'Patch failed' }
npm.cmd --prefix functions ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
npm.cmd --prefix functions run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
node --test functions/lib/parent-billing-run.spec.js
if ($LASTEXITCODE -ne 0) { throw 'Tests failed' }
firebase.cmd deploy --project bereshit-ac5d8 --only "functions:runDailyBilling,functions:chargeSelectedChargesForParent,functions:createManualPaymentAndInvoice"
if ($LASTEXITCODE -ne 0) { throw 'Stop before Hosting' }
$site = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
Expand-Archive -LiteralPath "$release\hosting.zip" -DestinationPath $site
Set-Location $site
firebase.cmd deploy --project bereshit-ac5d8 --only hosting
```

4. ודאי גרסה חדשה בדפדפן והתחברות כמזכירה. בקשי תצוגה חדשה ללא תשלום. אין להשתמש בכרטיס מהעותק. שמירת תיקונים בייצור היא החלטה נפרדת אחרי בדיקת הנתונים בפועל. בחודשים הבאים בוחרים יום בחודש הנוכחי בישראל. התיקונים מהעבר נכללים במסלול הידני בלבד.
5. במקרה תקלה עצרי כתיבות. לפני שמירה כספית ניתן לשחזר יחד את הגדרות המסד וההרשאות ואת גרסאות השרת והאתר מהגיבוי. אחרי שמירה חלקית תעדי את המשפחות שהצליחו, השווי את הנתונים ואשרי תכנית שחזור נפרדת. אין לדרוס נתונים כספיים או להפעיל מנגנון ישן במקביל.
