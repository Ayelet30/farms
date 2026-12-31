> מסמך היסטורי. אין להריץ את הוראות הפריסה. [נקודת החזרה](checkpoint.he.md).

# נוהל היסטורי · אין להריץ את פקודות הפריסה במסמך זה

הפיילוט הוגבל להדרכה מקומית בלבד. התצורה, הסודות, ההרשאות, גרסת הבסיס ופקודות הבנייה בתיעוד הישן אינם מתאימים למועמד הנוכחי. [מצב וצעדים עדכניים](next-tasks.he.md).

**אין לבצע פריסה או לשנות סודות ותצורה לפני אישור.** הפקודות לתיעוד. פרויקט היעד הוא bereshit-ac5d8. מסלול הבנייה המקומי שנבדק הוא tmp/smart-ai-sWGg2S עם תלויות פיתוח קיימות. להכנת פריסה יש ליצור עותק טרי בלי קישור לתיקיית תלויות אחרת.

## מה נכלל

- נבחר בסיס מקומי `da7ca38c53839d5b67057eedb2b9e9d065ad16a0`, ההורה של שני הקומיטים. זהות הגרסה החיה טרם אומתה. הבנייה מוציאה את `b18dedcc57ea175331f570894c4613b07ff71597` (דיווחים לפי מחשב, במסך התביעות 75 תוספות ו־25 מחיקות כולל בדיקות) ואת `54fa711385587c8dbe401c9a8fa41d76a155d19b` (תיקון נוסף במסך, 39 תוספות ו־9 מחיקות). קובצי מסך התביעות בעותק הושוו לבסיס, כולל קובצי הבדיקות. גם שינוי גרסת חבילת השורש הושמט. אם האתר כבר מכיל את השינויים, פרסום העותק עלול להחזיר את המסך לאחור. אין להשתמש בו אז, ויש לבנות עותק חדש מהגרסה שאומתה.
- [רשימת קבצים מדויקת עם גיבובים](manifest.json) ו[רשימת תוצרי הבנייה](artifacts.json). Hosting מחליף אתר שלם. הבנייה המקומית כוללת 189 קבצים ל־Hosting ו־29 קבצי יישום ותצורה ל־Functions. הבדיקה מצאה את המיתוג ביחידת JavaScript אחת ולא מצאה את סימני מפתח הספק, כתובת ה־API או שמות הסודות הפרטיים שנבדקו בנכסי הלקוח.
- השינויים הייעודיים הם שני קובצי layout, מאפיין קריאה של טווח ב־schedule-host.ts, חמישה קובצי חלונית, נתיב Hosting ל־/assistant, לוגיקת העוזר, אימות תפקיד חתום ב־tenant-access ומודולי השכר והתביעות המשותפים מהבסיס. בעותק ההפצה index.ts מיוצר עם יצוא אחד ו־tsconfig מוגבל לתלויות שלו. בשרת Node 22 נוסף openai 6.45.0. נשמרו נעילות הגרסאות. אין תלות Angular חדשה. קובצי בדיקות, כללי Firestore, תצורת הדמו, מסמכי ביקורת ומיגרציות אינם חלק מהפריסה.
- העבודה המקומית האחרת על הרשמה, דשבורד מדריכים, לוחות, מרכז בקרה, בקשות וחבילת האבטחה הושארה מחוץ לעותק. כל קובץ ברשימת ההעתקה עדיין מחייב בדיקת הפרש לפני שחרור. אסור להריץ deploy כללי או להפעיל את סקריפט deploy של הפרויקט. שימוש בקובץ Hosting חלופי עלול להשמיט את ה־rewrite.
- Angular Production ו־Functions עברו בבנייה המקומית. נותרו אזהרות Sass וגודל שני קובצי עיצוב של לוח השיעורים. בדיקת טעינה ללא חיבור לחשבון עברה עם חסימת גישה חיצונית ברוחב 1440 ו־390. בשני המקרים לא נפתחה החלונית ולא בוצעה בקשת עוזר. Service Worker עשוי לשמור מראש קובצי JS סטטיים.

## אימות גרסה וכללים לקריאה בלבד בידי בעלת הרשאה

[בנייה מקומית נפרדת של הבסיס](reference.json) כוללת 187 נתיבים וחתימות SHA-256 של קבצים דחוסים ב־gzip. רק 53 מתוך 187 התאימו למטמון המקומי של Firebase. גרסאות כלי בנייה שונות עלולות לשנות גיבובים. אין להסיק מהמטמון איזה קומיט פורסם.

להריץ בחשבון gcloud שכבר מורשה לקריאה, מתוך תיקיית הפרויקט. אין לשנות הרשאות אם חסרה גישה. הפקודה פונה לייצור לקריאת מטא־נתוני Hosting ותוכן כללי Firestore בלבד. הפקודה לא הורצה מול ייצור במהלך ההכנה. ארבע בדיקות עם תשובות מקומיות מדומות עברו, כולל עימוד, קובץ חסר, הבדל בכללים והחלפת גרסה באמצע הבדיקה.

```powershell
Set-Location -LiteralPath (git rev-parse --show-toplevel)
& .\tests\assistant\verify-production-readonly.ps1 -Scope Both | Format-List *
```

אפשר להחליף Both ב־Hosting או Rules. הסקריפט קורא את [ערוץ live](https://firebase.google.com/docs/reference/hosting/rest/v1beta1/sites.channels/get) ואת [רשימת הקבצים בכל העמודים](https://firebase.google.com/docs/reference/hosting/rest/v1beta1/sites.versions.files/list), ובודק שוב את מזהה ההפצה. הוא משווה את [פרסום הכללים](https://firebase.google.com/docs/reference/rules/rest/v1/projects.releases/get) ואת [תוכן הכללים](https://firebase.google.com/docs/reference/rules/rest/v1/projects.rulesets/get) לקובץ המקומי שנבדק. אין הדפסה של אסימון, תוכן הכללים או מסמכי לקוח.

- אם AllFilesMatch הוא True, יש התאמה של נתיבים וגיבובים לבניית הבסיס. לאמת גם את LiveVersion מול יומן ה־CI, מזהה הקומיט, תצורת Hosting וה־rewrites. התאמת נכסים לבדה אינה מוכיחה את מקור הבנייה או גרסת הפונקציות. אם התוצאה False, לשמור את המזהה ומועד השחרור, לאתר את מקור הגרסה ולבנות ממנו מחדש.
- אם DefaultFirestoreRulesMatch הוא True, קובץ הכללים הפעיל במסד ברירת המחדל תואם לקובץ שנבדק לאחר נרמול סיומי שורות. עדיין צריך לבדוק IAM של הפונקציה. במקרה של False או שגיאה להשהות הפעלה ולבדוק את ההבדלים בנפרד. אין לפרוס את כללי החסימה המקומיים לאתר.
- לצורך המשך הבדיקה מספיקים מזהה גרסה, תאריך, ספירות ושני ערכי ההתאמה. אין לשתף פרטי חשבון או קובצי הרשאות.

## לפני אישור

1. להשלים את [בדיקות הנתונים וההרשאות](README.he.md), לרבות חשבון שני מאותה חווה, מניעת שינוי עצמי של חברות ושלילת חווה אחרת. לאשר נתיבי עיבוד ולוגים. להגדיר את חשבון הבדיקה רק בתצורת שרת.
2. לוודא שבמסד Firestore ברירת המחדל אין ללקוח שום גישה לקריאה או כתיבה תחת assistantPilot, גם מכללים חופפים. הקובץ המקומי firestore.rules חוסם הכול, אין ראיה שהכללים הפעילים זהים. לא לפרוס כללים ולא להרחיב IAM. לבדוק שלזהות הפונקציה יש רק הגישה הנדרשת. אם נדרש שינוי הרשאה, לעצור.
3. לאמת בסביבה מבודדת טרנזקציות בו־זמניות, סירוב לקוח ישיר, השבתה באמצע פעולה, כשל Firestore, כשל ספק, ניתוק, ומניעת איפוס מונה. אם המונה חסר או פגום אין הפעלה. [תיעוד טרנזקציות Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions).
4. לשמור גרסת Hosting קודמת ומקור הפונקציה הקודמת אם קיימת, לבדוק התאמה של כל הנתיבים, מדיניות תוכן, שירותי רקע, אריזה ותלויות. לבדוק גרסת CLI ותוצאות התקנה נקייה לפני אישור השחרור.

## תקציב והגבלות

בנייה רגילה חוסמת קריאה בתשלום גם אם דגל המודל הודלק. תקרת הספק נשארת 5 דולר. הוקצה דולר אחד מתוך התקציב הקיים ביומן המקומי המקורי ונשארו בו 3.354945 דולר בעת האימות. לא בוצעה כתיבה לאתר. הסקריפט מחייב את היומן המקומי בטרנזקציה, מסרב ליצור יומן חלופי ומזהה הקצאה חוזרת באותו יומן. אין להעתיק, למחוק או לאפס את היומנים. אי אפשר לאכוף כך שימוש ישיר במפתח מחוץ לפרויקט, מחירי ספק שהשתנו או שימוש מחשבון מקומי מקביל. יש לאמת בלעדיות של המפתח, חיוב קודם ותמחור לפני הפעלה. עלויות תשתית Firebase נפרדות.

המונה המשותף לכל מופעי הפונקציה הוא assistantPilot/meter ביחידות מיליונית דולר. שריון מלא לקריאה הוא 302,304 יחידות. לאחר קבלת usage תקין החישוב מעוגל כלפי מעלה ומשתחרר העודף. שריון לא ודאי נשאר מנוכה ועובר ל־review בסיום או בקבלת הבקשה הבאה אחרי פקיעת הנעילה. אין שחרור לפי ניחוש. נעילה ל־45 שניות, בקשה אחת פעילה, עד 12 בדקה ו־300 ביום UTC לחשבון המוגדר. הגבלת מופע אחד, concurrency של 2 בכניסה, אימות לפני שימוש במונה, 20 שניות לפעולה, 30 שניות לפונקציה, 8.5 שניות לספק, עד קריאת מודל אחת ללא ניסיון נוסף, 512 טוקני פלט, עד 24 קריאות Supabase, עד 2 רשומות למקור ו־64 למודולים. שאלה עד 1,000 תווים, גוף עד 16 KiB, הפרש תאריכים עד 366 ימים. אין שאילתת רשומות אישיות לפי התאריכים. הכניסה הציבורית עדיין דורשת בדיקת עומס של בקשות לא מאומתות.

## PowerShell להכנת עותק חדש

להריץ מהשורש עם Windows PowerShell, Node 22.13 ומעלה, npm, Git, tar.exe ו־Firebase CLI מותקן. לשמור את פלט הבנייה מחוץ ל־Hosting. פקודות ההכנה בודקות את ההקצאה הקיימת בקריאה בלבד. הבנייה הממומנת עדיין דורשת אישור ומתגי שרת לפני הפעלה.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (git rev-parse --show-toplevel)
$root = (Get-Location).Path
$project = 'bereshit-ac5d8'
node.exe .\tests\assistant\site-allocation.cjs
if ($LASTEXITCODE) { throw 'Original allocation required' }
$paid = @('--funded')
$folder = node.exe .\tests\assistant\site-release.cjs @paid
if ($LASTEXITCODE -or -not $folder) { throw 'Isolation failed' }
Set-Location -LiteralPath (Join-Path $root $folder)
npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Angular dependencies failed' }
npm.cmd --prefix functions ci --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Functions dependencies failed' }
npm.cmd --prefix functions run build
if ($LASTEXITCODE) { throw 'Functions build failed' }
& .\node_modules\.bin\ng.cmd build --configuration production --progress=false
if ($LASTEXITCODE) { throw 'Angular build failed' }
node.exe (Join-Path $root 'tests\assistant\verify-site-build.cjs')
if ($LASTEXITCODE) { throw 'Artifact review failed' }
node.exe (Join-Path $root 'tests\assistant\site-browser.cjs')
if ($LASTEXITCODE) { throw 'Browser check failed' }
Get-Content -LiteralPath .\manifest.json
```

להשוות manifest.json ו־artifacts.json לרשימות המאושרות. הבדלים בגרסת בסיס, תלויות, תקציב, תוצרי Angular או קוד מחייבים סקירה. הקטלוג מיוצר מחדש מתוך העותק. אימות הגיבובים בודק התאמה לתוצר המקומי, ואינו מזהה את הגרסה החיה.

## סודות ופריסה אחרי אישור בלבד

להישאר בעותק החדש. לבדוק קיום סודות והרשאות ב־Secret Manager ללא חשיפת ערכים. שמות SUPABASE_URL ו־SUPABASE_JWT_SECRET משותפים למערכת הקיימת. אין לסובב אותם. SUPABASE_ANON_KEY מיועד למפתח publishable או anon של אותו פרויקט בלבד. אין לקשור SUPABASE_SERVICE_KEY. הגרסה קושרת ארבעה סודות גם במצב מקומי בשרת. [ניהול סודות ב־Functions](https://firebase.google.com/docs/functions/config-env).

להריץ רק לסוד חסר או לשינוי שאושר במפורש. להזין ידנית אך ורק בהנחיית הקלט המוסתר. אם אין קלט מוסתר לעצור. אין לכלול ערך כארגומנט, בקובץ, בתמלול מסוף, בלוג או ב־Angular.

```powershell
firebase.cmd functions:secrets:set OPENAI_API_KEY --project $project
if ($LASTEXITCODE) { throw 'OpenAI secret failed' }
firebase.cmd functions:secrets:set SUPABASE_ANON_KEY --project $project
if ($LASTEXITCODE) { throw 'Supabase public key failed' }
```

להתחיל עם enabled שקרי. [פקודות Firebase CLI](https://firebase.google.com/docs/cli) ו[הפניה מ־Hosting לפונקציה](https://firebase.google.com/docs/hosting/functions). לא לאשר מחיקת פונקציות אחרות, שינוי הרשאות או הפעלת שירותים נוספים במסגרת פקודות אלו.

```powershell
firebase.cmd deploy --only functions:bereshitAssistant --project $project --config firebase.json
if ($LASTEXITCODE) { throw 'Function deployment failed' }
```

לוודא שהפונקציה מקבלת רק את ארבעת הסודות, שהמתג כבוי ושבקשה ישירה ללא הרשאה נכשלת. רק אז לפרסם את האתר המאושר.

```powershell
firebase.cmd deploy --only hosting --project $project --config firebase.json
if ($LASTEXITCODE) { throw 'Hosting deployment failed' }
```

## הפעלה, כיבוי ונסיגה

1. לאחר אישור, בממשק הניהול המוגן של Firestore ליצור את **assistantPilot/config** לפי [תבנית דגלים](config.example.json) ואת **assistantPilot/meter** לפי [תבנית מונה](meter.example.json) רק בהקמה ראשונה. אם קיים מונה קודם אין לדרוס אותו. לשמור טיפוסי Boolean, מספרים שלמים, מחרוזות ומפת tools. לקבוע farmId ל־UUID המאומת ו־testerUid ל־UID יחיד. ליצירת זמן פקיעה של שעתיים במילישניות להריץ `[DateTimeOffset]::UtcNow.AddHours(2).ToUnixTimeMilliseconds()` ולהציב את המספר ב־expiresMs.
2. אחרי בדיקות הגישה להגדיר accessVerified ו־tools.searchSystemDocumentation לערך true ורק בסוף enabled לערך true. להשאיר modelEnabled כבוי בשלב הראשון. אחרי אימות ההגדרות בלבד להדליק גם settingsVerified ו־tools.getFarmSettings. אם אושרה ועברה בדיקה גרסה ממומנת, להגדיר funded במונה ל־true בלי לגעת ביתר השדות ורק אז modelEnabled בתצורה. שינוי תצורה מבטל תשובות בתהליך.
3. להתחבר כמשתמשת הבדיקה, לבחור חוות בראשית ותפקיד מזכירה, לפתוח באותו אתר את `/secretary#smart-ai` ולרענן. הלחצן עשוי להופיע גם למזכירה אחרת באותה חווה שפתחה את הכתובת המיוחדת. השרת חוסם אותה בבקשה הראשונה. אין קוד גישה בכתובת. לבדוק הדרכה ללא שמות ובמקרה הצורך את הסבר הגדרות הביטול. לבדוק שוב מכשיר נייד, מעבר מסך, סגירה, יציאה וכיבוי.
4. **כיבוי מיידי** דרך שינוי enabled ל־false ושמירה במסמך assistantPilot/config. אין צורך בפריסה. בקשות חדשות נחסמות ושינוי גרסה נבדק גם לפני קריאות ובסיום. אין אפשרות להשיב בקשה שכבר נשלחה לספק או למחוק תשובה שכבר הוצגה במכשיר. לסגור את החלונית ולוודא דחייה של בקשה חדשה. לכיבוי כלי יחיד להגדיר את הערך המתאים במפת tools ל־false.
5. **Rollback** להשאיר את המתג כבוי. ב־Firebase Hosting לבחור את המהדורה הקודמת שנשמרה ולבצע Roll back. לאמת רענון לאחר עדכון Service Worker, כניסה, לוח שיעורים ומסך תביעות. אם הייתה פונקציה קודמת, לפרוס מהמקור הקודם המאומת רק functions:bereshitAssistant. אם זו פונקציה חדשה להשאירה כבויה עד אישור הסרה נקודתית. לא למחוק מונה, סוד משותף או מסמכים עסקיים. אין נסיגת סכמת SQL.
