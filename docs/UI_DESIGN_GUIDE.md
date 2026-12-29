# מדריך פיתוח ותחזוקה – תשתית העיצוב של Farms

| פריט | ערך |
|---|---|
| **מטרת המסמך** | מדריך מעשי לשימוש בתשתית העיצוב המשותפת: איפה כל דבר נמצא, איך משתמשים בו, מה משנים ומה ההשפעה של כל שינוי |
| **תאריך עדכון** | 22.12.2026 |
| **ענף** | `UI-Design` (מסונכרן עם `origin/UI-Design`) |
| **הקומיט האחרון שנבדק** | `3cabe05eafe75f5d131396312fa6055141fd6508` (סוף סבב 4) |
| **שינויים מקומיים שנכללו** | סבב 4: ‏`3cabe05`. סבב 5: ‏`fdd90d3`. סבב 6א: ‏`185f308` (נקודת החזרה לפני סבב 6ב). **סבב 6ב (22.12.2026, עדיין לא בקומיט):** גובה כפתור פעולה סטנדרטי (`--btn-height`), כותרת וספירה ב־`app-data-table`, ומסך יצירת קשר (מצבי טעינה נפרדים, שמירת מצב, סינון היסטוריה, שתי טבלאות נמענים, עורך ההודעה ותנאי הנמענים). המסמך מתאר את הקוד כולל השינויים האלה |
| **נקודת הייחוס המקורית** | `ee2ac4048393328e8e07d2ce2d745ffc226bf65e` (ענף `master`, 19.12.2026). זו נקודת היצירה של `UI-Design` |
| **גיבוי ביניים (השוואה משנית בלבד)** | `271656615858889f5b6f7f52e24cb89e1f84f4a0` |

> **איך לקרוא את המסמך:** אם יש לך משימה מסוימת, התחילי ב[פרק 1 – התמצאות מהירה](#ch1). אם את בונה מסך חדש, עברי ל[פרק 7](#ch7). אם משהו לא נראה כמו שצריך, עברי ל[פרק 10](#ch10).
>
> הקישורים לקבצים יחסיים לתיקייה `docs/`. ב־VS Code אפשר ללחוץ עליהם ב־Markdown Preview או ב־Ctrl+Click בעורך.

---

## תוכן עניינים

0. [זיהוי נקודת הייחוס והיקף השינויים](#ch0)
1. [מדריך התמצאות מהירה למפתחת](#ch1)
2. [ארכיטקטורת העיצוב העדכנית](#ch2)
3. [מפת הקבצים של תשתית העיצוב](#ch3)
4. [תיעוד מפורט של הרכיבים המשותפים](#ch4)
   - 4.1 [מעטפת המסך – `_page-shell.scss`](#c-shell)
   - 4.2 [כותרת מסך – `app-page-header`](#c-header)
   - 4.3 [מסגרת לשוניות – `app-tabs-frame`](#c-tabs)
   - 4.4 [לשוניות עצמאיות בחלונות, בדיאלוגים ובמגירות – `.ui-tabs`](#c-tabs-dialog)
   - 4.5 [תיבת סינון – `app-filter-panel`](#c-filter)
   - 4.6 [שדות חיפוש – `.ui-search`](#c-search)
   - 4.7 [רשימות בחירה (Dropdown)](#c-select)
   - 4.8 [שדות תאריך](#c-date)
   - 4.9 [רכיב טעינה – `app-loading-panel`](#c-loading)
   - 4.10 [מחליפים חיצוניים – `app-external-substitutes`](#c-subs)
   - 4.11 [כרטיסיות מידע – `.ui-stat-grid` / `.ui-stat-card`](#c-stat)
   - 4.12 [כפתורים – תשתית כללית](#c-buttons)
   - 4.13 [כפתורי הוספה, ייצוא ורענון](#c-btn-actions)
   - 4.14 [כפתור חזרה – `.ui-back-link`](#c-back)
   - 4.15 [Tooltip](#c-tooltip)
   - 4.16 [אייקונים](#c-icons)
   - 4.17 [תשתיות נוספות: מונים, כרטיסים, הודעות, ערכות צבע לחוות](#c-more)
   - 4.18 [תגיות – `.chip-*`](#c-chips)
   - 4.19 [בורר תצוגה – `app-segmented`](#c-segmented)
   - 4.20 [חיווי טעינה בכפתורי רענון (פרסות)](#c-busy)
   - 4.21 [טבלת נתונים – `app-data-table`](#c-table)
   - 4.22 [מסך יצירת קשר – מצבי טעינה, שמירת מצב וסינון](#c-messages)
   - 4.23 [טופס הוספה / עריכה פנימי – `app-inline-form` (סבב 6ג)](#c-inline-form)
   - 4.24 [כרטיס פריט ברשימה – `.ui-item-card` (סבב 6ג)](#c-item-card)
5. [דרישות העיצוב המחייבות במערכת](#ch5)
6. [מילון צבעים, גדלים ומשתני עיצוב](#ch6)
7. [מדריך לבניית מסך חדש מאפס (דוגמה: ניהול ספקים)](#ch7)
8. [מיפוי המסכים והקבצים ששונו](#ch8)
9. [מימושים שהוחלפו במהלך סבבי העבודה](#ch9)
10. [איתור תקלות ופתרון בעיות](#ch10)
11. [כללי עבודה ובדיקות למפתחת (Checklist)](#ch11)
12. [הערות והמלצות להמשך](#ch12)
13. [אימות איכות התיעוד ומגבלות](#ch13)
- [נספח א' – כל הקבצים שנוספו, שונו או נמחקו](#appA)

---

<a id="ch0"></a>
## 0. זיהוי נקודת הייחוס והיקף השינויים

### 0.1 נקודת הייחוס שנבחרה

**`ee2ac40` (`ee2ac4048393328e8e07d2ce2d745ffc226bf65e`).**

| ראיה | ממצא |
|---|---|
| `git reflog show UI-Design` | הרשומה הראשונה: `UI-Design@{2026-12-19 21:28:07}: branch: Created from HEAD` על `ee2ac40` |
| `git reflog show master` | ‏`master` הגיע ל־`ee2ac40` ב־19.12.2026 21:14 (pull), כרבע שעה לפני יצירת הענף, ולא זז מאז |
| `git merge-base master UI-Design` | `ee2ac40` |
| `git merge-base --fork-point master UI-Design` | לא החזיר תוצאה. זה צפוי כשה־reflog של `master` לא מכיל את נקודת היציאה כ־tip נפרד, ואינו סותר את שאר הראיות |
| הענף המרוחק | `origin/UI-Design` מצביע על אותו קומיט כמו הענף המקומי (`dde8369`). אין עדות לכך שהענף המקומי נוצר מענף מרוחק קיים: הוא נוצר מקומית מ־HEAD של `master` |

**מידת הוודאות: גבוהה.** שלוש ראיות בלתי תלויות (אירוע היצירה ב־reflog, ה־merge-base והיסטוריית `master`) מצביעות על אותו קומיט.

### 0.2 מבנה ההיסטוריה של הענף (first-parent)

| קומיט | תאריך | תוכן |
|---|---|---|
| `0891c14` "stage 1 designing" | 19.12.2026 | המרת קובצי `.css` של רכיבים ל־`.scss`. ארגון מחדש של `src/styles/` (טוקנים, `features/`). מחיקת `styles.scss`, `variables.scss` וקובצי הטוקנים הישנים. הסרת גופן `material-icons` המקומי |
| `fe45704` "stage 2 design" | 19.12.2026 | ‏`main.scss`, ‏`_mixins.scss` ו־`_placeholders.scss`, ומחלקות גלובליות (כפתורים, משטחים, טפסים, טבלאות). התאמת מסכים רבים |
| `48f2887` (מיזוג) | 20.12.2026 | מיזוג `feature/waitlist`, עבודה **פונקציונלית** חיצונית על רשימת המתנה וניהול הצעות. לא חלק ממשימת העיצוב |
| `2716566` "stage 3 design" | 20.12.2026 | ‏`app-filter-panel`. העברת `app-loading-panel` מ־`waitlist/components` ל־`shared/components`. אחידות לשוניות, חיפוש וכפתורים. משמש כגיבוי ביניים |
| `dde8369` | 21.12.2026 | ‏`app-page-header`, ‏`app-tabs-frame` ו־`_page-shell.scss`. כרטיסיות מידע אחידות, ניקוי סינון כאייקון, `.ui-back-link`, תיקוני רגרסיות (הצעות, תביעות) |

### 0.3 היקף

- `git diff --stat ee2ac40 UI-Design`: **315 קבצים** (21,801 שורות נוספו, 15,872 נמחקו). הנתון כולל גם את המיזוג החיצוני.
- קבצים שנגעו בהם **ארבעת קומיטי העיצוב** (בלי המיזוג): **283 קבצים**.
- המיזוג `48f2887` שינה 57 קבצים, ומתוכם 25 שונו גם בקומיטי העיצוב.
- הפירוט המלא נמצא ב[נספח א'](#appA).

**מימושי ביניים:** לא נמצאו רכיבים משותפים שנוספו בענף ונמחקו לפני הקומיט האחרון. `app-loading-panel` הגיע מענף `feature/waitlist` (נוצר שם בקומיט `55cb98b`) והועבר לתיקייה המשותפת. שינויים שנעשו בין סבבי העבודה ולא נשמרו בקומיט אינם ניתנים לשחזור, ולא תועדו.

---

<a id="ch1"></a>
## 1. מדריך התמצאות מהירה למפתחת

**מקרא להשפעת השינוי:**
- 🌐 **כל המערכת:** קובץ גלובלי, או רכיב משותף שכל המסכים משתמשים בו.
- 🧩 **כל המסכים שמשתמשים ברכיב.**
- 📄 **מסך אחד בלבד:** קובץ ה־SCSS או ה־HTML של המסך.

> בכל הטבלאות בפרק הזה: `styles/…` הוא קיצור של `src/styles/…`, ו־`shared/…` הוא קיצור של `src/app/shared/components/…`.

### 1.1 מעטפת מסכים

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| לשנות את המרווח העליון בכל המסכים | מעטפת `.content-area` + מעטפת המסך | [layout.scss](../src/app/layout/layout.scss), [_page-shell.scss](../src/styles/base/_page-shell.scss) | `.content-area{ … padding: 40px 30px; }` ו־`--page-shell-pad` | הערך הראשון ב־`padding` של `.content-area` (במחשב), או `--page-shell-pad` שמשפיע על כל הצדדים | 🌐 |
| לשנות את המרחק מתפריט הצד | כנ״ל | [layout.scss](../src/app/layout/layout.scss), [_page-shell.scss](../src/styles/base/_page-shell.scss) | `padding: 40px 30px` (הערך השני הוא ימין ושמאל) | הערך השני ב־`padding` של `.content-area`, או `--page-shell-pad` | 🌐 |
| לשנות את רוחב התוכן | מעטפת המסך | [_page-shell.scss](../src/styles/base/_page-shell.scss) | `.content-area > router-outlet + * { max-width: none; … }` | כרגע התוכן ממלא את כל הרוחב. כדי להגביל אותו, מגדירים `max-width` ו־`margin-inline` **רק כאן** | 🌐 |
| לשנות את המרווח בין כותרת המסך לתוכן | `app-page-header` | [_page-header.scss](../src/styles/components/_page-header.scss) | `.ui-page-head-host { margin-bottom: 16px; }` | את הערך `16px` | 🌐 |
| לשנות את הריווח במסך אחד בלבד | ה־SCSS של המסך | קובץ ה־`.scss` של המסך | עוטף פנימי של המסך, לא `:host` | ריווח **פנימי** בתוך עוטף פנימי. לא מוסיפים `padding`, `margin` או `max-width` חיצוניים ל־`:host` או לעוטף הראשי, כי זה שובר את היישור מול "ילדים בחווה" | 📄 |
| להתאים מסך למובייל | מעטפת + רכיבים משותפים | [layout.scss](../src/app/layout/layout.scss) (`@media (max-width: 1023.98px)`), ‏[_page-header.scss](../src/styles/components/_page-header.scss) (`720px`), ‏[_search-filter.scss](../src/styles/components/_search-filter.scss) (`1100px` / `720px`), ‏[_surfaces.scss](../src/styles/components/_surfaces.scss) (`1000px`) | בלוקי `@media` | הרכיבים המשותפים כבר רספונסיביים. במסך עצמו מוסיפים `@media` רק לתוכן שייחודי לו (טבלה, לוח) | 🌐 / 📄 |

### 1.2 כותרות

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| להוסיף כותרת למסך חדש | `<app-page-header>` | ה־HTML של המסך + ה־`imports` ב־TS. רכיב: [page-header.component.ts](../src/app/shared/components/page-header/page-header.component.ts) | – | `<app-page-header icon="…" title="…" subtitle="…">` ו־`PageHeaderComponent` ב־`imports` | 📄 |
| לשנות את שם המסך | Input‏ `title` | ה־HTML של המסך | `<app-page-header … title="…"` | את הערך של `title` | 📄 |
| לשנות את משפט ההסבר | Input‏ `subtitle` | ה־HTML של המסך | `subtitle="…"` | את הערך של `subtitle` | 📄 |
| להחליף את האייקון | Input‏ `icon` | ה־HTML של המסך | `icon="…"` | שם אייקון מ־Material Symbols Rounded, או `horse` / `rider`. **חובה** שיהיה זהה לאייקון של המסך בתפריט הצד ([slider.scss](../src/app/shared/slider/slider.scss), `.i-…::before { content: "…" }`) | 📄 |
| לשנות את צבע הרקע של האייקון | `.ui-page-head__symbol` | [_page-header.scss](../src/styles/components/_page-header.scss) | `.ui-page-head__symbol { … background: var(--color-primary-100); color: var(--color-primary-600); }` | את המשתנים. אין דריסה במסך בודד | 🌐 |
| להוסיף כפתור בכותרת | slot‏ `headerActions` | ה־HTML של המסך | – | `<button headerActions type="button" class="btn-add">…</button>`. בלי מחלקה, הכפתור יוצג כמשני | 📄 |
| להוסיף כמה כפתורים בכותרת | כנ״ל | ה־HTML של המסך | דוגמה: [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) | כמה אלמנטים עם `headerActions`. הסדר ב־HTML הוא סדר ההצגה מימין לשמאל, והכפתור הראשי אחרון | 📄 |
| להוסיף משפט עדכון מתחת לכפתורים | slot‏ `headerNote` | ה־HTML של המסך | דוגמה: [secretary.component.html](../src/app/pages/secretary/secretary.component.html) | `<span headerNote>…</span>` | 📄 |
| להחליף כותרת לפי הלשונית הפעילה | `[title]` / `[subtitle]` עם ביטוי | ה־HTML של המסך | דוגמה: [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) | `[title]="activeTab === 'a' ? '…' : '…'"`. אם הכפתורים משתנים, מוסיפים `*ngIf` לכל כפתור `headerActions` | 📄 |
| להוסיף רכיב מתחת לכותרת | slot‏ `headerBelow` | ה־HTML של המסך | דוגמה: [secretary-schedule.html](../src/app/pages/schedule/secretary-schedule/secretary-schedule.html) | `<div headerBelow>…</div>` | 📄 |

### 1.3 לשוניות

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| להוסיף לשוניות למסך | `<app-tabs-frame>` | ה־HTML של המסך + `TabsFrameComponent` ב־`imports`. רכיב: [tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) | – | `<button uiTab type="button" class="ui-tab" [class.active]="…" (click)="…">` לכל לשונית. התוכן נכתב אחרי הלשוניות, בתוך הרכיב | 📄 |
| לשנות את הלשונית הפעילה כברירת מחדל | משתנה ב־TS של המסך | ה־TS של המסך | לדוגמה `activeTab = 'instructors'` | את הערך ההתחלתי. הרכיב עצמו לא שומר מצב | 📄 |
| להוסיף אייקון ללשונית | בתוך כפתור הלשונית | ה־HTML של המסך | דוגמה: לשוניות כרטיס הילד ב־[secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | `<mat-icon>…</mat-icon>` או `<span class="ui-icon">…</span>` לפני הטקסט. הגודל (18px) מגיע מ־`tab-layout` | 📄 |
| להוסיף מונה ללשונית | `.ui-tab-count` | ה־HTML של המסך | דוגמה: [secretary-horses.component.html](../src/app/pages/secretary-horses/secretary-horses.component.html) | `<span class="ui-tab-count">{{ n }}</span>` | 📄 |
| להוסיף כפתור לצד הלשוניות | slot‏ `tabsActions` | ה־HTML של המסך | דוגמה: [intake-form-editor.html](../src/app/pages/secretary-intakes/intake-form-editor.html) | `<button tabsActions …>` | 📄 |
| להוסיף משפט הסבר בתוך מסגרת הלשוניות | slot‏ `tabsHint` | ה־HTML של המסך | דוגמה: [secretary-horses.component.html](../src/app/pages/secretary-horses/secretary-horses.component.html) | `<span tabsHint>…</span>` | 📄 |
| לנעול לשונית | `aria-disabled` / `disabled` | ה־HTML של המסך | דוגמה: [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html) | `[attr.aria-disabled]="locked"` (נראית נעולה ועדיין קולטת לחיצה, כדי להציג הסבר), או `[disabled]` (לא לחיצה בכלל) | 📄 |
| להציג Tooltip בלשונית נעולה | `.ui-tab-wrap` + `matTooltip` | כנ״ל | `<span uiTab class="ui-tab-wrap" (click)="…">` | עוטפים את הכפתור ב־`span uiTab class="ui-tab-wrap"`, והעטיפה קולטת את הלחיצה. ה־tooltip נמצא על הכפתור | 📄 |
| לשנות את צבע הלשונית הפעילה | mixin‏ `tab-skin` | [_mixins.scss](../src/styles/abstracts/_mixins.scss) | `@mixin tab-skin` ← `&.active, &.current, …` | `background` / `border-color` / `color` | 🌐 |

### 1.4 כרטיסיות מידע

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| ליצור כרטיסיית מידע | `.ui-stat-card` | ה־HTML של המסך. עיצוב: [_surfaces.scss](../src/styles/components/_surfaces.scss) | – | `<div class="ui-stat-card"><span class="ui-stat-icon">…</span><span class="ui-stat-label">…</span><strong class="ui-stat-value">…</strong></div>` | 📄 |
| ליצור כרטיסייה לחיצה | `button.ui-stat-card` | ה־HTML של המסך | דוגמה: [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | `<button type="button" class="ui-stat-card" (click)="…">` | 📄 |
| ליצור כרטיסייה שמציגה מידע בלבד | `div.ui-stat-card` | ה־HTML של המסך | דוגמה: [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) | אלמנט `div` (לא `button`). ריחוף מוצג גם כאן, אבל אין סמן יד ואין מצב בחירה | 📄 |
| ליצור כרטיסייה שמשמשת לסינון | `button.ui-stat-card` + מצב בחירה | ה־HTML + TS של המסך | דוגמה: [claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) | `(click)` שמשנה את הסינון, ו־`[attr.aria-pressed]` או `[class.chosen]` לפי הסינון הפעיל | 📄 |
| להוסיף אייקון לכרטיסייה | `.ui-stat-icon` | ה־HTML של המסך | – | `<span class="ui-stat-icon"><mat-icon>groups</mat-icon></span>` | 📄 |
| לשנות את צבע האייקון | מחלקות `tone-*` | ה־HTML (בחירה), ‏[_surfaces.scss](../src/styles/components/_surfaces.scss) (הגדרה) | `.ui-stat-card.tone-info …` | בחירה בין `tone-info`, ‏`tone-warning`, ‏`tone-danger`, ‏`tone-violet` ו־`tone-neutral`. גוון חדש מוסיפים רק ב־`_surfaces.scss` | 📄 בחירה / 🌐 הגדרה |
| לשנות את צבע הכיתוב | `.ui-stat-card` | [_surfaces.scss](../src/styles/components/_surfaces.scss) | `.ui-stat-card, .ui-stat-grid > .ui-stat-card { color: var(--color-text); … }` | **לא משנים במסך בודד** (דרישה מחייבת, ראו [פרק 5](#ch5)) | 🌐 |
| לשנות את מצב הבחירה | mixin‏ `stat-card-active` | [_mixins.scss](../src/styles/abstracts/_mixins.scss) | `@mixin stat-card-active` | רקע ומסגרת. המחלקות שמפעילות את המצב: `.chosen`, ‏`.active`, ‏`.selected` ו־`[aria-pressed='true']` | 🌐 |
| לשנות את אפקט הריחוף | mixin‏ `stat-card-hover` | [_mixins.scss](../src/styles/abstracts/_mixins.scss) | `@mixin stat-card-hover` | `background`, `border-color`, `box-shadow`, `transform` | 🌐 |
| לפרוס את הכרטיסיות בשורה אחת | `.ui-stat-grid` | [_surfaces.scss](../src/styles/components/_surfaces.scss) | `.ui-stat-grid { grid-auto-flow: column; … }`, ‏`@media (max-width: 1000px)` | עוטפים את הכרטיסיות ב־`<div class="ui-stat-grid">`. הפריסה בשורה אחת אוטומטית | 🌐 |

### 1.5 כפתורים

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| ליצור כפתור ראשי | `.btn-primary` | ה־HTML. עיצוב: [_buttons.scss](../src/styles/components/_buttons.scss) | – | `<button type="button" class="btn-primary">שמירה</button>` | 📄 |
| ליצור כפתור משני | `.btn-secondary` | כנ״ל | – | `class="btn-secondary"` | 📄 |
| ליצור כפתור הוספה | `.btn-add` | כנ״ל | – | `<button class="btn-add"><span class="ui-icon" aria-hidden="true">add</span>הוספת …</button>`, תמיד עם אייקון. בכותרת: עם `headerActions` | 📄 |
| ליצור כפתור ייצוא | `.btn-secondary` + אייקון `download` | כנ״ל. דוגמה: [secretary-parents.html](../src/app/pages/secretary-parents/secretary-parents.html) | – | `<button headerActions type="button" class="btn-secondary"><span class="ui-icon" aria-hidden="true">download</span>יצוא לאקסל</button>` | 📄 |
| ליצור כפתור רענון | `.btn-refresh` | כנ״ל. דוגמה: [admin-billing.html](../src/app/admin/admin-billing/admin-billing.html) | – | `<button type="button" class="btn-refresh" [class.is-busy]="loading" [attr.aria-busy]="loading" [disabled]="loading"><span class="ui-icon" aria-hidden="true">refresh</span>רענון</button>`. בטעינה מוצגות שתי פרסות במקום האייקון. הטקסט והמידות לא משתנים. ראו [4.20](#c-busy) | 📄 |
| ליצור כפתור חזרה לרשימה | `.ui-back-link` | כנ״ל. עיצוב: [_buttons.scss](../src/styles/components/_buttons.scss) | – | `<button type="button" class="ui-back-link"><span class="ui-icon" aria-hidden="true">arrow_forward</span>חזרה לרשימה</button>` | 📄 |
| ליצור כפתור קישור עם אייקון | `.ui-back-link` (קישור עם חץ) או `.btn-link` (קישור טקסט) | [_buttons.scss](../src/styles/components/_buttons.scss) | `.ui-back-link`, ‏`.btn-link` | `.ui-back-link` מתאים לכל קישור־פעולה עם אייקון. `.btn-link` הוא טקסט עם קו תחתון בריחוף, בלי מבנה אייקון | 📄 |
| לשנות את צבע הכפתורים בכל המערכת | משתני הצבע | [_colors.scss](../src/styles/tokens/_colors.scss) | `--color-primary`, ‏`--color-primary-hover`, ‏`--color-border-strong` | את המשתנים הסמנטיים. כדי לשנות צבע לחווה אחת, דורסים בקובץ החווה ב־`styles/tokens/farms/` | 🌐 |
| לשנות את צבע ה־Hover | mixins‏ `btn-primary` / `btn-secondary` | [_mixins.scss](../src/styles/abstracts/_mixins.scss), [_colors.scss](../src/styles/tokens/_colors.scss) | `@mixin btn-primary` ← הפרמטר הרביעי של `btn-variant`; ‏`--color-hover` | את המשתנה, או את הפרמטר ב־mixin | 🌐 |
| לשנות את גובה כפתורי הפעולה | הטוקן `--btn-height` (סבב 6ב) | [_design.scss](../src/styles/tokens/_design.scss) | `--btn-height: 37px` — הגובה של "הוספת ילד/ה". משמש את `btn-layout`, ‏`btn-header-shape`, ‏`.ui-back-link`, כפתורי הטקסט של Material (`--mat-button-*-container-height`) ו־`app-confirm-dialog`. ‏`--control-height-sm` (32px) ל־`btn-sm` | את הטוקן בלבד. לא מוסיפים `min-height` / `padding` אנכי במסך. ראו [4.12](#c-buttons) | 🌐 |
| ליצור כפתור נייטרלי (ביטול) | `.btn-neutral` (או `.btn-cancel`, שיורש ממנו) | [_buttons.scss](../src/styles/components/_buttons.scss) | – | `class="btn-neutral"`: רקע לבן, טקסט ומסגרת אפורים | 📄 |
| ליצור כפתור מחיקה שחוזר בכל שורה | `.btn-icon.is-danger` | כנ״ל | – | `<button type="button" class="btn-icon is-danger" aria-label="מחיקת …" uiTip><span class="ui-icon" aria-hidden="true">delete</span></button>`: אייקון אדום על רקע שקוף | 📄 |
| לסמן כפתור כנבחר | `.is-selected` או `[aria-pressed]="true"` | כנ״ל | – | רקע `--color-primary-100`, מסגרת `--color-primary` | 📄 |
| לשנות את רדיוס הפינות | טוקנים | [_design.scss](../src/styles/tokens/_design.scss) | ‏`--radius-btn` (10px, כפתורים), ‏`--radius-btn-icon` (8px, כפתורי אייקון), ‏`--radius-chip` (6px, תגיות), ‏`--radius-table` (14px), ‏`--radius-segmented` (12px) | את הטוקן. הוא משפיע גם על כפתורי Material (דרך `--mat-*-container-shape` ב־`_material.scss`) | 🌐 |

### 1.6 סינון וחיפוש

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| להוסיף תיבת סינון למסך חדש | `<app-filter-panel>` | ה־HTML + `FilterPanelComponent` ב־`imports`. רכיב: [filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) | – | ראו [4.5](#c-filter) | 📄 |
| להוסיף שדה חיפוש עצמאי | `.ui-search` | ה־HTML. עיצוב: [_search-filter.scss](../src/styles/components/_search-filter.scss) | – | `<label class="ui-search"><span class="ui-icon" aria-hidden="true">search</span><input type="search" aria-label="…"></label>` | 📄 |
| להוסיף שדה חיפוש לתיבת סינון | `.ui-filter-field` + `.ui-search` | ה־HTML | – | `<label class="ui-filter-field ui-filter-field--wide"><span>חיפוש</span><span class="ui-search">…</span></label>` | 📄 |
| להוסיף Dropdown | `select` בתוך `.ui-filter-field`, או `select.ui-select` מחוץ לפאנל | ה־HTML | – | `<label class="ui-filter-field"><span>סטטוס</span><select>…</select></label>` | 📄 |
| להוסיף Dropdown עם חיפוש | `mat-select.ui-select` + `mat-option` עם `input` | ה־HTML. דוגמה: [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html) | `<mat-option class="search-option" …>` | ראו [4.7](#c-select). אין רכיב משותף ייעודי | 📄 |
| להוסיף שדה תאריך | `input type="date"` בתוך `.ui-filter-field` | ה־HTML. דוגמה: [claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) | `type="date"` | ראו [4.8](#c-date). אין תשתית ייעודית לתאריך | 📄 |
| לשנות את הרוחב של שדה מסוים | מחלקות `ui-filter-field--wide` / `--medium` / `--narrow` | ה־HTML. הגדרה: [_mixins.scss](../src/styles/abstracts/_mixins.scss) | `@mixin filter-grid` | מוסיפים את המחלקה המתאימה לשדה. לא נותנים רוחב בפיקסלים במסך | 📄 בחירה / 🌐 הגדרה |
| להוסיף סינון נוסף | `[moreToggle]` + `[expanded]` + `(expandedChange)` | ה־HTML + משתנה בוליאני אחד ב־TS. דוגמה: [secretary-parent-billing.component.html](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html) | `filtersExpanded` | הכפתור "סינון נוסף" / "הסתר סינון" מובנה ברכיב. ראו [4.5](#c-filter) | 📄 |
| להוסיף ניקוי סינון | מובנה ברכיב | – | `(clear)` | מספיק לממש `(clear)="clearFilters()"`. הכפתור מוצג אוטומטית | 📄 |
| לשנות את האייקון של ניקוי סינון | התבנית של הרכיב | [filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) | `filter_alt_off` | את שם האייקון | 🧩 כל תיבות הסינון |
| לשנות את מיקום ה־Tooltip | ברירת המחדל המערכתית (`UI_TOOLTIP_DEFAULTS`) | [ui-tip.directive.ts](../src/app/shared/directives/ui-tip.directive.ts), ‏[app.config.ts](../src/app/app.config.ts) | `position: 'above'` | ברירת המחדל לכל המערכת: מעל הכפתור, ממורכז, ומתחתיו כשאין מקום. לא מוסיפים `matTooltipPosition` מקומי. ראו [4.15](#c-tooltip) | 🌐 |
| להציג את מספר התוצאות אחרי סינון | Inputs‏ `[active]` + `[resultCount]` (+ `[resultText]` לנוסח "X מתוך Y") | ה־HTML + getter ב־TS | `get filtersActive()` | המספר מוצג משמאל בשורת הסיכום שמתחת לתיבה, רק כש־`active` הוא `true` | 📄 |
| להציג תגיות של הסינון הפעיל | slot‏ `filterTags` | ה־HTML. דוגמה: [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | `<div filterTags>` | תגיות `.filter-chip` מימין, המספר משמאל באותה שורה (סבב 6א) | 📄 |
| לבחור בין סינון ראשי לפנימי | Input‏ `variant` | ה־HTML | `variant="compact"` | ראשי (ברירת מחדל) למסך ראשי; `compact` לאזור בתוך כרטיס / חלון / לשונית פנימית. ראו [4.5](#c-filter) | 📄 |
| להוסיף כפתור אייקון לפאנל (למשל שמירת סינון) | `.ui-filter-icon` ב־`filterActions` | ה־HTML | `class="ui-filter-icon"` | ריבוע בגובה השדות עם מסגרת, `uiTip` + `aria-label` | 📄 |
| לשנות גובה שדות / ריווח של כל הסינונים | טוקני `--filter-*` | [_design.scss](../src/styles/tokens/_design.scss) | `--filter-control-h` | ערך אחד לכל המערכת. לא מתקנים גובה במסך | 🌐 |
| להגדיר שסינון ברירת המחדל לא ייחשב כסינון שהמשתמש הפעיל | getter‏ `filtersActive` במסך | ה־TS של המסך | `get filtersActive()` | מחשבים `active` מול ערכי ברירת המחדל. **אבל** כשהמסך מציג "X מתוך Y" (ילדים), מציגים אותו תמיד אחרי הטעינה (סבב 6א). אפשר להוסיף `class="is-unfiltered"` ל־`select` בערך ברירת המחדל | 📄 |

### 1.7 רכיבי טעינה

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לחפש בקובץ | מה לשנות | השפעה |
|---|---|---|---|---|---|
| להוסיף רכיב טעינה למסך | `<app-loading-panel>` | ה־HTML + `LoadingPanelComponent` ב־`imports`. רכיב: [loading-panel.component.ts](../src/app/shared/components/loading-panel/loading-panel.component.ts) | – | `<app-loading-panel *ngIf="loading" message="טוענים …"></app-loading-panel>` | 📄 |
| לשנות את כיתוב הטעינה | Input‏ `message` (חובה) + `description` | ה־HTML של המסך | `message="…"` | את הטקסט. הנוסח המקובל: "טוענים את …" עם `…` בסוף | 📄 |
| להציג טעינה במקום טבלה | `*ngIf` משלים | ה־HTML של המסך | דוגמה: [external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts) | `<app-loading-panel *ngIf="loading">` ו־`<div class="table-wrap" *ngIf="!loading">` | 📄 |
| להציג טעינה מתחת לתיבת סינון | סדר אלמנטים | כנ״ל | – | ממקמים את `app-loading-panel` **אחרי** `</app-filter-panel>` | 📄 |
| לטפל ברשימה ריקה אחרי טעינה | שורת "אין נתונים" בטבלה | כנ״ל | `לא נמצאו מחליפים` | אחרי הטעינה מציגים את הטבלה עם כותרות העמודות ושורת הודעה. לא מסתירים את הטבלה | 📄 |
| לטפל במסך שבו כמה אזורים נטענים בנפרד | `app-loading-panel` לכל אזור | ה־HTML. דוגמה: [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | `isLoading`, ‏`drawerLoading`, ‏`lessonsHistoryLoading`, ‏`ledgerLoading` | דגל טעינה נפרד לכל אזור, ורכיב טעינה בתוך האזור עצמו. לא מסתירים את כל המסך בגלל אזור אחד | 📄 |

### 1.8 בורר תצוגה, טבלאות ו־Tooltip (סבב 5)

| מה אני רוצה לבצע? | הרכיב או התשתית | הקובץ | מה לשנות | השפעה |
|---|---|---|---|---|
| להוסיף בורר תצוגה (חודשי / שנתי, יומי / שבועי…) | `<app-segmented>` | [segmented.component.ts](../src/app/shared/components/segmented/segmented.component.ts) | `[options]`, ‏`[value]`, ‏`(valueChange)`, ‏`label`. ראו [4.19](#c-segmented) | 📄 |
| להוסיף Tooltip לכפתור אייקון | `uiTip` | [ui-tip.directive.ts](../src/app/shared/directives/ui-tip.directive.ts) | `<button … aria-label="מחיקה" uiTip>`: הטקסט נלקח מ־`aria-label`. ראו [4.15](#c-tooltip) | 📄 |
| להציג טבלת נתונים | `<app-data-table>` | [data-table.component.ts](../src/app/shared/components/data-table/data-table.component.ts) | `[columns]`, ‏`[rows]`, ‏`mode`, תבניות `uiCell`. ראו [4.21](#c-table) | 📄 |
| לשנות את מראה הטבלאות המשותפות | טוקני `--table-*` ומחלקות `.ui-table*` | [_design.scss](../src/styles/tokens/_design.scss), ‏[_tables.scss](../src/styles/components/_tables.scss) | גובה שורה, צבע כותרת, מסגרת | 🧩 כל הטבלאות המשותפות |
| להציג חיווי טעינה בכפתור שאינו `.btn-refresh` | `.btn-busy-icon` + `.is-busy` | [_buttons.scss](../src/styles/components/_buttons.scss) | ראו [4.20](#c-busy) | 📄 |

---

<a id="ch2"></a>
## 2. ארכיטקטורת העיצוב העדכנית

### 2.1 מעטפת המערכת ואיך מסך נטען לתוכה

כל אזורי המשתמשים (`/parent`, `/instructor`, `/secretary`, `/independent`) נטענים דרך `LayoutComponent` ([layout.html](../src/app/layout/layout.html)):

```html
<main class="main-content">
  <div class="content-area">
    <router-outlet></router-outlet>   <!-- כאן Angular מוסיף את המסך עצמו כאח של router-outlet -->
  </div>
</main>
```

המרחק של המסך מהקצוות נבנה משתי שכבות:

1. **`.content-area`** ב־[layout.scss](../src/app/layout/layout.scss):
   - במחשב: `padding: 40px 30px 92px`.
   - עד רוחב 1023.98px: `padding: 12px 12px 76px`.
   - הריווח התחתון (סבב 6א) בגובה כפתור הנגישות הצף (18 + 58 + 16 במחשב, 12 + 52 + 12 במובייל): סוף התוכן נגלל אל מעל הכפתור ולא מוסתר מתחתיו.
   - בנוסף: `height: calc(100dvh - var(--header-h))` ו־`overflow: auto`. **הגלילה של המסך מתבצעת בתוך `.content-area` ולא ב־`body`.**

**מבנה הגלילה במעטפת המחוברת (סבב 6א, מחייב).**

| אזור | התנהגות |
|---|---|
| `html` / `body` | **אין גלילה חיצונית.** גובה המסמך = גובה החלון (נמדד: 0px עודף ב־20 מסכים, ב־8 גדלים / זום) |
| כותרת עליונה (`.header`) | `position: fixed`, ‏80px |
| תפריט צד (`.slider`) | `position: fixed`, גלילה פנימית ב־`app-slider .side-menu` |
| `.main-content` | בגובה החלון פחות הכותרת. **`overflow: clip`** — לא אזור גלילה, רק חוסם "בריחה" של אלמנטים שה־containing block שלהם הוא `main-content` |
| `.content-area` | אזור הגלילה של המסך. טבלאות, חלונות ומגירות גוללים בתוכם |

שני מקורות לגלילה החיצונית שהוסרו בסבב 6א:
1. **שורת הקישורים בתחתית המעטפת** (`<footer class="site-footer">` עם "הצהרת נגישות" ו"מדיניות פרטיות"): נוספה מתחת ל־`.body-layout`, שגובהו כבר 100dvh, והוסיפה כ־23px גלילה לכל המסכים. הוסרה: "מדיניות פרטיות" עבר לכותרת העליונה, ו"הצהרת נגישות" הוא הכפתור העגול הצף.
2. **עוגני focus-trap של מגירת הפרטים** (`.cdk-focus-trap-anchor`, ‏`position: absolute`) בהורים, במדריכים וברוכבים עצמאיים. המגירה (`mat-sidenav-container.drawer-container`) היא `position: static` בכוונה, כדי שהמגירה תיצמד ל־`main-content` ולא תיגלל עם הרשימה. לכן העוגנים, שבסוף טבלה ארוכה, "ברחו" מגלילת `.content-area` והאריכו את המסמך ב־1,200–1,800px (גם פוקוס עליהם גלל את כל הדף). הפתרון: `overflow: clip` ל־`.main-content` (לא `hidden`: ‏`clip` לא יוצר אזור גלילה ולא משפיע על אלמנטים `fixed`). **לא** הפכנו את `.content-area` ל־`position: relative`, כי אז המגירה הייתה נגללת עם הרשימה.

**מדיניות פרטיות והצהרת נגישות (סבב 6א).**
- **מדיניות פרטיות:** כפתור אייקון `privacy_tip` עם מסגרת עדינה (`btn-ghost privacy-button`), ‏`uiTip` ו־`aria-label` "מדיניות פרטיות", בכותרת העליונה בין "התקן אפליקציה" ל"התנתק", 38×38 (34×34 במובייל). פולט `(privacyClick)` וה־layout פותח את אותו חלון כמו קודם (`openPrivacyModal()`). גובה הכותרת לא השתנה.
- **הצהרת נגישות:** הכפתור העגול הצף משמאל למטה (`.accessibility-fab`), עם `uiTip="הצהרת נגישות"` (מעל הכפתור) ו־`aria-label` זהה. פעיל במקלדת (Enter / רווח), ה־Tooltip לא נחתך.
- תוכן המדיניות וההצהרה לא שונה. במסכים הציבוריים ובכניסה הקישורים שלהם נשארו.
- **רכיב הנגישות השחור (נגיש לי, ימין למטה):** הקבצים שלו (חצים, סמנים, אייקונים) נמצאים ב־`src/assets/nl-files/`. בלי `nl_dir` הרכיב מחשב את התיקייה לפי הסקריפט האחרון בדף — `main.js` של Angular שבשורש — ומבקש `/nl-files/…` שלא קיים (404), ולכן החצים לא הוצגו. **תוקן ב־[index.html](../src/index.html):** ‏`var nl_dir = "/assets/nl-files/";` בבלוק ההגדרות של הרכיב. קוד הספק לא שונה. הבעיה הייתה קיימת מאז שהרכיב נוסף (`6e8116c`) ואינה קשורה ל־CSS של העיצוב.
2. **מעטפת המסך** ב־[_page-shell.scss](../src/styles/base/_page-shell.scss): הכלל `.content-area > router-outlet + *` נותן לרכיב ה־Host של כל מסך:
   - `display: block`, ‏`margin: 0` ו־`max-width: none`;
   - `padding: var(--page-shell-pad)`, כאשר `--page-shell-pad: clamp(10px, 1.5vw, 24px)`.

נקודת הייחוס היא המסך "ילדים בחווה". אלה המדידות של תחילת הכותרת:

| גודל מסך | למעלה | ימין | שמאל | רוחב התוכן |
|---|---|---|---|---|
| 1366×768 | 60px | 50px | 50px | 985px |
| 1536×864 | 63px | 53px | 53px | 1150px |
| 1920×1080 | 64px | 54px | 54px | 1532px |
| 390 (מובייל) | 22px | 22px | 22px | 346px |

מסבב 6א אין פס גלילה חיצוני לדפדפן, ולכן התוכן רחב ב־10px מהמדידות שבטבלה (רוחב פס הגלילה של Chrome ב־Windows). למשל ב־1366×768 אזור התוכן גדל מ־1076px ל־1086px. הריווחים עצמם לא השתנו.

**למה אין צורך ב־`!important`:** הספציפיות של `.content-area > router-outlet + *` היא (0,1,1). היא גבוהה מ־`:host` מקומי, שהוא (0,1,0) אחרי הקימפול. לכן המעטפת גוברת על ריווח מקומי של `:host`, ואין צורך ב־`!important`.

מסכים ציבוריים (`/home`, הרשמה, תשלום חד־פעמי) ומסכי `/admin/*` **אינם** נטענים בתוך `.content-area`, ולכן המעטפת לא חלה עליהם.

### 2.2 טעינת קובצי הסגנון הגלובליים ‏(angular.json)

בקובץ `angular.json`, תחת `build → options`:

```json
"styles": [
  "@angular/material/prebuilt-themes/azure-blue.css",
  "src/styles/main.scss",
  { "input": "src/styles/tokens/farms/tokens-bereshit_farm.scss", "bundleName": "tokens-bereshit_farm", "inject": false },
  … (קובץ לכל חווה, inject: false)
],
"stylePreprocessorOptions": { "includePaths": ["src/styles"] }
```

- **`includePaths: ["src/styles"]`** מאפשר לכל קובץ SCSS של רכיב לכתוב `@use 'ui' as *;` בלי נתיב יחסי.
- **קובצי החוות** נבנים כקובצי CSS נפרדים (`tokens-<schema>.css`) ולא מוזרקים לעמוד. `TokensService` ([tokens.service.ts](../src/app/services/tokens.service.ts)) מוסיף אותם בזמן ריצה כ־`<link id="tenant-tokens">` לפי ה־schema של החווה. הם נטענים אחרונים, ולכן הדריסות שבהם גוברות על פלטת ברירת המחדל.
- גם קונפיגורציית `test` טוענת את `main.scss`.

### 2.3 סדר הטעינה בתוך `main.scss`

[main.scss](../src/styles/main.scss) טוען את הקבצים בסדר הזה. בשוויון ספציפיות, הקובץ שנטען מאוחר יותר גובר.

1. `tokens/colors`: כל משתני הצבע (`:root`).
2. `tokens/design`: גופן, גדלים, ריווחים, רדיוסים, צללים ומעברים.
3. `base/base`: ‏`body`, הגופן האחיד וסרגלי גלילה.
4. `base/icons`: הגופן Material Symbols Rounded, ‏`.ui-icon` ו־`.ui-icon-horse` / `.ui-icon-rider`.
5. `base/page-shell`: מעטפת המסך.
6. `vendors/material`: מיפוי משתני Material לפלטה, ו־`mat-select` אחיד.
7. `components/buttons`, ‏`surfaces`, ‏`tables`, ‏`forms`, ‏`search-filter`, ‏`page-header` ו־`overlays`.

**קובצי ה־SCSS של הרכיבים** נטענים אחרי הגלובליים (Angular מזריק אותם עם הרכיב). בשוויון ספציפיות **הכלל המקומי גובר**, ולכן כללים גלובליים רגישים קיבלו ספציפיות מוגברת. ראו [2.6](#ch2-enc).

### 2.4 משתני צבעים וגדלים

| שכבה | קובץ | מה יש בו |
|---|---|---|
| סולמות בסיס | [_colors.scss](../src/styles/tokens/_colors.scss) | ‏`--color-primary-50…900`, ‏`secondary`, ‏`accent`, ‏`neutral`, ‏`success`, ‏`warning`, ‏`danger`, ‏`info` ו־`violet` |
| תפקידים סמנטיים | אותו קובץ | ‏`--color-text`, ‏`--color-border`, ‏`--color-primary`, ‏`--color-hover`, ‏`--color-selected` וכו'. נגזרים מהסולמות |
| טוקנים שאינם צבע | [_design.scss](../src/styles/tokens/_design.scss) | ‏`--font-*`, ‏`--space-*`, ‏`--radius-*`, ‏`--shadow-*`, ‏`--transition-*`, ‏`--control-height-*`, ‏`--icon-size-*`, ‏`--header-h` ו־`--z-*` |
| דריסה לחווה | `src/styles/tokens/farms/tokens-*.scss` | דריסת משתני צבע בלבד |

רכיבים משתמשים **רק** ב־`var(--…)`, ולא בערכים קשיחים. הטבלה המלאה נמצאת ב[פרק 6](#ch6).

### 2.5 רכיב Angular משותף לעומת מחלקת CSS משותפת

| | רכיב Angular משותף | מחלקת CSS משותפת |
|---|---|---|
| דוגמאות | `app-page-header`, ‏`app-tabs-frame`, ‏`app-filter-panel`, ‏`app-loading-panel` | `.btn-add`, ‏`.ui-stat-card`, ‏`.ui-search`, ‏`.ui-back-link`, ‏`.ui-tab` |
| מה מקבלים | מבנה HTML קבוע, לוגיקה קטנה (למשל טקסט מספר התוצאות) ו־slots לתוכן | מראה בלבד. את ה־HTML כותבים בעצמך לפי המבנה המתועד |
| מה צריך במסך | `import` ב־TS + הוספה ל־`imports` של הרכיב | שום דבר. הקלאס גלובלי |
| איפה העיצוב | ב־`src/styles/components/*.scss` (גלובלי) | אותו מקום |
| מתי לבחור | כשיש מבנה שחוזר על עצמו או התנהגות | כשמדובר באלמנט בודד (כפתור, כרטיס) |

גם ברכיבי Angular המשותפים, רוב העיצוב יושב בקובץ SCSS **גלובלי** ולא בתוך הרכיב. `app-loading-panel` הוא היוצא מן הכלל: הוא מגיע עם `loading-panel.component.scss` משלו.

**שכבות ה־SCSS המשותפות:**
- `_mixins.scss` מכיל את **ההגדרה היחידה** של כל רכיב גרפי: ‏`*-skin` למראה ו־`*-layout` למידות.
- `_placeholders.scss` יוצר שרשרת ירושה: `%btn` ← `%btn-primary` ← `%btn-save` / `%btn-add`.
- הקבצים ב־`components/` יוצרים מהם את המחלקות הגלובליות (`.btn-primary { @extend %btn-primary; }`).
- קובץ של מסך יכול להשתמש ב־`@extend %btn-primary` או ב־`@include filter-clear` דרך `@use 'ui' as *;`.

<a id="ch2-enc"></a>
### 2.6 ‏View Encapsulation וההשפעה שלה

כל הרכיבים בפרויקט משתמשים ב־Emulated Encapsulation, ברירת המחדל של Angular:
- כלל מקומי `.x {}` מקומפל ל־`.x[_ngcontent-xxx]`, בספציפיות (0,2,0).
- כלל מקומי `button {}` מקומפל ל־`button[_ngcontent-xxx]`, בספציפיות (0,1,1).
- `:host` מקומפל ל־`[_nghost-xxx]`, בספציפיות (0,1,0).

**ההשלכות המעשיות:**
- כלל גלובלי `.ui-stat-card` (0,1,0) **מפסיד** לכלל מקומי `button { color: inherit }` (0,1,1). זה בדיוק מה שקרה בתביעות ובחיובים. הפתרון היה להוסיף לכלל הגלובלי ספציפיות `.ui-stat-grid > .ui-stat-card` (0,2,0).
- מאותה סיבה הכללים הגלובליים של כפתורי כותרת (`.ui-page-head .ui-page-head__actions > …`), של לשוניות (`.ui-tabs > .ui-tab`), של חיפוש (`.ui-search[class]`) ושל כפתורי סינון (`.ui-filter-panel .ui-filter-actions > …`) כתובים עם ספציפיות מוגברת.
- **תוכן מוקרן (Content Projection)** שומר את מאפיין ה־encapsulation של התבנית **שבה הוא נכתב**. כלומר, כפתור `headerActions` שנכתב בתבנית של מסך הילדים מושפע מכללי ה־SCSS של מסך הילדים, גם כשהוא מוצג בתוך `app-page-header`.

### 2.7 ‏Content Projection ברכיבים המשותפים

| רכיב | slots (מאפיין על האלמנט המוקרן) | ברירת מחדל (ללא מאפיין) |
|---|---|---|
| `app-page-header` | `headerMeta`, ‏`headerSubtitle`, ‏`headerActions`, ‏`headerNote`, ‏`headerAside`, ‏`headerBelow` | לא מוצג (אין `ng-content` כללי) |
| `app-tabs-frame` | ‏`uiTab` או מחלקה `ui-tab` (לשוניות), ‏`tabsHint`, ‏`tabsActions` | גוף המסגרת (`.ui-tabs-body`) |
| `app-filter-panel` | `filterActions` (כפתורים לפני ניקוי סינון), ‏`filterFooter` (אחרי שורת התוצאות) | שורת השדות (`.ui-filter-grid`) |

### 2.8 שילוב Angular Material

- ערכת `azure-blue` המובנית נטענת ראשונה.
- [_material.scss](../src/styles/vendors/_material.scss) דורס את כל משתני `--mat-sys-*` כך שיצביעו על פלטת המערכת ועל `--font-family`. לכן גם Dialog, ‏Menu, ‏Tooltip, ‏Slide Toggle ו־Paginator מקבלים את צבעי החווה.
- `mat-select` בתוך `.ui-filter-field` או עם `class="ui-select"` מקבל מראה זהה ל־`select` רגיל: גובה 40px בתוך פאנל הסינון (`--filter-control-h`, סבב 6א) ו־45px עם `ui-select` מחוץ לפאנל, מסגרת ופאנל אפשרויות אחיד.
- `.cdk-overlay-container` מקבל `z-index` מקסימלי, כדי שדיאלוגים ותפריטים יופיעו מעל המגירות.
- `<mat-icon>` מקבל אוטומטית את המחלקה `material-icons`, שמופנית לגופן Material Symbols Rounded ([_icons.scss](../src/styles/base/_icons.scss)).

### 2.9 ‏RTL ורספונסיביות

**RTL:**
- הרכיבים המשותפים מגדירים `dir="rtl"` על האלמנט הראשי שלהם.
- בעיצוב משתמשים בתכונות לוגיות (`margin-inline-start`, ‏`padding-inline-start`, ‏`text-align: start/end`), ולכן היישור נכון בעברית.
- חץ "חזרה" הוא `arrow_forward`, כי ב־RTL הוא מצביע ימינה.

**נקודות השבירה:**

| רוחב | מה קורה | קובץ |
|---|---|---|
| ≤1100px | שדות הסינון יורדים לשורות (`flex-basis: 180px`) | `_search-filter.scss` |
| ≤1023.98px | התפריט הופך למגירה וכפתור המבורגר מופיע. ‏`.content-area` עובר ל־`padding: 12px`, והכותרת שומרת 46px לכפתור ההמבורגר | `layout.scss`, ‏`_page-header.scss` |
| ≤1000px | כרטיסיות המידע עוברות לרשת `auto-fill` עם `minmax(160px, 1fr)` | `_surfaces.scss` |
| ≤720px | ריבוע האייקון של הכותרת מוסתר, וכפתורי הכותרת יורדים לשורה מלאה. תיבת הסינון עוברת לעמודה אחת, ופס הלשוניות נשבר לשורות | `_page-header.scss`, ‏`_search-filter.scss`, ‏`_surfaces.scss` |
| ≤360px | התאמות של התפריט | `layout.scss` |

### 2.10 איך מסך חדש מקבל את העיצוב המשותף

1. **אוטומטית, בלי לעשות כלום:**
   - ריווח המעטפת;
   - גופן, צבעי `body` וסרגלי גלילה;
   - `select` ו־`option` גלובליים;
   - צבעי Material;
   - כל המחלקות הגלובליות (`.btn-*`, ‏`.ui-*`, ‏`.chip-*`).
2. **דרך `imports`:** ‏`PageHeaderComponent`, ‏`TabsFrameComponent`, ‏`FilterPanelComponent` ו־`LoadingPanelComponent`.
3. **דרך `@use 'ui' as *;`** בקובץ ה־SCSS של המסך: גישה ל־mixins ול־placeholders, למקרה שצריך לבנות אלמנט מקומי שנראה כמו רכיב משותף.

### 2.11 תרשים השכבות

```mermaid
flowchart TB
  subgraph BUILD["angular.json → styles"]
    MAT["azure-blue.css (Material)"]
    MAIN["src/styles/main.scss"]
    FARM["tokens/farms/tokens-*.scss<br/>(inject:false → נטען בזמן ריצה)"]
  end

  subgraph TOKENS["שכבת טוקנים (:root)"]
    COLORS["tokens/_colors.scss"]
    DESIGN["tokens/_design.scss"]
  end

  subgraph ABS["abstracts (לא מייצר CSS)"]
    MIX["_mixins.scss<br/>*-skin / *-layout"]
    PH["_placeholders.scss<br/>%btn → %btn-primary → %btn-add"]
    UI["_ui.scss<br/>@use 'ui' as *"]
  end

  subgraph GLOBAL["CSS גלובלי"]
    BASE["base/_base · _icons · _page-shell"]
    VEND["vendors/_material"]
    COMP["components/_buttons · _surfaces · _tables<br/>_forms · _search-filter · _page-header · _overlays"]
  end

  subgraph NG["רכיבי Angular משותפים (src/app/shared/components)"]
    HDR["app-page-header"]
    TABS["app-tabs-frame"]
    FILT["app-filter-panel"]
    LOAD["app-loading-panel"]
    SUBS["app-external-substitutes<br/>(src/app/shared/external-substitutes)"]
  end

  subgraph APP["מעטפת האפליקציה"]
    LAYOUT["LayoutComponent<br/>.content-area > router-outlet"]
    SCREEN["מסך (Host) + ה-SCSS המקומי שלו"]
  end

  MAIN --> COLORS & DESIGN & BASE & VEND & COMP
  FARM -. דורס צבעים .-> COLORS
  MIX --> PH --> UI
  MIX --> COMP
  PH --> COMP
  UI --> SCREEN
  COMP --> HDR & TABS & FILT
  LOAD --> SUBS
  FILT --> SUBS
  LAYOUT --> SCREEN
  BASE -- page-shell --> SCREEN
  SCREEN --> HDR & TABS & FILT & LOAD
  TOKENS --> GLOBAL
```

---

<a id="ch3"></a>
## 3. מפת הקבצים של תשתית העיצוב

### 3.1 טבלת הקבצים

| נתיב הקובץ | סוג | אחריות | תלות בקבצים אחרים | היכן נעשה בו שימוש |
|---|---|---|---|---|
| [angular.json](../angular.json) | הגדרות | רשימת קובצי הסגנון, ‏`includePaths` וקובצי החוות | – | build / serve / test |
| [src/index.html](../src/index.html) | HTML | טעינת הגופן Heebo מ־Google Fonts | – | כל האפליקציה |
| [src/styles/main.scss](../src/styles/main.scss) | SCSS ראשי | סדר הטעינה של כל הסגנון הגלובלי | כל הקבצים שבטבלה | ‏`angular.json` |
| [src/styles/_ui.scss](../src/styles/_ui.scss) | SCSS (forward) | נקודת הכניסה לקובצי רכיבים: `@use 'ui' as *;` | `_mixins`, ‏`_placeholders` | רוב קובצי ה־`.scss` של מסכים |
| [src/styles/tokens/_colors.scss](../src/styles/tokens/_colors.scss) | טוקנים | **רשימת הצבעים היחידה** | – | כל הקבצים, דרך `var()` |
| [src/styles/tokens/_design.scss](../src/styles/tokens/_design.scss) | טוקנים | גופן, ריווחים, רדיוסים, צללים, מידות פריסה ו־z-index | `_colors` (צללים) | כל הקבצים |
| `src/styles/tokens/farms/tokens-*.scss` (5 קבצים) | טוקנים לחווה | דריסת צבעים לחווה מסוימת | `_colors` | `TokensService`, בזמן ריצה |
| [src/styles/abstracts/_mixins.scss](../src/styles/abstracts/_mixins.scss) | mixins | ההגדרה היחידה של כפתור, תגית, כרטיס, לשונית, טבלה, שדה, חיפוש, סינון וכרטיס מידע | – | ‏`_placeholders`, ‏`components/*`, מסכים |
| [src/styles/abstracts/_placeholders.scss](../src/styles/abstracts/_placeholders.scss) | placeholders | שרשרת ירושה (`%btn-*`, ‏`%chip-*`, ‏`%stat-*`, ‏`%tab*`, ‏`%filter-*`) | `_mixins` | ‏`components/*`, מסכים |
| [src/styles/base/_base.scss](../src/styles/base/_base.scss) | בסיס | ‏`body`, גופן לכל הפקדים, סרגלי גלילה | טוקנים | גלובלי |
| [src/styles/base/_icons.scss](../src/styles/base/_icons.scss) | בסיס | Material Symbols Rounded, ‏`.ui-icon`, ‏`.ui-icon-horse` ו־`.ui-icon-rider` | חבילת `material-symbols`, ‏`_mixins` | גלובלי |
| [src/styles/base/_page-shell.scss](../src/styles/base/_page-shell.scss) | בסיס | מעטפת המסך (`--page-shell-pad`) | ‏`.content-area` ב־layout | כל מסך בתוך `LayoutComponent` |
| [src/styles/vendors/_material.scss](../src/styles/vendors/_material.scss) | ספק | ‏`--mat-sys-*` ← פלטה, ‏`mat-select` אחיד, ‏z-index של overlay | טוקנים | כל רכיבי Material |
| [src/styles/components/_buttons.scss](../src/styles/components/_buttons.scss) | רכיבים | ‏`.btn-*`, ‏`.btn-add`, ‏`.btn-refresh`, ‏`.ui-back-link`, כפתורי Material | ‏`_mixins`, ‏`_placeholders` | כל המסכים |
| [src/styles/components/_surfaces.scss](../src/styles/components/_surfaces.scss) | רכיבים | כרטיס, תגיות, לשוניות, מסגרת לשוניות, כרטיסיות מידע, תפריט | כנ״ל | כל המסכים, ‏`app-tabs-frame` |
| [src/styles/components/_search-filter.scss](../src/styles/components/_search-filter.scss) | רכיבים | ‏`.ui-search`, ‏`.ui-filter-*` ו־`select.ui-select` | כנ״ל | ‏`app-filter-panel` ושדות חיפוש |
| [src/styles/components/_page-header.scss](../src/styles/components/_page-header.scss) | רכיבים | כל העיצוב של `app-page-header` | כנ״ל | ‏`app-page-header` |
| [src/styles/components/_forms.scss](../src/styles/components/_forms.scss) | רכיבים | ‏`select` ו־`option` גלובליים, צ'קבוקס ומתג | טוקנים | גלובלי |
| [src/styles/components/_tables.scss](../src/styles/components/_tables.scss) | רכיבים | ‏`.table`, ‏`.slots-list` ו־`.list-block` | ‏`_mixins` | מסכים שמשתמשים במחלקות אלה |
| [src/styles/components/_overlays.scss](../src/styles/components/_overlays.scss) | רכיבים | דיאלוג אישור, ‏toast / snackbar ומראה ה־Tooltip (`.mat-mdc-tooltip`) | טוקנים | דיאלוגים, הודעות ו־tooltip |
| [src/styles/features/_request-details-common.scss](../src/styles/features/_request-details-common.scss) | partial משותף | עיצוב משותף לפרטי בקשות | – | רכיבי `secretarial-requests-page/request-*` |
| [src/styles/features/_waitlist-notes.scss](../src/styles/features/_waitlist-notes.scss) | partial משותף | הערות ברשימת המתנה | – | רכיבי רשימת המתנה |
| [src/app/layout/layout.html](../src/app/layout/layout.html) + [layout.scss](../src/app/layout/layout.scss) | רכיב מעטפת | ‏Header, תפריט צד, ‏`.content-area` ו־`router-outlet` | `_page-shell` | כל אזורי המשתמשים |
| [src/app/shared/slider/slider.scss](../src/app/shared/slider/slider.scss) | רכיב | תפריט הצד, **כולל המיפוי של מפתחות האייקונים** (`.i-children::before { content: "child_care" }`) | `_mixins` | ‏`app-slider` |
| [page-header.component.ts](../src/app/shared/components/page-header/page-header.component.ts) | רכיב Angular | כותרת מסך | `_page-header.scss` | 43 תבניות |
| [tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) | רכיב Angular | מסגרת לשוניות | `_surfaces.scss` | 17 תבניות |
| [filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) | רכיב Angular | תיבת סינון | `_search-filter.scss`, ‏`MatTooltipModule` | 20 תבניות |
| [loading-panel.component.ts](../src/app/shared/components/loading-panel/loading-panel.component.ts) + `.html` + `.scss` | רכיב Angular | רכיב טעינה | ה־SCSS שלו | 32 תבניות |
| [segmented.component.ts](../src/app/shared/components/segmented/segmented.component.ts) + `.scss` (סבב 5) | רכיב Angular | בורר תצוגה | טוקנים | סיכום וגרפים, הלוח, כרטיס הילד |
| [data-table.component.ts](../src/app/shared/components/data-table/data-table.component.ts) + `.html`, ‏[table-columns.ts](../src/app/shared/components/data-table/table-columns.ts), ‏[ui-cell.directive.ts](../src/app/shared/components/data-table/ui-cell.directive.ts), ‏[column-settings-panel.component.ts](../src/app/shared/components/data-table/column-settings-panel.component.ts) (סבב 5) | רכיב Angular | טבלת נתונים והגדרת עמודות | ‏`_tables.scss`, ‏`ui-tip`, ‏CDK Overlay / Drag&Drop | היסטוריית שליחות (פיילוט) |
| [ui-tip.directive.ts](../src/app/shared/directives/ui-tip.directive.ts) (סבב 5) | הנחיית Angular | ‏Tooltip אחיד ושם נגיש לכפתורי אייקון | ‏`MatTooltip`, ‏`app.config.ts` | 34 רכיבים |
| [external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts) | רכיב Angular (תשתית קודמת) | ניהול מחליפים חיצוניים | ‏`app-filter-panel`, ‏`app-loading-panel` | "מדריכים בחווה", ‏`external-cover` |
| [confirm-dialog.component.ts](../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) | רכיב Angular (תשתית קודמת) | דיאלוג אישור | `.ui-confirm-dialog` ב־`_overlays.scss` | 11 קבצים |
| [tokens.service.ts](../src/app/services/tokens.service.ts) | שירות | טעינת קובץ הצבעים של החווה בזמן ריצה | קובצי `tokens-*.css` | ‏`current-user.service.ts`, ‏`login.component.ts` |

> המספרים בעמודה האחרונה הם מספר קובצי HTML ו־TS שמכילים את התגית (`grep`), נכון לקומיט `dde8369`.

### 3.2 מה נכון לשנות בכל קובץ, ומה עלול להיפגע

| קובץ | שינויים מתאימים | מה עלול להיפגע |
|---|---|---|
| `_colors.scss` | ערכי צבע בסולמות, מיפוי תפקידים סמנטיים | כל המערכת וכל החוות שלא דורסות את המשתנה. שינוי של `--color-border` משנה כל מסגרת |
| `_design.scss` | גדלים וריווחים | ‏`--btn-height` משנה את כל כפתורי הפעולה (סבב 6ב). ‏`--control-height-md` משנה שדות כלליים וכפתורי אייקון. ‏`--header-h` משנה את גובה `.content-area` |
| `_mixins.scss` | מראה של רכיב גרפי | כל מקום שמשתמש ב־`@include` או ב־`@extend` של ה־mixin או ה־placeholder, כולל מסכים שמשתמשים בו מקומית |
| `_page-shell.scss` | המרחק של כל המסכים מהקצוות | היישור של **כל** המסכים. יש לבדוק מול "ילדים בחווה" בכל נקודות השבירה |
| `_page-header.scss` | מראה הכותרת | 43 מסכים |
| `_search-filter.scss` | מראה תיבת הסינון והשדות | 20 תיבות סינון, וכל שדה `.ui-search` |
| `_surfaces.scss` | לשוניות, כרטיסיות ותגיות | כל המסכים עם לשוניות או כרטיסיות. לשוניות עצמאיות (`.ui-tabs` מחוץ למסגרת) מושפעות בנפרד |
| `_forms.scss` | `select` גלובלי (כולל `!important`) | **כל** ה־`select` במערכת, גם בדיאלוגים |
| קובץ רכיב Angular משותף | מבנה, Inputs ו־slots | כל המסכים שמשתמשים בו. שינוי שם של slot שובר מסכים בלי שגיאת קומפילציה, כי התוכן פשוט לא יוצג |

---

<a id="ch4"></a>
## 4. תיעוד מפורט של הרכיבים המשותפים

> **מקרא מקור:**
> - **חדש בענף:** נוצר במשימת העיצוב.
> - **תשתית קודמת:** היה קיים לפני הענף, והעבודה שינתה אותו או נשענת עליו.

<a id="c-shell"></a>
### 4.1 מעטפת המסך – `_page-shell.scss` (חדש בענף)

**א. מטרה.**
- ממקם כל מסך באותו מרחק מתפריט הצד, מהחלק העליון ומהקצה השמאלי, לפי "ילדים בחווה".
- פותר בעיה שהייתה לפני כן: כל מסך הגדיר `padding`, `margin` ו־`max-width` משלו, ולכן הכותרות "קפצו" בין מסכים.

**ב. קבצים.**
- [src/styles/base/_page-shell.scss](../src/styles/base/_page-shell.scss)
- [src/app/layout/layout.scss](../src/app/layout/layout.scss) (`.content-area`)
- [src/app/layout/layout.html](../src/app/layout/layout.html)

**ג. דרישות שימוש.**
- אין צורך ב־import או בהגדרה. כל מסך שהנתב טוען בתוך `LayoutComponent` מקבל את המעטפת אוטומטית.
- **אסור** להגדיר ב־`:host` או בעוטף הראשי של המסך: ‏`padding` חיצוני, ‏`margin`, ‏`max-width` או `width` קבוע.

| הגדרה | סוג | ערך | תפקיד |
|---|---|---|---|
| `--page-shell-pad` | משתנה CSS | `clamp(10px, 1.5vw, 24px)` | ריווח המסך בתוך `.content-area`, בכל הצדדים |
| הסלקטור `.content-area > router-outlet + *` | כלל CSS | – | פוגע ב־Host של המסך: האח הראשון אחרי `router-outlet` |
| `.content-area { scrollbar-gutter: stable }` | כלל CSS (סבב 4) | – | שומר תמיד מקום לפס הגלילה האנכי של אזור התוכן. כך הרוחב לא משתנה כשהנתונים נטענים והמסך נעשה ארוך מהחלון, ומסכים קצרים וארוכים מתיישרים זהה |

**ד. שימוש מינימלי.** אין קוד. מספיק לא להוסיף ריווח חיצוני ל־`:host`.

**ה. דוגמה מלאה.** "ילדים בחווה" ([secretary-children.component.scss](../src/app/pages/secretary-children/secretary-children.component.scss)) לא מגדיר ריווח חיצוני בכלל. הריווח הפנימי מוגדר בעוטפים הפנימיים (`.surface`, ‏`.table-container`).

**ו. שינוי ותחזוקה.**

| מה רוצים לשנות | איפה | השפעה |
|---|---|---|
| ריווח מעטפת לכל המסכים | ‏`--page-shell-pad` ב־`_page-shell.scss` | 🌐 |
| ריווח בסיס | ‏`.content-area` ב־`layout.scss` (`40px 30px`, ובמובייל `12px`) | 🌐 |
| מקום שמור לפס הגלילה | ‏`.content-area { scrollbar-gutter: stable }` ב־`_page-shell.scss`. **לא להסיר**: בלי זה הכותרת והתוכן זזים כשפס הגלילה מופיע | 🌐 |
| הגבלת רוחב לכל המסכים | להוסיף `max-width` + `margin-inline: auto` בכלל של `_page-shell.scss` | 🌐 |
| מסך שחייב פריסה מיוחדת (למשל לוח במסך מלא) | עוטף פנימי בתוך המסך. לא לשנות את ה־Host | 📄 |

**ז. טעויות נפוצות.**
- **ריווח כפול.** לפני העבודה היה למסכים כמו `.approvals-wrapper`, ‏`.page-wrap`, ‏`.billing` ו־`.claims` ריווח משלהם, והתוכן היה מוזח פנימה יחסית ל"ילדים בחווה". בסבב 3 הוסר ריווח חיצוני מקומי מכ־30 מסכים.
- **סלקטור שלא תאם לתבנית.** ב־[guide.component.scss](../src/app/pages/guide/guide.component.scss) הכלל הראשי היה `.parent-home`, אבל בתבנית יש `.instructor-home`. העיצוב לא חל בכלל. הבעיה תוקנה בסבב 3.
- **`margin-bottom` מקומי על `app-page-header`.** הוא יוצר מרווח שונה בין הכותרת לתוכן. הערך האחיד הוא 16px ומגיע מהקובץ הגלובלי.
- **מסך שעוטף את עצמו ב־`main` עם `padding`.** הריווח מוכפל. הבעיה הוסרה ב"היום בחווה" ובמסכי האינטקים.
- **תזוזה בזמן טעינה בגלל פס הגלילה (תוקן בסבב 4).** `.content-area` הוא אזור הגלילה. לפני התיקון, כשהנתונים נטענו והמסך נעשה ארוך מהחלון, הופיע פס גלילה (כ־10–15px). אז רוחב התוכן קטן, והכותרת והתוכן זזו. גם מסכים קצרים (בלי פס) וארוכים (עם פס) לא התיישרו זה לזה. **הפתרון:** `scrollbar-gutter: stable`. **שימו לב:** Playwright במצב headless מסתיר פסי גלילה כברירת מחדל (`--hide-scrollbars`), ולכן מדידה אוטומטית לא מגלה את הבעיה. במדידות צריך להפעיל את הדפדפן עם `ignoreDefaultArgs: ['--hide-scrollbars']`.

<a id="c-header"></a>
### 4.2 כותרת מסך – `app-page-header` (חדש בענף)

**א. מטרה.**
- כותרת אחידה לכל מסך: ריבוע אייקון, כותרת ראשית ומשפט הסבר בצד ימין, וכפתורי פעולה ומשפט עדכון בצד שמאל.
- נקודת הייחוס: הכותרת של "ילדים בחווה". אין לה מסגרת חיצונית.

**ב. קבצים.**

| סוג | נתיב |
|---|---|
| TypeScript + Template | [src/app/shared/components/page-header/page-header.component.ts](../src/app/shared/components/page-header/page-header.component.ts) |
| SCSS (גלובלי) | [src/styles/components/_page-header.scss](../src/styles/components/_page-header.scss) |
| קובצי עזר | ‏`btn-header-shape` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss); ‏`.ui-icon-horse` / `.ui-icon-rider` ב־[_icons.scss](../src/styles/base/_icons.scss) |
| Types | אין טיפוסים ייעודיים |

**ג. דרישות שימוש.**
- רכיב Standalone.
- import: ‏`import { PageHeaderComponent } from '<יחסי>/shared/components/page-header/page-header.component';` ולהוסיף את `PageHeaderComponent` ל־`imports` של הרכיב.
- אין צורך במשתנים או בפונקציות בצד המסך.

| שם הפרמטר | סוג | חובה/אופציונלי | ברירת מחדל | תפקיד | דוגמה |
|---|---|---|---|---|---|
| `icon` | `string` | אופציונלי, אבל נדרש לפי הדרישות | `''` (בלי ריבוע) | שם אייקון של Material Symbols, או `horse` / `rider` | `icon="child_care"` |
| `title` | `string` | **חובה בפועל** | `''` | הכותרת הראשית (`h2`) | `title="ילדים בחווה"` |
| `subtitle` | `string` | אופציונלי | `''` (לא מוצג) | משפט הסבר | `subtitle="בחירת ילד תפתח…"` |
| slot‏ `headerMeta` | אלמנט מוקרן | אופציונלי | – | טקסט קטן לצד הכותרת | `<span headerMeta>2 מתוך 4 מדריכים</span>` |
| slot‏ `headerSubtitle` | אלמנט מוקרן | אופציונלי | – | תוכן נוסף בשורת המשנה (כרגע לא בשימוש) | `<span headerSubtitle>…</span>` |
| slot‏ `headerActions` | אלמנט מוקרן | אופציונלי | – | כפתורים בצד שמאל | `<button headerActions class="btn-add">` |
| slot‏ `headerNote` | אלמנט מוקרן | אופציונלי | – | משפט קטן מתחת לכפתורים | `<span headerNote>עודכן ב־15:21</span>` |
| slot‏ `headerAside` | אלמנט מוקרן | אופציונלי | – | תוכן אחר בצד שמאל (תמונה, איור) | `<svg headerAside …>` |
| slot‏ `headerBelow` | אלמנט מוקרן | אופציונלי | – | שורה נפרדת מתחת לכותרת | `<div headerBelow class="chips-row">` |

- **Outputs:** אין.
- **Selector:** `app-page-header`. ה־Host מקבל אוטומטית את המחלקה `ui-page-head-host`.
- **עיצוב הכפתורים ב־`headerActions`:**
  - כל `button` או `a` נראה כמשני: לבן, עם מסגרת וטקסט ירוקים.
  - עם `.btn-primary`, ‏`.btn-add` או `.primary` הוא נראה כראשי.
  - שני הסוגים מקבלים את צורת הכותרת: 37px גובה, רדיוס 10px ואייקון 19px.

**ד. שימוש מינימלי.**

```html
<app-page-header icon="groups" title="הורים בחווה"></app-page-header>
```

**ה. דוגמה מלאה: כותרת שמשתנה לפי לשונית, עם כמה כפתורים.** מתוך [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html):

```html
<app-page-header icon="badge"
  [title]="activeTab === 'instructors' ? 'מדריכים בחווה' : 'מחליפים חיצוניים'"
  [subtitle]="activeTab === 'instructors'
    ? 'פרטי המדריכים, הזמינות שלהם והשתתפות בשיעורי השלמה'
    : 'מחליפים מחוץ לצוות הקבוע שאפשר לשבץ לשיעורים במקום מדריך'">
  <!-- לשונית מדריכים: שני כפתורים משניים ואחריהם כפתור ראשי -->
  <button headerActions *ngIf="activeTab === 'instructors'" type="button" class="btn-secondary" (click)="exportInstructorsToExcel()">
    <span class="ui-icon" aria-hidden="true">download</span>ייצוא רשימת מדריכים
  </button>
  <button headerActions *ngIf="activeTab === 'instructors'" type="button" class="btn-secondary" (click)="exportWeeklyHoursReport()">
    <span class="ui-icon" aria-hidden="true">schedule</span>דוח שעות מדריכים
  </button>
  <button headerActions *ngIf="activeTab === 'instructors'" type="button" class="btn-add" (click)="openAddInstructorDialog()">
    <span class="ui-icon" aria-hidden="true">person_add</span>הוספת מדריך
  </button>
  <!-- לשונית מחליפים: כפתור ההוספה מפעיל מתודה של רכיב פנימי דרך @ViewChild -->
  <button headerActions *ngIf="activeTab === 'externalSubstitutes'" type="button" class="btn-add"
    [disabled]="substitutes?.busy" (click)="substitutes?.startNew()">
    <span class="ui-icon" aria-hidden="true">person_add</span>הוספת מחליף
  </button>
</app-page-header>
```

הסבר:
- **כותרת דינמית:** `[title]` ו־`[subtitle]` מקבלים ביטוי.
- **החלפת כפתורים לפי לשונית:** `*ngIf` על כל כפתור.
- **סדר הכפתורים:** כפתור ההוספה (הראשי) כתוב אחרון, ולכן ב־RTL הוא מוצג הכי שמאלה.

דוגמה עם `headerNote` וכפתור רענון, מתוך [secretary.component.html](../src/app/pages/secretary/secretary.component.html) (מקוצר):

```html
<app-page-header icon="home" title="היום בחווה" [subtitle]="now().label">
  <button headerActions type="button" class="btn-refresh" [class.is-busy]="loading() || financeLoading()"
    aria-label="רענון הנתונים" [disabled]="loading() || financeLoading()" (click)="refresh()">…רענון</button>
  <a headerActions class="btn-add" routerLink="/secretary/appointment">…זימון תור</a>
  <span headerNote>פעילות היום עודכנה ב־<bdi>{{ now().time }}</bdi></span>
</app-page-header>
```

דוגמה עם `headerMeta` ו־`headerBelow`, מתוך [secretary-schedule.html](../src/app/pages/schedule/secretary-schedule/secretary-schedule.html):

```html
<app-page-header class="top-strip" icon="calendar_month" title="לוח שיעורים" subtitle="…">
  <span headerMeta *ngIf="instructors.length">{{ selectedInstructorIds.length }} מתוך {{ instructors.length }} מדריכים</span>
  <div headerBelow *ngIf="instructors.length" class="chips-row" role="group" aria-label="סינון לפי מדריכים">…</div>
</app-page-header>
```

**ו. שינוי ותחזוקה.** כל השינויים בטבלה הם ב־`_page-header.scss`, ומשפיעים על 🌐 כל 43 הכותרות.

| מה | סלקטור / הגדרה |
|---|---|
| גודל וצבע הכותרת | `.ui-page-head__title { font-size: 23px; color: var(--color-text); }` |
| משפט ההסבר | `.ui-page-head__subtitle` (14px, ‏`--color-text-muted`) |
| ריבוע האייקון | `.ui-page-head__symbol` (48×48, רדיוס 12px, רקע `--color-primary-100`, אייקון 26px ‏`--color-primary-600`) |
| יישור אנכי של האייקון והכותרות | `.ui-page-head__symbol, .ui-page-head__titles { align-self: flex-start; }`. הם צמודים לראש הכותרת, כך שמיקומם זהה בכל המסכים, גם כשאזור הכפתורים גבוה יותר (משפט עדכון, שורת כפתורים שנייה, איור) או כשהכפתורים מופיעים רק אחרי הטעינה (סבב 4) |
| מרווח מתחת לכותרת | `.ui-page-head-host { margin-bottom: 16px; }` |
| צורת הכפתורים | ‏`@mixin btn-header-shape` ב־`_mixins.scss` (משפיע גם על כל `.btn-add` במערכת) |
| צבעי הכפתורים, ‏Hover, ‏Focus ו־Disabled | ‏`btn-skin`, ‏`btn-secondary` ו־`btn-primary` ב־`_mixins.scss` |
| מובייל | ‏`@media (max-width: 720px)`: האייקון מוסתר והכפתורים יורדים לשורה מלאה. ‏`@media (max-width: 1023.98px)`: ‏`padding-inline-start: 46px` לשורת הכותרת, בגלל כפתור ההמבורגר |

📄 **שינוי במסך אחד** אפשרי רק עם מחלקה על הרכיב (`<app-page-header class="top-strip">`) וכלל מקומי לתוכן שלו. כך מסך לוח השיעורים מעצב את `headerBelow`. לא משנים את גודל הכותרת או את האייקון במסך בודד.

**ז. טעויות נפוצות.**
- **כפתור בלי `headerActions`.** הכפתור לא מוצג, כי אין `ng-content` כללי ברכיב.
- **אייקון שונה מהתפריט.** הדרישה היא אותו אייקון כמו בתפריט הצד. המיפוי נמצא ב־[slider.scss](../src/app/shared/slider/slider.scss), למשל `.i-children` ← `child_care`.
- **כלל מקומי `button { … }` במסך.** התוכן המוקרן שייך למסך, ולכן כלל כזה חל גם על כפתורי הכותרת. הכלל הגלובלי הוגבר (`.ui-page-head .ui-page-head__actions > …`) כדי לגבור על כלל כזה. אם בכל זאת יש דריסה, צריך לצמצם את הכלל המקומי, למשל `button:where(:not([headerActions]))`.
- **`<h1>` או `<h2>` מקומיים לצד הרכיב.** הם יוצרים כותרת כפולה. כל הכותרות עברו לרכיב.
- **אייקון "יורד" במסכים עם `headerNote` או איור (תוקן בסבב 4).** לפני התיקון, `.ui-page-head` יישר את כל הילדים במרכז (`align-items: center`). כשאזור הכפתורים היה גבוה מהכותרות, האייקון ירד: 4px במשימות שירותים, 11px בהגדרות ובמסכי הבית של הורה ומדריך, ו־21px בבית רוכב עצמאי. במסכי הבית הוא גם זז בזמן הטעינה. הפתרון הוא `align-self: flex-start` לאייקון ולכותרות.

<a id="c-tabs"></a>
### 4.3 מסגרת לשוניות – `app-tabs-frame` (חדש בענף)

**א. מטרה.**
- מסגרת אחת שמקיפה את פס הלשוניות, משפט הסבר, פעולות בצד שמאל ואת התוכן.
- הלשונית הפעילה "מתחברת" לתוכן.
- נקודת הייחוס: הלשוניות של כרטיס הילד.

**ב. קבצים.**
- [tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) (TS + template)
- עיצוב: [_surfaces.scss](../src/styles/components/_surfaces.scss), מקטעים `ui-tabs-*` ו־`.ui-tab`
- ה־mixins‏ `tab-skin`, ‏`tab-layout` ו־`tab-count-skin` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss)

**ג. דרישות שימוש.**
- Standalone. מייבאים את `TabsFrameComponent` מ־`shared/components/tabs-frame/tabs-frame.component`.
- **הלשונית הפעילה נשמרת במסך** (משתנה או signal). הרכיב לא שומר מצב ולא פולט אירועים.

| שם הפרמטר | סוג | חובה/אופציונלי | ברירת מחדל | תפקיד | דוגמה |
|---|---|---|---|---|---|
| `label` | `string` | מומלץ (נגישות) | `''` | ‏`aria-label` של ה־`nav` | `label="צוות ההדרכה"` |
| `flush` | `boolean` | אופציונלי | `false` | ביטול הריווח הפנימי של הגוף (לטבלה שמגיעה עם ריווח משלה) | `[flush]="true"` |
| לשונית | אלמנט עם `uiTab` או עם מחלקה `ui-tab` | חובה | – | כפתור לשונית | `<button uiTab type="button" class="ui-tab" …>` |
| מצב פעיל | מחלקה או מאפיין | חובה | – | אחד מהבאים: ‏`.active`, ‏`.current`, ‏`.selected`, ‏`[aria-pressed='true']`, ‏`[aria-selected='true']` או `[aria-current='page']` | `[class.active]="tab==='a'" [attr.aria-pressed]="tab==='a'"` |
| slot‏ `tabsHint` | אלמנט מוקרן | אופציונלי | – | משפט הסבר בתוך פס הלשוניות | `<span tabsHint>לחצי על רשומה…</span>` |
| slot‏ `tabsActions` | אלמנט מוקרן | אופציונלי | – | כפתורים בצד שמאל של הפס | `<button tabsActions>היסטוריית גרסאות</button>` |
| תוכן | כל השאר | – | – | גוף המסגרת (`.ui-tabs-body`, ‏padding 16px ו־gap 16px) | – |

- משתנים לכוונון הגוף (אופציונליים, נקבעים על המחלקה של הרכיב): `--tabs-body-padding`, ‏`--tabs-body-gap` ו־`--tabs-body-padding-mobile`.

**ד. שימוש מינימלי.**

```html
<app-tabs-frame label="סטטוס">
  <button uiTab type="button" class="ui-tab" [class.active]="tab==='open'" [attr.aria-pressed]="tab==='open'" (click)="tab='open'">פתוחים</button>
  <button uiTab type="button" class="ui-tab" [class.active]="tab==='closed'" [attr.aria-pressed]="tab==='closed'" (click)="tab='closed'">סגורים</button>
  @if (tab === 'open') { … } @else { … }
</app-tabs-frame>
```

**ה. דוגמה מלאה: לשוניות עם `[flush]`, פעולות בצד ותיבת סינון בתוך המסגרת.** מתוך [claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html):

```html
<app-tabs-frame class="claims-frame" label="קופת חולים" [flush]="true">
  @for (name of providers; track name; let i = $index) {
    <button uiTab type="button" class="ui-tab" [attr.aria-pressed]="providerName === name" [disabled]="busy"
      (click)="providerName !== name && onTabChange(i)">{{ name }}</button>
  }
  <div tabsActions class="row tools" *ngIf="activeTab !== 'MEUHEDET'"> … </div>
  <section class="claims-body">
    <app-filter-panel class="claims-filter" …> … </app-filter-panel>
    … טבלה + paginator …
  </section>
</app-tabs-frame>
```

**לשוניות בתוך אזור פנימי של מסך (סבב 4).** "שיעורי היום" ב"היום בחווה" ([secretary.component.html](../src/app/pages/secretary/secretary.component.html)):

```html
<section class="lessons" #lessons id="lessons" tabindex="-1" aria-labelledby="lessons-title">
  <div class="heading lessons-heading">
    <h2 id="lessons-title">שיעורי היום</h2>
    <a class="ui-back-link" routerLink="/secretary/schedule" [state]="{dashboardDay: {date: now().date}}">ללוח המלא<span class="ui-icon" aria-hidden="true">arrow_back</span></a>
  </div>
  <app-tabs-frame class="lessons-frame" label="סינון שיעורים">
    <button uiTab type="button" class="ui-tab" [attr.aria-pressed]="filter() === 'upcoming'" (click)="filter.set('upcoming')">עכשיו ובהמשך</button>
    <button uiTab type="button" class="ui-tab" [attr.aria-pressed]="filter() === 'all'" (click)="filter.set('all')">כל היום</button>
    <button uiTab type="button" class="ui-tab" [attr.aria-pressed]="filter() === 'missing'" (click)="filter.set('missing')" [disabled]="!d.hasAttendance">ללא סימון</button>
    <div class="summary">…</div>
    <div class="entries">…</div>
  </app-tabs-frame>
</section>
```

- **אין מסגרת כפולה:** האזור (`section.lessons`) כבר לא `.panel`. מסגרת הלשוניות היא הכרטיס, והכותרת והקישור נמצאים מעליה.
- **ריסט מקומי לכפתורים:** אם במסך יש ריסט כללי ל־`button`, צריך להחריג ממנו את `.ui-tab` ואת `.ui-back-link`, למשל `:is(button,a):where(:not([headerActions], .ui-stat-card, .ui-tab, .ui-back-link))`. אחרת הריסט דורס את עיצוב הלשוניות (התוכן המוקרן שייך למסך).

לשונית עם אייקון ([secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html)) ולשונית עם מונה ([secretary-horses.component.html](../src/app/pages/secretary-horses/secretary-horses.component.html)):

```html
<button uiTab type="button" *ngFor="let item of tabs" class="ui-tab" [class.current]="tab===item.key"
  [attr.aria-current]="tab===item.key ? 'page' : null" (click)="tab=item.key"><mat-icon>{{ item.icon }}</mat-icon>{{ item.label }}</button>

<button uiTab type="button" class="ui-tab" …>סוסים פעילים <span class="ui-tab-count">{{ activeHorsesCount }}</span></button>
```

לשונית נעולה עם Tooltip, מתוך [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html):

```html
<app-tabs-frame class="appt-tabs-frame" label="סוג הזימון">
  <!-- העטיפה מסומנת uiTab, ולכן היא שמוקרנת לפס. display: contents, כך שהיא לא יוצרת קופסה -->
  <span uiTab class="ui-tab-wrap" (click)="onTabClick('series')">
    <button type="button" class="appt-tab ui-tab" [class.active]="selectedTab === 'series'" [attr.aria-pressed]="selectedTab === 'series'"
      [attr.aria-disabled]="tabsLocked" [class.tab-disabled]="tabsLocked"
      matTooltip="קביעת סדרת טיפולים קבועה…" [matTooltipDisabled]="tabsLocked">
      סדרת טיפולים
    </button>
  </span>
  …
  <small tabsHint class="hint" *ngIf="uiHint['tab']" role="status">{{ uiHint['tab'] }}</small>
  … תוכן …
</app-tabs-frame>
```

- `aria-disabled="true"` נותן מראה נעול (שקיפות 0.55, בלי ריחוף), אבל הלחיצה עדיין מגיעה ל־`(click)` של העטיפה.
- בדוגמה הזו ה־Tooltip התיאורי פעיל דווקא כשהלשונית **לא** נעולה. כשהיא נעולה, ההסבר מוצג ב־`tabsHint` אחרי ניסיון לחיצה.

**ו. שינוי ותחזוקה.**

| מה | איפה | השפעה |
|---|---|---|
| צבע, גובה וריווח של לשונית | ‏`@mixin tab-skin` / `tab-layout` ב־`_mixins.scss` | 🌐 כל הלשוניות, כולל עצמאיות |
| מצב פעיל | בתוך `tab-skin`: ‏`&.active, &.current, …` (רקע `--color-surface`, מסגרת `--color-border`, טקסט `--color-primary-700`) | 🌐 |
| ריחוף | בתוך `tab-skin`: ‏`&:hover:not(:disabled)` | 🌐 |
| Focus | ‏`&:focus-visible { @include focus-ring; }` | 🌐 |
| Disabled / נעולה | ‏`&:disabled` ב־`tab-skin`; ‏`.ui-tab[aria-disabled='true']` ב־`_surfaces.scss` | 🌐 |
| מסגרת, פס ורדיוס | ‏`.ui-tabs-frame` ו־`.ui-tabs-bar` ב־`_surfaces.scss` | 🧩 כל 17 המסגרות |
| ריווח הגוף במסך אחד | ‏`--tabs-body-padding` / `--tabs-body-gap` על מחלקת הרכיב ב־SCSS של המסך | 📄 |
| מובייל | ‏`@media (max-width: 720px)` ב־`_surfaces.scss`: הפס נשבר והגוף עובר ל־10px | 🌐 |

**ז. טעויות נפוצות.**
- **לשונית בלי `uiTab` ובלי `class="ui-tab"`.** היא נכנסת לגוף המסגרת ולא לפס.
- **אין מחלקת מצב פעיל.** אף לשונית לא נראית פעילה.
- **שימוש ב־`[class.active]` בלי `aria-pressed`.** המראה תקין, אבל קורא מסך לא יודע איזו לשונית נבחרה. משתמשים בשניהם.
- **`nav.ui-tabs` מקומי במסך.** לפני העבודה היו כמה מימושים כאלה. בסבב 3 הוחלפו הלשוניות של עורך שאלוני האינטק (`intake-form-editor.html`) ב־`app-tabs-frame`, כדי שייראו כמו לשוניות כרטיס הילד.
- **פריטים חתוכים במסגרת.** כשהגוף מכיל טבלה עם `overflow: hidden` או גובה קבוע, ה־paginator ומספר התוצאות נחתכים. בתביעות התקלה תוקנה בשחזור כללי הטבלה וב־`[flush]="true"`.

**מעטפת שממלאת את המסך — `[fill]` (סבב 6ג, אופציונלי).** לרשימה ראשית בתוך לשוניות (פיילוט: היסטוריית השליחות במסך יצירת קשר). **לא** חל על כל הלשוניות: ברירת המחדל לא השתנתה.

| מצב | התנהגות |
|---|---|
| מעט רשומות | הטבלה בגובה השורות שלה (בלי שורות ריקות); המעטפת נשארת בגובה הזמין, והקצה התחתון שלה גלוי מעל כפתור הנגישות |
| הרבה רשומות | הטבלה מתכווצת לשטח שנשאר, עם הגלילה הפנימית הקיימת. הכותרת, הלשוניות והסינון נשארים גלויים, ואין גלילה חיצונית |
| סינון (1 / 0 תוצאות, ניקוי) | גובה המעטפת לא משתנה. המצב הריק מוצג בתוך המעטפת |
| מעבר לפרטי רשומה | רכיב הטעינה מחליף את הרשימה, ממורכז, באותו גובה מעטפת. אחרי הטעינה המעטפת מתאימה את עצמה לתוכן (תוכן ארוך — גלילת המסך הרגילה) |
| מסך נמוך / זום / מובייל | רצפה: `--ui-fill-min` (26rem), ובמסך עד 600px ‏`--ui-fill-min-narrow` (42rem, כי שדות הסינון נערמים). מתחת לרצפה אזור התוכן נגלל כרגיל, בלי קפיצות. בחלון בגובה עד 540px (למשל זום 200%) המילוי מתבטל: התוכן חוזר לגובה הטבעי, הטבלה חוזרת לתקרה הרגילה (60% מהחלון, לפחות 3 שורות) ואזור התוכן נגלל — אחרת הסינון תופס את כל הגובה והטבלה מתכווצת לשורה אחת |

**איך זה עובד (CSS בלבד, בלי JS ובלי מדידות):**
- רכיב המסך והעוטף הישיר של המעטפת הופכים לעמודת flex ‏(`min-height: 100%` של `.content-area`); המעטפת מקבלת את השטח שנשאר (`flex: 1 0 auto`).
- תוכן רגיל (טופס, פרטים) תורם את גובהו המלא, ולכן המעטפת גדלה איתו.
- עוטף עם `class="ui-fill"` (וטבלה עם `[fill]`) תורם 0 לגובה ומקבל את השטח שנשאר. לכן הסינון לא משנה את גובה המעטפת, ומצב טעינה שמחליף את הרשימה מקבל בדיוק את אותו גובה.

```html
<app-tabs-frame label="…" [fill]="tab() === 'sent'">
  …לשוניות…
  <div class="mail-main" [class.ui-fill]="רשימה מוצגת">
    <section class="history" [class.ui-fill]="רשימה מוצגת">
      <app-filter-panel variant="compact">…</app-filter-panel>
      <div class="ui-fill">                        <!-- השטח שנשאר: הטבלה + ההודעות שאחריה -->
        <app-data-table [fill]="true" …></app-data-table>
        <div class="msg-actions">…שליחות נוספות…</div>
      </div>
    </section>
  </div>
</app-tabs-frame>
```

- מסמנים `ui-fill` **רק** כשהרשימה מוצגת. בפרטי רשומה, בטעינה ובשגיאה — בלי `ui-fill`, כדי שהתוכן יקבע את הגובה.
- המעטפת חייבת להיות ילד ישיר של רכיב המסך, או של עוטף אחד שלו.
- ב־SCSS של המסך לא דורסים `flex` / `min-height` על אלמנט שמקבל `ui-fill` (משתמשים ב־`:not(.ui-fill)`), כי כלל מקומי חזק יותר מהכלל הגלובלי.
- **לא להחיל** על טבלאות פנימיות (נמענים בתצוגה מקדימה, נמענים בפרטי הודעה) ולא על לשוניות של טופס.
- הקבצים: [tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) ו־[_surfaces.scss](../src/styles/components/_surfaces.scss) (`.ui-tabs-frame-host--fill`, ‏`.ui-fill`); בטבלה — `.ui-table-host--fill` ב־[_tables.scss](../src/styles/components/_tables.scss).

<a id="c-tabs-dialog"></a>
### 4.4 לשוניות עצמאיות בחלונות, בדיאלוגים ובמגירות – `.ui-tabs`

**א. מטרה.**
- פס לשוניות או מתג מצבים בתוך חלון, מגירה או פאנל, כשאין "תוכן מחובר" מתחת.
- המסגרת המלאה נשמרת למקרים שבהם הלשוניות שולטות על אזור תוכן.

**ב. קבצים.**
- [_surfaces.scss](../src/styles/components/_surfaces.scss): ‏`.ui-tabs:not(.ui-tabs-bar > .ui-tabs)`.
- ה־mixins‏ `tabs-skin` ו־`tab-skin`.

**ג. דרישות שימוש.**
- אין import.
- מבנה: `nav.ui-tabs` (או `div.ui-tabs`) שבתוכו כפתורים עם `class="ui-tab"`.
- מחוץ למסגרת, הפס **סגור מכל הצדדים** ומעוגל, כדי שלא ייראה כמו חלק עליון של מסגרת חסרה.

| בחירה | מתי |
|---|---|
| `app-tabs-frame` בתוך הדיאלוג | הלשוניות מחליפות תוכן מתחתן. דוגמה: עורך השאלונים [intake-form-editor.html](../src/app/pages/secretary-intakes/intake-form-editor.html), בתוך `<dialog>` |
| `nav.ui-tabs` עצמאי | מתג מצבים או סינון בלי מסגרת תוכן. דוגמאות: [parent-intakes.html](../src/app/pages/parent-intakes/parent-intakes.html), ‏[quick-appointment.component.html](../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html) |

**ד. שימוש מינימלי.**

```html
<nav class="ui-tabs" aria-label="סוג הזימון">
  <button type="button" class="ui-tab" [class.active]="mode==='a'" [attr.aria-pressed]="mode==='a'" (click)="mode='a'">רגיל</button>
  <button type="button" class="ui-tab" [class.active]="mode==='b'" [attr.aria-pressed]="mode==='b'" (click)="mode='b'">השלמות</button>
</nav>
```

**ה. דוגמה מלאה: בתוך דיאלוג.** מתוך [intake-form-editor.html](../src/app/pages/secretary-intakes/intake-form-editor.html):

```html
<fieldset *ngIf="work as w" [disabled]="busy">
  <app-tabs-frame class="audience-frame" label="בחירת שאלון">
    <button uiTab type="button" class="ui-tab" [class.active]="section==='PARENT'" [attr.aria-pressed]="section==='PARENT'"
      (click)="switchSection('PARENT'); questionsList.scrollTop=0">שאלון הורים{{hasChanges('PARENT') ? ' *' : ''}}</button>
    <button uiTab type="button" class="ui-tab" [class.active]="section==='INSTRUCTOR'" …>שאלון מדריכים…</button>
    <button tabsActions (click)="history=undefined; versionsDialog.showModal()">היסטוריית גרסאות</button>
    … כל תוכן העריכה, עד ה-footer …
  </app-tabs-frame>
</fieldset>
```

SCSS מקומי, למיקום בלבד ([intake-form-editor.scss](../src/app/pages/secretary-intakes/intake-form-editor.scss)):

```scss
.audience-frame { display:block; margin-top:12px }
```

**ו. שינוי.**
- מראה הלשונית: כמו ב־4.3 (🌐).
- מראה הפס העצמאי: ‏`.ui-tabs:not(.ui-tabs-bar > .ui-tabs)` ב־`_surfaces.scss` (🌐 בכל חמשת המקומות).

**ז. טעויות נפוצות.**
- **מונה בתוך לשונית עצמאית שנעלם במצב פעיל.** התשתית מטפלת בזה: `> b`, ‏`.count`, ‏`.tab-count` ו־`.ui-tab-count` נשארים גלויים.
- **פס עצמאי שנראה כמו חלק עליון של מסגרת.** זה קרה לפני שנוסף הכלל `:not(.ui-tabs-bar > .ui-tabs)`.

<a id="c-filter"></a>
### 4.5 תיבת סינון – `app-filter-panel` (חדש בענף)

**א. מטרה.**
- תיבת הסינון היחידה במערכת.
- נקודת הייחוס: תיבת הסינון של "רשימת המתנה".
- מה הרכיב מספק:
  - שדות בשורה אחת במחשב;
  - כפתור "ניקוי סינון" אחיד, אייקון בלבד;
  - כפתור "סינון נוסף" / "הסתר סינון" מובנה (סבב 4), וכפתורים נוספים של המסך;
  - הרחבה לשורות נוספות;
  - שורת סיכום מתחת לתיבה: תגיות הסינון הפעיל מימין ומספר התוצאות משמאל (סבב 6א);
  - שתי גרסאות (סבב 6א): **ראשי** ו**פנימי (compact)**.

**שתי הגרסאות (סבב 6א, מחייב).**

| | ראשי (`variant="primary"`, ברירת מחדל) | פנימי (`variant="compact"`) |
|---|---|---|
| מתי | הסינון הראשי של מסך ראשי: ילדים, הורים, מדריכים (כולל לשונית מחליפים חיצוניים), רוכבים עצמאיים, רשימת המתנה (כל הלשוניות הראשיות, גם "בקשות פעילות"), ניהול הצעות, אינטקים, סיכום וגרפים (שורת השנה/החודש), תביעות, חיובים, תשלומים, סוסים, משימות שירות, בקשות, סיכום פעילות בהורה, השירותים שלי ברוכב עצמאי | סינון של אזור **בתוך** כרטיס, חלון, מגירה או לשונית פנימית. היום: "פירוט שיעורים" בסיכום וגרפים (במזכירה בלשונית "דוח שעות מדריכים", ובמדריך), ולשונית "היסטוריית שליחות" במסך יצירת קשר (סבב 6ב) |
| מראה | רקע בהיר מאוד `--filter-bg`, מסגרת רציפה 1px `--filter-border`, רדיוס `--filter-radius` (14px), ריווח `--filter-pad-y` / `--filter-pad-x` (8px / 12px). בלי צל ובלי קו מקווקו | בלי מסגרת, בלי רקע ובלי צל. קו מפריד עדין מתחת (`--filter-divider`) וריווח צפוף (`--filter-compact-gap`) |
| גובה | שורה אחת: 78px (נמדד). לא מוגדר גובה קבוע — הגובה נובע מהשדות | לפי השדות (נמדד 71px) |

הבחירה לפי **תפקיד והיררכיה**, לא לפי המיקום בקוד: לשונית ראשית של מסך ראשי היא עדיין סינון ראשי. לא משנים את מבנה הכרטיס או החלון כדי להתאים לגרסה.

**מידות משותפות (טוקנים ב־[_design.scss](../src/styles/tokens/_design.scss)):**

| טוקן | ערך | מה |
|---|---|---|
| `--filter-control-h` | 40px | גובה כל השדות והכפתורים בפאנל (חיפוש, select, תאריך, `mat-select`, ניקוי, שמירה, "סינון נוסף", `app-segmented`) |
| `--filter-label-size` / `--filter-label-gap` | 13px / 4px | כותרת השדה והמרווח עד השדה |
| `--filter-gap` | 12px | בין שדות |
| `--filter-after` | 12px | מהסינון לתוכן שמתחתיו (על ה־host) |
| `--filter-radius`, ‏`--filter-pad-y`, ‏`--filter-pad-x` | 14px, 8px, 12px | התיבה הראשית |
| `--filter-bg`, ‏`--filter-border`, ‏`--filter-divider` | נגזרים מ־`--color-primary-50`, ‏`--color-border`, ‏`--table-border` | צבעים — מערכת הצבעים של החווה |

**הגובה האחיד נאכף בתשתית.** כלל כללי של מסך (למשל `select { min-height: 42px }` בתביעות ובחיובים, או `span { font-size: .84rem }` באינטקים) לא משנה את השדות בפאנל: ב־`_search-filter.scss` יש כלל עם ספציפיות מוגברת (`app-filter-panel .ui-filter-panel .ui-filter-field > …`). לא מתקנים את זה במסך. בסבב 6א הוסר תיקון מקומי ישן מהתביעות (`min-height: 45px`).

**ב. קבצים.**

| סוג | נתיב |
|---|---|
| TS + template + סגנון מינימלי (`:host`) | [filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) |
| SCSS גלובלי | [_search-filter.scss](../src/styles/components/_search-filter.scss) |
| mixins | ‏`filter-panel`, ‏`filter-grid`, ‏`filter-field`, ‏`filter-clear` ו־`search-box` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss) |
| Dropdown של Material | [_material.scss](../src/styles/vendors/_material.scss) (`.ui-filter-field > mat-select`) |

**ג. דרישות שימוש.**
- Standalone. מייבאים את `FilterPanelComponent` מ־`shared/components/filter-panel/filter-panel.component`. הרכיב מייבא בעצמו את `MatTooltipModule` ואת `MatIconModule`.
- **מה המסך צריך לממש:**
  - getter או signal שמחזיר האם הסינון שונה מברירת המחדל (`filtersActive`);
  - מספר התוצאות המסוננות;
  - פונקציה שמחזירה את כל השדות לברירת המחדל (`clearFilters()` / `resetFilters()`);
  - לסינון נוסף: משתנה או signal בוליאני אחד (`filtersExpanded`). זה המצב היחיד. הכיתוב וה־`aria-expanded` של הכפתור נגזרים ממנו.
- **מבנה HTML נדרש לכל שדה:** `<label class="ui-filter-field">`, ובתוכו `<span>כותרת</span>` ואחריו `input` / `select` / `mat-select` / `span.ui-search`. בלי המבנה הזה השדה לא יקבל גובה 40px והמסגרת לא תהיה אחידה.

| שם הפרמטר | סוג | חובה/אופציונלי | ברירת מחדל | תפקיד | דוגמה |
|---|---|---|---|---|---|
| `active` | `boolean` | **חובה בפועל** | `false` | האם יש סינון פעיל. שורת התוצאות מוצגת רק כש־`true` | `[active]="filtersActive"` |
| `resultCount` | `number \| null` | **חובה בפועל** | `null` | מספר התוצאות לשורת הסטטוס | `[resultCount]="filtered.length"` |
| `resultText` | `string \| null` | אופציונלי | `''` | נוסח חלופי למספר התוצאות, למשל "33 מתוך 64 ילדים" (ילדים, סיכום וגרפים) | `[resultText]="resultCountLabel"` |
| `variant` | `'primary' \| 'compact'` | אופציונלי | `'primary'` | גרסה ראשית / פנימית (סבב 6א) | `variant="compact"` |
| `showClear` | `boolean` | אופציונלי | `true` | הצגת כפתור ניקוי הסינון (כרגע לא בשימוש) | `[showClear]="false"` |
| `expanded` | `boolean` | אופציונלי | `false` | סינון נוסף פתוח: השדות יורדים לשורות נוספות. גם הכיתוב של כפתור "סינון נוסף" נגזר ממנו | `[expanded]="filtersExpanded()"` |
| `moreToggle` | `boolean` | אופציונלי | `false` | מציג את הכפתור המובנה "סינון נוסף" (סגור) / "הסתר סינון" (פתוח), עם אייקון `tune`, לפני כפתור הניקוי (סבב 4) | `[moreToggle]="true"` |
| `moreCount` | `number \| null` | אופציונלי | `null` | מספר שדות הסינון הנוסף שמופעלים. מוצג בסוגריים כשהשדות סגורים: "סינון נוסף (2)" | `[moreCount]="extraCount()"` |
| `(expandedChange)` | `EventEmitter<boolean>` | חובה עם `moreToggle` | – | נפלט בלחיצה על הכפתור, עם המצב המבוקש. המסך מעדכן את המשתנה שלו. הסתרת השדות **לא** מאפסת את הערכים | `(expandedChange)="filtersExpanded.set($event)"` |
| `columns` | `string` | אופציונלי | `''` | פריסת עמודות קבועה (`grid-template-columns`) (כרגע לא בשימוש) | `columns="2fr 1fr 1fr"` |
| `(clear)` | `EventEmitter<void>` | **חובה בפועל** | – | נפלט בלחיצה על ניקוי סינון | `(clear)="clearFilters()"` |
| slot‏ `filterActions` | אלמנט מוקרן | אופציונלי | – | כפתורים לפני כפתור הניקוי. כפתור אייקון נוסף: `class="ui-filter-icon"` + `uiTip` + `aria-label` (ריבוע בגובה השדות, עם מסגרת, כמו הניקוי) | `<button filterActions class="ui-filter-icon" uiTip aria-label="שמירת סינון קבוע">` |
| slot‏ `filterTags` | אלמנט מוקרן | אופציונלי | – | תגיות הסינון הפעיל (`.filter-chip` של סבב 5). מוצגות בשורת הסיכום מימין, והמספר משמאל באותה שורה. עוטף ריק לא יוצר שורה | `<div filterTags>…</div>` |
| slot‏ `filterFooter` | אלמנט מוקרן | אופציונלי | – | תוכן אחרי שורת התוצאות (כרגע לא בשימוש) | `<div filterFooter>` |

**שורת הסיכום (סבב 6א).**
- מתחת לתיבה, בלי מסגרת. תגיות מימין, מספר התוצאות משמאל, באותה שורה כשיש מקום. כשיש הרבה תגיות הן יורדות שורה בצורה מסודרת; הטקסט לא נחתך.
- כשאין תגיות ואין מספר, השורה לא תופסת מקום (`:has` על `.ui-filter-summary`).
- הסרת תגית עובדת כמו קודם (`clearChip`). המספרים לא שינו משמעות. במסכים בלי מנגנון ספירה לא נוסף מנגנון חדש.
- הספירות של כותרות אזורים (למשל "(4 בסינון)" בעדיפויות ברשימת המתנה ובניהול הצעות) אינן שורת תוצאות של הפאנל ונשארו במקומן.

**טקסט שורת התוצאות** (`countText`, מחושב ברכיב, כשאין `resultText`):
- 0 תוצאות: "לא נמצאו תוצאות בהתאם לסינון שנבחר".
- תוצאה אחת: "נמצאה תוצאה אחת בהתאם לסינון שנבחר".
- יותר: "נמצאו N תוצאות בהתאם לסינון שנבחר".

**מחלקות רוחב לשדה:**

| מחלקה | flex-grow | רוחב מינימלי | שימוש |
|---|---|---|---|
| (ללא) | 1 | 110px | שדה רגיל |
| `ui-filter-field--wide` | 1.7 | 170px (במצב מורחב: `flex-basis` 280px) | שדה חיפוש |
| `ui-filter-field--medium` | 1.35 | 150px | ‏Dropdown עם ערכים ארוכים ("חיפוש לפי" בהורים) |
| `ui-filter-field--narrow` | 0.7 | 110px | שדה קצר (כרגע לא בשימוש) |
| `ui-filter-field--check` | – | גובה `--filter-control-h` (40px) | תיבת סימון בשורה |

**ד. שימוש מינימלי.**

```html
<app-filter-panel [active]="!!search.trim()" [resultCount]="filtered.length" (clear)="search = ''">
  <label class="ui-filter-field ui-filter-field--wide">
    <span>חיפוש</span>
    <span class="ui-search">
      <span class="ui-icon" aria-hidden="true">search</span>
      <input type="search" [(ngModel)]="search" placeholder="שם, טלפון או מייל" />
    </span>
  </label>
</app-filter-panel>
```

**ה. דוגמה מלאה: סינון נוסף שנפתח באותה תיבה.** מתוך [secretary-parent-billing.component.html](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html) (מקוצר):

```html
<app-filter-panel [moreToggle]="true" [expanded]="filtersExpanded()" (expandedChange)="filtersExpanded.set($event)"
  [moreCount]="extraCount()" [active]="filtersActive" [resultCount]="filteredResultCount" (clear)="resetFilters()">
  <label class="ui-filter-field ui-filter-field--wide">
    <span>חיפוש</span>
    <span class="ui-search">
      <mat-icon>search</mat-icon>
      <input type="search" aria-label="חיפוש חיובים" placeholder="שם הורה, תיאור חיוב או הערת משרד"
        [ngModel]="parentNameFilter()" (ngModelChange)="parentNameFilter.set($event); pageIndex.set(0)" />
    </span>
  </label>
  <label class="ui-filter-field">
    <span>סטטוס חיוב</span>
    <select aria-label="סטטוס חיוב" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); pageIndex.set(0)">
      <option value="">כל הסטטוסים</option> …
    </select>
  </label>
  @if (filtersExpanded()) {
    <label class="ui-filter-field"><span>שם ילד בחיוב</span><input type="search" …></label>
    <label class="ui-filter-field"><span>כרטיס שמור</span><select …>…</select></label>
    <label class="ui-filter-field"><span>יתרה מינימלית (₪)</span><input type="number" min="0" …></label>
    <label class="ui-filter-field ui-filter-field--check"><input type="checkbox" …>רק עם זיכויים</label>
  }
  <!-- אין צורך בכפתור "סינון נוסף" במסך: הוא מובנה ברכיב (moreToggle) -->
</app-filter-panel>
```

בטיפול בתביעות ([claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html)) המצב הוא משתנה רגיל: `[moreToggle]="true" [expanded]="filtersExpanded" (expandedChange)="toggleFilters()"`.

**איך הכפתור המובנה עובד:**
- שני הכיתובים, "סינון נוסף" ו"הסתר סינון", מוצגים באותו תא (`.ui-filter-more__labels` עם `display: inline-grid`). רק אחד מהם גלוי, והשני מקבל `visibility: hidden` ו־`aria-hidden`.
- לכן רוחב הכפתור הוא רוחב הכיתוב הארוך בכל מצב. החלפת הכיתוב לא מזיזה את הכפתור ואת השדות הסמוכים.
- ‏`aria-expanded` הוא הערך של `[expanded]`.

בצד ה־TS ([secretary-parent-billing.component.ts](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts)):

```ts
filtersExpanded = signal(false);
get filtersActive(): boolean { /* true כשאחד השדות שונה מברירת המחדל */ }
resetFilters(): void { /* מחזיר את כל ה-signals לברירת המחדל */ }
```

**מספר תוצאות כשיש סינון ברירת מחדל (ילדים, סבב 6א).** בעבר `[active]` בילדים היה `filtersActive`, שהחסיר את תגית הסטטוס "פעיל" כי היא ברירת המחדל — ולכן בסטטוס "פעיל" לבדו המספר לא הוצג. עכשיו המספר "X מתוך Y ילדים" מוצג תמיד אחרי הטעינה, בשורת הסיכום ([secretary-children.component.ts](../src/app/pages/secretary-children/secretary-children.component.ts)):

```html
<app-filter-panel [active]="!isLoading && !error" [resultCount]="filteredChildren.length" [resultText]="resultCountLabel" (clear)="clearFilters()">
```
```ts
get resultCountLabel(): string { return `${this.filteredChildren.length} מתוך ${this.children.length} ילדים`; }
```

ההגדרה העסקית של "פעיל" לא השתנתה. נבדק: פעיל, לא פעיל, כולם, פעיל + שם, פעיל + סינון מתקדם, אפס תוצאות, ניקוי, טעינה ראשונה וסינון שמור.

**כפתור שעטוף בעוגן**, למשל "סינון מתקדם" שפותח חלונית צפה ([secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html)). מסבב 6א הכיתוב מתחלף ל"הסתר סינון" כשהחלונית פתוחה, באותה שיטה של הכפתור המובנה (שני כיתובים באותו תא — הרוחב לא משתנה). "שמירת סינון קבוע" עבר לכפתור אייקון ליד הניקוי, והניקוי הכפול שבתוך החלונית הוסר:

```html
<div filterActions class="advanced-anchor">
  <button type="button" class="btn-secondary ui-filter-action" [attr.aria-expanded]="showSearchPanel" (click)="toggleFromFilterIcon($event)">
    <mat-icon>tune</mat-icon>
    <span class="toggle-labels">
      <span [class.is-off]="showSearchPanel" [attr.aria-hidden]="showSearchPanel || null">סינון מתקדם</span>
      <span [class.is-off]="!showSearchPanel" [attr.aria-hidden]="!showSearchPanel || null">הסתר סינון</span>
    </span>
  </button>
  <div *ngIf="showSearchPanel" class="search-panel advanced-search-panel">…</div>
</div>
<button filterActions type="button" class="ui-filter-icon" uiTip aria-label="שמירת סינון קבוע" (click)="saveCurrentFilter()">
  <span class="ui-icon" aria-hidden="true">bookmark_add</span>
</button>
<div filterTags>
  <button type="button" class="filter-chip" *ngFor="let chip of activeFilterChips" [attr.aria-label]="'הסרת הסינון: ' + chip.label" (click)="clearChip(chip)">…</button>
</div>
```

המחלקה `ui-filter-action` נדרשת כאן, כי הכפתור אינו ילד ישיר של `.ui-filter-actions` ולכן הכלל הרגיל לא חל עליו.

**ו. שינוי ותחזוקה.**

| מה | איפה | השפעה |
|---|---|---|
| רקע, מסגרת, רדיוס וריווח התיבה הראשית | טוקני `--filter-*` + `@mixin filter-panel` | 🧩 כל התיבות הראשיות |
| מראה הגרסה הפנימית | ‏`@mixin filter-panel-compact` + `.ui-filter-panel--compact` | 🧩 התיבות הפנימיות |
| גובה השדות והכפתורים (40px) | ‏`--filter-control-h` (נאכף גם מול כללי מסך) | 🧩 |
| רווח בין השדות | ‏`--filter-gap` (12px) | 🧩 |
| כפתורי אייקון בפאנל (40×40) | ‏`.ui-filter-clear`, ‏`.ui-filter-icon` ב־`_search-filter.scss` | 🧩 |
| שורת הסיכום (תגיות + מספר) | ‏`.ui-filter-summary`, ‏`.ui-filter-tags`, ‏`.ui-filter-count` | 🧩 |
| האייקון של ניקוי סינון | ‏`filter_alt_off` בתבנית של הרכיב | 🧩 |
| מיקום ה־Tooltip של הניקוי | ‏`aria-label="ניקוי סינון" uiTip` בתבנית. המיקום (מעל, ממורכז, ומתחת כשאין מקום) מגיע מברירת המחדל המערכתית. ראו [4.15](#c-tooltip) | 🌐 |
| כיתובי "סינון נוסף" / "הסתר סינון" | התבנית של הרכיב (`.ui-filter-more`) | 🧩 |
| כפתורים משניים בתיבה ("סינון נוסף" והכפתורים של המסך) | ‏`.ui-filter-panel .ui-filter-actions > :is(button, a):not(…)` ← `filter-clear` | 🧩 |
| צבע שורת התוצאות | ‏`.ui-filter-count` | 🧩 |
| התנהגות רספונסיבית | ‏`@media (max-width: 1100px)`: שורות, `flex-basis: 180px`. ‏`@media (max-width: 720px)`: עמודה אחת | 🧩 |
| Hover, ‏Focus ו־Disabled של השדות | ‏`@mixin input-skin` (‏input ו־select) ו־`search-box` | 🌐 |

**ז. טעויות נפוצות.**
- **השדה כתוב ישירות (`<input>`) בלי `label.ui-filter-field`.** הוא לא מקבל גובה ומסגרת אחידים.
- **`[active]` שמחסיר סינון ברירת מחדל כשהמשתמש מצפה לראות מספר.** כך היה בילדים עד סבב 6א ("פעיל" לבדו — בלי מספר). כשהמספר הוא "X מתוך Y", מציגים אותו תמיד אחרי הטעינה.
- **תיקון גובה שדה במסך.** הגובה נאכף בתשתית; כלל מקומי כמו `min-height: 45px` רק יוצר חוסר אחידות.
- **`variant="compact"` לסינון של לשונית ראשית.** הגרסה הפנימית מיועדת לאזור בתוך כרטיס / חלון / לשונית פנימית בלבד.
- **כפתור "ניקוי סינון" נוסף מחוץ לתיבה.** הוא כפול. בילדים הוסר כפתור כזה מאזור התגיות הפעילות.
- **הוספת טקסט לכפתור הניקוי.** בסבב 3 הניקוי הפך לאייקון בלבד (הכיתוב עבר ל־Tooltip ול־`aria-label`) כדי לפנות מקום לשדות.
- **placeholder חתוך.** כשיש הרבה שדות, שדה החיפוש מתכווץ. הפתרון: `ui-filter-field--wide` לשדה החיפוש. בסבב 3 נוסף למדריכים, לתביעות ולחיובים, ובמצב מורחב נוסף `flex-basis: 280px`.
- **סינון נוסף באזור נפרד מתחת לתיבה.** בחיובים היה `<section class="more">` נפרד. הוא הועבר לתוך התיבה עם `[expanded]`.
- **כפתור "סינון נוסף" ידני ב־`filterActions`.** כך היה עד סבב 4. היום משתמשים ב־`[moreToggle]`, כדי שהכיתוב יתחלף ל"הסתר סינון" בכל המסכים באותה צורה. לא יוצרים משתנה נוסף לכיתוב.
- **"סינון מתקדם" בילדים אינו "סינון נוסף".** הוא פותח חלונית צפה ולכן נשאר כפתור `filterActions` עם עוגן. מסבב 6א הכיתוב שלו מתחלף ל"הסתר סינון" כמו בכפתור המובנה, והחלונית לא מוסיפה מסגרת כפולה בתוך התיבה. הסתרת החלונית לא מאפסת ערכים; "ניקוי סינון" מנקה גם שדות שבחלונית.

**סינונים מקומיים שנשארו (סבב 6א) ולמה.**

| איפה | למה לא הוסב |
|---|---|
| כרטיס הילד — "שיעורים ונוכחות" ו"חשבוניות" (`.lessons-history-toolbar`) | זו נקודת הייחוס של הגרסה הפנימית, וכבר נראית כך (בלי מסגרת, שדות 38px). בסרגל יש גם ייצוא, עמודות וספירה; הסבה הייתה משנה את מבנה הכרטיס, שאסור בסבב 6א |
| לוח המזכירה — "העברת משבצת" (`.move-slot-filters`) ו"רשימת השלמות" (`makeup-roster .filters`) | בתוך חלונות. מבנה החלונות לא משתנה בסבב 6א |
| סרגל הלוח (`calendar-toolbar`), סרגל לוח ההורה (`toolbar`) | בוררי תצוגה ותאריך, לא סינון |
| ספירות "(N בסינון)" בכותרות עדיפויות (רשימת המתנה, ניהול הצעות) | ספירה של אזור, לא שורת תוצאות של הפאנל |

<a id="c-search"></a>
### 4.6 שדות חיפוש – `.ui-search` (חדש בענף)

**א. מטרה.**
- תיבת חיפוש עם מסגרת **אחת** על העוטף, ואייקון בתוך השדה.
- היא פותרת את בעיית "המסגרת הכפולה" (מסגרת גם לעוטף וגם ל־`input`), ואת מקרי האייקון שיצא מחוץ לשדה.

**ב. קבצים.**
- [_search-filter.scss](../src/styles/components/_search-filter.scss): ‏`.ui-search[class]`, ‏`.ui-search--lg` (סבב 4) ו־`input.ui-search-input`.
- ה־mixins‏ `search-box` ו־`search-input` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss).

**ג. דרישות שימוש.**
- אין import.
- מבנה: עוטף עם `class="ui-search"` (label או span), ובתוכו אייקון (`.ui-icon`, ‏`mat-icon` או `.search-icon`) ו־`input`.
- `input.ui-search-input` הוא שדה חיפוש בודד בלי עוטף ובלי אייקון. כרגע הוא לא בשימוש.
- גובה: 38px (`--control-height-md`) כשהשדה עומד לבד, ו־40px (`--filter-control-h`) בתוך `.ui-filter-field` או `.ui-filter-grid` (עד סבב 6א: 45px).
- `ui-search--lg` (סבב 4): שדה עצמאי בגובה 45px (גובה שדות הסינון עד סבב 6א; לא שונה, כי הוא בתוך חלון), בלי תיבת סינון סביבו. משמש בחלון "הוספה לרשימת המתנה" ([waitlist-board.page.html](../src/app/pages/waitlist/waitlist-board.page.html), שדה חיפוש הילד):

```html
<label class="ui-search ui-search--lg wl-picker-search">
  <span class="ui-icon" aria-hidden="true">search</span>
  <input type="search" aria-label="חיפוש ילד/ה" placeholder="חיפוש לפי שם הילד/ה..." [value]="childPickerSearch()" (input)="…" />
</label>
```

| מצב | הגדרה |
|---|---|
| ‏Hover | מסגרת `--color-border-strong` |
| ‏Focus (‏`:focus-within`) | מסגרת `--color-primary` + `--shadow-focus`, והאייקון בצבע `--color-primary-700` |
| placeholder | ‏`--color-text-subtle` |

**ד. שימוש מינימלי (שדה עצמאי).**

```html
<label class="ui-search">
  <span class="ui-icon" aria-hidden="true">search</span>
  <input type="search" aria-label="חיפוש" placeholder="חיפוש…" [(ngModel)]="q" />
</label>
```

**ה. דוגמה מלאה: חיפוש עצמאי שאינו תיבת סינון.** "מעבר לילד אחר" בכרטיס הילד ([secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html), עיצוב ב־[child-workspace.scss](../src/app/pages/secretary-children/child-workspace.scss)):

```html
<label class="find"><mat-icon>search</mat-icon>
  <input type="search" [(ngModel)]="childSearch" placeholder="מעבר לילד אחר לפי שם או ת״ז" aria-label="מעבר לילד אחר" [disabled]="cardBusy" />
</label>
```

```scss
.find { @extend %search; }                                  // אותו מראה כמו .ui-search
.find { gap: 8px; flex: 1 1 250px; max-width: 430px; }      // רוחב: מקומי למסך
@media (…) { .find { max-width: none; } }
```

זה הדפוס הנכון כשצריך מחלקה מקומית עם מראה משותף: `@extend %search`. לא מעתיקים את הכללים.

**ו. שינוי.**
- ‏`@mixin search-box` (🌐): כל שדות החיפוש, כולל `.find` וכל מקום שמשתמש ב־`%search`.
- 📄 רוחב שדה במסך: מחלקה מקומית או מחלקת רוחב של הסינון.

**ז. טעויות נפוצות.**
- **מסגרת כפולה:** כלל מקומי `input { border: … }` חוזר על השדה הפנימי. לכן הכלל הגלובלי כתוב `.ui-search[class]`, עם ספציפיות מוגברת.
- **אייקון מחוץ לשדה:** האייקון נכתב לפני העוטף ולא בתוכו.
- **עיצוב שנמחק.** בסבב 2 נמחקו בטעות הכללים של `.find`, והשדה איבד את המסגרת. הם שוחזרו מהגיבוי בסבב 3.

<a id="c-select"></a>
### 4.7 רשימות בחירה (Dropdown)

**א. מטרה.**
- מראה אחיד ל־`select` רגיל ול־`mat-select`, סגור ופתוח.
- נקודת הייחוס: השדה "סוג רכיבה" ברשימת המתנה.

**ב. קבצים.**

| סוג | נתיב | מה בו |
|---|---|---|
| ‏`select` גלובלי (תשתית קודמת, הועבר) | [_forms.scss](../src/styles/components/_forms.scss) | ‏`select { … !important }`, ‏`option`, ‏hover, ‏focus ו־disabled |
| ‏`select` בפאנל / `.ui-select` | [_search-filter.scss](../src/styles/components/_search-filter.scss) | בפאנל: 40px (`--filter-control-h`). ‏`.ui-select` מחוץ לפאנל: 45px, ‏`input-skin` ו־`is-unfiltered` |
| ‏`mat-select` | [_material.scss](../src/styles/vendors/_material.scss) | ‏`.ui-filter-field > mat-select`, ‏`mat-select.ui-select` ו־`div.mat-mdc-select-panel` |

**ג. דרישות שימוש.**

| מקרה | מה כותבים | import |
|---|---|---|
| בתוך תיבת סינון | `<label class="ui-filter-field"><span>…</span><select>…</select></label>` | – |
| מחוץ לתיבה (טופס, חלון) | `<select class="ui-select">` | – |
| עם חיפוש או בחירה מרובה | `<mat-select class="ui-select">` | ‏`MatSelectModule` (ו־`MatInputModule` לשורת החיפוש) |
| ערך ברירת מחדל באפור | `[class.is-unfiltered]="value === 'all'"` על ה־`select` | – |

**ד. שימוש מינימלי.**

```html
<select class="ui-select" aria-label="סטטוס" [(ngModel)]="status">
  <option value="all">כל הסטטוסים</option>
  <option value="active">פעיל</option>
</select>
```

**ה. דוגמה מלאה: Dropdown עם חיפוש.** מתוך [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html). אין רכיב משותף ייעודי, וזה הדפוס הקיים:

```html
<mat-select #childSelect class="appt-select ui-select" [(ngModel)]="selectedChildId" (selectionChange)="onChildChange()"
  [disabled]="childrenLoading || !children.length" placeholder="בחר/י ילד">
  <!-- שורת חיפוש: mat-option שלא נבחר, עם עצירת אירועים -->
  <mat-option class="search-option" (click)="$event.stopPropagation()" (mousedown)="$event.stopPropagation()">
    <input matInput type="text" placeholder="חיפוש לפי שם ילד/ה..." [(ngModel)]="childSearchTerm"
      (ngModelChange)="filterChildren()" (keydown.enter)="selectFirstChildFromSearch($event)"
      (click)="$event.stopPropagation()" class="search-input" />
  </mat-option>
  <mat-option *ngFor="let child of filteredChildren" [value]="child.child_uuid">
    {{ child.first_name }} {{ child.last_name }}
  </mat-option>
</mat-select>
```

בצד ה־TS נדרשים `childSearchTerm`, ‏`filteredChildren` ו־`filterChildren()`, שמסנן את הרשימה המלאה לפי מונח החיפוש.

**ו. שינוי.**
- כל ההגדרות 🌐.
- מראה `select`: ‏`_forms.scss` ו־`input-skin`.
- מראה `mat-select` ופאנל האפשרויות: ‏`_material.scss` (‏`.mat-mdc-option` עם hover ‏`--color-hover`, ונבחר ‏`--color-selected`).

**ז. טעויות נפוצות.**
- **`mat-select` בלי `ui-select` ומחוץ ל־`.ui-filter-field`.** הוא נשאר במראה Material המקורי, בגובה ובקו תחתון שונים.
- **`selectionChange` שהוחלף ב־`ngModelChange`.** יש לשמור על אותו אירוע. בתבנית של `note.component.html` יש הערה שמציינת שהשינוי נשמר רק בבחירת משתמש, כמו `selectionChange`.
- **`select` עם `!important` מקומי.** הכלל הגלובלי ב־`_forms.scss` משתמש ב־`!important`, ולכן דריסה מקומית דורשת גם היא `!important`. עדיף להשתמש במחלקות הקיימות.

<a id="c-date"></a>
### 4.8 שדות תאריך

**אין תשתית ייעודית לשדות תאריך.** אין מחלקה, mixin או רכיב.

הדפוס הקיים:
- **בתוך תיבת סינון:** ‏`<label class="ui-filter-field"><span>מתאריך</span><input type="date" …></label>`. השדה מקבל את `input-skin` ואת הגובה 40px (`--filter-control-h`), ורוחב מינימלי 140px כדי שתאריך מלא לא ייחתך. דוגמה: "מתאריך" ו"עד תאריך" ב־[claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html).
- **חודש בכותרת:** ‏`<label headerActions class="month">חודש דיווח <input type="month" …></label>` בתביעות, עם עיצוב מקומי.
- **מחוץ לתיבת סינון:** אין עיצוב משותף. כל מסך מעצב את השדה בעצמו, בדרך כלל עם `@include input-skin` ו־`@include input-layout`.

**המלצה למסך חדש:**
- בתוך תיבת סינון משתמשים במבנה של `.ui-filter-field`.
- בטופס משתמשים ב־`@include input-skin; @include input-layout;` בקובץ ה־SCSS של המסך.

<a id="c-loading"></a>
### 4.9 רכיב טעינה – `app-loading-panel` (הועבר לתיקייה המשותפת בענף)

**א. מטרה.**
- רכיב הטעינה היחיד במערכת: שעון חול מסתובב, כיתוב, תיאור אופציונלי ופס התקדמות.
- הוא מחליף ספינרים מקומיים וטקסטים כמו "טוען…".
- הרכיב נוצר בענף `feature/waitlist` (`waitlist/components/loading-panel`), ובקומיט `2716566` הועבר ל־`shared/components`.

**ב. קבצים.**
- [loading-panel.component.ts](../src/app/shared/components/loading-panel/loading-panel.component.ts)
- [loading-panel.component.html](../src/app/shared/components/loading-panel/loading-panel.component.html)
- [loading-panel.component.scss](../src/app/shared/components/loading-panel/loading-panel.component.scss): עיצוב **מקומי** של הרכיב. זה הרכיב המשותף היחיד שהעיצוב שלו לא נמצא בקובץ גלובלי.

**ג. דרישות שימוש.**
- Standalone. מייבאים את `LoadingPanelComponent` מ־`shared/components/loading-panel/loading-panel.component`.
- הנגישות מובנית ברכיב: `role="status"` ו־`aria-live="polite"`.

| שם הפרמטר | סוג | חובה/אופציונלי | ברירת מחדל | תפקיד | דוגמה |
|---|---|---|---|---|---|
| `message` | `string` | **חובה** (`@Input({ required: true })`) | – | הכיתוב הראשי | `message="טוענים את רשימת הילדים…"` |
| `description` | `string` | אופציונלי | `''` | שורת הסבר קטנה | `description="זה עשוי לקחת כמה שניות"` |

אין Outputs. המסך אחראי על התנאי להצגה (`*ngIf` / `@if`).

**ד. שימוש מינימלי.**

```html
<app-loading-panel *ngIf="loading" message="טוענים נתונים…"></app-loading-panel>
```

**ה. דוגמה מלאה: סדר נכון של סינון, טעינה וטבלה.** מתוך [external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts):

```html
<app-filter-panel class="search-filter" [active]="!!search.trim()" [resultCount]="filteredPeople.length" (clear)="search = ''">
  … שדה "חיפוש מחליף" …
</app-filter-panel>

<!-- בזמן הטעינה: רכיב הטעינה מתחת לתיבת הסינון, בלי הטבלה ובלי כותרות העמודות -->
<app-loading-panel *ngIf="loading" message="טוענים מחליפים…"></app-loading-panel>

<!-- אחרי הטעינה: הטבלה עם הנתונים, או טבלה ריקה עם הכותרות והודעת "לא נמצאו מחליפים." -->
<div class="table-wrap" *ngIf="!loading">
  <table>
    <thead>…</thead>
    <tbody>
      <tr *ngFor="let person of filteredPeople">…</tr>
      <!-- שורת "לא נמצאו מחליפים." כשהרשימה ריקה -->
    </tbody>
  </table>
</div>
```

**כמה אזורים שנטענים בנפרד.** מתוך [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html):

```html
<app-loading-panel *ngIf="isLoading" message="טוענים את רשימת הילדים…"></app-loading-panel>             <!-- רשימה -->
<app-loading-panel *ngIf="drawerLoading" message="טוענים את כרטיס הילד…"></app-loading-panel>          <!-- כרטיס -->
<app-loading-panel *ngIf="lessonsHistoryLoading" message="טוענים את שיעורי הילד/ה…"></app-loading-panel> <!-- לשונית -->
<app-loading-panel *ngIf="ledgerLoading" message="טוענים חשבוניות…"></app-loading-panel>                 <!-- לשונית -->
```

**"היום בחווה": טעינה מרכזית ואזורים עצמאיים (סבב 4).** ([secretary.component.html](../src/app/pages/secretary/secretary.component.html)):

```html
@switch (access()) {
  @case ('loading') { <app-loading-panel message="טוענים את הפעילות של היום…"></app-loading-panel> }
  …
}
<!-- בתוך האזורים הכספיים, שנטענים בנפרד ולא חוסמים את שאר המסך: -->
} @else { <app-loading-panel class="panel-loading" message="טוענים יתרות…"></app-loading-panel> }
<app-loading-panel class="panel-loading" message="בודקים דיווחים קודמים…"></app-loading-panel>
```

- בכניסה (גם דרך לוגו החווה) הכותרת והתאריך מוצגים מיד, ומתחתם רכיב טעינה אחד. אין כרטיסיות, ערכים זמניים או הודעות "אין…" לפני שהנתונים מגיעים.
- נתוני היום (שיעורים, נוכחות, בקשות) נטענים יחד, ולכן יש להם רכיב טעינה אחד. החיובים והתביעות נטענים בנפרד, וכל אחד מהם מציג רכיב טעינה בתוך האזור שלו רק עד שהוא מגיע.
- **רענון:** ידני (הכפתור), או אוטומטי כל דקה. בזמן רענון הנתונים שכבר נטענו נשארים מוצגים, וכפתור הרענון במצב `is-busy`. השורה "מרעננים נתונים כספיים…" היא שורת סטטוס, לא רכיב טעינה.

**טעינה בתוך לוח השיעורים** ([schedule.html](../src/app/custom-widget/schedule/schedule.html)):
- היום: `<app-loading-panel class="day-loading-panel" message="טוען לוח…">`.
- שבוע וחודש במבט צוות: `message="טוענים את לוח המדריכים…"`.

**ו. שינוי ותחזוקה.** כל השינויים בטבלה משפיעים על 🧩 כל 32 התבניות שמשתמשות ברכיב.

| מה | איפה |
|---|---|
| צבעים (מסגרת `--color-primary-300`, רקע `--color-primary-50`) | `loading-panel.component.scss` → `.loading-panel` |
| רדיוס (18px, ערך קשיח) | אותו קובץ |
| גודל הכיתוב (17px) | ‏`.loading-panel strong` |
| האנימציה | ‏`@keyframes loading-hourglass` ו־`loading-progress`. ‏`prefers-reduced-motion` מבטל אותן |
| האייקון | ‏`hourglass_top` ב־`loading-panel.component.html` |

**ז. טעויות נפוצות.**
- **טעינה שמוצגת יחד עם הטבלה.** אם לטבלה אין `*ngIf="!loading"`, רואים גם את הטעינה וגם כותרות עמודות והודעת "אין נתונים". בסבב 3 תוקן כך מסך המחליפים החיצוניים.
- **טעינה לפני תיבת הסינון.** המסך "קופץ" כשהטעינה מסתיימת. הדרישה: כותרת, לשוניות, תיבת סינון, ורק אחריהם טעינה.
- **ספינר מקומי.** בתצוגת היום של הלוח היה ספינר מקומי. בסבב 3 הוא הוחלף ברכיב המשותף.
- **הסתרת טופס שלם בזמן פעולה קצרה.** בהודעות המזכירה הטופס מוסתר **רק** בטעינה הראשונית של נתוני הטופס (`optionsLoading`). בזמן תצוגה מקדימה ושליחה הטופס נשאר גלוי ונעול, כדי שהטיוטה לא תיעלם.

<a id="c-subs"></a>
### 4.10 מחליפים חיצוניים – `app-external-substitutes` (תשתית קודמת, שונתה בענף)

**א. מטרה.**
- ניהול מחליפים מחוץ לצוות: רשימה, חיפוש, הוספה ועריכה.
- אופציונלית, בחירת מחליף לשיבוץ.
- הרכיב קיים מ־8.11.2026. בענף הוא הותאם לתשתית: `app-filter-panel`, ‏`app-loading-panel`, מצב מוטמע (`embedded`) וסדר הטעינה.

**ב. קבצים.**
- [external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts): TS, תבנית inline ו־`styles` inline.
- טיפוס `ExternalSubstitute`: באותו קובץ או ב־import שלו.
- [external-cover.component.ts](../src/app/shared/external-substitutes/external-cover.component.ts): משתמש ברכיב במצב בחירה.

**ג. דרישות שימוש.**
- Standalone, ‏import מ־`shared/external-substitutes/external-substitutes.component`.
- הרכיב טוען את הנתונים בעצמו ב־`ngOnInit` דרך `PayrollApiService`. המסך לא צריך להעביר נתונים.

| שם הפרמטר | סוג | חובה/אופציונלי | ברירת מחדל | תפקיד | דוגמה |
|---|---|---|---|---|---|
| `embedded` | `boolean` | אופציונלי | `false` | מוטמע במסך עם כותרת משלו: בלי כותרת פנימית ובלי כפתור הוספה פנימי | `[embedded]="true"` |
| `selectionMode` | `boolean` | אופציונלי | `false` | מציג כפתור בחירה ליד כל מחליף פעיל | `[selectionMode]="true"` |
| `(selected)` | `EventEmitter<ExternalSubstitute>` | אופציונלי | – | נפלט בבחירת מחליף | `(selected)="choose($event)"` |
| `(substituteSaved)` | `EventEmitter<ExternalSubstitute>` | אופציונלי | – | נפלט אחרי שמירת מחליף | `(substituteSaved)="choose($event)"` |
| `busy` (מאפיין ציבורי) | `boolean` | – | `false` | פעולה בתהליך. משמש לנעילת כפתור חיצוני | `[disabled]="substitutes?.busy"` |
| `startNew()` (מתודה ציבורית) | `() => void` | – | – | פתיחת טופס הוספה מבחוץ | `(click)="substitutes?.startNew()"` |

**ד. שימוש מינימלי.**

```html
<app-external-substitutes></app-external-substitutes>
```

**ה. דוגמה מלאה: מוטמע בלשונית, עם כפתור הוספה בכותרת המסך.** מתוך [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) ו־[secretary-instructors.component.ts](../src/app/pages/secretary-instructors/secretary-instructors.component.ts):

```ts
@ViewChild(ExternalSubstitutesComponent) substitutes?: ExternalSubstitutesComponent;
```

```html
<!-- בכותרת -->
<button headerActions *ngIf="activeTab === 'externalSubstitutes'" type="button" class="btn-add"
  [disabled]="substitutes?.busy" (click)="substitutes?.startNew()">…הוספת מחליף</button>

<!-- בתוך app-tabs-frame -->
<app-external-substitutes [embedded]="true" *ngIf="activeTab === 'externalSubstitutes'"></app-external-substitutes>
```

מצב בחירה, מתוך [external-cover.component.ts](../src/app/shared/external-substitutes/external-cover.component.ts):

```html
<app-external-substitutes *ngIf="pickerOpen" [selectionMode]="true"
  (selected)="choose($event)" (substituteSaved)="choose($event)"></app-external-substitutes>
```

**ו. שינוי.**
- העיצוב המקומי נמצא במערך `styles` שבקובץ ה־TS (🧩, שני השימושים).
- תיבת הסינון והטעינה מגיעות מהרכיבים המשותפים (🌐).

**ז. טעויות נפוצות.**
- **סדר טעינה שגוי.** לפני סבב 3 הטעינה הופיעה מעל תיבת הסינון, והטבלה הוצגה בזמן הטעינה.
- **כפתור הוספה כפול.** במצב מוטמע חובה `[embedded]="true"`, אחרת יש כפתור הוספה גם בכותרת וגם ברכיב.

<a id="c-stat"></a>
### 4.11 כרטיסיות מידע – `.ui-stat-grid` / `.ui-stat-card` (חדש בענף)

**א. מטרה.**
- כרטיסיות נתון (אייקון, כיתוב ומספר) בשורה אחת.
- אפשר להשתמש בהן לתצוגה בלבד או כמסנן לחיץ.
- נקודת הייחוס: הכרטיסיות של "ילדים בחווה" (הכרטיס "פעילים").

**ב. קבצים.**
- [_surfaces.scss](../src/styles/components/_surfaces.scss): ‏`.ui-stat-grid`, ‏`.ui-stat-card`, ‏`tone-*` ו־`.ui-stat-label`.
- ה־mixins‏ `stat-card`, ‏`stat-card-hover`, ‏`stat-card-active`, ‏`stat-icon` ו־`stat-value` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss).

**ג. דרישות שימוש.** אין import. זו תשתית CSS בלבד.

| חלק | מחלקה / תכונה | חובה | הערה |
|---|---|---|---|
| עוטף | `ui-stat-grid` | חובה | שורה אחת במחשב, עמודות שוות. מ־6 כרטיסיות הרווח מצטמצם ל־8px. מתחת ל־1000px: רשת `auto-fill` עם `minmax(160px, 1fr)` |
| כרטיס | `ui-stat-card` על `div` (תצוגה בלבד) או על `button type="button"` (לחיץ) | חובה | גם `a` נתמך, בלי קו תחתון |
| אייקון | `<span class="ui-stat-icon">` עם `mat-icon` או `.ui-icon` בתוכו | מומלץ | 40×40. אפשר לשנות גודל עם `--stat-icon-size` |
| כיתוב | `<span class="ui-stat-label">` | חובה | 14px, ‏`--color-text` |
| מספר | `<strong class="ui-stat-value">` | חובה | 23px, ‏bold |
| גוון אייקון | `tone-info` / `tone-warning` / `tone-danger` / `tone-violet` / `tone-neutral` | אופציונלי | משנה **רק** את האייקון |
| מצב נבחר | `.chosen`, ‏`.active`, ‏`.selected` או `[aria-pressed='true']` | בכרטיס מסנן | רק על `button`, ‏`a` או `.clickable` |

**ד. שימוש מינימלי.**

```html
<div class="ui-stat-grid">
  <div class="ui-stat-card">
    <span class="ui-stat-icon"><span class="ui-icon" aria-hidden="true">groups</span></span>
    <span class="ui-stat-label">סה״כ מדריכים</span>
    <strong class="ui-stat-value">{{ stats.total }}</strong>
  </div>
</div>
```

**ה. דוגמה מלאה: כרטיסיות שמסננות.** מתוך [claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html):

```html
<section class="summaries ui-stat-grid" aria-label="סינון לפי מצב בחודש הנבחר">
  @for (item of summaries; track item.value) {
    <button type="button" class="ui-stat-card" [attr.data-kind]="item.value" [attr.aria-pressed]="filters.reportState === item.value"
      [class.tone-info]="item.value === 'REPORTABLE'" [class.tone-warning]="item.value === 'PENDING'"
      [class.tone-danger]="item.value === 'FAILED'" [class.tone-neutral]="item.value === 'BLOCKED'"
      (click)="setReportFilter(item.value)">
      <span class="ui-stat-icon"><mat-icon>{{ item.icon }}</mat-icon></span>
      <span class="ui-stat-label">{{ item.title }}</span>
      <strong class="ui-stat-value">{{ item.count }}</strong>
    </button>
  }
</section>
```

- `summaries` הוא מערך ב־TS (`{ value, title, icon, count }`).
- `setReportFilter()` מעדכן את מסנן הדוח, ואותו ערך מסונכרן גם ל־`select` של "מצב דיווח" בתיבת הסינון.
- ב־SCSS המקומי נשאר רק `.summaries { margin-bottom: 18px; }`.

**ו. שינוי ותחזוקה.**

| מה | איפה | השפעה |
|---|---|---|
| ריפוד, מסגרת, רדיוס וצל | ‏`@mixin stat-card` | 🌐 |
| צבע וגודל הכיתוב | ‏`.ui-stat-card, .ui-stat-grid > .ui-stat-card` ב־`_surfaces.scss` | 🌐 |
| ריחוף (רקע `--color-neutral-50`, מסגרת `--color-success-400`, הרמה ב־2px) | ‏`@mixin stat-card-hover` | 🌐 |
| נבחר (רקע `--color-neutral-100`, מסגרת `--color-success-400`) | ‏`@mixin stat-card-active` | 🌐 |
| Focus | ‏`&:focus-visible { @include focus-ring; }` ב־`_surfaces.scss` | 🌐 |
| גווני האייקונים | ‏`.ui-stat-card.tone-*` ב־`_surfaces.scss` | 🌐 |
| פריסה | ‏`.ui-stat-grid` ו־`@media (max-width: 1000px)` | 🌐 |
| גודל אייקון במסך אחד | ‏`--stat-icon-size` על העוטף ב־SCSS המקומי (כמו `.panel .metrics` בכרטיס הילד) | 📄 |

**ז. טעויות נפוצות.**
- **צבעי כיתוב ומספר לפי סטטוס.** בתביעות ובחיובים היו משתני `--ink` / `--shade` מקומיים שצבעו כל כרטיס אחרת. בסבב 3 הם הוסרו, ועכשיו רק האייקון מקבל גוון (`tone-*`).
- **איפוס מקומי `button { color: inherit; font: inherit }`.** הכרטיס יורש את צבע המכל (ירוק כהה). הפתרון היה ספציפיות מוגברת בכלל הגלובלי. במסך חדש לא כותבים איפוס `button` כללי.
- **כרטיסיות בשתי שורות במחשב.** זה קורה כשהן לא עטופות ב־`.ui-stat-grid`, או כשיש עוטף מקומי עם `flex-wrap` או `grid-template-columns`.
- **כרטיס קישור עם קו תחתון.** הבעיה הופיעה ב"בקשות ממתינות" בבית המזכירה, ונפתרה בכלל `a.ui-stat-card { text-decoration: none }`.
- **כרטיסייה בלי אייקון.** לכל כרטיסייה יש אייקון בתוך `span.ui-stat-icon`. בסבב 4 הוסבו כרטיסיות "סיכום פעילות" של ההורה ([parent-activity-summary.html](../src/app/pages/parent-activity-summary/parent-activity-summary.html)) מ־`.stat` מקומי (בלי אייקון, עם צבע לערך) לכרטיסיות המשותפות. הן נשארו `div` כי הן לא לחיצות:
  - פרטי חודש: שיעורים (`event`), סבסוד כולל (`request_quote`, ‏`tone-violet`), סכום סופי (`payments`);
  - פרטי שנה: שיעורים פעילים (`event_available`), ביטולים בתשלום (`event_busy`, ‏`tone-danger`), ביטולים ללא תשלום (`free_cancellation`, ‏`tone-neutral`), סכום לתשלום (`payments`).

  ```html
  <div class="ui-stat-grid summary-cards">
    <div class="ui-stat-card tone-violet">
      <span class="ui-stat-icon"><span class="ui-icon" aria-hidden="true">request_quote</span></span>
      <span class="ui-stat-label">סבסוד כולל</span>
      <strong class="ui-stat-value">₪{{ monthSubsidies() | number:'1.0-0':'he-IL' }}</strong>
    </div>
    …
  </div>
  ```

<a id="c-buttons"></a>
### 4.12 כפתורים – תשתית כללית (חדש בענף)

**א. מטרה.**
- מראה אחיד לכל הכפתורים, עם שרשרת ירושה אחת.
- ‏`btn-skin` הוא "האבא של כולם". הווריאנטים משנים רק צבעים.

**ב. קבצים.**
- [_buttons.scss](../src/styles/components/_buttons.scss): המחלקות הגלובליות.
- [_mixins.scss](../src/styles/abstracts/_mixins.scss): ‏`btn-skin`, ‏`btn-layout`, ‏`btn-variant`, ‏`btn-primary` וכו', ‏`btn-header-shape`, ‏`btn-icon-layout`, ‏`btn-refresh`, ‏`btn-sm` / `btn-lg` ו־`btn()`.
- [_placeholders.scss](../src/styles/abstracts/_placeholders.scss): ‏`%btn-*`.

**ג. דרישות שימוש.** אין import. בוחרים מחלקה:

| מחלקה | מראה | שימוש |
|---|---|---|
| `btn-primary` / `btn-save` | רקע `--color-primary`, טקסט לבן | פעולה ראשית: שמירה, אישור |
| `btn-secondary` / `btn-edit` | לבן, מסגרת `--color-border-strong`, טקסט `--color-primary-700` | פעולה משנית, ייצוא. **זה גם כפתור הייחוס** ("רענון נתונים") |
| `btn-neutral` / `btn-cancel` | לבן, מסגרת `--color-neutral-300`, טקסט `--color-neutral-700` | ביטול, סגירה (סבב 5: ‏`btn-cancel` יורש מ־`btn-neutral`) |
| `btn-ghost` | רקע שקוף, **מסגרת עדינה 1px** `--color-border-strong`, טקסט `--color-primary-700`. ריחוף: רקע `--color-hover`, מסגרת `--color-primary` (סבב 6א: המסגרת הוחזרה, המידות לא השתנו) | פעולה שקטה עם גבול: ניקוי סינון, שמירת סינון, חיצי מעבר בין רשומות, "התנתק", "מדיניות פרטיות" |
| mixin‏ `btn-plain` | שקוף **בלי מסגרת**; בריחוף רקע `--color-hover` ומסגרת `--color-primary-200` | פעולה שקטה בתוך חלונית ("איפוס" בהגדרת העמודות). לא לכפתורי סינון |
| `btn-danger` | אדום מלא | אישור מחיקה |
| `btn-delete` | לבן עם טקסט אדום | מחיקה ברשימה |
| `btn-icon` / `btn-close` | שקוף 38×38, רדיוס `--radius-btn-icon` (8px). ‏`btn-icon btn-sm`: ‏32×32, אייקון 18px | כפתור אייקון (חובה `aria-label` + `uiTip`) |
| `btn-icon is-danger` | אייקון אדום על רקע שקוף, ריחוף `--color-danger-50` | מחיקה שחוזרת בכל שורה |
| `btn-link` | קישור טקסט | קישור |
| `btn-add` | ראשי, בצורת כותרת (רדיוס 10px, גובה `--btn-height` = 37px) | הוספה ויצירה, תמיד עם אייקון. **כפתור הייחוס לגובה** |
| `btn-refresh` | משני. ב־`.is-busy` שתי פרסות "צועדות" במקום האייקון ([4.20](#c-busy)) | רענון, חיפוש מחדש |
| `btn-busy-icon` | אותו חיווי טעינה לכל כפתור אחר עם `span.ui-icon` | חיפוש, סנכרון |
| `btn-sm` / `btn-lg` / `btn-block` | שינויי גודל ורוחב | – |
| `btn` | בסיס (נראה כמשני) | – |

**כפתורי אייקון: עם מסגרת או בלי (סבב 6א, מחייב).**

| עם מסגרת עדינה (`btn-ghost` / `.ui-filter-clear` / `.ui-filter-icon`) | בלי מסגרת (`btn-icon` / אייקון בתוך רכיב) |
|---|---|
| כפתור שעומד לבד ליד שדות או כפתורים: ניקוי סינון, שמירת סינון קבוע, חיצי רשומה קודמת / הבאה, "מדיניות פרטיות" בכותרת העליונה | אייקון בתוך שורה, כותרת טבלה או תגית: העין בטבלה, כפתור הגדרת העמודות, ה־× בתגית סינון |

הבחירה נעשית בתשתית המשותפת (המחלקה), לא ב־SCSS של מסך. גודל הכפתור לא משתנה בין הגרסאות.

**כפתורים כלליים לעומת כפתורי כותרת.**
- מחלקות כלליות (`btn-primary` מחוץ לכותרת): מקבלות `btn-layout`, כלומר גובה `--btn-height` (37px; עד סבב 6ב: ‏38px מ־`--control-height-md`), ריפוד `--btn-padding-x` (14px), רווח `--btn-gap` (8px) ורדיוס `--radius-btn` (10px). מסבב 5 אין כפתורי גלולה.
- בתוך `headerActions` ובכל `.btn-add`: אותם צבעים, בצורת `btn-header-shape`, באותו גובה (`--btn-height`) ובאותו רדיוס (`--radius-btn`).

**גובה סטנדרטי של כפתורי פעולה (סבב 6ב, מחייב).**
- **הייחוס:** "הוספת ילד/ה" במסך ילדים בחווה. נמדד בדפדפן (`getBoundingClientRect`): ‏128×37px. מקור: `btn-header-shape` (‏`min-height: 37px`, ‏`padding: 6px 12px`).
- **הטוקן:** `--btn-height: 37px` ב־[_design.scss](../src/styles/tokens/_design.scss). הגובה בלבד — הרוחב נקבע לפי הטקסט, האייקון והריפוד. אין רוחב אחיד.
- **מי משתמש בו:** ‏`btn-layout` (כל המחלקות הגלובליות: ראשי, משני, ביטול, שמירה, עריכה, רענון, ghost, מחיקה), ‏`btn-header-shape` (כותרת והוספה), ‏`.ui-back-link`, כפתורי הטקסט של Material (`--mat-button-{filled,outlined,protected,text,tonal}-container-height` ב־[_material.scss](../src/styles/vendors/_material.scss)) ו־[confirm-dialog.component.ts](../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts).
- **חריגים מוצדקים** (לא משתנים): כפתורי אייקון (`btn-icon` 38×38, ‏`btn-icon btn-sm` 32×32, כפתורי Material אייקון 40), כפתורי סינון (`--filter-control-h`, ‏40px, כדי להתיישר עם השדות), ‏`btn-sm` (32px), ‏`app-segmented` (‏`md` 45px / ‏`sm` 38px), לשוניות, תגיות, כרטיסי סטטיסטיקה, כפתור הנגישות הצף, רכיבי צד שלישי, ורענון בכרטיס הילד (45px, מיושר לבורר התקופה שלידו).
- **לא מתקנים גובה במסך.** כלל מקומי כמו `button { min-height: 2.65rem }` (היה במסך יצירת קשר, הוסר בסבב 6ב) יוצר חריגה. אם צריך כפתור גבוה יותר — זו החלטה של התשתית.
- **מקור ההבדלים בגובה (נבדק בסבב 6ג).** המחלקות הגלובליות (`btn-primary`, ‏`btn-secondary`, ‏`btn-cancel`, ‏`btn-delete`, ‏`btn-add` …) מקבלות `btn-layout` ונמדדות 37px בכל המסכים. ה־placeholders ‏(`%btn-*`) נותנים **רק מראה ומצבים**, בכוונה ("את המידות כל רכיב קובע לעצמו"). מחלקה מקומית שעושה `@extend %btn-secondary` מקבלת את הגובה מהריפוד ומהגופן המקומיים שלה (30–46px). אין mixin משותף שדורס את הגובה.
- **למה לא הוסף גובה ל־`%btn-*`:** זה היה מגדיל גם כפתורי אייקון מקומיים (`@extend %btn-close` עם `height: 34px` — ‏`min-height` גובר על `height`) וכפתורים קטנים בטבלאות, בעשרות מסכים. זו הסבה גורפת שלא אושרה.
- **הכלל (סבב 6ג, מחייב):** כפתור פעולה חדש — מחלקה גלובלית ב־HTML (`class="btn-secondary"` וכו'), לא מחלקה מקומית עם `@extend`. אם חייבים מחלקה מקומית: `@extend %btn-secondary;` **וגם** `@include btn-layout;` (הגובה מ־`--btn-height`). לא כותבים `min-height: 37px` במסך.
- **בסבב 6ג הוסבו:** מגרשים בחווה (עריכה / מחיקה 32px → 37; ביטול / שמירה → `btn-cancel` / `btn-primary`), "הוספת תנאי" ביצירת קשר (`btn-add`, 37).
- **חריגים מקומיים שנמדדו בסבב 6ג ולא טופלו** (מדידה בדפדפן, 46 מסכים, מצב פתיחה; פירוט במעקב): ‏`btn.edit` בתביעות (36), ‏`danger-btn` / `details-btn` במשימות שירות (38), ‏`secondary-btn` "עמודות" בהורים וברוכבים עצמאיים (38), ‏`assign-btn` / `reload-btn` / `fullscreen-btn` בלוח (38; בהורה 32), ‏`run-billing-btn` בחיובי רוכבים (40), ‏`btn.btn-ghost` "ניסיון חוזר" בהגדרות (40), ‏`btn.ghost` "פתיחה" בתשלומים (59), ‏`primary` "שליחה למשרד" ב"היום שלי" (46), וכל החריגים של סבב 6ב שבשורה הבאה.
- **חריגים מקומיים שנמדדו ולא טופלו (מחוץ לתחום סבב 6ב):** אינטקים (`btn-refresh`, ‏`intake-manage-btn`: ‏43px), הגדרות מדריך (`save-btn` 46px, ‏`upload-btn` 42px), ‏`topic-picker` בהגדרות החווה (41px), ‏"ניסיון נוסף" באינטקים של ההורה (43px). מקורם בכללים מקומיים של המסך ולא בתשתית.

**מצבים (סבב 5).** כל המצבים מוגדרים פעם אחת ב־`btn-skin`:

| מצב | איך מפעילים | מראה |
|---|---|---|
| Hover | – | לפי הווריאנט (`btn-variant`) |
| Active (לחיצה) | – | רקע `--color-primary-100` |
| Focus | מקלדת | `focus-ring` |
| Disabled | `[disabled]` | ‏`opacity: 0.55`, ‏`cursor: not-allowed` |
| Loading | `.is-busy` / `[aria-busy="true"]` | בלי שקיפות, ‏`cursor: progress`; בכפתורי רענון: פרסות ([4.20](#c-busy)) |
| Selected | `.is-selected` / `[aria-pressed="true"]` | רקע `--color-primary-100`, מסגרת `--color-primary`, טקסט `--color-primary-800` |

**ד. שימוש מינימלי.**

```html
<button type="button" class="btn-primary">שמירה</button>
<button type="button" class="btn-secondary">ביטול</button>
<button type="button" class="btn-icon" aria-label="סגירה"><span class="ui-icon" aria-hidden="true">close</span></button>
```

**ה. דוגמה מלאה: מחלקה מקומית שיורשת מראה משותף.** מתוך [secretary-intakes.scss](../src/app/pages/secretary-intakes/secretary-intakes.scss) ו־[intake-form-editor.scss](../src/app/pages/secretary-intakes/intake-form-editor.scss):

```scss
@use 'ui' as *;

button:not(.ui-tab):not(.btn-close) { … }            // איפוס מקומי שלא פוגע בלשוניות ובכפתור הסגירה
button.primary:not(.ui-tab) { @extend %btn-primary; } // מחלקה מקומית עם מראה ראשי משותף
.intake-manage-btn { @include btn-header-shape; }     // צורת כפתור כותרת לכפתור מקומי
```

כשצריך כפתור בתוך `@media`, שם `@extend` לא עובד, משתמשים ב־mixin המלא:

```scss
@media (max-width: 720px) { .x { @include btn(secondary); } }
```

**ו. שינוי ותחזוקה.** כל השינויים בטבלה הם 🌐.

| מה | איפה |
|---|---|
| צבעי הווריאנטים | ‏`@mixin btn-primary` / `btn-secondary` / … (פרמטרים של `btn-variant`), ומשתני הצבע |
| Hover | הפרמטר הרביעי ואילך של `btn-variant`. ‏`--color-hover` עבור משני ו־ghost |
| Focus | ‏`&:focus-visible { @include focus-ring; }` ב־`btn-skin` (‏`--shadow-focus`) |
| Disabled | ב־`btn-skin`: ‏`opacity: 0.55; cursor: not-allowed` |
| גובה | ‏`--btn-height` (‏37px, כל כפתורי הפעולה — סבב 6ב), ‏`--control-height-sm` (‏32px, ‏`btn-sm`), ‏`--control-height-md` (‏38px, כפתורי אייקון) |
| רדיוס | ‏`--radius-btn` (כפתורים), ‏`--radius-btn-icon` (כפתורי אייקון), ב־[_design.scss](../src/styles/tokens/_design.scss) |
| ריפוד ורווח | ‏`--btn-padding-x` / ‏`--btn-padding-x-sm` / ‏`--btn-gap` |
| מעבר | ‏`--transition-fast` (0.15s) |
| כפתורי Material | ‏`.mat-mdc-button…` ב־`_buttons.scss`, ובנוסף `--mat-*-container-shape` ב־[_material.scss](../src/styles/vendors/_material.scss) |

**ז. טעויות נפוצות.**
- **כלל מקומי `button { … }` כללי.** הוא דורס כפתורי כותרת, לשוניות, כרטיסיות וכפתורי סינון, כי תוכן מוקרן שייך למסך. מצמצמים אותו עם `:where(:not(…))` או עם מחלקה מקומית.
- **כפתור בלי `type="button"` בתוך `<form>`.** הוא שולח את הטופס. בסבב 3 נוסף `type="button"` ל"חזרה לרשימה" בכרטיס הילד.
- **צבע קשיח לכפתור במסך.** הדרישה היא רק `var(--color-…)`.
- **רדיוס קשיח (`20px`, ‏`999px`) לכפתור במסך.** משתמשים בטוקנים `--radius-btn` / `--radius-btn-icon`. עיגול מלא נשאר רק למונים, תמונות פרופיל, מתגים ומספרי שלבים.

**אלמנטים שלא הוסבו בכוונה:** כפתור הנגישות החיצוני (`accessibility-fab`), מתגים, מוני לשוניות, תמונות פרופיל, מספרי שלבים, ידיות גרירה, הלוח (FullCalendar) ורכיבי צד שלישי.

<a id="c-btn-actions"></a>
### 4.13 כפתורי הוספה, ייצוא ורענון (חדש בענף)

| סוג | מחלקה | מבנה מחייב | דוגמה אמיתית |
|---|---|---|---|
| הוספה / יצירה | `btn-add` | אייקון + טקסט "הוספת …". בכותרת: `headerActions`. אחרון בסדר הכפתורים | [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html): ‏`<button headerActions type="button" class="btn-add" (click)="openAddChildDialog()"><mat-icon>person_add</mat-icon>הוספת ילד/ה</button>` |
| ייצוא | `btn-secondary` + אייקון `download` | בכותרת, לפני כפתור ההוספה | [secretary-parents.html](../src/app/pages/secretary-parents/secretary-parents.html): ‏`<button headerActions type="button" class="btn-secondary" (click)="exportToExcel()"><span class="ui-icon" aria-hidden="true">download</span>יצוא לאקסל</button>` |
| רענון | `btn-refresh` + `[class.is-busy]` + `[attr.aria-busy]` + `[disabled]` | **`<span class="ui-icon" aria-hidden="true">refresh</span>`** מימין לטקסט. הטקסט לא מתחלף ל"בטעינה". החיווי (פרסות) מוגדר רק ל־`> .ui-icon` | [admin-billing.html](../src/app/admin/admin-billing/admin-billing.html), ‏[secretary-intakes.html](../src/app/pages/secretary-intakes/secretary-intakes.html), ‏[claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) |

**היררכיית כפתורי הוספה (סבב 6ג, מחייב).** כפתור שמוסיף ישות, פריט, שורה או תנאי — ‏`btn-add`: רקע ראשי בצבע החווה, אייקון `add` (או אייקון הוספה ייעודי כמו `person_add`), גובה `--btn-height`, מצבי hover / focus / active / disabled משותפים. זה נכון גם להוספה בתוך טופס ("הוספת תנאי" במסך יצירת קשר) ולא רק בכותרת. לא יוצרים סגנון הוספה מקומי. הוחל בסבב 6ג על: "הוספת מגרש" (כבר היה), "הוספת תנאי" (היה `btn-secondary`). יתר המסכים — בהדרגה.

**הנוסח של כפתור הייצוא אינו אחיד.**
- בהורים: "יצוא לאקסל".
- במדריכים: "ייצוא רשימת מדריכים".
- המראה זהה בשניהם (נבדק בהשוואת סגנונות מחושבים בסבב 3).

**כפתורי רענון (סבב 5).** כל כפתורי הרענון והחיפוש מחדש עברו ל־`span.ui-icon` עם `is-busy` ו־`aria-busy`, כולל "היום בחווה", תביעות, חיובים, ניהול הצעות, משימות שירות, בקשות (כפתור אייקון), הלוח, כרטיס הילד, שעות פעילות בהגדרות החווה, "רענון רשימה" בבקשת יום חופש, וחיפוש / סנכרון ברשימת ההמתנה. פירוט ב־[4.20](#c-busy).

<a id="c-back"></a>
### 4.14 כפתור חזרה – `.ui-back-link` (חדש בענף)

**א. מטרה.**
- כפתור טקסט אחיד לחזרה: חץ ואחריו טקסט, בלי מסגרת, ורקע עדין בריחוף.
- נקודת הייחוס: "חזרה לרשימה" בכרטיס הילד.

**ב. קבצים.** [_buttons.scss](../src/styles/components/_buttons.scss), סעיף "כפתור חזרה".

**ג. דרישות שימוש.**
- אין import.
- מבנה: `<button type="button" class="ui-back-link">`, ובתוכו `<span class="ui-icon" aria-hidden="true">arrow_forward</span>` (או `mat-icon`) ואחריו הטקסט.

| מאפיין | ערך |
|---|---|
| גובה מינימלי / ריפוד | ‏`--btn-height` (37px) / ‏`5px 8px` |
| צבע | ‏`--color-primary-600` |
| ריחוף | רקע `--color-primary-100` |
| Focus | ‏`focus-ring` |
| Disabled | ‏`opacity: .55` |
| אייקון | 19px |
| גופן | ‏`var(--font-family)`, ‏14px, ‏600 (סבב 4: הגופן מוגדר במפורש במקום `inherit`, כדי שמסך עם `font` מקומי, כמו "היום בחווה", לא ישנה אותו) |

**ד. שימוש מינימלי.**

```html
<button type="button" class="ui-back-link" (click)="back()">
  <span class="ui-icon" aria-hidden="true">arrow_forward</span>חזרה לרשימה
</button>
```

**ה. שימושים אמיתיים.** כולם משתמשים באותו כלל:

| מסך | קובץ | קוד |
|---|---|---|
| כרטיס ילד | [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | `<button type="button" class="flat ui-back-link" (click)="returnToList()" [disabled]="cardBusy"><mat-icon>arrow_forward</mat-icon>חזרה לרשימה</button>` |
| התאמות → משבצת | [matching-results.component.html](../src/app/pages/waitlist/components/matching-results/matching-results.component.html) | `<button type="button" class="matching-back ui-back-link" (click)="closeSlot()">… חזרה לכל המשבצות</button>` |
| התאמות לבקשה | [request-matching-dialog.component.html](../src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.html) | `class="matching-back ui-back-link"`, ‏"חזרה לכל ההתאמות" |
| היום בחווה: קישורי ניווט (סבב 4) | [secretary.component.html](../src/app/pages/secretary/secretary.component.html) | `<a class="ui-back-link" routerLink="/secretary/requests">לכל הבקשות<span class="ui-icon" aria-hidden="true">arrow_back</span></a>`, וכך גם "ללוח המלא" |
| רשימת המתנה: "בחירה" בחלון הוספה (סבב 4) | [waitlist-board.page.html](../src/app/pages/waitlist/waitlist-board.page.html) | `<span class="wl-picker-child-action ui-back-link">בחירה<span class="ui-icon" aria-hidden="true">arrow_back</span></span>` בתוך כפתור השורה |

**כיוון החץ (RTL):**
- חזרה אחורה: `arrow_forward` (חץ ימינה) **לפני** הטקסט.
- מעבר קדימה (ניווט למסך אחר, בחירה): `arrow_back` (חץ שמאלה) **אחרי** הטקסט.

**`.ui-back-link` בתוך שורה לחיצה.** כשהשורה כולה היא הכפתור, למשל ברשימת הילדים בחלון "הוספה לרשימת המתנה", `.ui-back-link` הוא `span` בתוך ה־`button`. שני כללים ב־`_buttons.scss` מעבירים אליו את הריחוף והפוקוס של השורה:

```scss
:is(button, a):hover:not(:disabled) > .ui-back-link { background: var(--color-primary-100); }
:is(button, a):focus-visible > .ui-back-link { @include focus-ring; }
```

ב־SCSS המקומי של רשימת המתנה נשאר רק מיקום: `.matching-back { width: fit-content; }`.

**ו. שינוי.** כל הערכים נמצאים בכלל `.ui-back-link` (🌐).

**ז. טעויות נפוצות.**
- **כפתורי חזרה שעדיין לא הוסבו**, ונראים אחרת:
  - בחיובים: `class="link"`;
  - ‏"חזרה לרשימה" בהיסטוריית הגרסאות של עורך האינטקים;
  - ‏"חזרה להיסטוריית שליחות" בהודעות המזכירה;
  - ‏"חזרה לכל ההשלמות" בזימון המהיר.

  ראו [פרק 9](#ch9).

<a id="c-tooltip"></a>
### 4.15 ‏Tooltip – `uiTip` (סבב 5)

**א. מטרה.** טקסט עזר אחיד לכל כפתור אייקון: אותו מיקום, אותו מראה ואותו עיכוב, בלי הגדרות מקומיות.

**ב. קבצים.**
- [ui-tip.directive.ts](../src/app/shared/directives/ui-tip.directive.ts): ההנחיה `uiTip` וברירת המחדל `UI_TOOLTIP_DEFAULTS`.
- [app.config.ts](../src/app/app.config.ts): ‏`{ provide: MAT_TOOLTIP_DEFAULT_OPTIONS, useValue: UI_TOOLTIP_DEFAULTS }`.
- [_material.scss](../src/styles/vendors/_material.scss): צבעים, רדיוס וגופן (`--mat-tooltip-*`).
- [_overlays.scss](../src/styles/components/_overlays.scss): ‏`.mat-mdc-tooltip .mat-mdc-tooltip-surface` (רוחב מקסימלי 280px, ריפוד, צל).

**ג. איך זה עובד.**
- `uiTip` עוטף את `MatTooltip` של Material (`hostDirectives`). הוא לא מימוש חדש של Tooltip.
- **הטקסט:** הערך של `uiTip`, ואם הוא ריק, ה־`aria-label` של הכפתור. כך אין כפילות בין השם הנגיש לטקסט העזר.
- **שם נגיש:** אם לכפתור אין `aria-label`, ההנחיה מעתיקה אליו את טקסט ה־Tooltip. אם יש לכפתור `title`, הוא מוסר (כדי שלא יוצג Tooltip כפול של הדפדפן) והופך ל־`aria-label`.
- **מיקום:** מעל, ממורכז, במרווח 8px. כשאין מקום מעל, Material מעביר אותו מתחת. הוא לא נחתך (שכבת CDK).
- **עיכוב:** הופעה אחרי 350ms, היעלמות מיידית. במגע: נשאר 1.5 שניות.
- **מקלדת:** מופיע בפוקוס מהמקלדת (לא בפוקוס מקוד), ונסגר ב־Esc.
- **מובייל:** לא מסתמכים על ריחוף. השם הנגיש (`aria-label`) הוא המידע העיקרי.

| קלט | חובה | הערה |
|---|---|---|
| `uiTip` | – | טקסט. ריק = `aria-label` |
| `uiTipDisabled` | – | ביטול לפי מצב |
| `uiTipPosition` | – | רק למקרה חריג. לא בשימוש במערכת |

**ד. שימוש מינימלי.** `UiTipDirective` ב־`imports` של הרכיב:

```html
<button type="button" class="btn-icon is-danger" aria-label="מחיקת הערה" uiTip>
  <span class="ui-icon" aria-hidden="true">delete</span>
</button>
<button type="button" class="btn-icon" uiTip="חישוב מחדש להורה זה"><span class="ui-icon" aria-hidden="true">calculate</span></button>
```

**ה. דוגמאות אמיתיות.** ‏63 כפתורי אייקון ב־34 רכיבים עברו ל־`uiTip` בסבב 5, ביניהם כפתור הניקוי של [filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts), פעולות השורה ב־[waitlist-board.page.html](../src/app/pages/waitlist/waitlist-board.page.html), העין וכפתור הגדרת העמודות ב־`app-data-table`.

**ו. שימוש ישיר ב־`matTooltip`.** עדיין נתמך (למשל בלשוניות הזימון, ‏[appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html)) ומקבל את אותה ברירת מחדל מ־`app.config.ts`. **לא מוסיפים** `matTooltipPosition`, ‏`matTooltipClass` או `matTooltipShowDelay` מקומיים. ‏`.custom-tooltip` ו־`.wl-action-tooltip` הוסרו.

**ז. טעויות נפוצות.**
- **Tooltip על אלמנט `disabled`.** אלמנט מושבת לא מקבל אירועי עכבר. משתמשים ב־`aria-disabled` עם עטיפה (`.ui-tab-wrap`), כמו בזימון התורים.
- **Tooltip בתוך חלון שגם הוא שכבת CDK.** כשה־Tooltip פתוח הוא "בולע" את Esc הראשון. בחלון הגדרת העמודות זה מטופל: החלון מאזין ל־Esc בעצמו.
- **`title` במקום Tooltip.** לא משתמשים ב־`title` לכפתורי אייקון. `uiTip` מסיר אותו ממילא.

<a id="c-icons"></a>
### 4.16 אייקונים (חדש בענף)

**א. מטרה.** ספריית אייקונים אחת: **Material Symbols Rounded** (חבילת npm‏ `material-symbols`).
- היא החליפה את הגופן המקומי `material-icons` (‏`src/assets/fonts/material-icon/`, שנמחק).
- היא החליפה גם את `feather-slim.svg`, שנמחק.

**ב. קבצים.**
- [_icons.scss](../src/styles/base/_icons.scss)
- ‏`icon-font`, ‏`_icon-glyph`, ‏`icon-glyph-horse` ו־`icon-glyph-rider` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss)
- [package.json](../package.json): ‏`"material-symbols": "^0.51.0"`

**ג. דרישות שימוש.**

| דרך | מתי | import |
|---|---|---|
| `<span class="ui-icon" aria-hidden="true">delete</span>` | ברירת מחדל, בלי Material | – |
| `<mat-icon>delete</mat-icon>` | כשהרכיב כבר משתמש ב־Material | ‏`MatIconModule` |
| `<span class="ui-icon ui-icon-horse" aria-hidden="true"></span>` | סוס (אין מקבילה ב־Material Symbols) | – |
| `<span class="ui-icon ui-icon-rider" aria-hidden="true"></span>` | רוכב | – |
| `class="icon-filled"` | אייקון מלא | – |

- **אייקון בכותרת:** מעבירים `icon="horse"` או `icon="rider"`, והרכיב מטפל בזה.
- **אייקון מסך:** חייב להיות זהה למיפוי בתפריט הצד. ראו [5.3](#ch5).

**ה. דוגמה.** ‏`<span class="ui-icon ui-icon-horse" aria-hidden="true"></span> {{ task.horses?.name }}` ב־[secretary-rider-service-tasks.html](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html).

**ו. שינוי.**
- גודל `.ui-icon` בתוך טקסט: `1.15em` (🌐).
- רוחב `.ui-icon`: ‏`width: 1em; overflow: hidden; flex-shrink: 0` (סבב 4). הפונט נטען עם `font-display: block`, ועד שהוא נטען שם האייקון ("refresh") תופס רוחב של מילה. הרוחב הקבוע מונע תזוזה של כפתורים ושדות כשהפונט מגיע.
- גודל `mat-icon`: ‏24px עם ספציפיות `:where`, כדי שגודל מקומי יגבר.
- גודל בתוך כפתורים: נקבע ב־`btn-layout` (18px) ובצורת הכותרת (19px).

**ז. טעויות נפוצות.**
- **שכחת `aria-hidden="true"` באייקון דקורטיבי.** קורא המסך מקריא את שם האייקון באנגלית.
- **`<i class="material-icons">` או `<mat-icon>` בכפתור רענון.** הם עובדים (מופנים לאותו גופן), אבל לא נתפסים בכללים שמחפשים `> .ui-icon`, למשל חיווי הפרסות של `btn-refresh`.

<a id="c-more"></a>
### 4.17 תשתיות נוספות

| תשתית | מחלקות | קובץ | הערה |
|---|---|---|---|
| תגיות | ראו [4.18](#c-chips) | | |
| מונה | `count-badge` | ‏`_surfaces.scss` | עיגול אדום עם מספר |
| כרטיס | `card`, ‏`app-card`, ‏`child-card` | ‏`_surfaces.scss` | ‏`ui-card-lift` לריחוף עם הרמה |
| תפריט ופריט ברשימה | `menu`, ‏`menu-item`, ‏`list-item` | ‏`_surfaces.scss` | – |
| טבלה ישנה | `table`, ‏`slots-list`, ‏`list-block` | [_tables.scss](../src/styles/components/_tables.scss) | ‏`table-skin`: כותרת `--color-surface-alt`, ריחוף `--color-hover`. רוב המסכים מגדירים טבלאות מקומית. התשתית החדשה: [4.21](#c-table) |
| דיאלוג אישור (תשתית קודמת) | `ConfirmDialogComponent` + `.ui-confirm-dialog` | [confirm-dialog.component.ts](../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts), ‏[_overlays.scss](../src/styles/components/_overlays.scss) | – |
| הודעות (toast / snackbar) | `snack-success`, ‏`snack-reject`, ‏`snack-warn`, ‏`app-toast-*` | ‏`_overlays.scss` | הגדרה אחת לארבעה גוונים. מעבירים כ־`panelClass` |
| מתג וצ'קבוקס | `custom-toggle`, ‏`.list-block .wh-check` | [_forms.scss](../src/styles/components/_forms.scss) | – |
| ערכת צבע לחווה | `tokens-<schema>.scss` | `src/styles/tokens/farms/` | **רק דריסת משתני צבע.** חווה חדשה: קובץ חדש + רשומה ב־`angular.json` (`inject: false`) |

<a id="c-chips"></a>
### 4.18 תגיות – `.chip-*` (סבב 5)

**א. מטרה.** תגית סטטוס אחידה: מלבן עם פינות מעוגלות בעדינות (`--radius-chip`, 6px), רקע עדין, **בלי מסגרת בולטת**.

**ב. קבצים.** ‏`chip-skin`, ‏`chip-layout`, ‏`chip-tone` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss); ‏`%chip-*` ב־[_placeholders.scss](../src/styles/abstracts/_placeholders.scss); המחלקות ב־[_surfaces.scss](../src/styles/components/_surfaces.scss).

| משפחה | מחלקה | רקע / טקסט |
|---|---|---|
| הצלחה | `chip-success` | ‏`--color-success-100` / ‏`-700` |
| אזהרה | `chip-warning` | ‏`--color-warning-100` / ‏`-700` |
| שגיאה | `chip-danger` | ‏`--color-danger-100` / ‏`-700` |
| מידע | `chip-info` | ‏`--color-info-100` / ‏`-700` |
| נייטרלי | `chip-neutral` (וגם `chip` בלי גוון) | ‏`--color-neutral-100` / ‏`-700` |
| מותג | `chip-brand` (= `chip-primary`) | ‏`--color-primary-100` / ‏`-700` |
| ישנים | `chip-accent`, ‏`chip-violet` | באותו מבנה |

מידות: ‏`min-height: var(--chip-height)` (24px), ריפוד `2px var(--chip-padding-x)` (8px), מסגרת שקופה.

**תגית סינון פעיל.** כל התגית היא כפתור שמסיר את הסינון, עם אייקון `close` ושם נגיש. דוגמה מ־[secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html):

```html
<button type="button" class="filter-chip" [attr.aria-label]="'הסרת הסינון: ' + chip.label" (click)="clearChip(chip)">
  {{ chip.label }} <span class="ui-icon" aria-hidden="true">close</span>
</button>
```

**נשארים עגולים בכוונה:** מונים (`count-badge`, ‏`ui-tab-count`), מספרי תור, תגיות דף הבית הציבורי (`home`).

**לא לשנות:** ערכי הסטטוס והלוגיקה שבוחרת את הגוון נשארים במסך. התשתית קובעת רק מראה.

<a id="c-segmented"></a>
### 4.19 בורר תצוגה – `app-segmented` (סבב 5)

**א. מטרה.** בורר אחד לכל מעבר בין תצוגות של אותו מידע: מסגרת חיצונית אחת, אפשרויות ברוחב שווה, והאפשרות הפעילה מסומנת.

**ב. קבצים.** [segmented.component.ts](../src/app/shared/components/segmented/segmented.component.ts), ‏[segmented.component.scss](../src/app/shared/components/segmented/segmented.component.scss).

**ג. ממשק.** הרכיב גנרי לחלוטין, בלי לוגיקה עסקית:

| קלט / פלט | סוג | הערה |
|---|---|---|
| `[options]` | `SegmentOption<T>[]` = ‏`{ value, label, icon?, disabled? }` | האייקון מימין לטקסט |
| `[value]` | `T \| null` | ‏`null` = אף אפשרות לא פעילה (למשל טווח תאריכים ידני) |
| `label` | `string` | שם נגיש לקבוצה (`role="radiogroup"`) |
| `[disabled]` | `boolean` | למשל בזמן טעינה |
| `size` | `'md' \| 'sm'` | ‏`md` (ברירת מחדל): ‏45px; בתוך פאנל סינון 40px (נגזר מ־`--filter-control-h`, סבב 6א). ‏`sm`: ‏38px, ליד כפתורים רגילים |
| `(valueChange)` | `T` | נשלח רק כשנבחרה אפשרות **אחרת** |

**ד. מראה.** מסגרת 1px ‏`--color-primary-200`, רדיוס `--radius-segmented` (12px), ריפוד ורווח 3px, רוחב לפי התוכן. האפשרות הפעילה: רקע `--color-primary-100`, מסגרת `--color-primary`, טקסט `--color-primary-800` מודגש. כל האפשרויות ברוחב של הארוכה מביניהן, והרוחב שמור גם לגרסה המודגשת, כך שבחירה לא מזיזה דבר. עד 480px: רוחב מלא.

**ה. נגישות.** ‏`role="radio"` + `aria-checked`, תחנת Tab אחת (roving tabindex), חיצים (מותאם ל־RTL), ‏Home / End.

**ו. שימושים.**

| מסך | קובץ | אפשרויות | גודל |
|---|---|---|---|
| סיכום וגרפים | [monthly-summary.html](../src/app/pages/monthly-summary/monthly-summary.html) | חודשי / שנתי | ‏`md` (בתוך `app-filter-panel`, ‏`filterActions`) |
| הלוח | [schedule.html](../src/app/custom-widget/schedule/schedule.html) | יומי / שבועי / חודשי | ‏`sm` |
| כרטיס הילד → שיעורים | [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | החודש / חודש קודם / כל התקופה | ‏`md`. הערך הפעיל מחושב מהתאריכים (`activePeriod`), ולכן עריכת תאריך ידנית מבטלת את הסימון |

```html
<app-segmented label="תקופת הסיכום" [options]="modeOptions" [value]="mode()" (valueChange)="setMode($event)"></app-segmented>
```

<a id="c-busy"></a>
### 4.20 חיווי טעינה בכפתורי רענון – פרסות (סבב 5)

**א. מטרה.** חיווי טעינה על הכפתור עצמו, בלי לשנות את הטקסט ובלי לשנות את מידות הכפתור אפילו בפיקסל.

**ב. איך זה עובד.**
- ‏`@mixin btn-busy-icon` ב־[_mixins.scss](../src/styles/abstracts/_mixins.scss). ‏`btn-refresh` כולל אותו. לכל כפתור אחר: המחלקה `.btn-busy-icon` (ב־`_buttons.scss`) או `@include btn-busy-icon` במסך.
- ב־`.is-busy` / `[aria-busy="true"]` גליף האייקון (`refresh`) נעשה שקוף, ובמקומו שתי פרסות (‏SVG מקומי בתוך ה־CSS, ‏`mask` בצבע `currentColor`) "צועדות" לסירוגין: 0.9 שניות, הפרש של חצי מחזור.
- כל הציור נעשה בתוך הקופסה של `.ui-icon` הקיים, ולכן הרוחב והגובה של הכפתור לא משתנים.
- ‏`prefers-reduced-motion`: הפרסות מוצגות בלי תנועה.
- אין אמוג'י, אין ספינר, ואין השהיה מלאכותית: המצב נקבע לפי דגל הטעינה האמיתי של המסך.

**ג. דרישות שימוש.**

```html
<button type="button" class="btn-refresh" (click)="reload()"
        [disabled]="loading" [class.is-busy]="loading" [attr.aria-busy]="loading">
  <span class="ui-icon" aria-hidden="true">refresh</span>רענון נתונים
</button>
```

- ‏`[disabled]` מונע לחיצה כפולה. ‏`aria-busy` מודיע לטכנולוגיות מסייעות.
- במקרה של שגיאה המסך חייב לאפס את הדגל (`finally`), אחרת הכפתור יישאר בטעינה.
- האייקון חייב להיות `span.ui-icon` שהוא **ילד ישיר** של הכפתור.

**ד. שימושים (סבב 5).** "היום בחווה", תביעות, חיובים, ניהול הצעות, אינטקים, משימות שירות, סיכום וגרפים, בקשות (כפתור אייקון), הלוח, סיכום פעילות בהורה, כרטיס הילד (שיעורים, חשבוניות), שעות פעילות בהגדרות החווה, "רענון רשימה" בבקשת יום חופש, "חישוב מחדש של משבצות" בלוח המזכירה, וחיפוש / סנכרון / "חיפוש מחדש" ברשימת ההמתנה.

**ה. לא בתחום.** שעון החול של `app-loading-panel` והסוס הדוהר לא שונו. כפתורי פעולה עם `app-button-loading-content` (ספינר: "שיבוץ", "שליחת הצעה") לא הוסבו, כי הם אינם כפתורי רענון.

<a id="c-table"></a>
### 4.21 טבלת נתונים – `app-data-table` (סבב 5, פיילוט)

**א. מטרה.** טבלה אחידה עם גלילה פנימית, כותרת דביקה, הגדרת עמודות ושורות לחיצות. מוטמעת **רק** במסך יצירת הקשר: "היסטוריית שליחות" (סבב 5), ושתי טבלאות הנמענים — בתצוגה המקדימה ובפרטי הודעה (סבב 6ב, ‏`readonly`). שאר הטבלאות במערכת לא הוסבו.

**ב. הפרדת אחריות.**

| שכבה | קובץ | תפקיד |
|---|---|---|
| עיצוב | [_tables.scss](../src/styles/components/_tables.scss) (`.ui-table*`, ‏`.ui-colpanel*`), טוקני `--table-*` ב־[_design.scss](../src/styles/tokens/_design.scss) | מסגרת, כותרת, שורות, חלון העמודות |
| עטיפת גלילה וגובה | [data-table.component.html](../src/app/shared/components/data-table/data-table.component.html) | ‏`.ui-table-scroll`, תקרת שורות |
| הגדרת עמודות וסדר | [table-columns.ts](../src/app/shared/components/data-table/table-columns.ts) | ‏`TableColumn`, ‏`ColumnState` (בלי Angular) |
| הצגת תא | [ui-cell.directive.ts](../src/app/shared/components/data-table/ui-cell.directive.ts) | ‏`ng-template uiCell="id"` במסך |
| חלון העמודות | [column-settings-panel.component.ts](../src/app/shared/components/data-table/column-settings-panel.component.ts) | הצגה/הסתרה, גרירה, חיצים, איפוס |
| פעולות ולוגיקה עסקית | המסך | ‏`(rowOpen)`, תבנית `uiRowActions` |

הרכיב **לא** מבצע שאילתות, מיון, דפדוף או וירטואליזציה. השורות מגיעות מוכנות מהמסך.

**ג. מראה.**
- מסגרת אחת 1px ‏`--table-border`, רדיוס `--radius-table` (14px).
- כותרת: רקע `--table-head-bg` (ירוק־שמנת), טקסט `--table-head-fg` מודגש, גובה `--table-head-h` (44px), דביקה בגלילה.
- שורות לבנות בגובה `--table-row-h` (48px), קו אופקי דק בין שורות, בלי קווים אנכיים ובלי מסגרת לשורה. גופן 14px (`--font-size-md`), לא מוקטן במסך צר.
- גובה: לפי מספר השורות, עד תקרה של 8 שורות (`visibleRows`, מקסימום 10). במסך עד 600px: עד 6 שורות. במסך נמוך: עד 60% מגובה החלון. מעבר לזה: גלילה פנימית.
- **בלי `scrollbar-gutter: stable` בתוך הטבלה (סבב 6א).** הוא שמר 10px לפס גלילה גם כשלא הייתה גלילה, ובכיוון RTL נוצרה רצועה לבנה בצד שמאל בתוך המסגרת: הכותרת וקווי השורות לא הגיעו לקצה (נמדד: `offsetWidth − clientWidth − 2` = 10px, גם ב־3 שורות). עכשיו פס הגלילה מופיע רק כשיש גלילה, דק (`scrollbar-width: thin`) ובצבעי ערכת הנושא (`scrollbar-color: var(--color-border-strong) transparent`). בלי גלילה הקווים מגיעים עד המסגרת. הפינות המעוגלות, יישור העמודות והרוחב נשמרו. נבדק ב־0, 1, 3, 5, 8, 10, 30 ו־100 שורות, ואחרי הסתרה והזזה של עמודות.
- **צל עדין בגבול העמודה הקבועה** (`.ui-table__aux`, עין / פעולות) מופיע רק כשיש תוכן שנגלל מתחתיה בגלילה אופקית (`.has-hidden-end`, נמדד ב־`ResizeObserver` ובאירוע `scroll` של הטבלה). אין קווים אנכיים בין עמודות.
- גלילה אופקית פנימית כשהעמודות לא נכנסות. בדף עצמו אין גלילה אופקית.

**ד. ממשק.**

| קלט / פלט | הערה |
|---|---|
| `[columns]` | ‏`TableColumn[]`: ‏`{ id, label, align?, minWidth?, maxWidth?, wrap?, hideable?, hiddenByDefault?, field? }`. ‏`id` יציב |
| `[rows]` | השורות, כמו שהן |
| `mode` | ‏`details` / `readonly` / `actions` (ראו למטה) |
| `label` | שם נגיש לטבלה |
| `[rowKey]` | מפתח יציב לשורה (ברירת מחדל `row.id`) |
| `[rowLabel]` | שם נגיש לעין בשורה, למשל "צפייה בפרטי ההודעה: …" |
| `visibleRows` | תקרת השורות הגלויות (ברירת מחדל 8, מקסימום 10) |
| `[disabled]` | חוסם פתיחת שורות (למשל בזמן טעינה) |
| `emptyText`, ‏`actionsLabel` | טקסטים |
| `[columnLayout]` / `(columnLayoutChange)` | מצב העמודות מהמסך / כל שינוי (כולל "איפוס"). כך המסך שומר את הסידור בזיכרון שלו (ראו ז') |
| `(rowOpen)` | לחיצה על שורה או על העין, פעם אחת בלבד |
| `title`, ‏`headingLevel` | שם הטבלה הגלוי מעל הטבלה (ריק = אין שורת כותרת); רמת הכותרת לקוראי מסך (ברירת מחדל 3). סבב 6ב, ראו יא' |
| `[total]`, ‏`[totalPartial]` | מספר הרשומות של הטבלה (`null` = לא ידוע — לא מוצג); יש רשומות שלא נטענו (עימוד) — הנוסח "נטענו N …" |
| `unit`, ‏`unitOne` | יחידת הספירה ברבים ("הודעות") ובצורת היחיד המלאה ("הודעה אחת") |
| `[filtered]`, ‏`[filteredCount]` | סינון פעיל בפועל ומספר התוצאות — מוצג "(N בסינון)" רק כש־`filtered` |
| `[initialScroll]`, ‏`scrollPosition()` | החזרת מיקום הגלילה הפנימי כשהטבלה נבנית מחדש; המסך שומר את המיקום לפני שהטבלה מוסרת |

**ה. מיקום כפתור הגדרת העמודות.** כפתור אייקון (`view_column`) בלי מסגרת, ‏`uiTip="הגדרת עמודות"`, בשורת הכותרת, בצד השמאלי. הוא אינו עמודה בפני עצמה:

| מצב | איפה הכפתור | בשורות |
|---|---|---|
| `details` | עמודה צרה קבועה משמאל (דביקה בגלילה אופקית) | עין "צפייה בפרטים" בכל שורה; השורה כולה לחיצה |
| `readonly` | בצד השמאלי של כותרת העמודה הגלויה **האחרונה**. עובר אוטומטית כשמסתירים או מזיזים עמודות | אין עמודה נוספת; השורות לא לחיצות |
| `actions` | בכותרת עמודת הפעולות (קבועה משמאל) | תבנית `uiRowActions` של המסך |

**ו. חלון הגדרת העמודות.**
- נפתח מעוגן לכפתור (שכבת CDK, מתחת לכפתור; כשאין מקום, מעליו), לא נחתך, ונשאר צמוד לכפתור גם כשהוא עובר לעמודה אחרת.
- תיבת סימון לכל עמודה, ידית גרירה, וחיצים למעלה/למטה כחלופת מקלדת (הפוקוס נשאר על החץ אחרי ההזזה).
- "איפוס" מחזיר את הסדר וההסתרה של ברירת המחדל.
- אי אפשר להסתיר את כל העמודות: תיבת העמודה הגלויה האחרונה מושבתת, ומוצגת הודעה.
- נסגר ב־Esc (הפוקוס חוזר לכפתור), בלחיצה מחוץ לחלון או בלחיצה חוזרת על הכפתור.
- שינוי סדר העמודות לא ממיין את השורות.

**ז. שמירת העדפות.**

*זיכרון זמני ברמת המסך (סבב 6א, מחייב לטבלאות חדשות).* הסידור (סדר והסתרה) נשמר **בזיכרון של רכיב המסך** — signal במסך, מחובר ל־`[columnLayout]` ול־`(columnLayoutChange)`. הטבלה עצמה נשארת גנרית ולא יודעת איפה שומרים.

```ts
// secretary-messages.ts
readonly historyLayout = signal<ColumnLayout | null>(null);
```
```html
<app-data-table … [columnLayout]="historyLayout()" (columnLayoutChange)="historyLayout.set($event)">
```

| נשמר | מתאפס |
|---|---|
| מעבר בין לשוניות (גם כשהטבלה נבנית מחדש ב־`*ngIf`), פתיחת פרטים וחזרה, מעבר לרשומה הבאה / הקודמת, רענון, שינוי סינון, טעינת נתונים נוספים | יציאה למסך ראשי אחר (רכיב המסך נהרס), טעינה מלאה של הדפדפן, כפתור "איפוס" |

- **אסור:** ‏`localStorage`, ‏`sessionStorage`, ‏Supabase, פרופיל משתמש, או שירות גלובלי שגדל בלי גבול. כך אין מעבר של סידור בין משתמשים או בין חוות.
- מנגנוני השמירה הקיימים במסכים אחרים (למשל עמודות הילדים ב־`localStorage`) לא שונו.
- נבדק במסך ההודעות: לשונית ← לשונית, פרטי הודעה ← חזרה, "שליחות נוספות", ניווט אחורה (איפוס), "איפוס", טעינה מלאה (איפוס).

*שמירה קבועה* — אין. במערכת אין תשתית העדפות לפי משתמש ולפי חווה: יש רק `localStorage` מקומי במסכי הילדים, ההורים והרוכבים העצמאיים (ללא הפרדה למשתמש, ורק בחלקם עם הפרדה לחווה, למשל `children-history-columns-v2:<schema>`). חלופות: ראו [12.24](#ch12).

**ח. שורות לחיצות (`details`).**
- סמן יד, רקע ירוק בהיר בריחוף, עין זיתית בלי מסגרת עם `uiTip="צפייה בפרטים"`.
- לחיצה על השורה ולחיצה על העין מפעילות את אותה פעולה, פעם אחת.
- לא נפתח בלחיצה על תיבת סימון, שדה, כפתור, קישור, תפריט או ידית גרירה, וגם לא כשבוחרים טקסט בשורה. מחלקה `.ui-table__no-open` חוסמת פתיחה מאזור נוסף.
- מקלדת: תחנת Tab אחת לכל שורה (העין). השורה עצמה לא מקבלת פוקוס, כדי שלא יהיו תחנות כפולות.

**ט. דוגמה: הפיילוט** ([secretary-messages.html](../src/app/pages/messages/secretary-messages/secretary-messages.html)):

```html
<app-data-table #historyTable title="היסטוריית שליחות" label="היסטוריית שליחות" mode="details"
  [total]="history().length" [totalPartial]="!!historyCursor()" unit="הודעות" unitOne="הודעה אחת"
  [filtered]="historyFilterActive()" [filteredCount]="filteredHistory().length" [emptyText]="historyEmptyText()"
  [columns]="historyColumns" [rows]="filteredHistory()" [rowKey]="historyKey" [rowLabel]="historyRowLabel"
  [columnLayout]="historyLayout()" (columnLayoutChange)="historyLayout.set($event)" [initialScroll]="historyScroll()"
  (rowOpen)="openMessage($event.id)">
  <ng-template uiCell="subject" let-row><strong>{{ row.subject }}</strong></ng-template>
  <ng-template uiCell="recipientCount" let-row>{{ row.recipientCount }} הורים</ng-template>
  <ng-template uiCell="createdAt" let-row><time><bdi>{{ row.createdAt | date:'dd/MM/yyyy HH:mm' }}</bdi></time></ng-template>
</app-data-table>
```

ב־TS: ‏`DataTableComponent` ו־`UiCellDirective` ב־`imports`, ו־`historyColumns: TableColumn[]` עם אותם ארבעה שדות שהוצגו קודם. "שליחות נוספות" (דפדוף) נשאר; המצב הריק מגיע מ־`emptyText` (סבב 6ב).

**טבלת קריאה בלבד (סבב 6ב):** טבלאות הנמענים — ‏`mode="readonly"`: אין עין, אין עמודה ריקה, אין לחיצה על שורה, אין סינון. כפתור הגדרת העמודות בכותרת העמודה הגלויה האחרונה. כתובות מייל: כל כתובת בשורה משלה, ‏`<bdi dir="ltr">`. סטטוסים: התגיות המשותפות (`chip-success` נשלח / פורסם, ‏`chip-danger` נכשל, ‏`chip-warning` אין כתובת / טרם אומת, ‏`chip-info` ממתין, ‏`chip-neutral` דולג). לכל טבלה `ColumnLayout` משלה במסך (`historyLayout`, ‏`previewLayout`, ‏`detailLayout`) — שינוי באחת לא משפיע על האחרות.

**יא. כותרת וספירה (סבב 6ב).** שורה אחת מעל הטבלה, מחוץ לאזור הגלילה, בלי מסגרת או כרטיס נוספים. נקודת הייחוס: "עדיפות בינונית   N בקשות" ברשימת ההמתנה.

| מצב | תצוגה |
|---|---|
| בלי סינון | `היסטוריית שליחות   24 הודעות` |
| סינון פעיל | `היסטוריית שליחות   24 הודעות (8 בסינון)` — החלק המסונן בצבע `--color-primary-700` |
| סינון בלי תוצאות | `… 24 הודעות (0 בסינון)` + `emptyText` של המסך |
| רשומה אחת | `unitOne` ("הודעה אחת", "הורה אחד") |
| יש עמודים שלא נטענו | `נטענו 25 הודעות` — לא מוצג כסך הכול |
| בזמן טעינה (`total=null`) | רק השם, בלי מספר (לא 0) |

- עיצוב: `.ui-table-head`, ‏`__title` (‏`--font-size-lg`, ‏`--font-weight-black`, ‏`--color-primary-900`), ‏`__count` (‏`--font-size-sm`, ‏`--color-text-muted`), ‏`__filtered` ב־[_tables.scss](../src/styles/components/_tables.scss). הספירה היא `role="status"`.
- **אחריות:** הרכיב רק מציג. המסך מספק את המספרים — ולא אורך מערך שנטען כאילו הוא הסך הכולל.
- **לא מציגים ספירה כפולה:** כשהטבלה מציגה ספירה, הפאנל של `app-filter-panel` מקבל `[active]="false"` (שורת המספר שלו ריקה).

**יב. מיקום הגלילה בחזרה מפרטים (סבב 6ב).** כשהטבלה מוסרת (פרטי רשומה במקום הרשימה), המסך שומר `table.scrollPosition()` ומחזיר אותו דרך `[initialScroll]`. הנתונים, הסינון והעמודות נשמרים במסך — לא בהסתרה חזותית.

**יג. קו מפריד מתחת לכותרת (סבב 6ג).** כשיש `title`, שורת הכותרת והספירה מסתיימת בקו אופקי עדין לכל רוחב הטבלה: ‏`border-block-end: 1px solid var(--color-divider)`, ריווח `--space-2` מעליו ו־`--space-3` מתחתיו. הקו מחוץ לאזור הגלילה, ולא נוצר בלי `title` (השורה כולה לא נוצרת). כפתור הגדרת העמודות נשאר בכותרת העמודות שבתוך הטבלה. נבדק בשלוש הטבלאות במסך יצירת קשר.

**יד. כיווץ (סבב 6ג, אופציונלי).** ‏`[collapsible]="true"` ‏`[collapsed]` / ‏`(collapsedChange)`. ברירת המחדל: לא ניתן לכווץ — יתר הטבלאות לא השתנו.
- כפתור אייקון (`btn-icon btn-sm`) בקצה השמאלי של שורת הכותרת: ‏`aria-expanded`, ‏`aria-controls`, ‏`aria-label` "כיווץ / הצגת <שם>", ‏`uiTip`. ‏Enter ורווח עובדים (כפתור native).
- מכווצת: נשארות רק הכותרת והספירה; הקו המפריד מוסתר; אזור הטבלה `hidden` ולא תופס מקום. חלון העמודות (אם פתוח) נסגר.
- הכיווץ רק מסתיר: אין טעינה מחדש, השורות לא משתנות, הגדרת העמודות נשמרת ומיקום הגלילה הפנימי חוזר בפתיחה.
- דורש `title` (אחרת אין שורה לכפתור).

**טו. מילוי (סבב 6ג, אופציונלי).** ‏`[fill]="true"`: בתוך מעטפת לשוניות עם `[fill]` ועוטף `ui-fill`, הטבלה מתכווצת לשטח שנשאר (גלילה פנימית), ולא גדלה מעבר לשורות שלה. **טבלה עצמאית** (בלי `[fill]`) — כמו קודם: גובה לפי מספר השורות, עד התקרה (8 שורות / 60vh), בלי שורות ריקות ובלי גובה מינימלי מלאכותי. פירוט: [4.3](#c-tabs).

**י. הסבת טבלה נוספת.** מגדירים `TableColumn[]` מהעמודות הקיימות, מעבירים תאים מיוחדים לתבניות `uiCell`, בוחרים `mode` לפי מה שיש בשורה, ומשאירים את הפעולות והשאילתות במסך. **לא** מעבירים עמודות שהמשתמש אינו מורשה לראות: הרכיב מציג רק את מה שהועבר לו.

<a id="c-messages"></a>
### 4.22 מסך יצירת קשר – מצבי טעינה, שמירת מצב וסינון (סבב 6ב)

**א. קבצים.** [secretary-messages.ts](../src/app/pages/messages/secretary-messages/secretary-messages.ts), ‏[.html](../src/app/pages/messages/secretary-messages/secretary-messages.html), ‏[.scss](../src/app/pages/messages/secretary-messages/secretary-messages.scss). השרת: ‏`parentMessaging` ב־[parent-messaging-multitenant.ts](../functions/src/parent-messaging-multitenant.ts) — **לא שונה**.

**ב. מה הייתה הבעיה (עד סבב 6א).**
- דגל טעינה אחד (`busy`) לכל הפעולות, ורכיב טעינה אחד שהטקסט שלו נגזר מהלשונית הפעילה. לכן פתיחת הודעה הציגה "טוענים את היסטוריית השליחות…" מעל הטבלה, והטופס כולו הוסתר בכניסה עד שרשימות המדריכים והקופות נטענו.
- הלשונית "היסטוריית שליחות" הפעילה `loadHistory()`, שמאפסת את הרשימה וטוענת מחדש בכל לחיצה. גם "חזרה להיסטוריית שליחות" קראה לה — ולכן רשומות "שליחות נוספות" אבדו, והגלילה התאפסה.
- הלשוניות היו מושבתות בכל טעינה.

**ג. מצבי הטעינה היום** (כל אזור — מצב משלו: `idle` / `loading` / `ready` / `error`):

| אזור | מה נטען | איפה החיווי | טקסט |
|---|---|---|---|
| טופס הודעה חדשה | `options` — מדריכים וקופות. **הטופס לא ממתין להם** | רק בבוררים שתלויים בהם (מושבתים, עם אפשרות "טוענים מדריכים…" / "טוענים קופות…"); בכשל — הודעה מקומית + "ניסיון חוזר" | — |
| היסטוריית שליחות | `history` — עמוד ראשון, ברקע מהכניסה למסך | ‏`app-loading-panel` בלשונית ההיסטוריה בלבד | "טוענים את היסטוריית השליחות…" |
| פרטי הודעה | `detail` | ‏`app-loading-panel` **במקום** הרשימה והסינון; "חזרה" זמינה | "טוענים את פרטי ההודעה…" |
| שליחות נוספות | עמוד הבא | על הכפתור (`btn-busy-icon`) | — |
| תצוגה מקדימה / שליחה / שליחה חוזרת | `preview` / `send` / `retryUnverified` | על הכפתור, בלי שינוי מידות; הטופס מושבת בזמן תצוגה מקדימה ושליחה | — |

**ד. מעבר לשוניות וחזרה.**
- נטען (גם ריק) → מוצג מיד, בלי בקשה. בקשה פעילה → מצטרפים אליה (`historyRequest`). נכשל → ניסיון אוטומטי אחד בכניסה ללשונית, ואז "ניסיון חוזר".
- חזרה מפרטים: הרשימה, הסינון, העמודות, הרשומות של "שליחות נוספות" ומיקום הגלילה הפנימי חוזרים כמו שהיו. בלי בקשה.
- תשובה מאוחרת: לכל פתיחת פרטים יש מונה (`detailToken`), ולכל טעינת רשימה דור (`historyGen`). תשובה של הודעה שנסגרה, של רשימה שהוחלפה, או אחרי יציאה מהמסך — נזרקת.
- **בידוד חווה / משתמש:** הרשימה שומרת את ההקשר (`uid|tenantId`) שבו נטענה; אם ההקשר השתנה — היא מתאפסת ונטענת מחדש.
- **אחרי שליחה מוצלחת:** רענון ממוקד של ההיסטוריה (והמונה) ופתיחת ההודעה שנשלחה — כמו קודם. אין כפילות: הרענון מחליף את הרשימה, ו"שליחות נוספות" מסנן מזהים שכבר קיימים.
- **אין Realtime:** השרת מחזיר נתונים רק לפי בקשה (Cloud Function callable). לא נוסף מנגנון חדש.

**ה. מה נשמר בזיכרון המסך (לא באחסון).** נושא, תוכן, התנאים והקשרים ביניהם, ערכי התנאים, תצוגה מקדימה ואישור (כל עוד לא היה שינוי), הסינון, העמודות של כל טבלה (`historyLayout`, ‏`previewLayout`, ‏`detailLayout`) ומיקום הגלילה. הכול מתאפס ביציאה מהמסך. **כל שינוי בתוכן או בתנאים מבטל את התצוגה המקדימה ואת האישור** (`invalidate`), ותשובת תצוגה מקדימה שהגיעה אחרי שינוי נזרקת — אי אפשר לאשר מידע מיושן.

**ו. מונה הלשונית.** ‏`ui-tab-count` המשותף: "—" כשעדיין לא ידוע (לא 0), המספר כשכל ההיסטוריה נטענה, ו־"25+" כשיש עמודים שלא נטענו (לקוראי מסך: "יותר מ־25 הודעות"). לא תלוי בסינון.

**ז. סינון ההיסטוריה — ומגבלה.** ‏`app-filter-panel variant="compact"`: חיפוש (נושא או שולח/ת; חלקי, בלי תלות באותיות, רווחים מנורמלים), מתאריך, עד תאריך (כולל יום הסיום כולו, לפי שעון הדפדפן — אותו שעון שבו מוצג "מועד שליחה"), ניקוי. טווח הפוך → הודעה ו־0 תוצאות.
- **הסינון חל על ההודעות שנטענו.** השרת (`history`) מחזיר עמודים של 25 בלי חיפוש, בלי סינון תאריכים ובלי ספירה כוללת, והוא לא שונה בסבב 6ב.
- כשהתוצאה לא בהכרח שלמה: הערה מפורשת ("הסינון חל על N ההודעות שנטענו…"), המצב הריק אומר "לא נמצאו התאמות בהודעות שנטענו", והכפתור נקרא "טעינת הודעות ישנות יותר". הסינון נשמר בזמן הטעינה.
- התוצאה שלמה כשאין עוד עמודים, או כש"מתאריך" מוקדם מההודעה הישנה שנטענה (הרשימה ממוינת מהחדשה לישנה).
- **פתרון מלא (דורש אישור):** להוסיף ל־`history` פרמטרים `search` / `from` / `to` (סינון תאריכים ב־Firestore על `createdAt`; חיפוש טקסט — שדה מנורמל נוסף או סריקה מוגבלת בשרת), ו־`count()` aggregate לספירה כוללת.

**ח. תנאי הנמענים.** כותרת "נמענים" עם אייקון, "הוספת תנאי" (`btn-add` + `add`, מסבב 6ג; עד אז `btn-secondary`) בצד השמאלי של שורת הכותרת. כל תנאי — שורת grid עם עמודות קבועות: חיבור (וגם / או) | סוג תנאי | ערכים | הסרה (`btn-icon btn-sm`, ‏`uiTip="הסרת תנאי"`). בשורה הראשונה תא החיבור ריק ושומר על היישור. "או" פותח קבוצה: קו מפריד מקווקו עדין מעל השורה — בלי מסגרת לכל תנאי. ההסבר הלוגי נשאר מתחת. חישוב הנמענים ומשמעות התנאים לא שונו.

**ט. עורך ההודעה.** מעטפת אחת (`.msg-editor`, ‏`%input`) סביב ה־`textarea` וסרגל עיצוב בתחתית, עם קו מפריד ומיקוד משותף (`:focus-within`). הכפתור B (‏`btn-icon btn-sm`, ‏`uiTip="הדגשת טקסט"`) בסרגל — הוסר מהמקום הישן בין הנושא להודעה. ההדגשה עדיין `**טקסט**` (אותו פורמט, אותה שליחה); `mousedown.preventDefault` שומר על הבחירה, והפוקוס והבחירה חוזרים לשדה.

**י. תוכן הודעה שנשלחה.** ‏`div.msg-readonly` לקריאה בלבד (לא שדה מושבת): אינטרפולציה רגילה של Angular (בלי `innerHTML`), ‏`**…**` → `strong`, ‏`white-space: pre-wrap`, ‏`unicode-bidi: plaintext` (כיוון לפי כל שורה), גלילה פנימית רק מעל 22rem, אפשר לסמן ולהעתיק.

**יא. "כניסה ממסך ילדים בחווה עם נמענים שנבחרו מראש".** לא קיים: "הודעה להורים" במסך הילדים פותח Gmail עם כתובות ההורים, ומסך יצירת קשר לא קורא פרמטרים מהכתובת. לא נוסף מסלול כזה (שינוי התנהגות).

**יב. סדר האזורים בהודעה חדשה (סבב 6ג).** מלמעלה למטה: (1) "נמענים" + "הוספת תנאי"; (2) התנאים והחיבורים; (3) "תצוגה מקדימה של נמענים" (ראשי, חיווי טעינה על הכפתור); (4) טבלת הנמענים — ניתנת לכיווץ, נפתחת תמיד בתוצאה חדשה; (5) נושא; (6) תוכן וסרגל ההדגשה; (7) אישור ושליחה. המטרה: לבדוק את הנמענים ליד התנאים, בלי לגלול לתחתית ובחזרה.
- **התלות בנושא ובתוכן (נבדקה בקוד הלקוח והשרת):** הפעולה `preview` בשרת דורשת נושא ותוכן (`requiredText`), שומרת אותם יחד עם רשימת הנמענים במסמך תצוגה מקדימה (תוקף 30 דקות), ו־`send` שולח **את מה שנשמר** לפי `previewId` בלבד. לכן אי אפשר להציג נמענים לפני כתיבת נושא ותוכן בלי שינוי שרת, וכל שינוי בנושא / בתוכן / בתנאים חייב לבטל את התצוגה והאישור (אחרת יישלח תוכן ישן). **לא שונה** — לא נשלח תוכן דמה ולא הועבר ניהול הנמענים ללקוח.
- **החיווי:** כשהכפתור מושבת, ליד הכפתור (ומקושר אליו ב־`aria-describedby`) מוסבר מה חסר: "כדי להציג את הנמענים יש להשלים: …" (תאריך ומדריכים בתנאי שיעור, קופה בתנאי הפניה, נושא, תוכן), ואם חסרים נושא / תוכן — גם למה ("התצוגה המקדימה נשמרת יחד עם הנושא והתוכן שיישלחו"). מתחת לטבלה: "שינוי בתנאים, בנושא או בתוכן מבטל את התצוגה המקדימה ואת האישור".
- **פתרון מומלץ להמשך (דורש שינוי ב־Functions ואישור):** לפצל לשתי פעולות — ‏`recipients` (רק חישוב ותצוגת נמענים לפי התנאים, בלי שמירה) ו־`preview` כפי שהיא, שתיקרא אוטומטית בלחיצה על "שליחה" (או בשלב האישור) עם הנושא והתוכן העדכניים, ותשווה את רשימת הנמענים לזו שהוצגה. כך אפשר לבדוק נמענים לפני כתיבת ההודעה, והשליחה עדיין מבוססת על תצוגה תקפה ועדכנית.
- **אישור ושליחה:** ‏`.msg-send` — יחידה אחת בתחתית הטופס (רקע עדין, מסגרת, פינות): תיבת האישור מימין וכפתור השליחה (ראשי) משמאל; עד 600px — האישור מעל הכפתור, והכפתור יכול להישבר לשתי שורות. כל תנאי השליחה לא השתנו (תצוגה עם נמענים, אישור, `submitted`, ‏`sending`).
- **ריווח:** מקור הרווח הריק בתחתית — ‏`margin-bottom` של ה־`fieldset` האחרון (20px) מעל הריווח הפנימי של המעטפת (16px) = 36px, ובנוסף `min-height: 20rem` על `.mail-main`. היום: ‏`.compose` היא עמודת flex עם `gap` אחד (`--space-5`), בלי margins, ו־`min-height` הוסר. בתחתית נשאר רק הריווח של המעטפת (16px). בלי תצוגה מקדימה לא נשמר לה מקום; מכווצת — רק שורת הכותרת.
- **היסטוריית שליחות:** ‏`app-tabs-frame [fill]` ([4.3](#c-tabs)) — המעטפת יציבה בסינון, בתוצאה ריקה ובטעינת פרטי הודעה; רכיב הטעינה ממורכז; אחרי הטעינה המעטפת מתאימה את עצמה לתוכן. הסינון Compact לא השתנה.

<a id="c-inline-form"></a>
### 4.23 טופס הוספה / עריכה פנימי – `app-inline-form` (סבב 6ג)

**א. מטרה.** טופס לפעולה פשוטה שלא מצדיקה מסך פרטים, חלון קופץ או מגירה. נפתח בתוך אזור התוכן — מתחת לכותרת המסך ומעל הרשימה — והרשימה נשארת גלויה מתחתיו, באותו אזור גלילה. פיילוט: מגרשים בחווה. מיועד בהמשך גם למחליפים חיצוניים (לא הוטמע שם בסבב 6ג).

**ב. קבצים.** [inline-form.component.ts](../src/app/shared/components/inline-form/inline-form.component.ts), ‏[_inline-form.scss](../src/styles/components/_inline-form.scss) (נטען ב־`main.scss`).

**ג. חלוקת אחריות.**

| הרכיב | המסך |
|---|---|
| מעטפת (רקע עדין מערכת החווה, מסגרת `--color-border`, ‏`--radius-lg`, ריווח), כותרת, כפתור סגירה × (‏`btn-icon`, ‏`aria-label`, ‏`uiTip`), הודעת שגיאה (`role="alert"`), שורת פעולות, מסך צר, `aria-busy`, פוקוס | השדות, הנתונים, האימות, השמירה, הביטול, ההרשאות. הכפתורים — מחלקות משותפות |

**ד. שימוש.**

```html
<app-inline-form *ngIf="editing" [title]="editing.id ? 'עריכת מגרש' : 'מגרש חדש'" [error]="error" [busy]="saving"
                 (closed)="cancelEdit()" (submitted)="saveArena()">
  <div class="ui-form-row">
    <label class="ui-form-field">
      <span class="ui-form-label">שם המגרש<span class="ui-form-required" aria-hidden="true">*</span></span>
      <input class="ui-form-control" type="text" required aria-required="true" [(ngModel)]="editing.name">
    </label>
    <label class="ui-form-field ui-form-field--narrow">…מספר…</label>
    <label class="ui-form-field ui-form-field--wide"><span class="ui-form-label">הערות</span>
      <textarea class="ui-form-control" rows="1" [(ngModel)]="editing.notes"></textarea></label>
  </div>
  <div formMeta>…סטטוס (app-segmented size="sm")…</div>
  <ng-container formActions>
    <button type="button" class="btn-cancel" [disabled]="saving" (click)="cancelEdit()">ביטול</button>
    <button type="submit" class="btn-primary" [disabled]="!canSave">שמירה</button>
  </ng-container>
</app-inline-form>
```

**ה. מבנה ושדות.**
- שורת שדות `.ui-form-row` — ‏flex-wrap: שלוש עמודות במסך רחב, ושבירה טבעית לשתיים ולאחת. ‏`.ui-form-field` (‏`flex: 1 1 14rem`), ‏`--narrow` (מספר קצר, ‏10rem), ‏`--wide` (הערות, ‏`flex: 2 1 18rem`).
- ‏`.ui-form-control` — אותו מראה כמו שאר השדות (`%input` + `input-layout`). ‏`textarea` מתחיל בגובה שורה אחת (כמו השדות שלידו) וגדל עם התוכן (`field-sizing: content`, עד 12rem); שורות מרובות נשמרות.
- **שורת הפעולות:** מימין `[formMeta]` (סטטוס / מידע, צמוד לתווית שלו), משמאל `[formActions]` (ביטול, שמירה). במסך צר — זה מעל זה.
- **המעטפת היא `<form>`:** ‏Enter בשדה טקסט שולח (`submitted`) — רק כשכפתור ה־`submit` פעיל (כלל HTML: כפתור ברירת מחדל מושבת חוסם שליחה מרומזת).
- **פוקוס:** ‏`focus()` מעביר לשדה הראשון ומביא את הטופס לתצוגה (`scrollIntoView({block: 'nearest'})`, בלי אנימציה ב־reduced motion). את החזרת הפוקוס בסגירה עושה המסך (במגרשים: לכפתור שפתח את הטופס).

**ו. כללי disabled בטפסים (מחייב).**
- כפתור השמירה `disabled` **אמיתי** (לא רק מראה) כל עוד אי אפשר לשמור: שדה חובה ריק / רווחים בלבד, אימות קיים נכשל, שמירה בתהליך, מגבלה עסקית קיימת. המראה — ממצב disabled המשותף.
- הבדיקה נשארת גם בפונקציית השמירה (Enter, לחיצה כפולה מהירה). שמירה בתהליך (`saving`) חוסמת שמירה כפולה; ביטול וסגירה מושבתים בזמן השמירה.
- כשהכפתור מושבת — נימוק נגיש (`aria-describedby`).
- לא ממציאים כללי אימות חדשים, ולא דורשים "שינוי בטופס" אם זה לא היה קיים.
- כישלון שמירה: הטופס נשאר פתוח, הערכים נשמרים, הודעת השגיאה מוצגת בטופס, אפשר לנסות שוב, והרשומה הנערכת נשארת מסומנת.

<a id="c-item-card"></a>
### 4.24 כרטיס פריט ברשימה – `.ui-item-card` (סבב 6ג)

**א. מטרה.** כרטיס של רשומה ברשימת כרטיסים, שעורכים מכפתור בתוכו. פיילוט: מגרשים בחווה. מוגדר ב־[_surfaces.scss](../src/styles/components/_surfaces.scss).

| מצב | מראה |
|---|---|
| רגיל | ‏`%card`: רקע `--color-surface`, מסגרת `--color-border`, ‏`--radius-lg`, ‏`--shadow-sm` |
| ריחוף / `:focus-within` | התרוממות 2px, מסגרת `--color-border-strong`, צל `--shadow-md`, מעבר `--transition-fast`. **הרקע לא משתנה**, הגודל לא משתנה, ואין `cursor: pointer` (הכרטיס לא לחיץ כולו) |
| `.is-current` — בעריכה | מסגרת `--color-primary` + צל פנימי 1px (המסגרת נשארת 1px — הגודל לא משתנה), רקע עדין מאוד (`--color-surface-alt` 60% על `--color-surface`). חזק יותר מריחוף |
| ריחוף על `.is-current` | ההדגשה נשארת; רק ההתרוממות מתווספת |
| reduced motion | בלי התרוממות |

**ב. סימון הרשומה שבעריכה (מחייב).**
- לפי **המזהה האמיתי** של הרשומה הנערכת, ממצב העריכה הקיים במסך (במגרשים: `editing.id === arena.id`) — לא לפי מיקום ולא לפי שם, ובלי מקור מידע נוסף. לכן תמיד יש לכל היותר כרטיס אחד מסומן, ובהוספה אין כרטיס מסומן.
- ‏`aria-current="true"` על הכרטיס; כפתור העריכה בכרטיס מציג "בעריכה" עם `aria-pressed="true"`. לחיצה נוספת עליו מחזירה את הפוקוס לטופס ולא מאפסת את מה שהוקלד.
- הסימון נשאר כשהעכבר עוזב, בזמן הקלדה, בזמן שמירה ובכישלון שמירה; עובר לכרטיס אחר במעבר לעריכה אחרת; מוסר בביטול, בסגירה ובשמירה מוצלחת.

**ג. מגרשים בחווה — מבנה הכרטיס.** שם (מימין למעלה) → מתחתיו תגית סטטוס (`chip-success` / ‏`chip-neutral`) ותגית קיבולת (`chip-brand`) זו לצד זו → כפתורי עריכה (`btn-secondary`) ומחיקה (`btn-delete`) משמאל → קו מפריד `--color-divider` → הערות בתחתית. רשת `repeat(auto-fill, minmax(min(100%, 22rem), 1fr))` — רוחב שמשאיר מקום לשם ולשתי התגיות ליד הכפתורים (שתי עמודות ב־1366, ארבע ב־1920, אחת במובייל). עד 480px הכפתורים יורדים מתחת לשם.
- **רוחב התגיות (מקור הבעיה שתוקנה):** התגיות היו בתוך עמודת flex (`flex-direction: column`) עם `align-items: stretch` ברירת מחדל — ולכן נמתחו לרוחב שם המגרש, ורוחבן היה שונה בין כרטיסים. היום הן ברוחב התוכן, עם ספרות ברוחב קבוע (`tabular-nums`) ורוחב מינימלי לכל סוג (סטטוס 4.5em, קיבולת 7em): "עד 2 רוכבים" ו"עד 5 רוכבים" באותו רוחב; תוכן ארוך יותר מרחיב את התגית. זו התאמה למגרשים בלבד — לא רוחב אחיד לכל התגיות במערכת.

---

<a id="ch5"></a>
## 5. דרישות העיצוב המחייבות במערכת

**מקרא סטטוס:**
- ✅ **מיושם בכל המסכים הרלוונטיים**, נכון ל־`dde8369`.
- ⚠️ **קיימים חריגים** (מפורטים בטבלה).

**אכיפה:** אין כלי אוטומטי (lint) שאוכף את הדרישות. האכיפה נעשית רק דרך הרכיבים והמחלקות המשותפים, ובבדיקה ידנית.

| # | דרישה | איך היא נאכפת בקוד היום | סטטוס |
|---|---|---|---|
| 5.1 | **מעטפת וריווח.** כל מסך במרחק זהה ל"ילדים בחווה" מלמעלה, מימין ומשמאל, וברוחב זהה. אין ריווח חיצוני מקומי | ‏`_page-shell.scss` + `.content-area` + `scrollbar-gutter: stable`. בסבב 4 נמדד ב־46 מסכים, בארבעה גדלי מסך ובתפריט פתוח ומכווץ, **עם פסי גלילה אמיתיים**, לאורך כל הטעינה (לפני, במהלך ואחרי, רענון ומעבר לשונית). סטייה של 0px | ✅ (מסכים ציבוריים ו־`/admin/*` מחוץ ל־layout, ולכן הדרישה לא חלה עליהם) |
| 5.2 | **מבנה כותרת.** ‏`app-page-header` עם אייקון, כותרת ומשפט הסבר. כפתורים ב־`headerActions`, והכפתור הראשי אחרון. מרווח של 16px עד התוכן. האייקון והכותרות צמודים לראש הכותרת | הרכיב + `_page-header.scss` | ✅ בכל המסכים שבתוך ה־layout |
| 5.2א | **יציבות בזמן טעינה.** המעטפת והכותרת לא זזות בין הרגע הראשון לסיום הטעינה, אחרי רענון או במעבר בין לשוניות. התוכן שמתחת מתחלף במקום רכיב הטעינה | ‏`scrollbar-gutter: stable`, ‏`align-self: flex-start` לאייקון ולכותרות, רוחב קבוע ל־`.ui-icon`. נמדד עם `requestAnimationFrame` ו־`PerformanceObserver` (סבב 4) | ✅ |
| 5.3 | **אייקון מהתפריט.** האייקון בכותרת זהה לאייקון של המסך בתפריט הצד | השוואה ידנית מול `slider.scss` (נבדק לצורך המסמך: 42 מתוך 42 מסכים מנותבים תואמים) | ✅ |
| 5.4 | **כפתורים ראשיים ומשניים.** ראשי: `btn-primary` / `btn-add`. משני: `btn-secondary`. רק `var(--color-…)` | ‏`_buttons.scss` + mixins | ⚠️ עדיין יש מסכים עם מחלקות כפתור מקומיות (`.primary`, ‏`.secondary`, ‏`.link`, ‏`.flat`) שיורשות מ־placeholders או מעוצבות מקומית |
| 5.5 | **צבעי כפתורים.** ראשי `--color-primary`, ‏hover ‏`--color-primary-hover`. משני: לבן, מסגרת `--color-border-strong`, ‏hover ‏`--color-hover` | ‏mixins‏ `btn-primary` ו־`btn-secondary` | ✅ |
| 5.6 | **כפתור הוספה.** ‏`btn-add`, תמיד עם אייקון, צורת כותרת (37px, רדיוס 10px), בכותרת המסך | ‏`%btn-add` = `%btn-primary` + `btn-header-shape` | ✅ (31 קבצים) |
| 5.7 | **מבנה כרטיסיית מידע.** אייקון, כיתוב ומספר. הכיתוב בצבע `--color-text` ובגודל 14px **בכל המסכים** | ‏`.ui-stat-card` + ספציפיות מוגברת | ✅ (תוקן בתביעות ובחיובים בסבב 3) |
| 5.8 | **כרטיסיות לחיצות ושאינן לחיצות.** לחיצה = `button`, עם סמן יד ומצב נבחר. תצוגה = `div`, בלי מצב נבחר. הריחוף משותף לשתיהן | ‏`button.ui-stat-card` / `a.ui-stat-card` / `.clickable` | ✅ |
| 5.9 | **בחירה וריחוף.** נבחר: רקע `--color-neutral-100` ומסגרת `--color-success-400`. ריחוף: הרמה ב־2px. **רק האייקון** מקבל גוון לפי סטטוס | mixins‏ `stat-card-hover` / `stat-card-active`, ‏`tone-*` | ✅ |
| 5.10 | **שורה אחת.** כל הכרטיסיות בשורה אחת במחשב (מעל 1000px) | ‏`.ui-stat-grid { grid-auto-flow: column }` | ✅ (תוויות ארוכות יכולות להישבר לשתי שורות **בתוך** כרטיס, כמו בתביעות ובהצעות) |
| 5.11 | **מבנה לשוניות.** ‏`app-tabs-frame`: מסגרת אחת לפס ולתוכן, והלשונית הפעילה מחוברת לתוכן | הרכיב + `_surfaces.scss` | ⚠️ חמישה מקומות משתמשים בכוונה בפס עצמאי (`nav.ui-tabs`), ראו [4.4](#c-tabs-dialog) |
| 5.12 | **פעולות של לשוניות.** כפתורים שקשורים ללשוניות יושבים ב־`tabsActions`, ומשפט הסבר ב־`tabsHint`, בתוך המסגרת | slots ברכיב | ✅ במסכים שמשתמשים במסגרת |
| 5.13 | **מבנה תיבת סינון.** ‏`app-filter-panel` בלבד. שדות בתוך `label.ui-filter-field` | הרכיב + `_search-filter.scss` | ✅ (20 שימושים). ⚠️ "סינון מתקדם" בילדים פותח חלונית צפה ולא מרחיב את התיבה, וזה חריג מכוון שנשמר |
| 5.14 | **פריסת שדות.** שורה אחת במחשב בלי גלילה אופקית. שדה חיפוש `--wide`. השדות והכפתורים בגובה `--filter-control-h` (40px, סבב 6א) | ‏`filter-grid` + מחלקות רוחב | ✅ |
| 5.15 | **ניקוי סינון.** אייקון בלבד (40×40, עם מסגרת עדינה), ‏Tooltip **מעל** הכפתור ו־`aria-label` "ניקוי סינון". רק בתוך התיבה | התבנית של `app-filter-panel` (`uiTip`, סבב 5) | ✅ |
| 5.15א | **סינון נוסף.** הכפתור מציג "סינון נוסף" כשהשדות סגורים ו"הסתר סינון" כשהם פתוחים. ‏`aria-expanded` תואם, הרוחב קבוע והערכים נשמרים | ‏`[moreToggle]` ב־`app-filter-panel` (ניהול חיובים, טיפול בתביעות) | ✅ |
| 5.16 | **מספר התוצאות.** מוצג רק כשהמשתמש הפעיל סינון. סינון ברירת מחדל לא נספר | ‏`[active]` + `countText` | ✅ |
| 5.17 | **רכיב טעינה.** ‏`app-loading-panel` בלבד. מוצג מתחת לתיבת הסינון ובמקום הטבלה. אחרי הטעינה מוצגת טבלה עם כותרות והודעת "אין נתונים" | הרכיב + סדר ב־HTML | ⚠️ בתצוגות שבוע וחודש של לוח מדריך יחיד (לא מבט צוות) אין רכיב טעינה. הלוח רק מקבל `inert` בזמן הטעינה, וזה מצב שהיה קיים לפני הענף |
| 5.18 | **כפתור חזרה.** ‏`.ui-back-link` עם `arrow_forward` | ‏`_buttons.scss` | ⚠️ ארבעה כפתורי חזרה עדיין לא הוסבו, ראו [פרק 9](#ch9) |
| 5.19 | **מסכים קטנים.** בלי גלילה אופקית ב־390px. כותרת, סינון וכרטיסיות מתאימים את עצמם | בלוקי `@media` ברכיבים המשותפים | ✅ (נמדד ב־43 מסכים ב־390px. בלוח של ההורה תוקנה גלילה של 4px שנגרמה משם ילד ארוך) |
| 5.20 | **RTL.** ‏`dir="rtl"` ברכיבים, תכונות לוגיות וחץ `arrow_forward` לחזרה | תבניות הרכיבים | ✅ |
| 5.21 | **נגישות.** ‏`aria-label` לכפתורי אייקון, ‏`aria-pressed` / `aria-current` ללשוניות ולכרטיסיות מסנן, ‏`role="status"` לטעינה ולמספר התוצאות, ‏`focus-visible` לכל רכיב לחיץ, ו־`prefers-reduced-motion` | mixins‏ `focus-ring`, תבניות הרכיבים | ⚠️ תלוי בכל מסך. לא בוצעה בדיקת נגישות מלאה לכל המערכת |
| 5.23 | **צבעי ערכת החווה בכל רכיב חדש או מעודכן (סבב 6א, מחייב).** אסור HEX / RGB / HSL או שם צבע קשיח. כל מצב (רגיל, ריחוף, פוקוס, נבחר, מושבת, שגיאה) מגיע מטוקני החווה: `--color-primary-50…900` והטוקנים הסמנטיים (`--color-border`, ‏`--color-hover`, ‏`--color-success-*`, ‏`--color-warning-*`, ‏`--color-danger-*`, ‏`--color-neutral-*`). טוקן חסר נגזר **בתשתית המשותפת** (`_design.scss` / `_colors.scss`, למשל `--filter-bg` מ־`color-mix` של `--color-primary-50`), לא במסך, ולא נוצר מנגנון ערכות מקביל. מילות צבע בהנחיות עיצוב ("ירוק", "זית") מתארות **תפקיד** בערכה ולא ערך קבוע | בדיקת ערכה חלופית בסביבה המבודדת: הזרקת `--color-primary-*` אחרים לדף הבדיקה (לא לקבצי החווה) ובדיקה שכל הצבעים של הרכיבים החדשים משתנים (סבב 6א: 15 מאפיינים — מסגרת וגב הסינון, ניקוי, שמירה, "סינון מתקדם", מספר התוצאות, תגית, מדיניות פרטיות, התנתק, כפתור הנגישות, כפתורי הכותרת, כותרת הטבלה, מסגרת הטבלה, העין, הגדרת העמודות — כולם השתנו) + סריקת ה־diff לצבעים קשיחים | ✅ ברכיבים של סבבים 5 ו־6א |
| 5.24 | **גלילה אחת למסך.** אין גלילה חיצונית לדפדפן במעטפת המחוברת; הגלילה ב־`.content-area` בלבד | ‏`overflow: clip` ל־`.main-content`, בלי `footer` מחוץ ל־`.body-layout`. ראו [2.1](#ch2) | ✅ (נמדד ב־20 מסכים) |
| 5.26 | **גובה כפתור פעולה אחד (סבב 6ב).** כל כפתורי הפעולה הסטנדרטיים (ראשי, משני, ביטול, שמירה, הוספה, עריכה, רענון, חזרה, Material, חלונות) בגובה "הוספת ילד/ה" — 37px. רוחב לפי התוכן | ‏`--btn-height` ב־`btn-layout`, ‏`btn-header-shape`, ‏`.ui-back-link`, ‏`_material.scss`, ‏`app-confirm-dialog`. ראו [4.12](#c-buttons) | ⚠️ חריגים מקומיים מחוץ לתחום ([8](#ch8)) |
| 5.27 | **מצב טעינה לכל אזור (סבב 6ב).** חיווי טעינה מופיע רק באזור שהנתונים שלו נטענים, ועם טקסט שמתאר אותם. פעולה על כפתור — חיווי על הכפתור. אין דגל `busy` אחד שמסתיר אזור לא קשור | ‏`app-loading-panel` לאזור, ‏`btn-busy-icon` + `is-busy` לכפתור. דוגמה: [4.22](#c-messages) | ✅ ביצירת קשר |
| 5.28 | **מעבר לשונית לא טוען מחדש (סבב 6ב).** נתונים שנטענו (גם ריקים) מוצגים מיד; בקשה פעילה משותפת; רענון רק כשהנתונים השתנו, לבקשה מפורשת או כשהחווה / המשתמש התחלפו. טיוטות, סינון, עמודות וגלילה נשמרים בזיכרון המסך בלבד | המסך (signals). דוגמה: [4.22](#c-messages) | ✅ ביצירת קשר |
| 5.25 | **סינון אחיד בשתי גרסאות.** ראשי למסך ראשי, פנימי (`compact`) בתוך כרטיס / חלון / לשונית פנימית. שדות וכפתורים 40px, תגיות + מספר בשורה אחת | ‏`app-filter-panel` + טוקני `--filter-*`. ראו [4.5](#c-filter) | ✅ (חריגים: [4.5](#c-filter), "סינונים מקומיים שנשארו") |
| 5.22 | **אין צבעים קשיחים.** רק `var(--color-…)`. אין שמות חוות בקוד | הערה מחייבת ב־`_colors.scss` | ⚠️ ב־SCSS של הרכיבים: ערך אחד בלבד, בתוך הערה. ב־TS וב־HTML יש צבעי ברירת מחדל לנתונים (צבע מדריך `#4dabf7` וצבעי אירועים בלוח), ראו [פרק 12](#ch12) |

---

<a id="ch6"></a>
## 6. מילון צבעים, גדלים ומשתני עיצוב

**איפה מוגדר כל משתנה:**
- כל משתני הצבע: ב־[_colors.scss](../src/styles/tokens/_colors.scss).
- כל השאר: ב־[_design.scss](../src/styles/tokens/_design.scss), אלא אם צוין אחרת.
- הערכים הם של פלטת ברירת המחדל. חווה יכולה לדרוס אותם בקובץ משלה.

### 6.1 צבעים: תפקידים סמנטיים (בהם משתמשים ברכיבים)

| משתנה | ערך נוכחי | משמעות | משתמשים עיקריים |
|---|---|---|---|
| `--color-primary` | `--color-primary-600` (`#748c40`) | צבע פעולה ראשי | ‏`btn-primary`, ‏`btn-add`, ‏focus, ‏Material |
| `--color-primary-hover` | `--color-primary-700` (`#5d7234`) | ריחוף על כפתור ראשי | ‏`btn-primary` |
| `--color-primary-active` | `--color-primary-800` (`#4a562d`) | לחיצה | ‏`btn-primary:active` |
| `--color-on-primary` | `#ffffff` | טקסט על רקע ראשי | ‏`btn-primary` |
| `--color-text` | `--color-primary-900` (`#2f3a28`) | טקסט רגיל וכותרות | ‏`body`, כותרת מסך, כרטיסיות |
| `--color-text-strong` | `--color-neutral-900` | טקסט מודגש | טבלאות |
| `--color-text-muted` | `--color-neutral-600` (`#6e7462`) | טקסט משני | משפט הסבר בכותרת, לשונית לא פעילה |
| `--color-text-subtle` | `--color-neutral-500` | placeholder | שדות |
| `--color-link` | `--color-primary-700` | קישור | ‏`btn-link` |
| `--color-border` | `--color-primary-300` (`#cfd7b9`) | מסגרת רגילה | כרטיסים, שדות, לשוניות, סינון |
| `--color-border-strong` | `--color-primary-400` (`#a9b582`) | מסגרת מודגשת וריחוף | כפתור משני, ריחוף על שדה |
| `--color-divider` | `--color-primary-200` | קו מפריד | טבלאות |
| `--color-bg` | `--color-secondary-50` (`#fffdf7`) | רקע העמוד | ‏`body` |
| `--color-surface` | `#ffffff` | רקע כרטיס או משטח | כרטיסים, לשונית פעילה, שדות |
| `--color-surface-alt` | `--color-primary-50` | משטח חלופי | כותרות טבלה, תגיות |
| `--color-surface-muted` | `--color-neutral-100` (`#f4f4ef`) | משטח מושתק | פס הלשוניות |
| `--color-hover` | `--color-primary-50` (`#f3f6e9`) | ריחוף כללי | כפתור משני, שורות טבלה, אפשרויות |
| `--color-selected` | `--color-primary-100` (`#e8efd8`) | פריט נבחר | ‏`option:checked`, ‏`mat-option` |
| `--color-focus-ring` | `--color-primary-400` | צבע טבעת הפוקוס | ‏`--shadow-focus` |
| `--color-disabled-bg` / `--color-disabled-text` | ‏`neutral-100` / `neutral-400` | מושבת | שדות |
| `--color-success` / `-soft` | ‏`success-600` / `success-50` | הצלחה | הודעות, תגיות |
| `--color-warning` / `-soft` | ‏`warning-600` / `warning-50` | אזהרה | – |
| `--color-danger` / `-hover` / `-soft` | ‏`danger-600` / `danger-700` / `danger-50` | שגיאה ומחיקה | ‏`btn-danger`, ‏`btn-delete`, ‏`count-badge` |
| `--color-info` / `-soft` | ‏`info-600` / `info-50` | מידע | – |
| `--color-shadow` / `--color-overlay` | `#000000` | בסיס לצללים ולשכבות כיסוי | ‏`--shadow-*` |
| `--color-bg-gradient-start` / `-end` | ‏`secondary-50` / `secondary-100` | גרדיאנט Header ותפריט | layout |

**סולמות הבסיס** (`50…900`):
- ‏`primary`: ירוק זית.
- ‏`secondary`: שמנת וזהב.
- ‏`accent`: טרקוטה.
- ‏`neutral`: אפור חם.
- ‏`success`, ‏`warning`, ‏`danger`, ‏`info` ו־`violet`.

הערכים המלאים נמצאים ב־`_colors.scss`. חווה דורסת בדרך כלל רק את הסולמות האלה.

### 6.2 צבעים לפי רכיב

| רכיב | מצב | צבע | הגדרה (קובץ / סלקטור) |
|---|---|---|---|
| כפתור ראשי | רגיל / ריחוף / לחיצה | ‏`--color-primary` / `--color-primary-hover` / `--color-primary-active` | ‏`@mixin btn-primary` |
| כפתור משני | רגיל | רקע `--color-surface`, טקסט `--color-primary-700`, מסגרת `--color-border-strong` | ‏`@mixin btn-secondary` |
| כפתור משני | ריחוף | רקע `--color-hover`, טקסט `--color-primary-800`, מסגרת `--color-primary` | שם |
| כפתור מחיקה | רגיל / ריחוף | טקסט `--color-danger`, מסגרת `--color-danger-200` / רקע `--color-danger-soft` | ‏`@mixin btn-delete` |
| כפתור חזרה | רגיל / ריחוף | טקסט `--color-primary-600` / רקע `--color-primary-100` | ‏`.ui-back-link` |
| כותרת מסך | כותרת / משנה | ‏`--color-text` / `--color-text-muted` | ‏`_page-header.scss` |
| אייקון כותרת | – | רקע `--color-primary-100`, אייקון `--color-primary-600` | ‏`.ui-page-head__symbol` |
| לשונית | לא פעילה / ריחוף / פעילה | ‏`--color-text-muted` / רקע `color-mix(surface 60%)` + `--color-text` / רקע `--color-surface` + טקסט `--color-primary-700` + מסגרת `--color-border` | ‏`@mixin tab-skin` |
| פס לשוניות | – | רקע `--color-surface-muted` | ‏`.ui-tabs-bar` |
| מונה לשונית | רגיל / בלשונית פעילה | רקע `--color-primary-100` / `--color-primary`, טקסט לבן | ‏`@mixin tab-count-skin`, ‏`tab-skin` |
| כרטיסיית מידע | רגיל / ריחוף / נבחר | רקע `--color-surface` / `--color-neutral-50` / `--color-neutral-100`, ומסגרת `--color-border` / `--color-success-400` | ‏`@mixin stat-card*` |
| אייקון כרטיסייה | ברירת מחדל | רקע `--color-primary-100`, אייקון `--color-primary-600` | ‏`@mixin stat-icon` |
| אייקון כרטיסייה | ‏`tone-info` / `warning` / `danger` / `violet` / `neutral` | ‏`info-700` על `info-50` / ‏`warning-700` על `secondary-200` / ‏`danger-700` על `danger-50` / ‏`violet-600` על `violet-100` / ‏`neutral-700` על `neutral-100` | ‏`_surfaces.scss` |
| תיבת סינון | רקע / מסגרת | ‏`--color-neutral-100` / `--color-border` | ‏`@mixin filter-panel` |
| שורת התוצאות | – | ‏`--color-primary-700` | ‏`.ui-filter-count` |
| שדה (`input-skin`) | ריחוף / פוקוס | מסגרת `--color-border-strong` / `--color-primary` + `--shadow-focus` | ‏`@mixin input-skin` |
| רכיב טעינה | – | מסגרת `--color-primary-300`, רקע `--color-primary-50`, פס `--color-primary-200` / `-500` | ‏`loading-panel.component.scss` |
| Tooltip (כל המערכת) | – | רקע `--color-primary-900`, טקסט `--color-secondary-50`, רדיוס `--radius-xs` | ‏`--mat-tooltip-*` ב־`_material.scss`, ‏`.mat-mdc-tooltip` ב־`_overlays.scss` |
| טבלה משותפת | `--table-border` / `--table-head-bg` / `--table-head-fg` / `--table-row-hover` | ‏`--color-primary-200` / `-50` / `-800` / `-50` | ‏`_design.scss` |
| תגית סטטוס | `chip-<tone>` | רקע `-50`, טקסט `-700`, מסגרת `-200` | ‏`@mixin chip-tone` |

### 6.3 טיפוגרפיה

| משתנה / הגדרה | ערך | שימוש |
|---|---|---|
| `--font-family` | `'Heebo', system-ui, …` | כל האתר (נטען ב־`index.html`) |
| `--font-size-xs` / `sm` / `md` / `base` / `lg` / `xl` / `2xl` / `3xl` | 12 / 13 / 14 / 15 / 17 / 20 / 24 / 30px | ‏`body`=‏`base`, כפתורים=‏`md`, תגיות=‏`xs` |
| `--font-weight-regular` / `medium` / `semibold` / `bold` / `black` | 400 / 500 / 600 / 700 / 800 | – |
| `--line-height-tight` / `base` | 1.25 / 1.5 | – |
| **ערך קשיח:** כותרת מסך | `23px` | ‏`.ui-page-head__title` ב־`_page-header.scss` |
| **ערך קשיח:** מספר בכרטיסייה | `23px` | ‏`@mixin stat-value` |
| **ערך קשיח:** כיתוב בכרטיסייה | `14px` | ‏`.ui-stat-card` ב־`_surfaces.scss` |
| **ערך קשיח:** כפתור חזרה | `14px` / 600 | ‏`.ui-back-link` |
| **ערך קשיח:** שדות סינון | `0.95rem`, כותרת השדה `0.92rem` | ‏`@mixin filter-field` |
| **ערך קשיח:** כיתוב טעינה | `17px` | ‏`loading-panel.component.scss` |

### 6.4 גדלים, ריווחים ורדיוסים

| משתנה / הגדרה | ערך | שימוש |
|---|---|---|
| `--space-1…10` | 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40px | ריווחים כלליים |
| `--control-height-sm` / `md` / `lg` | 32 / 38 / 46px (‏`sm` היה 30 עד סבב 5) | ‏`btn-sm`, שדה וכפתור אייקון, ‏`btn-lg` (כפתור פעולה: `--btn-height`) |
| `--btn-padding-x` / `--btn-padding-x-sm` / `--btn-gap` | 14 / 10 / 8px | ריפוד ורווח בכפתורים (סבב 5) |
| `--chip-height` / `--chip-padding-x` | 24 / 8px | תגיות (סבב 5) |
| `--table-row-h` / `--table-head-h` / `--table-cell-px` | 48 / 44 / 14px | טבלה משותפת (סבב 5) |
| `--btn-height` | 37px | גובה כפתור פעולה סטנדרטי (סבב 6ב; ‏`btn-layout`, ‏`btn-header-shape`, ‏`.ui-back-link`, ‏Material, חלון אישור) |
| **ערך קשיח:** ריפוד כפתור כותרת והוספה | ‏`padding: 6px 12px` | ‏`@mixin btn-header-shape` |
| **ערך קשיח:** שדות סינון וכפתורי הסינון | טוקן `--filter-control-h` (40px) מסבב 6א | ‏`filter-field`, ‏`filter-clear`, ‏`_search-filter.scss`, ‏`_material.scss` |
| **ערך קשיח:** שדה חיפוש עצמאי | `min-height: var(--control-height-md)` (38px) | ‏`@mixin search-box` |
| **ערך קשיח:** שדה חיפוש עצמאי גדול | `min-height: 45px`, ‏`font-weight: bold` (כמו בתוך תיבת סינון) | ‏`.ui-search[class].ui-search--lg` ב־`_search-filter.scss` |
| **ערך קשיח:** רוחב אייקון בטקסט | `width: 1em` | ‏`.ui-icon` ב־`_icons.scss` |
| `scrollbar-gutter` | `stable` | ‏`.content-area` ב־`_page-shell.scss` |
| **ערך קשיח:** לשונית | `min-height: 42px`, ‏`padding: 0 16px` | ‏`@mixin tab-layout` |
| `--icon-size-sm` / `md` / `lg` | 18 / 22 / 28px | אייקון בכפתור או בלשונית / ברירת מחדל / גדול |
| **ערך קשיח:** אייקון כותרת | 48×48 בתוך ריבוע, אייקון 26px | ‏`.ui-page-head__symbol` |
| **ערך קשיח:** אייקון כרטיסייה | `var(--stat-icon-size, 40px)`, אייקון 22px | ‏`@mixin stat-icon` |
| `--radius-xs` / `sm` / `md` / `lg` / `xl` / `pill` / `round` | 4 / 8 / 12 / 16 / 22 / 999px / 50% | ‏`sm`: שדות. ‏`md`: אייקונים ולשוניות. ‏`lg`: כרטיסים ומסגרות. ‏`xl`: תיבת סינון. ‏`pill`: כפתורים כלליים |
| `--radius-btn` / `--radius-btn-icon` / `--radius-chip` / `--radius-table` / `--radius-segmented` | 10 / 8 / 6 / 14 / 12px | כפתורים, כפתורי אייקון, תגיות, טבלה משותפת ובורר תצוגה (סבב 5). ‏`pill` נשאר רק למונים, מתגים ופס גלילה |
| **ערך קשיח:** רדיוס כפתור כותרת, הוספה וחזרה | `10px` | ‏`btn-header-shape`, ‏`.ui-back-link` |
| **ערך קשיח:** רדיוס כפתורי סינון | `11px` | ‏`filter-clear`, ‏`.ui-filter-actions > button` |
| **ערך קשיח:** רדיוס רכיב טעינה | `18px` | ‏`loading-panel.component.scss` |
| **ערך קשיח:** ריווח תיבת סינון | `18px 20px`, ‏`gap: 14px` | ‏`filter-panel`, ‏`filter-grid` |
| **ערך קשיח:** ריווח כרטיסייה | `13px 16px`, ‏`column-gap: 12px` | ‏`@mixin stat-card` |
| **ערך קשיח:** רווח בין כרטיסיות | `12px`, ומ־6 כרטיסיות `8px` | ‏`.ui-stat-grid` |
| `--tabs-body-padding` / `--tabs-body-gap` / `--tabs-body-padding-mobile` | ‏16px / 16px / 10px (ברירות מחדל ב־`var()`) | ‏`.ui-tabs-body` |
| **ערך קשיח:** מרווח כותרת–תוכן | `16px` | ‏`.ui-page-head-host` |
| `--page-shell-pad` | `clamp(10px, 1.5vw, 24px)` | ‏`_page-shell.scss` |
| **ערך קשיח:** ריווח `.content-area` | `40px 30px`, ומתחת ל־1023.98px `12px` | ‏`layout.scss` |
| `--header-h` | 80px | גובה ה־Header |
| `--width-open` / `--width-closed` / `--sidebar-wide` / `--sidebar-rail` / `--item-h` | 272 / 72 / 240 / 95 / 52px | תפריט הצד |

### 6.5 צללים, מעברים ושכבות

| משתנה | ערך | שימוש |
|---|---|---|
| `--shadow-xs` … `--shadow-xl` | ‏`color-mix` של `--color-shadow` (6%–18%) | כרטיסים ותפריטים |
| `--shadow-focus` | `0 0 0 3px` עם `--color-focus-ring` ב־45% | ‏`@mixin focus-ring` |
| **ערך קשיח:** צל כרטיסייה ומסגרת לשוניות | `0 3px 10px` עם `--color-shadow` ב־4% | ‏`stat-card`, ‏`.ui-tabs-frame` |
| `--transition-fast` / `--transition-base` | ‏`0.15s ease` / `0.2s ease` (‏`fast` היה 0.12s עד סבב 5) | כפתורים, שדות, כרטיסיות |
| `--z-dropdown` / `--z-sticky` / `--z-modal` / `--z-toast` | 1000 / 1100 / 1300 / 1400 | שכבות |
| **ערך קשיח:** ‏z-index של CDK overlay | `2147483647 !important` | ‏`_material.scss` |

### 6.6 נקודות שבירה וערכי clamp

אין משתני breakpoint. הערכים כתובים ישירות ב־`@media`:

| ערך | קבצים |
|---|---|
| `1100px` | ‏`_search-filter.scss` |
| `1023.98px` / `1024px` | ‏`layout.scss`, ‏`_page-header.scss` |
| `1000px` | ‏`_surfaces.scss` (כרטיסיות) |
| `720px` | ‏`_page-header.scss`, ‏`_search-filter.scss`, ‏`_surfaces.scss` |
| `360px` | ‏`layout.scss` |
| `clamp(10px, 1.5vw, 24px)` | ‏`--page-shell-pad`, הערך היחיד מסוג `clamp` בתשתית המשותפת |

---

<a id="ch7"></a>
## 7. מדריך לבניית מסך חדש מאפס (דוגמה: ניהול ספקים)

> **מסך הדוגמה "ניהול ספקים" אינו קיים באפליקציה.** הקוד כאן נועד להסבר בלבד.
>
> הוא בנוי רק מרכיבים ומחלקות שקיימים בפועל בפרויקט (Angular 20, ‏standalone, ‏signals). מקור הנתונים מסומן כמקום שבו מחברים את השירות האמיתי של המסך.

### 7.1 מבנה הקבצים והנתב

```
src/app/pages/secretary-suppliers/
├─ secretary-suppliers.ts
├─ secretary-suppliers.html
└─ secretary-suppliers.scss
```

ב־[app.routes.ts](../src/app/app.routes.ts), בתוך `children` של `path: 'secretary'`:

```ts
{
  path: 'suppliers',
  loadComponent: () =>
    import('./pages/secretary-suppliers/secretary-suppliers')
      .then(m => m.SecretarySuppliersComponent)
},
```

ובתפריט הצד ([slider.ts](../src/app/shared/slider/slider.ts)) מוסיפים פריט עם מפתח אייקון קיים, או מפתח חדש ש**גם** מוגדר ב־`slider.scss` (`.i-<key>::before { content: "<material-symbol>" }`). האייקון בכותרת המסך חייב להיות זהה לאייקון בתפריט.

### 7.2 ‏TypeScript

```ts
import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// רכיבים משותפים: חובה להוסיף גם ל-imports של @Component
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { TabsFrameComponent } from '../../shared/components/tabs-frame/tabs-frame.component';
import { FilterPanelComponent } from '../../shared/components/filter-panel/filter-panel.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';

type SupplierStatus = 'active' | 'inactive';
type SupplierTab = 'active' | 'inactive';

interface Supplier {
  id: string;
  name: string;
  category: string;
  phone: string;
  openOrders: number;
  status: SupplierStatus;
}

@Component({
  selector: 'app-secretary-suppliers',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, TabsFrameComponent, FilterPanelComponent, LoadingPanelComponent],
  templateUrl: './secretary-suppliers.html',
  styleUrls: ['./secretary-suppliers.scss'],
})
export class SecretarySuppliersComponent {
  // --- מצב טעינה ונתונים ---
  readonly loading = signal(true);
  readonly error = signal('');
  readonly suppliers = signal<Supplier[]>([]);

  // --- לשוניות: ברירת המחדל היא "פעילים" ---
  readonly tab = signal<SupplierTab>('active');

  // --- סינון ---
  readonly search = signal('');
  readonly category = signal('all');          // ברירת מחדל: הכול
  readonly minOrders = signal<number | null>(null);
  readonly onlyWithPhone = signal(false);
  readonly filtersExpanded = signal(false);   // "סינון נוסף"
  readonly cardFilter = signal<'all' | 'withOrders'>('all');

  // --- תצוגת פרטים ---
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(() => this.suppliers().find(s => s.id === this.selectedId()) ?? null);

  readonly categories = computed(() => [...new Set(this.suppliers().map(s => s.category))].sort());

  // כרטיסיות המידע
  readonly stats = computed(() => {
    const all = this.suppliers();
    return {
      total: all.length,
      active: all.filter(s => s.status === 'active').length,
      inactive: all.filter(s => s.status === 'inactive').length,
      withOrders: all.filter(s => s.openOrders > 0).length,
    };
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.suppliers().filter(s =>
      s.status === this.tab() &&
      (!q || s.name.toLowerCase().includes(q) || s.phone.includes(q)) &&
      (this.category() === 'all' || s.category === this.category()) &&
      (this.minOrders() === null || s.openOrders >= (this.minOrders() ?? 0)) &&
      (!this.onlyWithPhone() || !!s.phone) &&
      (this.cardFilter() === 'all' || s.openOrders > 0)
    );
  });

  /** סינון שהמשתמש הפעיל. הלשונית וערכי ברירת המחדל לא נספרים */
  get filtersActive(): boolean {
    return !!this.search().trim() || this.category() !== 'all' || this.minOrders() !== null
      || this.onlyWithPhone() || this.cardFilter() !== 'all';
  }

  /** כמה שדות של "סינון נוסף" מופעלים (לכיתוב על הכפתור) */
  readonly extraCount = computed(() => (this.minOrders() !== null ? 1 : 0) + (this.onlyWithPhone() ? 1 : 0));

  constructor() { void this.load(); }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      // כאן מחברים את מקור הנתונים האמיתי של המסך (שירות קיים בפרויקט / dbTenant())
      this.suppliers.set(await this.fetchSuppliers());
    } catch {
      this.error.set('טעינת הספקים נכשלה.');
    } finally {
      this.loading.set(false);
    }
  }

  private async fetchSuppliers(): Promise<Supplier[]> { return []; } // מקום לחיבור השירות

  clearFilters(): void {
    this.search.set('');
    this.category.set('all');
    this.minOrders.set(null);
    this.onlyWithPhone.set(false);
    this.cardFilter.set('all');
  }

  setTab(tab: SupplierTab): void { this.tab.set(tab); }
  open(id: string): void { this.selectedId.set(id); }
  backToList(): void { this.selectedId.set(null); }
  exportToExcel(): void { /* לוגיקת הייצוא של המסך */ }
  addSupplier(): void { /* פתיחת דיאלוג הוספה */ }
}
```

### 7.3 ‏HTML

```html
@if (!selectedId()) {
  <!-- 1–6. כותרת: אייקון, כותרת, משפט הסבר, ייצוא (משני) ואחריו הוספה (ראשי, אחרון) -->
  <app-page-header icon="local_shipping" title="ניהול ספקים" subtitle="פרטי הספקים, ההזמנות הפתוחות וסטטוס ההתקשרות">
    <button headerActions type="button" class="btn-secondary" (click)="exportToExcel()">
      <span class="ui-icon" aria-hidden="true">download</span>ייצוא רשימת ספקים
    </button>
    <button headerActions type="button" class="btn-add" (click)="addSupplier()">
      <span class="ui-icon" aria-hidden="true">add_business</span>הוספת ספק
    </button>
  </app-page-header>

  <!-- 7–8. ארבע כרטיסיות מידע. האחרונה משמשת לסינון -->
  <section class="ui-stat-grid" aria-label="סיכום ספקים">
    <div class="ui-stat-card">
      <span class="ui-stat-icon"><span class="ui-icon" aria-hidden="true">store</span></span>
      <span class="ui-stat-label">כל הספקים</span><strong class="ui-stat-value">{{ stats().total }}</strong>
    </div>
    <div class="ui-stat-card">
      <span class="ui-stat-icon"><span class="ui-icon" aria-hidden="true">check_circle</span></span>
      <span class="ui-stat-label">פעילים</span><strong class="ui-stat-value">{{ stats().active }}</strong>
    </div>
    <div class="ui-stat-card tone-neutral">
      <span class="ui-stat-icon"><span class="ui-icon" aria-hidden="true">pause_circle</span></span>
      <span class="ui-stat-label">לא פעילים</span><strong class="ui-stat-value">{{ stats().inactive }}</strong>
    </div>
    <button type="button" class="ui-stat-card tone-info" [attr.aria-pressed]="cardFilter() === 'withOrders'"
      (click)="cardFilter.set(cardFilter() === 'withOrders' ? 'all' : 'withOrders')">
      <span class="ui-stat-icon"><span class="ui-icon" aria-hidden="true">receipt_long</span></span>
      <span class="ui-stat-label">עם הזמנות פתוחות</span><strong class="ui-stat-value">{{ stats().withOrders }}</strong>
    </button>
  </section>

  <!-- 9. שתי לשוניות. התוכן כולו בתוך המסגרת -->
  <app-tabs-frame class="suppliers-frame" label="סטטוס ספקים">
    <button uiTab type="button" class="ui-tab" [class.active]="tab() === 'active'" [attr.aria-pressed]="tab() === 'active'"
      (click)="setTab('active')">ספקים פעילים <span class="ui-tab-count">{{ stats().active }}</span></button>
    <button uiTab type="button" class="ui-tab" [class.active]="tab() === 'inactive'" [attr.aria-pressed]="tab() === 'inactive'"
      (click)="setTab('inactive')">לא פעילים</button>
    <span tabsHint>לחצי על ספק כדי לראות את הפרטים שלו.</span>

    <!-- 10–15. תיבת סינון: חיפוש, Dropdown, ניקוי (מובנה), סינון נוסף ומספר תוצאות (מובנה) -->
    <app-filter-panel [moreToggle]="true" [expanded]="filtersExpanded()" (expandedChange)="filtersExpanded.set($event)" [moreCount]="extraCount()"
      [active]="filtersActive" [resultCount]="filtered().length" (clear)="clearFilters()">
      <label class="ui-filter-field ui-filter-field--wide">
        <span>חיפוש</span>
        <span class="ui-search">
          <span class="ui-icon" aria-hidden="true">search</span>
          <input type="search" aria-label="חיפוש ספקים" placeholder="שם ספק או טלפון"
            [ngModel]="search()" (ngModelChange)="search.set($event)" />
        </span>
      </label>
      <label class="ui-filter-field">
        <span>קטגוריה</span>
        <select aria-label="קטגוריה" [class.is-unfiltered]="category() === 'all'"
          [ngModel]="category()" (ngModelChange)="category.set($event)">
          <option value="all">כל הקטגוריות</option>
          @for (c of categories(); track c) { <option [value]="c">{{ c }}</option> }
        </select>
      </label>
      @if (filtersExpanded()) {
        <label class="ui-filter-field">
          <span>מינימום הזמנות פתוחות</span>
          <input type="number" min="0" placeholder="0" [ngModel]="minOrders()" (ngModelChange)="minOrders.set($event ?? null)" />
        </label>
        <label class="ui-filter-field ui-filter-field--check">
          <input type="checkbox" [ngModel]="onlyWithPhone()" (ngModelChange)="onlyWithPhone.set($event)" />רק עם טלפון
        </label>
      }
      <!-- 14. "סינון נוסף" / "הסתר סינון": כפתור מובנה ברכיב (moreToggle). הכיתוב נגזר מ-[expanded] -->
    </app-filter-panel>

    <!-- 16. טעינה: מתחת לתיבת הסינון, ובמקום הטבלה -->
    @if (loading()) {
      <app-loading-panel message="טוענים את רשימת הספקים…"></app-loading-panel>
    } @else if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    } @else {
      <!-- 17–18. טבלה. כשאין נתונים: אותה טבלה עם הכותרות ושורת הודעה -->
      <div class="table-wrap">
        <table>
          <thead><tr><th>שם</th><th>קטגוריה</th><th>טלפון</th><th>הזמנות פתוחות</th></tr></thead>
          <tbody>
            @for (s of filtered(); track s.id) {
              <!-- 19. מעבר לתצוגת פרטים -->
              <tr class="clickable-row" tabindex="0" (click)="open(s.id)" (keydown.enter)="open(s.id)">
                <td>{{ s.name }}</td><td>{{ s.category }}</td><td dir="ltr">{{ s.phone || '—' }}</td><td>{{ s.openOrders }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="empty">לא נמצאו ספקים.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }
  </app-tabs-frame>
} @else {
  <!-- 19–20. תצוגת פרטים + כפתור חזרה -->
  <section class="details">
    <button type="button" class="ui-back-link" (click)="backToList()">
      <span class="ui-icon" aria-hidden="true">arrow_forward</span>חזרה לרשימה
    </button>
    @if (selected(); as s) {
      <app-page-header icon="local_shipping" [title]="s.name" [subtitle]="s.category"></app-page-header>
      … פרטי הספק …
    }
  </section>
}
```

### 7.4 ‏SCSS

```scss
@use 'ui' as *;   // רק אם צריך mixins / placeholders. כאן: לטבלה

// אין :host { padding } ואין max-width. המעטפת מגיעה מ-_page-shell.scss.

.ui-stat-grid { margin-bottom: 16px; }        // מרווח בין הכרטיסיות למסגרת הלשוניות (מקומי)

.table-wrap {
  overflow-x: auto;                           // טבלה רחבה גוללת בתוך עצמה, לא כל העמוד
}

table {
  @include table-skin;                        // מראה הטבלה המשותף (כותרת, קווים, ריחוף)
  @include table-layout;
}

.clickable-row { cursor: pointer; }
.clickable-row:focus-visible { @include focus-ring; }

.empty { text-align: center; color: var(--color-text-muted); }
.error { color: var(--color-danger-700); }

.details { display: flex; flex-direction: column; gap: 12px; }
```

### 7.5 מה מתקבל אוטומטית ומה צריך להגדיר

| חלק | מתקבל מהתשתית | מה מגדירים בעצמך | לא מגדירים מחדש |
|---|---|---|---|
| 1. מעטפת | ריווח, רוחב ויישור (`_page-shell.scss`) | – | ‏`:host { padding }`, ‏`max-width`, ‏`margin` |
| 2–4. כותרת, משנה, אייקון | כל העיצוב, כולל מובייל | ‏`icon`, ‏`title`, ‏`subtitle` | גודל כותרת, צבע אייקון |
| 5–6. הוספה וייצוא | צורת כותרת, צבעים, ‏hover, ‏focus | מחלקה (`btn-add` / `btn-secondary`), אייקון, ‏`(click)` | גובה, רדיוס, צבעים |
| 7–8. כרטיסיות | פריסה בשורה אחת, ריחוף, נבחר, גוונים | ‏`button` או `div`, ‏`aria-pressed`, ‏`(click)`, נתונים | צבעי כיתוב ומספר |
| 9. לשוניות | מסגרת, פס, מצב פעיל, מונה | משתנה הלשונית, ‏`(click)`, ‏`[class.active]` + `aria-pressed` | צבע לשונית פעילה |
| 10–15. סינון | תיבה, שדות בגובה 40px (סבב 6א), ניקוי (אייקון + Tooltip מעל), כפתור "סינון נוסף" / "הסתר סינון", שורת התוצאות, הרחבה | השדות, `filtersActive`, ‏`clearFilters()`, ‏`filtersExpanded` (משתנה אחד) ו־`extraCount` | כפתור ניקוי, כפתור סינון נוסף, טקסט התוצאות |
| 16. טעינה | הרכיב עצמו, כולל נגישות | תנאי ההצגה והכיתוב | ספינר |
| 17. ללא נתונים | – (אין רכיב משותף) | שורת `@empty` בטבלה | – |
| 18. טבלה | ‏mixins‏ `table-skin` ו־`table-layout` (אופציונלי) | העמודות, ו־`overflow-x: auto` לעוטף | – |
| 19–20. פרטים וחזרה | ‏`.ui-back-link` | מצב `selectedId` | עיצוב כפתור חזרה |

**אין תשתית משותפת** למצב "ללא נתונים" ולטבלה מלאה. כל מסך מממש אותם מקומית.

הדפוס המקובל:
- מציגים טבלה עם כותרות ושורת `colspan` עם הודעה;
- או `p.empty` עם `role="status"`, כמו ב־[parent-intakes.html](../src/app/pages/parent-intakes/parent-intakes.html).

### 7.6 רשימת Imports מסוכמת

| מה | מאיפה | למה |
|---|---|---|
| `PageHeaderComponent` | `shared/components/page-header/page-header.component` | כותרת |
| `TabsFrameComponent` | `shared/components/tabs-frame/tabs-frame.component` | לשוניות |
| `FilterPanelComponent` | `shared/components/filter-panel/filter-panel.component` | סינון (כולל Tooltip לניקוי) |
| `LoadingPanelComponent` | `shared/components/loading-panel/loading-panel.component` | טעינה |
| `FormsModule` | `@angular/forms` | ‏`ngModel` בשדות |
| `CommonModule` | `@angular/common` | ‏`*ngIf` / pipes, אם משתמשים |
| `MatTooltipModule` | `@angular/material/tooltip` | רק אם יש `matTooltip` ישירות בתבנית של המסך |
| `MatIconModule` | `@angular/material/icon` | רק אם משתמשים ב־`<mat-icon>` במקום `.ui-icon` |
| `@use 'ui' as *;` | ב־SCSS | רק אם משתמשים ב־mixins או ב־placeholders |

---

<a id="ch8"></a>
## 8. מפת מסכים וקבצים

**מקור הנתונים במפה:**
- הנתיבים: [app.routes.ts](../src/app/app.routes.ts) ו־`src/admin*`.
- האייקון והכותרת: מתוך `<app-page-header>` בתבנית.
- הרכיבים המשותפים: חיפוש טקסט בתבנית.
- "קבצים שהשתנו בענף": האם קובץ ה־TS, ה־HTML או ה־SCSS נמצאים בדיף של קומיטי העיצוב (`0891c14`, `fe45704`, `2716566`, `dde8369`).

**גבולות המפה:**
- לא כל מסך תועד ברמת פירוט זהה.
- בשורה "שינויים שבוצעו" מתוארים רק שינויים שאומתו בקוד.
- כשלא נמצא שינוי מיוחד מעבר להסבה הכללית, מופיע הנוסח הכללי.

> **שימוש חוזר ברכיבים:** חלק מהנתיבים מציגים אותו רכיב:
> - ‏`AppointmentSchedulerComponent`: מזכירה והורה;
> - ‏`MonthlySummary`: מזכירה ומדריך;
> - ‏`SecretarialRequestsPageComponent`: ארבעה תפקידים;
> - ‏`BookingComponent`: ציבורי ואדמין.
>
> שינוי בקובץ כזה משפיע על כל הנתיבים שלו.

### 8.1 מזכירה

<details><summary><b>היום בחווה (בית מזכירה)</b> — <code>/secretary</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | היום בחווה (בית מזכירה) |
| Route | `/secretary` |
| Component | `SecretaryComponent` (`app-secretary`) |
| TypeScript | [secretary.component.ts](../src/app/pages/secretary/secretary.component.ts) |
| HTML | [secretary.component.html](../src/app/pages/secretary/secretary.component.html) |
| SCSS | [secretary.component.scss](../src/app/pages/secretary/secretary.component.scss) |
| כותרת | `icon="home"` · `היום בחווה` |
| רכיבים משותפים | `app-page-header`, `ui-stat-card`, `btn-add`, `btn-refresh`, `app-loading-panel`, `app-tabs-frame`, `ui-back-link` |
| שינויים שבוצעו (מימוש סופי) | `headerNote` "פעילות היום עודכנה ב־…". רענון + "זימון תור" (`a.btn-add`). כרטיס "בקשות ממתינות" הוא `a.ui-stat-card`, בלי קו תחתון. עוטף `main` מקומי עם ריווח הוסר. **סבב 4:** טעינה ב־`app-loading-panel`: אחד מרכזי ("טוענים את הפעילות של היום…"), ואחד בכל אחד מהאזורים הכספיים. לשוניות "שיעורי היום" ב־`app-tabs-frame`, כשהאזור כבר לא `.panel` (אין מסגרת כפולה). "ללוח המלא" ו"לכל הבקשות" ב־`.ui-back-link`. הריסט המקומי של `button`/`a` מחריג את `.ui-tab` ו־`.ui-back-link`. |
| הגדרות מקומיות | 125 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | כפתור הרענון עבר ל־`span.ui-icon` עם חיווי פרסות (סבב 5). הכרטיסיות מוצגות רק עם התכונה `therapeutic_core`. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הורים בחווה</b> — <code>/secretary/parents</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הורים בחווה |
| Route | `/secretary/parents` |
| Component | `SecretaryParentsComponent` (`app-secretary-parents`) |
| TypeScript | [secretary-parents.ts](../src/app/pages/secretary-parents/secretary-parents.ts) |
| HTML | [secretary-parents.html](../src/app/pages/secretary-parents/secretary-parents.html) |
| SCSS | [secretary-parents.scss](../src/app/pages/secretary-parents/secretary-parents.scss) |
| כותרת | `icon="groups"` · `הורים בחווה` |
| רכיבים משותפים | `app-page-header`, `app-filter-panel`, `app-loading-panel`, `ui-stat-card`, `ui-search`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | כותרת עם "יצוא לאקסל" (`btn-secondary` + `download`) לפני "הוספת הורה" (`btn-add`). זהה בעיצוב לכפתור הייצוא במדריכים. "חיפוש לפי" עם `ui-filter-field--medium`. כרטיסיות מידע. |
| הגדרות מקומיות | 1038 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | כפתור "עמודות" נשאר בסרגל שמעל הטבלה (`.table-tools`). אין כפתור ייצוא כפול. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>מדריכים בחווה / מחליפים חיצוניים</b> — <code>/secretary/instructors</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | מדריכים בחווה / מחליפים חיצוניים |
| Route | `/secretary/instructors` |
| Component | `SecretaryInstructorsComponent` (`app-secretary-instructors`) |
| TypeScript | [secretary-instructors.component.ts](../src/app/pages/secretary-instructors/secretary-instructors.component.ts) |
| HTML | [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) |
| SCSS | [secretary-instructors.component.scss](../src/app/pages/secretary-instructors/secretary-instructors.component.scss) |
| כותרת | `icon="badge"` · `activeTab === 'instructors' ? 'מדריכים בחווה' : 'מחליפים חיצוניים'` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `app-external-substitutes`, `ui-stat-card`, `ui-search`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | כותרת שמשתנה לפי לשונית (`[title]`/`[subtitle]`), שלושה כפתורי כותרת בלשונית מדריכים, ו"הוספת מחליף" בלשונית המחליפים. `app-tabs-frame` עם `app-external-substitutes [embedded]="true"`. שדה החיפוש `--wide` (סבב 3). |
| הגדרות מקומיות | 651 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏7 × `!important` |
| נקודות מיוחדות | `@ViewChild(ExternalSubstitutesComponent)` להפעלת `startNew()` מהכותרת. צבע מדריך ברירת מחדל `#4dabf7` בתבנית (נתון, לא עיצוב). |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>רוכבים עצמאיים</b> — <code>/secretary/independent-riders</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | רוכבים עצמאיים |
| Route | `/secretary/independent-riders` |
| Component | `SecretaryIndependentRidersComponent` (`app-secretary-independent-riders`) |
| TypeScript | [secretary-independent-riders.ts](../src/app/pages/secretary-independent-riders/secretary-independent-riders.ts) |
| HTML | [secretary-independent-riders.html](../src/app/pages/secretary-independent-riders/secretary-independent-riders.html) |
| SCSS | [secretary-independent-riders.scss](../src/app/pages/secretary-independent-riders/secretary-independent-riders.scss) |
| כותרת | `icon="rider"` · `רוכבים עצמאיים` |
| רכיבים משותפים | `app-page-header`, `app-filter-panel`, `app-loading-panel`, `ui-stat-card`, `ui-search`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 571 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>ניהול סוסים</b> — <code>/secretary/horses</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | ניהול סוסים |
| Route | `/secretary/horses` |
| Component | `SecretaryHorsesComponent` (`app-secretary-horses`) |
| TypeScript | [secretary-horses.component.ts](../src/app/pages/secretary-horses/secretary-horses.component.ts) |
| HTML | [secretary-horses.component.html](../src/app/pages/secretary-horses/secretary-horses.component.html) |
| SCSS | [secretary-horses.component.scss](../src/app/pages/secretary-horses/secretary-horses.component.scss) |
| כותרת | `icon="horse"` · `ניהול סוסים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | `app-tabs-frame` עם `ui-tab-count` ו־`tabsHint`. סינון. |
| הגדרות מקומיות | 734 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏38 × `!important` |
| נקודות מיוחדות | במגירת הסוס יש פס `div.horses-tabs.ui-tabs` עצמאי. 38 × `!important` ב־SCSS. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>ניהול מגרשים</b> — <code>/secretary/arenas</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | ניהול מגרשים |
| Route | `/secretary/arenas` |
| Component | `SecretaryArenasComponent` (`app-secretary-arenas`) |
| TypeScript | [secretary-arenas.component.ts](../src/app/pages/secretary-arenas/secretary-arenas.component.ts) |
| HTML | [secretary-arenas.component.html](../src/app/pages/secretary-arenas/secretary-arenas.component.html) |
| SCSS | [secretary-arenas.component.scss](../src/app/pages/secretary-arenas/secretary-arenas.component.scss) |
| כותרת | `icon="fence"` · `ניהול מגרשים` |
| רכיבים משותפים | `app-page-header`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 311 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>זימון שירות לסוס</b> — <code>/secretary/rider-services</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | זימון שירות לסוס |
| Route | `/secretary/rider-services` |
| Component | `SecretaryRiderServicesComponent` (`app-secretary-rider-services`) |
| TypeScript | [secretary-rider-services.ts](../src/app/pages/secretary-rider-services/secretary-rider-services.ts) |
| HTML | [secretary-rider-services.html](../src/app/pages/secretary-rider-services/secretary-rider-services.html) |
| SCSS | [secretary-rider-services.scss](../src/app/pages/secretary-rider-services/secretary-rider-services.scss) |
| כותרת | `icon="receipt_long"` · `הוספת שירות לסוס` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 121 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>ניהול תקנונים</b> — <code>/secretary/regulations</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | ניהול תקנונים |
| Route | `/secretary/regulations` |
| Component | `AgreementsAdminComponent` (`agreements-admin`) |
| TypeScript | [agreements-admin.component.ts](../src/app/admin/agreements-admin.component/agreements-admin.component.ts) |
| HTML | [agreements-admin.component.html](../src/app/admin/agreements-admin.component/agreements-admin.component.html) |
| SCSS | [agreements-admin.component.scss](../src/app/admin/agreements-admin.component/agreements-admin.component.scss) |
| כותרת | `icon="gavel"` · `ניהול תקנונים` |
| רכיבים משותפים | `app-page-header`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 10 שורות SCSS מקומיות |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>ילדים בחווה</b> — <code>/secretary/children</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | ילדים בחווה |
| Route | `/secretary/children` |
| Component | `SecretaryChildrenComponent` (`app-secretary-children`) |
| TypeScript | [secretary-children.component.ts](../src/app/pages/secretary-children/secretary-children.component.ts) |
| HTML | [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) |
| SCSS | [secretary-children.component.scss](../src/app/pages/secretary-children/secretary-children.component.scss) |
| כותרת | `icon="child_care"` · `ילדים בחווה` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-stat-card`, `ui-search`, `ui-back-link`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | **נקודת הייחוס של כל המערכת**: מעטפת, כותרת, כרטיסיות, סינון. כרטיסיות לחיצות (`chosen`) שמסננות. "סינון מתקדם" (`btn-secondary ui-filter-action`) פותח חלונית צפה. ניקוי סינון של החלונית ושל סרגל החשבוניות: אייקון בלבד. כרטיס הילד: `app-tabs-frame [flush]` עם אייקונים בלשוניות (`.current`), "חזרה לרשימה" (`flat ui-back-link`), חיפוש "מעבר לילד אחר" (`.find` → `%search`, שוחזר בסבב 3). |
| הגדרות מקומיות | 1083 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏5 × `!important` |
| נקודות מיוחדות | **סבב 6א:** "ייצוא", "הודעה להורים (N)" ו"עמודות" (עם חלון ניהול העמודות הקיים) עברו ל־`headerActions`; שורת `table-tools` הוסרה. "שמירת סינון קבוע" הוא כפתור אייקון (`bookmark_add`, ‏`.ui-filter-icon`) ליד הניקוי; התגיות ו"X מתוך Y ילדים" בשורת הסיכום של הפאנל. המספר מוצג תמיד אחרי הטעינה (תיקון "פעיל"). הטבלה לא הוסבה ל־`app-data-table`. ארבעה אזורי טעינה נפרדים. `child-workspace.scss` מכיל את עיצוב הכרטיס. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>אינטק</b> — <code>/secretary/intakes</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | אינטק |
| Route | `/secretary/intakes` |
| Component | `SecretaryIntakesComponent` (``) |
| TypeScript | [secretary-intakes.ts](../src/app/pages/secretary-intakes/secretary-intakes.ts) |
| HTML | [secretary-intakes.html](../src/app/pages/secretary-intakes/secretary-intakes.html) |
| SCSS | [secretary-intakes.scss](../src/app/pages/secretary-intakes/secretary-intakes.scss) |
| כותרת | `icon="assignment"` · `אינטק` |
| רכיבים משותפים | `app-page-header`, `app-filter-panel`, `app-loading-panel`, `ui-search`, `btn-refresh` |
| שינויים שבוצעו (מימוש סופי) | עורך שאלוני האינטק (`intake-form-editor`, דיאלוג) משתמש ב־`app-tabs-frame` עם `tabsActions` "היסטוריית גרסאות", כמו לשוניות כרטיס הילד (סבב 3). רענון `btn-refresh` עם `.ui-icon`. |
| הגדרות מקומיות | 66 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | "חזרה לרשימה" בהיסטוריית הגרסאות עדיין כפתור רגיל. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>לוח שיעורים (לו״ז ומעקב)</b> — <code>/secretary/schedule</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | לוח שיעורים (לו״ז ומעקב) |
| Route | `/secretary/schedule` |
| Component | `SecretaryScheduleComponent` (`app-secretary-schedule`) |
| TypeScript | [secretary-schedule.ts](../src/app/pages/schedule/secretary-schedule/secretary-schedule.ts) |
| HTML | [secretary-schedule.html](../src/app/pages/schedule/secretary-schedule/secretary-schedule.html) |
| SCSS | [secretary-schedule.scss](../src/app/pages/schedule/secretary-schedule/secretary-schedule.scss) |
| כותרת | `icon="calendar_month"` · `לוח שיעורים` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel` |
| שינויים שבוצעו (מימוש סופי) | כותרת עם `headerMeta` ("X מתוך Y מדריכים") ו־`headerBelow` (שורת בחירת מדריכים). מרווח הכותרת הותאם ל־16px. |
| הגדרות מקומיות | 1426 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏30 × `!important` |
| נקודות מיוחדות | תצוגת יום: "טוען לוח…" ב־`app-loading-panel`. מבט צוות בשבוע ובחודש: "טוענים את לוח המדריכים…". `secretary-schedule.scss` חורג מתקציב ה־build (31.11kB מתוך 30kB, אזהרה קיימת). |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>זימון תורים</b> — <code>/secretary/appointment</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | זימון תורים |
| Route | `/secretary/appointment` |
| Component | `AppointmentSchedulerComponent` (`app-appointment-scheduler`) |
| TypeScript | [appointment-scheduler.component.ts](../src/app/appointment-scheduler/appointment-scheduler.component.ts) |
| HTML | [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html) |
| SCSS | [appointment-scheduler.component.scss](../src/app/appointment-scheduler/appointment-scheduler.component.scss) |
| כותרת | `icon="calendar_add_on"` · `זימון תורים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `ui-select` |
| שינויים שבוצעו (מימוש סופי) | לשוניות "סוג הזימון" ב־`app-tabs-frame` עם `.ui-tab-wrap` ללשונית נעולה ו־Tooltip במראה המערכתי (סבב 5: בלי `matTooltipPosition` / `matTooltipClass` מקומיים). `mat-select.ui-select` עם שורת חיפוש. |
| הגדרות מקומיות | 722 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏17 × `!important` |
| נקודות מיוחדות | אותו רכיב משמש גם את `/parent/appointment`. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>יצירת קשר (הודעה חדשה / היסטוריה)</b> — <code>/secretary/messages</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | יצירת קשר (הודעה חדשה / היסטוריה) |
| Route | `/secretary/messages` |
| Component | `SecretaryMessagesComponent` (`app-secretary-messages`) |
| TypeScript | [secretary-messages.ts](../src/app/pages/messages/secretary-messages/secretary-messages.ts) |
| HTML | [secretary-messages.html](../src/app/pages/messages/secretary-messages/secretary-messages.html) |
| SCSS | [secretary-messages.scss](../src/app/pages/messages/secretary-messages/secretary-messages.scss) |
| כותרת | `icon="mail"` · `tab() === 'compose' ? 'יצירת הודעה חדשה להורים' : 'היסטוריית שליחות'` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-loading-panel` |
| שינויים שבוצעו (מימוש סופי) | כותרת שמשתנה לפי לשונית. `app-tabs-frame`. רכיב טעינה. |
| הגדרות מקומיות | 148 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | **סבב 6ב:** מצב טעינה לכל אזור — הטופס מוצג מיד (רק בוררי המדריכים / הקופה ממתינים לרשימות), ההיסטוריה נטענת ברקע פעם אחת, פרטי הודעה מחליפים את הרשימה עם "טוענים את פרטי ההודעה…". מעבר לשוניות וחזרה מפרטים בלי טעינה; הטיוטה, הסינון, העמודות והגלילה נשמרים בזיכרון המסך. שלוש טבלאות `app-data-table`: היסטוריה (`details`, עם כותרת, ספירה וסינון `compact`), נמענים בתצוגה מקדימה ונמענים בפרטים (`readonly`). "חזרה להיסטוריית שליחות" — ‏`.ui-back-link`. מונה בלשונית. ראו [4.22](#c-messages). (סבב 5: הפיילוט של `app-data-table` בהיסטוריה.) |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>משימות שירותים</b> — <code>/secretary/rider-service-tasks</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | משימות שירותים |
| Route | `/secretary/rider-service-tasks` |
| Component | `SecretaryRiderServiceTasksComponent` (`app-secretary-rider-service-tasks`) |
| TypeScript | [secretary-rider-service-tasks.ts](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.ts) |
| HTML | [secretary-rider-service-tasks.html](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html) |
| SCSS | [secretary-rider-service-tasks.scss](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.scss) |
| כותרת | `icon="checklist"` · `משימות שירותים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `btn-refresh` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 688 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>חיובי רוכבים עצמאיים</b> — <code>/secretary/rider-billing</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | חיובי רוכבים עצמאיים |
| Route | `/secretary/rider-billing` |
| Component | `SecretaryRiderBillingComponent` (`app-secretary-rider-billing`) |
| TypeScript | [secretary-rider-billing.component.ts](../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.ts) |
| HTML | [secretary-rider-billing.component.html](../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html) |
| SCSS | [secretary-rider-billing.component.scss](../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.scss) |
| כותרת | `icon="payments"` · `חיובי רוכבים עצמאיים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-stat-card`, `ui-search` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 644 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>טיפול בתביעות</b> — <code>/secretary/claims</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | טיפול בתביעות |
| Route | `/secretary/claims` |
| Component | `ClaimsPageComponent` (`app-claims-page`) |
| TypeScript | [claims-page.component.ts](../src/app/pages/claims-page/claims-page.component.ts) |
| HTML | [claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) |
| SCSS | [claims-page.component.scss](../src/app/pages/claims-page/claims-page.component.scss) |
| כותרת | `icon="request_quote"` · `תביעות לקופות החולים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `ui-stat-card`, `ui-search`, `btn-refresh`, `mat-table` |
| שינויים שבוצעו (מימוש סופי) | כרטיסיות עם `tone-*` (רק אייקון) ו־`aria-pressed`. הצבעים המקומיים (`--ink`/`--shade`) הוסרו בסבב 3. לשוניות קופות ב־`app-tabs-frame [flush]` עם כלי תחזוקה ב־`tabsActions`. סינון מורחב (`[expanded]`). עיצוב הטבלה, ה־paginator והדיאלוג שוחזר בסבב 3 (כ־59 שורות שנמחקו בסבב 2). **סבב 4:** "סינון נוסף" / "הסתר סינון" דרך `[moreToggle]`. הכפתור המקומי הוסר. |
| הגדרות מקומיות | 199 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | חודש דיווח (`input type="month"`) ב־`headerActions`. כפתור רענון עם `span.ui-icon` וחיווי פרסות (סבב 5). צבעי סטטוס בטבלה (`.status[data-state]`) לא שונו. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>רשימת המתנה / ניהול התאמות</b> — <code>/secretary/waitlist</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | רשימת המתנה / ניהול התאמות |
| Route | `/secretary/waitlist` |
| Component | `WaitlistBoardPage` (`app-waitlist-board`) |
| TypeScript | [waitlist-board.page.ts](../src/app/pages/waitlist/waitlist-board.page.ts) |
| HTML | [waitlist-board.page.html](../src/app/pages/waitlist/waitlist-board.page.html) |
| SCSS | [waitlist-board.page.scss](../src/app/pages/waitlist/waitlist-board.page.scss) |
| כותרת | `icon="pending_actions"` · `selectedTab() === 'matching' ? 'ניהול התאמות' : 'ניהול רשימת המתנה'` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-search`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | כותרת שמשתנה לפי לשונית ("ניהול רשימת המתנה" / "ניהול התאמות"). תיבת הסינון של מסך זה היא נקודת הייחוס של `app-filter-panel`. כפתורי חזרה בהתאמות: `.ui-back-link`. **סבב 4:** בחלון "הוספה לרשימת המתנה" שדה חיפוש הילד הוא `label.ui-search.ui-search--lg`, ו"בחירה" הוא `span.ui-back-link` בתוך כפתור השורה. החיפוש והבחירה לא השתנו. |
| הגדרות מקומיות | 1144 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏4 × `!important` |
| נקודות מיוחדות | רכיבי `waitlist/components/*` הגיעו מהמיזוג. `.is-unfiltered` ב־select ברירת מחדל. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>ניהול הצעות</b> — <code>/secretary/parent-offers</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | ניהול הצעות |
| Route | `/secretary/parent-offers` |
| Component | `SecretaryOffersManagement` (`app-secretary-offers-management`) |
| TypeScript | [secretary-offers-management.ts](../src/app/pages/secretary-offers-management/secretary-offers-management.ts) |
| HTML | [secretary-offers-management.html](../src/app/pages/secretary-offers-management/secretary-offers-management.html) |
| SCSS | [secretary-offers-management.scss](../src/app/pages/secretary-offers-management/secretary-offers-management.scss) |
| כותרת | `icon="checklist"` · `ניהול הצעות` |
| רכיבים משותפים | `app-page-header`, `app-filter-panel`, `app-loading-panel`, `ui-stat-card`, `ui-search`, `btn-refresh` |
| שינויים שבוצעו (מימוש סופי) | כרטיסיות מידע ב־`ui-stat-grid` בשורה אחת, לחיצות לסינון. 22 בלוקי עיצוב של הטבלה (שורות, עמודות, סטטוסים, היסטוריה) שנמחקו בסבב 2 שוחזרו מילה במילה מהגיבוי בסבב 3. |
| הגדרות מקומיות | 542 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | המסך הגיע מענף `feature/waitlist` (המיזוג). העיצוב הותאם בענף. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>סיכום וגרפים</b> — <code>/secretary/monthly-summary</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | סיכום וגרפים |
| Route | `/secretary/monthly-summary` |
| Component | `MonthlySummaryComponent` (`app-monthly-summary`) |
| TypeScript | [monthly-summary.ts](../src/app/pages/monthly-summary/monthly-summary.ts) |
| HTML | [monthly-summary.html](../src/app/pages/monthly-summary/monthly-summary.html) |
| SCSS | [monthly-summary.scss](../src/app/pages/monthly-summary/monthly-summary.scss) |
| כותרת | `icon="bar_chart"` · `isInstructorView || fromChildCard() ? (mode() === 'month' ? monthlyTitle : yearlyTitle) : 'תמונת מצב החווה'` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-search`, `btn-refresh`, `mat-table` |
| שינויים שבוצעו (מימוש סופי) | כמו `/instructor/monthly-summary` (אותו רכיב), עם כפתור רענון למזכירה. |
| הגדרות מקומיות | 639 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏13 × `!important` |
| נקודות מיוחדות | ריווח מקומי (כולל 600px) הוסר בסבב 3. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>בקשות ואישורים</b> — <code>/secretary/requests</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בקשות ואישורים |
| Route | `/secretary/requests` |
| Component | `SecretarialRequestsPageComponent` (`app-secretarial-requests-page`) |
| TypeScript | [secretarial-requests-page.component.ts](../src/app/secretarial-requests-page/secretarial-requests-page.component.ts) |
| HTML | [secretarial-requests-page.component.html](../src/app/secretarial-requests-page/secretarial-requests-page.component.html) |
| SCSS | [secretarial-requests-page.component.scss](../src/app/secretarial-requests-page/secretarial-requests-page.component.scss) |
| כותרת | `icon="checklist"` · `בקשות ואישורים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `ui-search` |
| שינויים שבוצעו (מימוש סופי) | `app-tabs-frame` + `app-filter-panel`. עוטף `.approvals-wrapper` בלי ריווח חיצוני. |
| הגדרות מקומיות | 675 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | אותו רכיב משמש ארבעה אזורים (מזכירה, הורה, מדריך, עצמאי). |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>תשלומים וחשבוניות</b> — <code>/secretary/payments</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | תשלומים וחשבוניות |
| Route | `/secretary/payments` |
| Component | `SecretaryPaymentsComponent` (`app-secretary-payments`) |
| TypeScript | [secretary-payments.component.ts](../src/app/pages/secretary-payments/secretary-payments.component.ts) |
| HTML | [secretary-payments.component.html](../src/app/pages/secretary-payments/secretary-payments.component.html) |
| SCSS | [secretary-payments.component.scss](../src/app/pages/secretary-payments/secretary-payments.component.scss) |
| כותרת | `icon="credit_card"` · `תשלומים במערכת` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-search` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 272 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>ניהול חיובים</b> — <code>/secretary/billing</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | ניהול חיובים |
| Route | `/secretary/billing` |
| Component | `SecretaryParentBillingComponent` (`app-secretary-parent-billing`) |
| TypeScript | [secretary-parent-billing.component.ts](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts) |
| HTML | [secretary-parent-billing.component.html](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html) |
| SCSS | [secretary-parent-billing.component.scss](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.scss) |
| כותרת | `icon="payments"` · `ניהול חיובים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-stat-card`, `ui-search`, `btn-refresh` |
| שינויים שבוצעו (מימוש סופי) | "סינון נוסף" נפתח בתוך `app-filter-panel` (`[expanded]`) במקום `<section class="more">`. כרטיסיות עם `tone-*`, ללא צבעי `--ink` מקומיים. שדה החיפוש `--wide` (סבב 3). **סבב 4:** "סינון נוסף" / "הסתר סינון" דרך `[moreToggle]` + `[moreCount]`. הכפתור המקומי הוסר. |
| הגדרות מקומיות | 756 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏9 × `!important` |
| נקודות מיוחדות | כפתור "חזרה לרשימה" בתצוגת "נבחרו לגבייה" עדיין `class="link"`, לא `.ui-back-link`. רענון עם `span.ui-icon` וחיווי פרסות (סבב 5). |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הגדרות החווה</b> — <code>/secretary/settings</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הגדרות החווה |
| Route | `/secretary/settings` |
| Component | `FarmSettingsComponent` (`app-farm-settings`) |
| TypeScript | [farm-settings.component.ts](../src/app/pages/farm-settings/farm-settings.component.ts) |
| HTML | [farm-settings.component.html](../src/app/pages/farm-settings/farm-settings.component.html) |
| SCSS | [farm-settings.component.scss](../src/app/pages/farm-settings/farm-settings.component.scss) |
| כותרת | `icon="settings"` · `הגדרות החווה` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 1028 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏1 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

### 8.2 הורה

<details><summary><b>בית הורה</b> — <code>/parent</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בית הורה |
| Route | `/parent` |
| Component | `ParentHomeComponent` (`app-parent-home`) |
| TypeScript | [parent-home.ts](../src/app/parent-home/parent-home.ts) |
| HTML | [parent-home.html](../src/app/parent-home/parent-home.html) |
| SCSS | [parent-home.scss](../src/app/parent-home/parent-home.scss) |
| כותרת | `icon="home"` · `ברוכים הבאים לאזור ההורים` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 68 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הילדים שלי</b> — <code>/parent/children</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הילדים שלי |
| Route | `/parent/children` |
| Component | `ParentChildrenComponent` (`app-parent-children`) |
| TypeScript | [parent-children.ts](../src/app/pages/parent-children/parent-children.ts) |
| HTML | [parent-children.html](../src/app/pages/parent-children/parent-children.html) |
| SCSS | [parent-children.scss](../src/app/pages/parent-children/parent-children.scss) |
| כותרת | `icon="child_care"` · `הילדים שלי` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 590 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏8 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>אינטקים</b> — <code>/parent/intakes</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | אינטקים |
| Route | `/parent/intakes` |
| Component | `ParentIntakesComponent` (``) |
| TypeScript | [parent-intakes.ts](../src/app/pages/parent-intakes/parent-intakes.ts) |
| HTML | [parent-intakes.html](../src/app/pages/parent-intakes/parent-intakes.html) |
| SCSS | [parent-intakes.scss](../src/app/pages/parent-intakes/parent-intakes.scss) |
| כותרת | `icon="assignment"` · `אינטקים` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `ui-tabs (עצמאי)` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 44 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>מערכת שיעורים</b> — <code>/parent/schedule</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | מערכת שיעורים |
| Route | `/parent/schedule` |
| Component | `ParentScheduleComponent` (`app-parent-schedule`) |
| TypeScript | [parent-schedule.ts](../src/app/pages/schedule/parent-schedule/parent-schedule.ts) |
| HTML | [parent-schedule.html](../src/app/pages/schedule/parent-schedule/parent-schedule.html) |
| SCSS | [parent-schedule.scss](../src/app/pages/schedule/parent-schedule/parent-schedule.scss) |
| כותרת | `icon="calendar_month"` · `מערכת שיעורים` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | כותרת משותפת. |
| הגדרות מקומיות | 154 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏2 × `!important` |
| נקודות מיוחדות | בסבב 3: `.child-chip { max-width: 100% }` ו־`.label` עם ellipsis, למניעת גלילה אופקית של 4px ב־390px. צבע ברירת מחדל `#f3f6e9` ב־`ngStyle` (תבנית). |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>זימון תורים</b> — <code>/parent/appointment</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | זימון תורים |
| Route | `/parent/appointment` |
| Component | `AppointmentSchedulerComponent` (`app-appointment-scheduler`) |
| TypeScript | [appointment-scheduler.component.ts](../src/app/appointment-scheduler/appointment-scheduler.component.ts) |
| HTML | [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html) |
| SCSS | [appointment-scheduler.component.scss](../src/app/appointment-scheduler/appointment-scheduler.component.scss) |
| כותרת | `icon="calendar_add_on"` · `זימון תורים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `ui-select` |
| שינויים שבוצעו (מימוש סופי) | כמו `/secretary/appointment` (אותו רכיב). |
| הגדרות מקומיות | 722 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏17 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>סיכום פעילות</b> — <code>/parent/activity-summary</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | סיכום פעילות |
| Route | `/parent/activity-summary` |
| Component | `ParentActivitySummaryComponent` (`app-parent-activity-summary`) |
| TypeScript | [parent-activity-summary.ts](../src/app/pages/parent-activity-summary/parent-activity-summary.ts) |
| HTML | [parent-activity-summary.html](../src/app/pages/parent-activity-summary/parent-activity-summary.html) |
| SCSS | [parent-activity-summary.scss](../src/app/pages/parent-activity-summary/parent-activity-summary.scss) |
| כותרת | `icon="receipt_long"` · `סיכום פעילות` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `btn-refresh`, `ui-stat-card` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. **סבב 4:** הכרטיסיות (3 בפרטי חודש, 4 בפרטי שנה) הוסבו ל־`.ui-stat-grid` / `div.ui-stat-card`, עם אייקון בכל כרטיס וגוון `tone-*` לאייקון בלבד. ה־`.cards` / `.stat` המקומיים הוסרו. |
| הגדרות מקומיות | 102 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>אמצעי תשלום</b> — <code>/parent/payments</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | אמצעי תשלום |
| Route | `/parent/payments` |
| Component | `ParentPaymentsComponent` (`app-parent-payments`) |
| TypeScript | [parent-payments.component.ts](../src/app/pages/parent-payments/parent-payments.component.ts) |
| HTML | [parent-payments.component.html](../src/app/pages/parent-payments/parent-payments.component.html) |
| SCSS | [parent-payments.component.scss](../src/app/pages/parent-payments/parent-payments.component.scss) |
| כותרת | `icon="credit_card"` · `אמצעי תשלום` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 187 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏2 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>יצירת קשר</b> — <code>/parent/messages</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | יצירת קשר |
| Route | `/parent/messages` |
| Component | `ParentMessagesComponent` (`app-parent-messages`) |
| TypeScript | [parent-messages.ts](../src/app/pages/messages/parent-messages/parent-messages.ts) |
| HTML | [parent-messages.html](../src/app/pages/messages/parent-messages/parent-messages.html) |
| SCSS | [parent-messages.scss](../src/app/pages/messages/parent-messages/parent-messages.scss) |
| כותרת | `icon="mail"` · `יצירת קשר` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-loading-panel` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 137 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הפרטים שלי</b> — <code>/parent/details</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הפרטים שלי |
| Route | `/parent/details` |
| Component | `ParentDetailsComponent` (`app-parent-details`) |
| TypeScript | [parent-details.ts](../src/app/pages/parent-details/parent-details.ts) |
| HTML | [parent-details.html](../src/app/pages/parent-details/parent-details.html) |
| SCSS | [parent-details.scss](../src/app/pages/parent-details/parent-details.scss) |
| כותרת | `icon="person"` · `הפרטים שלי` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 284 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>בקשות ואישורים</b> — <code>/parent/requests</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בקשות ואישורים |
| Route | `/parent/requests` |
| Component | `SecretarialRequestsPageComponent` (`app-secretarial-requests-page`) |
| TypeScript | [secretarial-requests-page.component.ts](../src/app/secretarial-requests-page/secretarial-requests-page.component.ts) |
| HTML | [secretarial-requests-page.component.html](../src/app/secretarial-requests-page/secretarial-requests-page.component.html) |
| SCSS | [secretarial-requests-page.component.scss](../src/app/secretarial-requests-page/secretarial-requests-page.component.scss) |
| כותרת | `icon="checklist"` · `בקשות ואישורים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `ui-search` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 675 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

### 8.3 מדריך

<details><summary><b>הלוח שלי (לו״ז ומעקב)</b> — <code>/instructor/schedule</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הלוח שלי (לו״ז ומעקב) |
| Route | `/instructor/schedule` |
| Component | `InstructorScheduleComponent` (`app-instructor-schedule`) |
| TypeScript | [instructor-schedule.ts](../src/app/pages/schedule/instructor-schedule/instructor-schedule.ts) |
| HTML | [instructor-schedule.html](../src/app/pages/schedule/instructor-schedule/instructor-schedule.html) |
| SCSS | [instructor-schedule.scss](../src/app/pages/schedule/instructor-schedule/instructor-schedule.scss) |
| כותרת | `icon="calendar_month"` · `הלוח שלי` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 383 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>סיכום חודשי</b> — <code>/instructor/monthly-summary</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | סיכום חודשי |
| Route | `/instructor/monthly-summary` |
| Component | `MonthlySummaryComponent` (`app-monthly-summary`) |
| TypeScript | [monthly-summary.ts](../src/app/pages/monthly-summary/monthly-summary.ts) |
| HTML | [monthly-summary.html](../src/app/pages/monthly-summary/monthly-summary.html) |
| SCSS | [monthly-summary.scss](../src/app/pages/monthly-summary/monthly-summary.scss) |
| כותרת | `icon="bar_chart"` · `isInstructorView || fromChildCard() ? (mode() === 'month' ? monthlyTitle : yearlyTitle) : 'תמונת מצב החווה'` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `app-loading-panel`, `ui-search`, `btn-refresh`, `mat-table` |
| שינויים שבוצעו (מימוש סופי) | כותרת שמשתנה לפי מצב (חודשי / שנתי / "תמונת מצב החווה"). `app-tabs-frame`, `app-filter-panel`, `mat-table`. |
| הגדרות מקומיות | 639 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏13 × `!important` |
| נקודות מיוחדות | אותו רכיב גם ב־`/secretary/monthly-summary`. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הגדרות</b> — <code>/instructor/settings</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הגדרות |
| Route | `/instructor/settings` |
| Component | `InstructorSettingsComponent` (`app-instructor-settings`) |
| TypeScript | [instructor-settings.ts](../src/app/pages/instructor-settings/instructor-settings.ts) |
| HTML | [instructor-settings.html](../src/app/pages/instructor-settings/instructor-settings.html) |
| SCSS | [instructor-settings.scss](../src/app/pages/instructor-settings/instructor-settings.scss) |
| כותרת | `icon="settings"` · `הגדרות` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 436 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>האינטקים שלי</b> — <code>/instructor/intakes</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | האינטקים שלי |
| Route | `/instructor/intakes` |
| Component | `InstructorIntakesComponent` (``) |
| TypeScript | [instructor-intakes.ts](../src/app/pages/instructor-intakes/instructor-intakes.ts) |
| HTML | [instructor-intakes.html](../src/app/pages/instructor-intakes/instructor-intakes.html) |
| SCSS | [parent-intakes.scss](../src/app/pages/parent-intakes/parent-intakes.scss) |
| כותרת | `icon="assignment"` · `האינטקים שלי` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-refresh`, `ui-tabs (עצמאי)` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 44 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>העדפות זמינות</b> — <code>/instructor/availability</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | העדפות זמינות |
| Route | `/instructor/availability` |
| Component | `AvailabilityTabComponent` (`app-availability-tab`) |
| TypeScript | [availability-tab.ts](../src/app/pages/availability-tab/availability-tab.ts) |
| HTML | [availability-tab.html](../src/app/pages/availability-tab/availability-tab.html) |
| SCSS | [availability-tab.scss](../src/app/pages/availability-tab/availability-tab.scss) |
| כותרת | `icon="schedule"` · `העדפות זמינות` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 583 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>בקשות ואישורים</b> — <code>/instructor/requests</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בקשות ואישורים |
| Route | `/instructor/requests` |
| Component | `SecretarialRequestsPageComponent` (`app-secretarial-requests-page`) |
| TypeScript | [secretarial-requests-page.component.ts](../src/app/secretarial-requests-page/secretarial-requests-page.component.ts) |
| HTML | [secretarial-requests-page.component.html](../src/app/secretarial-requests-page/secretarial-requests-page.component.html) |
| SCSS | [secretarial-requests-page.component.scss](../src/app/secretarial-requests-page/secretarial-requests-page.component.scss) |
| כותרת | `icon="checklist"` · `בקשות ואישורים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `ui-search` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 675 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>בית מדריך</b> — <code>/instructor</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בית מדריך |
| Route | `/instructor` |
| Component | `GuideComponent` (`app-guide`) |
| TypeScript | [guide.component.ts](../src/app/pages/guide/guide.component.ts) |
| HTML | [guide.component.html](../src/app/pages/guide/guide.component.html) |
| SCSS | [guide.component.scss](../src/app/pages/guide/guide.component.scss) |
| כותרת | `icon="home"` · `ברוכים הבאים לאזור המדריכים` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | כותרת עם `headerNote`. |
| הגדרות מקומיות | 70 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | בסבב 3 תוקן הסלקטור הראשי ב־`guide.component.scss` (`.parent-home` → `.instructor-home`). לפני כן העיצוב לא חל כלל. |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

### 8.4 רוכב עצמאי

<details><summary><b>בית רוכב עצמאי</b> — <code>/independent</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בית רוכב עצמאי |
| Route | `/independent` |
| Component | `IndependentHomeComponent` (`app-independent-home`) |
| TypeScript | [independent-home.component.ts](../src/app/pages/independent-home/independent-home.component.ts) |
| HTML | [independent-home.component.html](../src/app/pages/independent-home/independent-home.component.html) |
| SCSS | [independent-home.component.scss](../src/app/pages/independent-home/independent-home.component.scss) |
| כותרת | `icon="home"` · `ברוכים הבאים לאזור הרוכבים העצמאיים` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | כותרת עם `headerNote`. אייקון סוס ייעודי (`ui-icon-horse`) בכרטיס. |
| הגדרות מקומיות | 45 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>זימון שירות</b> — <code>/independent/appointment</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | זימון שירות |
| Route | `/independent/appointment` |
| Component | `IndependentServiceRequestComponent` (`app-independent-service-request`) |
| TypeScript | [independent-service-request.component.ts](../src/app/pages/independent-service-request/independent-service-request.component.ts) |
| HTML | [independent-service-request.component.html](../src/app/pages/independent-service-request/independent-service-request.component.html) |
| SCSS | [independent-service-request.component.scss](../src/app/pages/independent-service-request/independent-service-request.component.scss) |
| כותרת | `icon="calendar_add_on"` · `זימון שירות` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 193 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>השירותים שלי</b> — <code>/independent/my-services</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | השירותים שלי |
| Route | `/independent/my-services` |
| Component | `IndependentMyServicesComponent` (`app-independent-my-services`) |
| TypeScript | [independent-my-services.ts](../src/app/pages/independent-my-services/independent-my-services.ts) |
| HTML | [independent-my-services.html](../src/app/pages/independent-my-services/independent-my-services.html) |
| SCSS | [independent-my-services.scss](../src/app/pages/independent-my-services/independent-my-services.scss) |
| כותרת | `icon="receipt_long"` · `השירותים שלי` |
| רכיבים משותפים | `app-page-header`, `app-filter-panel`, `app-loading-panel` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 149 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>אמצעי תשלום</b> — <code>/independent/payments</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | אמצעי תשלום |
| Route | `/independent/payments` |
| Component | `IndependentRiderPaymentsComponent` (`app-independent-rider-payments`) |
| TypeScript | [independent-rider-payments.ts](../src/app/pages/independent-rider-payments/independent-rider-payments.ts) |
| HTML | [independent-rider-payments.html](../src/app/pages/independent-rider-payments/independent-rider-payments.html) |
| SCSS | [independent-rider-payments.scss](../src/app/pages/independent-rider-payments/independent-rider-payments.scss) |
| כותרת | `icon="payments"` · `אמצעי תשלום` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel`, `btn-add` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 283 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏8 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>בקשות ואישורים</b> — <code>/independent/requests</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | בקשות ואישורים |
| Route | `/independent/requests` |
| Component | `SecretarialRequestsPageComponent` (`app-secretarial-requests-page`) |
| TypeScript | [secretarial-requests-page.component.ts](../src/app/secretarial-requests-page/secretarial-requests-page.component.ts) |
| HTML | [secretarial-requests-page.component.html](../src/app/secretarial-requests-page/secretarial-requests-page.component.html) |
| SCSS | [secretarial-requests-page.component.scss](../src/app/secretarial-requests-page/secretarial-requests-page.component.scss) |
| כותרת | `icon="checklist"` · `בקשות ואישורים` |
| רכיבים משותפים | `app-page-header`, `app-tabs-frame`, `app-filter-panel`, `ui-search` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 675 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏3 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הפרטים שלי</b> — <code>/independent/details</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הפרטים שלי |
| Route | `/independent/details` |
| Component | `IndependentDetailsComponent` (`app-independent-details`) |
| TypeScript | [independent-details.component.ts](../src/app/pages/independent-details/independent-details.component.ts) |
| HTML | [independent-details.component.html](../src/app/pages/independent-details/independent-details.component.html) |
| SCSS | [independent-details.component.scss](../src/app/pages/independent-details/independent-details.component.scss) |
| כותרת | `icon="person"` · `הפרטים שלי` |
| רכיבים משותפים | `app-page-header` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 406 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>הסוסים שלי</b> — <code>/independent/horses</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | הסוסים שלי |
| Route | `/independent/horses` |
| Component | `IndependentHorsesComponent` (`app-independent-horses`) |
| TypeScript | [independent-horses.component.ts](../src/app/pages/independent-horses/independent-horses.component.ts) |
| HTML | [independent-horses.component.html](../src/app/pages/independent-horses/independent-horses.component.html) |
| SCSS | [independent-horses.component.scss](../src/app/pages/independent-horses/independent-horses.component.scss) |
| כותרת | `icon="horse"` · `הסוסים שלי` |
| רכיבים משותפים | `app-page-header`, `app-loading-panel` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 893 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏55 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

### 8.5 מנהל מערכת (admin)

<details><summary><b>/admin/email</b> — <code>/admin/email</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /admin/email |
| Route | `/admin/email` |
| Component | `AdminEmailPage` (`app-admin-email`) |
| TypeScript | [admin-email.page.ts](../src/admin-email/admin-email.page.ts) |
| HTML | [admin-email.page.html](../src/admin-email/admin-email.page.html) |
| SCSS | (none) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | אין קובץ SCSS |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 0 מתוך 3 |

</details>

<details><summary><b>/admin/clalit</b> — <code>/admin/clalit</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /admin/clalit |
| Route | `/admin/clalit` |
| Component | `AdminClalitPage` (`app-admin-clalit`) |
| TypeScript | [admin-clalit.page.ts](../src/admin-clalit/admin-clalit.page.ts) |
| HTML | [admin-clalit.page.html](../src/admin-clalit/admin-clalit.page.html) |
| SCSS | (none) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | אין קובץ SCSS |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 0 מתוך 3 |

</details>

<details><summary><b>/admin/hmo-integrations</b> — <code>/admin/hmo-integrations</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /admin/hmo-integrations |
| Route | `/admin/hmo-integrations` |
| Component | `AdminHmoIntegrationsPage` (`app-admin-hmo-integrations`) |
| TypeScript | [admin-hmo-integrations.page.ts](../src/admin-hmo/admin-hmo-integrations.page.ts) |
| HTML | [admin-hmo-integrations.page.html](../src/admin-hmo/admin-hmo-integrations.page.html) |
| SCSS | [admin-hmo-integrations.page.scss](../src/admin-hmo/admin-hmo-integrations.page.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 84 שורות SCSS מקומיות |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 0 מתוך 3 |

</details>

### 8.6 מסכים ציבוריים / ללא layout

<details><summary><b>/platform/login</b> — <code>/platform/login</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /platform/login |
| Route | `/platform/login` |
| Component | `PlatformLogin` (``) |
| TypeScript | [platform-login.ts](../src/app/admin/platform-login.ts) |
| HTML | (inline template) |
| SCSS | (none) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | אין קובץ SCSS |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 1 מתוך 3 |

</details>

<details><summary><b>מעקב תשלומי חוות</b> — <code>/platform/billing</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | מעקב תשלומי חוות |
| Route | `/platform/billing` |
| Component | `AdminBillingComponent` (`app-admin-billing`) |
| TypeScript | [admin-billing.ts](../src/app/admin/admin-billing/admin-billing.ts) |
| HTML | [admin-billing.html](../src/app/admin/admin-billing/admin-billing.html) |
| SCSS | [admin-billing.scss](../src/app/admin/admin-billing/admin-billing.scss) |
| כותרת | `icon="payments"` · `מעקב תשלומי חוות` |
| רכיבים משותפים | `app-page-header`, `btn-add`, `btn-refresh` |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 153 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 3 מתוך 3 |

</details>

<details><summary><b>/home</b> — <code>/home</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /home |
| Route | `/home` |
| Component | `HomeComponent` (`app-home`) |
| TypeScript | [home.component.ts](../src/app/pages/home/home.component.ts) |
| HTML | [home.component.html](../src/app/pages/home/home.component.html) |
| SCSS | [home.component.scss](../src/app/pages/home/home.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 237 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 1 מתוך 3 |

</details>

<details><summary><b>/accessibility</b> — <code>/accessibility</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /accessibility |
| Route | `/accessibility` |
| Component | `AccessibilityComponent` (`app-accessibility`) |
| TypeScript | [accessibility.component.ts](../src/app/pages/accessibility/accessibility.component.ts) |
| HTML | [accessibility.component.html](../src/app/pages/accessibility/accessibility.component.html) |
| SCSS | [accessibility.component.scss](../src/app/pages/accessibility/accessibility.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 39 שורות SCSS מקומיות |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 2 מתוך 3 |

</details>

<details><summary><b>/privacy-policy</b> — <code>/privacy-policy</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /privacy-policy |
| Route | `/privacy-policy` |
| Component | `PrivacyPolicyComponent` (`app-privacy-policy`) |
| TypeScript | [privacy-policy.component.ts](../src/app/pages/privacy-policy/privacy-policy.component.ts) |
| HTML | [privacy-policy.component.html](../src/app/pages/privacy-policy/privacy-policy.component.html) |
| SCSS | [privacy-policy.component.scss](../src/app/pages/privacy-policy/privacy-policy.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 39 שורות SCSS מקומיות |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 2 מתוך 3 |

</details>

<details><summary><b>/checkout/ride/:productId</b> — <code>/checkout/ride/:productId</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /checkout/ride/:productId |
| Route | `/checkout/ride/:productId` |
| Component | `OneTimePaymentComponent` (`app-one-time-payment`) |
| TypeScript | [one-time-payment.component.ts](../src/app/billing/one-time-payment/one-time-payment.component.ts) |
| HTML | [one-time-payment.component.html](../src/app/billing/one-time-payment/one-time-payment.component.html) |
| SCSS | [one-time-payment.component.scss](../src/app/billing/one-time-payment/one-time-payment.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 234 שורות SCSS מקומיות, משתמש ב־`@use 'ui'`, ‏2 × `!important` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 2 מתוך 3 |

</details>

<details><summary><b>/register-independent/:farm</b> — <code>/register-independent/:farm</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /register-independent/:farm |
| Route | `/register-independent/:farm` |
| Component | `IndependentPublicSignupComponent` (`app-independent-public-signup`) |
| TypeScript | [independent-signup.component.ts](../src/app/independent-signup/independent-signup.component.ts) |
| HTML | [independent-signup.component.html](../src/app/independent-signup/independent-signup.component.html) |
| SCSS | [independent-signup.component.scss](../src/app/independent-signup/independent-signup.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 243 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 2 מתוך 3 |

</details>

<details><summary><b>/register/:farm</b> — <code>/register/:farm</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /register/:farm |
| Route | `/register/:farm` |
| Component | `ParentPublicSignupComponent` (`app-parent-public-signup`) |
| TypeScript | [parent-signup.component.ts](../src/app/parent-signup/parent-signup.component.ts) |
| HTML | [parent-signup.component.html](../src/app/parent-signup/parent-signup.component.html) |
| SCSS | [parent-signup.component.scss](../src/app/parent-signup/parent-signup.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 240 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 2 מתוך 3 |

</details>

<details><summary><b>/booking/:type</b> — <code>/booking/:type</code></summary>

| פריט | פירוט |
|---|---|
| שם המסך | /booking/:type |
| Route | `/booking/:type` |
| Component | `BookingComponent` (`app-booking`) |
| TypeScript | [booking.component.ts](../src/app/pages/booking/booking.component.ts) |
| HTML | [booking.component.html](../src/app/pages/booking/booking.component.html) |
| SCSS | [booking.component.scss](../src/app/pages/booking/booking.component.scss) |
| כותרת | `icon="—"` · — |
| רכיבים משותפים | — |
| שינויים שבוצעו (מימוש סופי) | הוסב לתשתית: כותרת משותפת, הסרת ריווח חיצוני מקומי, ושימוש ברכיבים המשותפים שבעמודה הקודמת. |
| הגדרות מקומיות | 105 שורות SCSS מקומיות, משתמש ב־`@use 'ui'` |
| נקודות מיוחדות | — |
| קבצים שהשתנו בענף | 1 מתוך 3 |

</details>


> **נתיבים שלא נכללו במפה:**
> - ‏`admin/addChildren`: מוגדר ב־`app.routes.ts` אבל **בהערה** (לא פעיל).
> - ‏`booking/:type`: מוגדר פעמיים ברמה העליונה (שורות 54 ו־334 ב־`app.routes.ts`). מופיע פעם אחת במפה.

**הערה על מסכים ציבוריים ומסכי admin:**
- הם מוצגים מחוץ ל־`layout`, ולכן **לא** מקבלים את `.content-area` ואת מעטפת המסכים (5.1).
- רובם לא הוסבו ל־`app-page-header`.
- מה שחל עליהם מהתשתית: משתני הצבע, הפונט, כפתורי `.btn-*` הגלובליים ועיצוב Material.

<a id="ch8-dialogs"></a>
### 8.7 דיאלוגים

**הדיאלוגים מוצגים מעל ה־layout:**
- אין להם מעטפת מסך;
- אין להם `app-page-header`;
- מקבלים עיצוב מ־`_overlays.scss` (`.confirm-dialog`) ומ־`_material.scss` (`mat-dialog`);
- לשוניות בתוך דיאלוג: `nav.ui-tabs` עצמאי או `app-tabs-frame`.

| דיאלוג | TS | השתנה בענף | הערות |
|---|---|---|---|
| אישור כללי | [confirm-dialog.component.ts](../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) | לא | הדיאלוג המשותף (11 קבצים משתמשים בו) |
| אישור (בקשות) | [confirm-dialog.component.ts](../src/app/secretarial-requests-page/confirm-dialog.component.ts) | לא | **כפילות**: דיאלוג אישור מקומי נוסף, ראו [פרק 12](#ch12) |
| עורך טופסי אינטק | [intake-form-editor.ts](../src/app/pages/secretary-intakes/intake-form-editor.ts) | כן | ‏`app-tabs-frame` עם `.audience-frame` ו־`tabsActions` "היסטוריית גרסאות". "חזרה לרשימה" עדיין כפתור רגיל |
| הוספת הורה | [add-parent-dialog.component.ts](../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.ts) | כן | – |
| הוספת מדריך | [add-instructor-dialog.component.ts](../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.ts) | כן | – |
| זמינות מדריך | [instructor-availability-dialog.component.ts](../src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.ts) | כן | – |
| השפעת השבתת מדריך | [instructor-deactivation-impact-dialog.component.ts](../src/app/pages/secretary-instructors/instructor-deactivation-impact-dialog/instructor-deactivation-impact-dialog.component.ts) | לא | – |
| ביטול שיעור (הורה) | [cancel-lesson-dialog.component.ts](../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.ts) | כן | – |
| חיוב נוסף / זיכוי / גבייה (הורים) | [additional-charge-dialog.component.ts](../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts), [credit-dialog.component.ts](../src/app/pages/secretary-parent-billing/credit-dialog.component.ts), [collect-payments-dialog.component.ts](../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts) | כן | עיצוב inline ב־TS |
| חיוב נוסף / זיכוי (רוכבים) | [rider-additional-charge-dialog.component.ts](../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts), [rider-credit-dialog.component.ts](../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts) | כן | עיצוב inline ב־TS |
| משימת שירות: פעולה / ביטול | [service-task-action-dialog.component.ts](../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts), [cancel-service-task-dialog.component.ts](../src/app/pages/secretary-rider-service-tasks/cancel-service-task-dialog.component.ts) | פעולה: כן. ביטול: לא | – |
| החלטה מרוכזת / דו"ח הרצה | [bulk-decision-dialog.component.ts](../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.ts), [bulk-run-report-dialog.component.ts](../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.ts) | כן | – |
| הצעות להורה | [parent-offers-dialog.component.ts](../src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.ts) | לא | – |
| תאריך התחלה להצעה, התאמה, רשימת המתנה | `src/app/pages/waitlist/components/*` | מיזוג waitlist | הגיעו מענף `feature/waitlist`. לכל רכיב קובץ SCSS משלו, לדוגמה [offer-start-date-dialog.component.scss](../src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.scss). הערות משותפות: [_waitlist-notes.scss](../src/styles/features/_waitlist-notes.scss) |
| אימות איפוס סיסמה | [reset-password-confirm-dialog.component.ts](../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.ts) | כן | – |
| אישור התנתקות | [logout-confirmation.ts](../src/app/logout-confirmation/logout-confirmation.ts) | כן | – |

<a id="ch8-shared"></a>
### 8.8 רכיבים משותפים ומבנה כללי

| רכיב | קבצים | אחריות |
|---|---|---|
| Layout | [layout.html](../src/app/layout/layout.html), [layout.scss](../src/app/layout/layout.scss), [layout.ts](../src/app/layout/layout.ts) | מבנה Header, תפריט ו־`.content-area` |
| Header | [header.html](../src/app/shared/header/header.html), [header.scss](../src/app/shared/header/header.scss) | פס עליון |
| תפריט צד | [slider.ts](../src/app/shared/slider/slider.ts), [slider.html](../src/app/shared/slider/slider.html), [slider.scss](../src/app/shared/slider/slider.scss) | פריטי התפריט ומיפוי `.i-<key>` לאייקון |
| כותרת מסך | [page-header.component.ts](../src/app/shared/components/page-header/page-header.component.ts) | [4.2](#c-header) |
| מסגרת לשוניות | [tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) | [4.3](#c-tabs) |
| תיבת סינון | [filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) | [4.5](#c-filter) |
| טעינה | [loading-panel.component.ts](../src/app/shared/components/loading-panel/loading-panel.component.ts) | [4.9](#c-loading) |
| מחליפים חיצוניים | [external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts) | [4.10](#c-subs) |
| דיאלוג אישור | [confirm-dialog.component.ts](../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) | [4.17](#c-more) |
| שכר מדריך | [instructor-payroll.component.ts](../src/app/shared/instructor-payroll/instructor-payroll.component.ts) | רכיב תצוגה משותף (לא רכיב עיצוב) |

> התיקייה `src/app/shared/components/waitlist-styles/` קיימת בדיסק **ריקה**. Git לא עוקב אחרי תיקיות ריקות, ולכן היא שארית מקומית ואין בה קוד.

<a id="ch8-ref"></a>
### 8.9 מסכי הייחוס המומלצים

| נושא | מסך הייחוס | קובץ |
|---|---|---|
| מעטפת, כותרת וכרטיסיות | ילדים בחווה | [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) |
| כותרת שמשתנה לפי לשונית | מדריכים / יצירת קשר / רשימת המתנה | [secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) |
| כמה כפתורים בכותרת | מדריכים בחווה | שם |
| כרטיסיות לחיצות לסינון | ילדים בחווה / טיפול בתביעות | ראו מפת המסכים |
| כרטיסיות עם גוון אייקון (`tone-*`) | טיפול בתביעות / ניהול חיובים | [claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) |
| תיבת סינון בסיסית | רשימת המתנה / ילדים בחווה | ראו מפת המסכים |
| סינון נוסף בתוך התיבה | ניהול חיובים | [secretary-parent-billing.component.html](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html) |
| לשוניות עם פעולות (`tabsActions`) | טיפול בתביעות / עורך האינטק | [intake-form-editor.html](../src/app/pages/secretary-intakes/intake-form-editor.html) |
| לשונית נעולה עם Tooltip | זימון תורים | [appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html) |
| חיפוש עצמאי (מחוץ לסינון) | כרטיס ילד, "מעבר לילד אחר" | [child-workspace.scss](../src/app/pages/secretary-children/child-workspace.scss) |
| סדר סינון → טעינה → טבלה | מחליפים חיצוניים | [external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts) |
| פרטים וחזרה | כרטיס ילד / התאמות | [secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) |

---

<a id="ch9"></a>
## 9. מימושים שהוחלפו

| נושא | קודם | עדכני | להשתמש | להימנע |
|---|---|---|---|---|
| קובץ סגנונות ראשי | `src/styles.scss` + `src/variables.scss` (נמחקו ב־`0891c14`) | [main.scss](../src/styles/main.scss) + שכבות `tokens` / `base` / `components` | `@use 'ui' as *` ברכיב | ליצור קובץ גלובלי חדש מחוץ ל־`src/styles` |
| קובצי `.css` ברכיבים | ‏`*.css` | ‏`*.scss` (הסבה ב־`0891c14`) | ‏SCSS | להוסיף `.css` חדש |
| ריווח מסך | ‏`:host { padding }` / `max-width` / עוטף `main` מקומי בכל מסך | `.content-area > router-outlet + *` עם `--page-shell-pad` | כלום (אוטומטי) | ריווח חיצוני מקומי |
| כותרת מסך | ‏`h1`/`h2` מקומי + `.page-title` / `.header` מקומיים | ‏`app-page-header` | הרכיב | כותרת ידנית |
| כפתורי פעולה | מחלקות מקומיות (`.add-btn`, ‏`.primary-btn`, ‏`.btn-main`…) | ‏`.btn-add` / `.btn-primary` / `.btn-secondary` | המחלקות הגלובליות | צבעי כפתור מקומיים |
| `.action-btn` / `.delete-btn` | מחלקות מקומיות | **כינויים לגאסי** ב־`_buttons.scss`, שעדיין בשימוש | בקוד חדש: `.btn-secondary` / `.btn-delete` | להוסיף שימושים חדשים |
| לשוניות | פסי לשוניות מקומיים (`.tabs`, ‏`mat-tab-group` בחלק מהמסכים) | ‏`app-tabs-frame` | הרכיב. בדיאלוג או במגירה: `nav.ui-tabs` | עיצוב לשוניות מקומי |
| תיבת סינון | ‏`.filters` / `.toolbar` מקומיים, ו־`<section class="more">` ל"סינון נוסף" | ‏`app-filter-panel` (+ `[expanded]`) | הרכיב | פאנל סינון מקומי |
| ניקוי סינון | כפתור טקסט "נקה" / "ניקוי" | כפתור אייקון `filter_alt_off` מובנה ב־`app-filter-panel` | ‏`(clear)` | כפתור ניקוי ידני בתוך התיבה |
| כפתור "סינון נוסף" | כפתור `filterActions` ידני בכל מסך, עם כיתוב קבוע | ‏`[moreToggle]` ב־`app-filter-panel` (סבב 4): "סינון נוסף" / "הסתר סינון" לפי `[expanded]` | ‏`[moreToggle]` + `(expandedChange)` | כפתור ידני, או משתנה נוסף לכיתוב |
| כרטיסיות "סיכום פעילות" (הורה) | ‏`.cards` / `.stat` מקומיים, בלי אייקון, עם צבע לערך | ‏`.ui-stat-grid` / `.ui-stat-card` עם אייקון (סבב 4) | המחלקות המשותפות | ‏`.stat` מקומי |
| טעינה | ‏`mat-spinner` / "טוען…" כטקסט / `.loading` מקומי | ‏`app-loading-panel` (הועבר מ־`waitlist/components` ל־`shared/components` ב־`2716566`) | הרכיב | ספינר מקומי |
| כרטיסיות מידע | ‏`.stat`, ‏`.kpi`, ‏`.summary-card` מקומיים, עם צבעי `--ink`/`--shade` | ‏`.ui-stat-grid` / `.ui-stat-card` + `tone-*` | המחלקות הגלובליות | צבע כיתוב או רקע מקומי |
| כפתור חזרה | ‏`button.link` / `.back` מקומי, חץ `arrow_back` | ‏`.ui-back-link` + `arrow_forward` | המחלקה | – |
| קישורי ניווט ו"בחירה" | קישור טקסט מקומי (`.heading a`, ‏`.wl-picker-child-action`) | ‏`.ui-back-link` עם `arrow_back` אחרי הטקסט (סבב 4) | ‏`.ui-back-link` | עיצוב קישור מקומי |
| טעינה ב"היום בחווה" | ‏`<p class="panel empty">טוענים…</p>` וטקסטים "טוענים יתרות…" / "בודקים דיווחים קודמים…" | ‏`app-loading-panel` (סבב 4) | הרכיב | טקסט טעינה |
| לשוניות "שיעורי היום" | ‏`.filters` מקומי (כפתורי pill בתוך `.panel`) | ‏`app-tabs-frame` (סבב 4) | הרכיב | ‏`.filters` מקומי |
| שדה חיפוש בחלון "הוספה לרשימת המתנה" | ‏`input.wl-picker-search` עם מסגרת מקומית | ‏`label.ui-search.ui-search--lg` (סבב 4) | ‏`.ui-search` | ‏input עם מסגרת מקומית |
| אייקונים | פונט Material Icons מ־CDN / Roboto | ‏`material-symbols` (חבילה) + `material-icons` מקומי + `.ui-icon` | ‏`<span class="ui-icon">` | קישורי CDN חדשים |
| טוקנים של חוות | קבצי טוקנים ישנים (נמחקו ב־`0891c14`) | ‏`src/styles/tokens/farms/tokens-*.scss`, נטענים בזמן ריצה | קובץ חווה חדש באותה תבנית | שם חווה בקוד רכיב |
| הורה: רשימת המתנה | נתיב `parent/waitlist` → `waitlist-my.page` | הנתיב הוסר ב־`dde8369` | – | – |
| כפתורים ותגיות בצורת גלולה | ‏`border-radius: 20px / 999px` מקומי | ‏`--radius-btn` / `--radius-btn-icon` / `--radius-chip` (סבב 5) | הטוקנים | – |
| ‏Tooltip | ‏`matTooltipPosition` / `matTooltipClass="custom-tooltip"` / `title` מקומיים | ‏`uiTip` + ברירת מחדל מערכתית (סבב 5) | ‏`uiTip` | ‏`.custom-tooltip`, ‏`.wl-action-tooltip` |
| מחליף חודשי/שנתי, יומי/שבועי/חודשי, תקופות בכרטיס הילד | ‏`.mode-toggle`, ‏`.btn-group`, ‏`.periods` מקומיים | ‏`app-segmented` (סבב 5) | הרכיב | ‏`.mode-btn`, ‏`.periods` |
| חיווי טעינה בכפתורי רענון | אייקון מסתובב (`spin`), ‏`app-button-loading-content`, טקסט "בטעינה…" | פרסות (`btn-busy-icon`, סבב 5) | ‏`.is-busy` | ‏`requests-spin`, ‏`.tb-icon.spinning` |
| היסטוריית שליחות | שורות `button.message-row` | ‏`app-data-table` (סבב 5, פיילוט) | הרכיב | ‏`.message-row` |

### 9.1 מימושים ישנים שעדיין בשימוש

| מה | איפה | מצב |
|---|---|---|
| כפתור חזרה שאינו `.ui-back-link` | ‏`secretary-parent-billing` ("חזרה לרשימה", `class="link"`), ‏`intake-form-editor.html` (היסטוריה), ‏`quick-appointment.component.html` ("חזרה לכל ההשלמות"). ("חזרה להיסטוריית שליחות" הוסב בסבב 6ב) | טרם הוסבו |
| ‏`nav.ui-tabs` עצמאי | ‏`parent-intakes`, ‏`instructor-intakes`, ‏`quick-appointment`, מגירת סוס, מגירת רוכב | מכוון (דיאלוגים ומגירות) |
| ‏`.action-btn` / `.delete-btn` | מסכים ישנים | כינוי תואם, נשמר |
| כפתורי פעולה עם `app-button-loading-content` (ספינר) | ‏"שיבוץ" ו"שליחת הצעה" ב־`secretary-offers-management`, ‏`request-matching-dialog`, ‏`matching-results` | מכוון: אלה לא כפתורי רענון (סבב 5) |
| ספינרים מקומיים | חידוש אוטומטי בחיובים, שמירת הערות | לא בתחום סבב 5 |
| טבלאות מקומיות | כל הטבלאות מלבד שלוש הטבלאות של מסך יצירת קשר | יוסבו בהדרגה ל־`app-data-table` ([12.25](#ch12)) |
| כפתורים גבוהים מהגובה הסטנדרטי | אינטקים (43px), הגדרות מדריך (42 / 46px), ‏`topic-picker` בהגדרות החווה (41px), "ניסיון נוסף" באינטקים של ההורה (43px) | כללים מקומיים; מחוץ לתחום סבב 6ב ([4.12](#c-buttons)) |
| חיפוש וספירה מלאים בהיסטוריית השליחות | ‏`parentMessaging` (`history`) מחזיר עמודים של 25 בלי חיפוש, בלי תאריכים ובלי ספירה כוללת | דורש שינוי בצד השרת ואישור ([4.22](#c-messages)) |
| ‏`instructor-settings.html` | ‏`src/app/pages/instructor-settings/` | הקובץ בקידוד UTF-16, ולכן לא נסרק בהוספת `uiTip` בסבב 5 |
| קבצי `waitlist-my.page.*` | ‏`src/app/pages/waitlist/` | הקבצים קיימים, אבל אין להם נתיב (ראו [פרק 12](#ch12)) |
| ‏`select` גלובלי עם `!important` | ‏`_forms.scss` | ירושה מ־`styles.scss` הישן |

---

<a id="ch10"></a>
## 10. פתרון תקלות

### 10.1 עבודה עם Chrome DevTools

1. לחיצה ימנית על הרכיב ← **Inspect**.
2. בלשונית **Styles**:
   - הכללים מסודרים מהספציפי ביותר לכללי ביותר;
   - כלל עם קו חוצה נדרס;
   - ליד כל כלל מופיע שם הקובץ: `styles.css` לגלובלי, או `<component>.scss` במצב פיתוח.
3. בלשונית **Computed**:
   - מחפשים את המאפיין, למשל `color`;
   - פותחים את החץ ורואים מאיזה כלל הגיע הערך הסופי.
4. מאפיין `_ngcontent-xxx` על אלמנט = הכלל המקומי של הרכיב. כלל מקומי כזה גובר על כלל גלובלי באותה ספציפיות.
5. בדיקת משתנה: בלשונית Styles של `html` רואים את כל `--color-*`. אפשר לשנות ערך זמנית ולראות את ההשפעה.
6. טוקנים של חווה: ב־**Elements**, בתוך `<head>`, מחפשים `<link id="tenant-tokens">` ובודקים את שם הקובץ.
7. גודל מסך: **Toggle device toolbar** (‏Ctrl+Shift+M). בודקים ב־390, ‏1366, ‏1536 ו־1920.
8. גלילה אופקית: בקונסול מריצים את הקוד הבא:

   ```js
   [...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1)
   ```

### 10.2 תקלות נפוצות

| בעיה | סיבה נפוצה | איך מאתרים | פתרון |
|---|---|---|---|
| לדפדפן יש פס גלילה חיצוני (ה־`body` נגלל) | אלמנט מחוץ ל־`.body-layout` (כמו שורת הקישורים שהוסרה), או אלמנט `absolute` שה־containing block שלו הוא `.main-content` ולא `.content-area` (עוגני focus-trap של `mat-sidenav`) | ‏`document.scrollingElement.scrollHeight - innerHeight`; לחפש אלמנטים `absolute` ש־`offsetParent` שלהם הוא `main.main-content` | לא להוסיף אלמנטים אחרי `.body-layout`. ‏`.main-content { overflow: clip }` כבר קיים — לא להחליף ל־`hidden` ולא להסיר. ראו [2.1](#ch2) |
| רצועה לבנה בצד שמאל בתוך טבלה | ‏`scrollbar-gutter: stable` בתוך אזור גלילה של טבלה (שומר מקום לפס גם בלי גלילה) | ‏`offsetWidth − clientWidth − גבולות` של אזור הגלילה כשאין גלילה | לא להוסיף `scrollbar-gutter` לטבלאות. ‏`.ui-table-scroll` משתמש ב־`scrollbar-width: thin`. ראו [4.21](#c-table) |
| כפתור פעולה גבוה מ־37px | כלל מקומי (`button { min-height }`, ‏`padding` אנכי) או כפתור Material עם גובה מקומי | ‏Computed של `min-height` / `height` | להסיר את הכלל המקומי; הגובה מגיע מ־`--btn-height` ([4.12](#c-buttons)) |
| חיווי טעינה של אזור אחד מופיע באזור אחר / טעינה חוזרת בכל מעבר לשונית | דגל טעינה כללי אחד (`busy`) ופונקציית טעינה שמאפסת את הרשימה בכל לחיצה | ספירת הקריאות לשרת בכל מעבר; טקסט רכיב הטעינה | מצב טעינה לכל אזור (`idle/loading/ready/error`), טעינה פעם אחת ושימוש חוזר בבקשה הפעילה ([4.22](#c-messages)) |
| שדה בסינון גבוה מהאחרים (42 / 45px) או כותרת שדה בגודל אחר | כלל כללי של המסך (`select { min-height }`, ‏`span { font-size }`) | ‏Computed של השדה: איזה כלל קובע את `min-height` | לא לתקן במסך — הגובה נאכף ב־`_search-filter.scss`. אם כלל מקומי עדיין גובר, להסיר אותו |
| החצים ברכיב הנגישות השחור (נגיש לי) חסרים | ‏`nl_dir` חסר, והרכיב מבקש `/nl-files/…` | ‏Network: בקשות `sprite.png` עם 404 | ‏`var nl_dir = "/assets/nl-files/";` ב־`index.html` (קיים מסבב 6א) |
| ריווח המסך שונה מ"ילדים בחווה" | ‏`:host { padding }`, ‏`max-width` או `margin` מקומי, או עוטף עם ריווח | ‏Computed ← `padding` / `margin` של הילד הראשון של `.content-area` | למחוק את הריווח המקומי |
| התוכן "קופץ" כמה פיקסלים אחרי שהנתונים נטענים, או שמסכים קצרים וארוכים לא מיושרים | הופעת פס גלילה ב־`.content-area` מצמצמת את הרוחב. **דוגמה אמיתית (לפני סבב 4):** ב־26 מתוך 46 מסכים הכותרת זזה 10px, למשל ברשימת המתנה, ניהול חיובים, תשלומים והוספת שירות לסוס | ב־DevTools: ‏`offsetWidth - clientWidth` של `.content-area`. ב־Playwright: להפעיל עם `ignoreDefaultArgs: ['--hide-scrollbars']`, אחרת פס הגלילה לא קיים | ‏`scrollbar-gutter: stable` כבר קיים ב־`_page-shell.scss`. לא לבטל אותו, ולא להוסיף `overflow` לעוטף ראשי של מסך |
| אייקון הכותרת נמוך יותר במסך מסוים | אזור הכפתורים גבוה יותר (משפט עדכון, איור), והאייקון ממורכז אנכית | השוואת `top` של `.ui-page-head__symbol` | תוקן בסבב 4 (`align-self: flex-start`). לא להחזיר `align-self: center` לאייקון |
| כפתורים או שדות זזים מעט בטעינה הראשונה | פונט האייקונים עוד לא נטען, ושם האייקון מוצג כמילה רחבה | ‏Performance ← Layout Shift ← מקור `span.ui-icon` | תוקן בסבב 4 (`.ui-icon { width: 1em }`). ל־`<i class="material-icons">` אין את הרוחב הזה, ולכן משתמשים ב־`.ui-icon` |
| כיתוב הכרטיסייה בצבע אחר | כלל מקומי `button { color: inherit }` גבר על `.ui-stat-card` | ‏Computed ← `color` מראה כלל עם `[_ngcontent]` | למחוק את הכלל המקומי. **דוגמה אמיתית:** בטיפול בתביעות הכיתוב יצא `rgb(25, 61, 48)` במקום `--color-text`. תוקן בסבב 3 ונוספה ספציפיות ב־`.ui-stat-grid > .ui-stat-card` |
| עיצוב טבלה נעלם אחרי ניקוי SCSS | בלוקים מקומיים נמחקו יחד עם הקוד הכפול | השוואה מול `git show <commit>:<file>` | לשחזר את הבלוקים. **דוגמה:** ניהול הצעות (22 בלוקים) וטיפול בתביעות (כ־59 שורות) שוחזרו בסבב 3 |
| התוכן נחתך בתוך המסגרת | ‏`overflow: hidden` במסגרת, ותוכן רחב | ‏Computed ← `overflow` | ‏`app-tabs-frame [flush]` או `overflow-x: auto` על עוטף הטבלה. **דוגמה:** מסגרת הקופות בתביעות |
| חיפוש עצמאי מאבד עיצוב | מחלקה מקומית (`.find`) שלא יורשת מ־`%search` | ‏Styles ריק לאלמנט | ‏`@extend %search` או `class="ui-search"`. **דוגמה:** "מעבר לילד אחר" בכרטיס הילד, שוחזר בסבב 3 |
| עיצוב המסך לא חל כלל | הסלקטור הראשי ב־SCSS לא תואם למחלקה ב־HTML | חיפוש המחלקה של העוטף ב־Elements והשוואה ל־SCSS | לתקן את הסלקטור. **דוגמה:** ‏`guide.component.scss` השתמש ב־`.parent-home` במקום `.instructor-home` |
| רכיב הטעינה מוצג מעל תיבת הסינון | סדר שגוי ב־HTML | בדיקת סדר האלמנטים | סינון ← טעינה ← טבלה. **דוגמה:** מחליפים חיצוניים |
| ה־placeholder נחתך | שדה צר מדי | ‏Computed ← `width` של `.ui-filter-field` | ‏`ui-filter-field--wide`. **דוגמה:** מדריכים וחיובים |
| גלילה אופקית של כמה פיקסלים במובייל | תוכן ארוך בלי `max-width` או `ellipsis` | סקריפט הקונסול בסעיף 10.1 | ‏`max-width: 100%` + `text-overflow: ellipsis`. **דוגמה:** תגית ילד ב"מערכת שיעורים" (הורה), ‏4px ב־390 |
| אין חיווי פרסות בכפתור רענון | החיווי חל רק על `> .ui-icon` | ‏Elements: האייקון הוא `mat-icon` או `i`, או שאינו ילד ישיר של הכפתור | להשתמש ב־`<span class="ui-icon">` ישירות בכפתור |
| כפתור רענון נשאר "בטעינה" אחרי שגיאה | הדגל לא אופס | הדגל ב־TS | לאפס ב־`finally` |
| חלון הגדרת העמודות לא נסגר ב־Esc הראשון | ‏Tooltip פתוח על כפתור בחלון | – | מטופל ברכיב (Esc בתוך החלון). אם מוסיפים חלון CDK דומה, להאזין ל־Esc בחלון עצמו |
| ‏`mat-select` או תפריט צף מתחת לדיאלוג | ‏z-index | Elements ← `.cdk-overlay-container` | כבר מוגדר ב־`_material.scss`. לא לדרוס מקומית |
| צבע לא מתעדכן לחווה | הצבע כתוב בקוד, או שקובץ הטוקנים של החווה לא נטען | ‏`<link id="tenant-tokens">`, וחיפוש `#` בקובץ | להשתמש ב־`var(--color-…)`. לוודא שהקובץ קיים ב־`angular.json` עם `inject:false` |
| אזהרת budget ב־build | קובץ SCSS מקומי גדול מ־30kB | הודעת ה־build | לפצל, או להעביר עיצוב משותף לתשתית. כרגע 2 אזהרות קיימות |
| ‏`::ng-deep` לא עובד או דולף | ‏`::ng-deep` בלי `:host` לפניו דולף לכל האתר | חיפוש בקוד | לכתוב `:host ::ng-deep .x`, או להשתמש במחלקה גלובלית |

---

<a id="ch11"></a>
## 11. רשימת בדיקה לפני שמירת שינוי

**מבנה**

- [ ] ‏`app-page-header` עם `icon` זהה לתפריט הצד, ‏`title` ו־`subtitle`.
- [ ] אין `:host { padding }`, ‏`max-width` או `margin` חיצוני במסך.
- [ ] כפתורים ב־`headerActions`. הראשי (`btn-add` / `btn-primary`) אחרון, ומשניים `btn-secondary`.
- [ ] כרטיסיות ב־`.ui-stat-grid` / `.ui-stat-card`. לחיצות כ־`button` עם `aria-pressed`. בלי צבע כיתוב מקומי.
- [ ] לשוניות ב־`app-tabs-frame`. התוכן בתוך המסגרת, ופעולות ב־`tabsActions`.
- [ ] סינון ב־`app-filter-panel`. ‏`[active]` לא סופר ברירות מחדל, ו־`(clear)` מחזיר את ברירות המחדל.
- [ ] טעינה ב־`app-loading-panel`, מתחת לסינון ובמקום הטבלה. בסיום מוצגת טבלה או "אין נתונים".
- [ ] חזרה ב־`.ui-back-link` + `arrow_forward`.
- [ ] כפתור אייקון: `aria-label` + `uiTip`. בלי `title` ובלי `matTooltipPosition` מקומי.
- [ ] כפתור רענון: ‏`btn-refresh` + `span.ui-icon` + `[class.is-busy]` + `[attr.aria-busy]` + `[disabled]`, והדגל מתאפס ב־`finally`.
- [ ] מעבר בין תצוגות: ‏`app-segmented`.
- [ ] טבלה חדשה: ‏`app-data-table` ([4.21](#c-table)).

**עיצוב**

- [ ] רק `var(--color-…)`, בלי `#hex`, ‏`rgb()` או שמות צבעים.
- [ ] אין שם חווה בקוד.
- [ ] אין `!important` חדש (אם חייבים, להוסיף הערה עם הסיבה).
- [ ] אין `::ng-deep` בלי `:host`.
- [ ] רדיוס מהטוקנים (`--radius-btn`, ‏`--radius-btn-icon`, ‏`--radius-chip`, ‏`--radius-table`), בלי `999px` / `20px` לכפתורים ותגיות.

**בדיקה**

- [ ] רוחב 1920, ‏1536, ‏1366 ו־390: בלי גלילה אופקית ובריווח זהה ל"ילדים בחווה".
- [ ] מדידה אוטומטית (Playwright): להפעיל את הדפדפן עם `ignoreDefaultArgs: ['--hide-scrollbars']`, ולמדוד במהלך הטעינה ולא רק בסופה (השהיה מבוקרת של תשובות הנתונים). אחרת תזוזות של פס הגלילה לא נראות.
- [ ] מקלדת: Tab מגיע לכל כפתור, עם טבעת פוקוס.
- [ ] ‏`npx ng build --configuration production` עובר. מותרות רק 3 אזהרות ה־budget הקיימות (`schedule.scss`, ‏`secretary-schedule.scss`, ‏`secretary-children.component.scss`).
- [ ] ‏`npx ng test`: ידועות 10 שגיאות קומפילציה קיימות בקובצי spec שאינן קשורות לעיצוב. לוודא שלא נוספו חדשות.
- [ ] ‏`git diff --check` נקי.
- [ ] **לא** שונתה פונקציונליות. השינוי חזותי בלבד.

**תיעוד**

- [ ] רכיב משותף חדש או קלט חדש: לעדכן את [פרק 4](#ch4) ואת [פרק 3](#ch3).
- [ ] משתנה חדש: לעדכן את [פרק 6](#ch6).
- [ ] מסך חדש: לעדכן את [פרק 8](#ch8).
- [ ] לעדכן בראש המסמך את "תאריך עדכון" ואת "קומיט אחרון".

---

<a id="ch12"></a>
## 12. הערות והמלצות להמשך

> הבעיות כאן **תועדו ולא תוקנו**. אין לראות בהן תיקונים שבוצעו.
>
> מה שתוקן בסבב 4 מתואר בפרקים 4–5 ו־8 ולא ברשימה הזו. שורות 12.20–12.23 נוספו בסבב 4, מממצאי הבדיקות שלו.

| # | בעיה | איפה | השפעה | המלצה |
|---|---|---|---|---|
| 12.1 | ~~אייקון הרענון לא מסתובב~~ **טופל בסבב 5** (פרסות) | ‏`claims-page` ו־`secretary-parent-billing` (`<mat-icon>`), ‏`secretary` (`<i class="material-icons">`) | חזותית: אין חיווי טעינה על הכפתור | להחליף ל־`<span class="ui-icon">`, או להרחיב את `btn-refresh` |
| 12.2 | ערך `red` בטוקן החווה | ‏`tokens-toranto_farm.scss`: ‏`--color-bg-gradient-start: red;` | רקע אדום בגרדיאנט אצל החווה הזו | לבדוק אם זה מכוון, ואם לא להחליף בצבע מהפלטה |
| 12.3 | ממשקים לא בשימוש | ‏slot ‏`headerSubtitle`, ‏`filterFooter`, הקלטים `columns` / `resultText` / `showClear`, ‏`--narrow`, ‏`ui-search-input` | קוד מת, מבלבל | להשאיר ולתעד, או להסיר בסבב ניקוי |
| 12.4 | ניסוח לא אחיד: "יצוא" / "ייצוא" | כפתורי ייצוא בכמה מסכים | עקביות טקסטואלית | לבחור נוסח אחד |
| 12.5 | צבעים קשיחים ב־TS וב־HTML | ‏`instructor-schedule` (25), ‏`secretary-schedule` (14) צבעי לוח. ‏`#4dabf7` במדריכים. ‏`#f3f6e9` ב־parent-schedule | לא מתעדכנים לפי חווה | להעביר למשתנים, או לקרוא `getComputedStyle` |
| 12.6 | שימוש כבד ב־`!important` ו־`::ng-deep` | ‏359 × `!important` ב־27 קבצים (בעיקר schedule: 86, ‏independent-horses: 55, ‏secretary-horses: 38). ‏54 × `::ng-deep` ב־6 קבצים | קשה לדרוס ולתחזק | לצמצם בהדרגה |
| 12.7 | ‏`select` גלובלי עם `!important` | ‏`_forms.scss` | דורס כל `select` | לבדוק אם אפשר להסיר |
| 12.8 | רדיוס קשיח ברכיב הטעינה | ‏`loading-panel.component.scss` ‏(18px) | חריגה מהמשתנים | ‏`var(--radius-lg)` או משתנה ייעודי |
| 12.9 | אין תשתית לשדות תאריך | כל מסך מעצב בעצמו (`input type="date"` / `month`) | חוסר אחידות | להוסיף mixin או מחלקה |
| 12.10 | אין רכיב "ללא נתונים" | מומש מקומית בכל מסך | חוסר אחידות | רכיב `app-empty-state` |
| 12.11 | כפתורי חזרה לא אחידים | 4 מקומות ([9.1](#ch9)) | חזותית | הסבה ל־`.ui-back-link` |
| 12.12 | קבצים בלי נתיב | ‏`src/app/pages/waitlist/waitlist-my.page.*` (הנתיב הוסר ב־`dde8369`) | קוד מת | למחוק או להחזיר נתיב, בהחלטה מוצרית |
| 12.13 | תיקייה ריקה | ‏`src/app/shared/components/waitlist-styles/` (לא במעקב Git) | אין | למחוק מקומית |
| 12.14 | שני דיאלוגי אישור | ‏`shared/components/confirm-dialog` ו־`secretarial-requests-page/confirm-dialog.component.ts` | כפילות | לאחד |
| 12.15 | חריגת budget | ‏`schedule.scss` (36.85kB), ‏`secretary-schedule.scss` (33.61kB) ו־`secretary-children.component.scss` (30.44kB, חדש בסבב 5). הגבול: אזהרה ב־30kB | אזהרת build בלבד. בסבב 5 הגודל עלה כי מצבי הכפתור החדשים (active / selected / busy) מוגדרים ב־`btn-skin`, וכל רכיב שעושה `@extend %btn-*` מקבל עותק שלהם | לפצל את הקבצים, או להעביר כפתורים מקומיים למחלקות הגלובליות (`class="btn-secondary"`) במקום `@extend` |
| 12.16 | אין טעינה בלוח מדריך יחיד (שבוע / חודש) | ‏`schedule` | אין חיווי | להוסיף `app-loading-panel` (שינוי שחורג מנראות בלבד, דורש אישור) |
| 12.17 | נקודות שבירה בלי משתנים | ‏`1100` / `1023.98` / `1024` / `1000` / `720` / `360` מפוזרים | קשה לשנות | ‏mixin ‏`@include bp(md)` |
| 12.18 | מסכי admin וציבוריים לא הוסבו | ‏`/admin/*`, ‏`/platform/*`, ‏`/home` ועוד | אין מעטפת וכותרת אחידות | להחליט אם להחיל עליהם את התשתית |
| 12.19 | ‏`ng test` | 10 שגיאות קומפילציה קיימות בקובצי spec (ללא שינוי בסבב 5) | בדיקות לא רצות | לתקן בנפרד |
| 12.20 | הערת הצד בכותרת זזה כשהגופן Heebo נטען | בית הורה ובית מדריך (`ui-page-head__aside`) | הטקסט נשבר מחדש לשורות כשהגופן מתחלף. אייקון הכותרת והכותרת עצמה לא זזים | לשקול `font-display: optional` או preload לגופן. זה שינוי בטעינת הגופנים לכל המערכת, ולכן לא בוצע |
| 12.21 | מיקום חלופי של ה־tooltip לא נבדק בכפייה | כפתורי `ui-filter-clear` | אין. בפריסה האמיתית תמיד יש מקום מעל הכפתור (כותרת האתר בגובה 80px) | ‏Material עובר מתחת אוטומטית אם אין מקום. לבדוק אם ייווצר מסך בלי כותרת עליונה |
| 12.22 | כותרות כרטיסי הסיכום נשברות לשתי שורות ב־1366 | ‏`secretary-parent-offers` ("ממתינות לתשובה", "אושרו – ממתינות לטיפול") | חזותית בלבד. הכרטיסים נשארים בגובה אחיד (95px). המצב היה קיים גם קודם, כשהופיע פס גלילה | לשקול כותרות קצרות יותר או 4 כרטיסים בשורה ברוחב בינוני |
| 12.23 | שני כפתורי "סינון" שונים | ‏`secretary-children` ("סינון מתקדם", פותח חלון) מול billing / claims ("סינון נוסף", פותח שדות בתוך הפאנל) | מכוון: אלה שתי התנהגויות שונות | לא לאחד בלי החלטה מוצרית |
| 12.24 | אין שמירה **קבועה** של הגדרות עמודות | ‏`app-data-table` | מסבב 6א הסידור נשמר בזיכרון המסך ([4.21](#c-table) ז'), ומתאפס ביציאה מהמסך ובטעינה מלאה | חלופות: (א) ‏`localStorage` עם מפתח `table-cols:<tableId>:<schema>:<uid>` (מקומי למכשיר, בלי שינוי שרת); (ב) טבלת העדפות לפי משתמש וחווה ב־Supabase עם RLS (דורש שינוי סכמה והרשאות, לא בוצע); (ג) שמירה בפרופיל המשתמש. החיבור: ‏`[columnLayout]` + ‏`(columnLayoutChange)` |
| 12.25 | הסבת טבלאות נוספות | כל הטבלאות המקומיות | חוסר אחידות | להסב טבלה אחת בכל פעם לפי [4.21](#c-table), עם בדיקה של כל מצב (`details` / `readonly` / `actions`) |
| 12.26 | עיצוב הדוגמה (Farms-05) לא היה זמין בסבב 5 | הקבצים המצורפים לא נמצאו | המימוש לפי האפיון הכתוב | להשוות למסמך העיצוב כשיהיה זמין |
| 12.28 | **סבב 6ג:** אין סינון מלא להיסטוריית השליחות בצד השרת | ‏`parentMessaging` → ‏`history` | הסינון חל על ההודעות שנטענו ([4.22](#c-messages) ז') | פרמטרים `search` / `from` / `to` ו־`count()` בשרת (דורש אישור) |
| 12.29 | **סבב 6ג:** אינטייק חתום לא מוגדר | פרמטר הפריסה `PARENT_MESSAGING_SIGNED_INTAKE_COLUMN` (ריק כברירת מחדל) | התנאי "חסר אינטייק חתום" נכשל בשרת | הגדרה בפריסה + החלטה על אינטייק דיגיטלי / סרוק — משימה נפרדת |
| 12.30 | **סבב 6ג:** רשימת ההמתנה של ההורה | הנתיב `parent/waitlist` והקישור בתפריט הוסרו ב־`dde8369`; ‏master שיפר את הרכיב (שורות פרטים) | הרכיב קיים ולא נגיש | נדרש בירור עסקי: להחזיר נתיב וקישור או להסיר את הרכיב (מעדכן את 12.12) |
| 12.31 | **סבב 6ג:** כפתורי פעולה מקומיים בגבהים שונים | ראו [4.12](#c-buttons) — רשימת המדידות | חוסר אחידות | להסב למחלקות הגלובליות מסך אחר מסך |
| 12.32 | **סבב 6ג:** חריגות עיצוב שהגיעו מ־master במיזוג | ‏`instructor-dashboard.scss` (20 צבעים קשיחים), ‏`note-suggestions.component.ts` (5), ‏`secretarial-requests-page/instructor-message.ts` (4), חלון "בדיקת החיוב" בחיובים (סגנונות inline), ‏`.btn` מקומי בחיובים (42px), מסך הכניסה (שדות וכפתור 54px) | לא מתעדכנים לפי חווה / לא אחידים | להסב בסבב העיצוב של כל מסך |
| 12.33 | **סבב 6ג:** תצוגה מקדימה לפני כתיבת ההודעה | ‏`parentMessaging` → ‏`preview` | השרת שומר את הנושא והתוכן בתצוגה, ולכן הם נדרשים כבר לבדיקת נמענים | פיצול ל־`recipients` + ‏`preview` בזמן השליחה ([4.22](#c-messages) יב') — דורש שינוי ב־Functions ואישור |
| 12.34 | **סבב 6ג:** מסכים שטרם הותאמו | כל המסכים שלא היו בסבבים 1–6ג (ובכללם סוסים, מחליפים חיצוניים — הטופס הפנימי מוכן להם) | חוסר אחידות | סבבי עיצוב לפי מסך |
| 12.27 | חיתוך עמודה מתחת לעמודה הקבועה במובייל | ‏`app-data-table` בגלילה אופקית | העמודה הנגללת נחתכת בלי קו מפריד (לפי הדרישה "בלי קווים אנכיים") | אם יתברר כמבלבל, לשקול צל עדין רק בזמן גלילה |

---

<a id="ch13"></a>
## 13. אימות איכות התיעוד ומגבלות

| בדיקה | תוצאה |
|---|---|
| כל הקישורים היחסיים (`](../…)`) מצביעים לקובץ קיים | ‏✅ 767 קישורים ל־321 קבצים שונים (סבב 5). כולם קיימים (בדיקת סקריפט, 0 שבורים; לא כולל דוגמת התחביר `](../…)` בשורה זו) |
| עוגנים פנימיים (`](#…)`) קיימים במסמך | ‏✅ 94 קישורים פנימיים (סבב 5). כולם מצביעים לעוגן קיים |
| שמות רכיבים, קלטים ו־slots תואמים לקוד | נבדק מול קובצי ה־TS של `page-header`, ‏`tabs-frame`, ‏`filter-panel` ו־`loading-panel` |
| מידע אישי, נתוני חוות אמיתיים ומפתחות | אין. הדוגמאות כתובות בנתונים כלליים. שמות קובצי הטוקנים של החוות מופיעים רק כנתיבי קבצים |
| ספירות השימוש (פרק 4) | חיפוש טקסט (`grep -l`) על `src/`, נכון ל־`dde8369` |

**מגבלות:**
- היסטוריית מימושי הביניים בין הקומיטים לא נשמרה בקומיטים, ולכן לא שוחזרה.
- נספח א׳ מתאר רק את המצב שבין נקודת הבסיס לקצה הענף.
- סיווג "מקור" בנספח מבוסס על רשימות הקבצים של כל קומיט. קובץ ששונה גם בעיצוב וגם במיזוג מסומן בשניהם.
- המדידות ב־5.19 נלקחו מבדיקות סבב 3. מדידות הפריסה והיציבות (5.1, ‏5.2א) עודכנו בסבב 4: ‏46 מסכים, עם פסי גלילה אמיתיים, ב־1366 / 1536 / 1920 / 390 ועם תפריט מכווץ.
- עמודת "שינויים שבוצעו" בפרק 8 מפורטת למסכים העיקריים. בשאר המסכים היא כללית.
- סבב 5: הבדיקות החזותיות רצו על הרכיבים האמיתיים בסביבת בדיקה מבודדת, עם נתונים סינתטיים ופסי גלילה אמיתיים (1366×768 עם תפריט פתוח ומכווץ, 1920×1080, ‏820×1180, ‏390×844). מצבי `readonly` ו־`actions` של הטבלה נבדקו במסך מעבדה שקיים רק בסביבת הבדיקה, כי עדיין אין מסך אמיתי שמשתמש בהם.

---

<a id="appA"></a>
## נספח א׳: כל הקבצים שנוספו, שונו או נמחקו בענף

**שינויי סבב 6ג** (מקומיים, מעל קומיט המיזוג `081736a`; לא בקומיט):

| קובץ / קבוצה | מה השתנה |
|---|---|
| [src/app/shared/components/inline-form/inline-form.component.ts](../src/app/shared/components/inline-form/inline-form.component.ts), ‏[src/styles/components/_inline-form.scss](../src/styles/components/_inline-form.scss), ‏[main.scss](../src/styles/main.scss) | **נוסף**: טופס פנימי ושדות `.ui-form-*` ([4.23](#c-inline-form)) |
| [src/styles/components/_surfaces.scss](../src/styles/components/_surfaces.scss) | ‏`.ui-item-card` ([4.24](#c-item-card)); מעטפת לשוניות שממלאת ו־`.ui-fill` ([4.3](#c-tabs)) |
| [src/app/shared/components/tabs-frame/tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) | קלט `fill` |
| [src/app/shared/components/data-table/](../src/app/shared/components/data-table/data-table.component.ts), ‏[_tables.scss](../src/styles/components/_tables.scss) | קו מפריד בכותרת, כיווץ אופציונלי, `fill` ([4.21](#c-table)) |
| [src/app/pages/messages/secretary-messages/](../src/app/pages/messages/secretary-messages/secretary-messages.html) | סדר אזורים, חיווי לתצוגה מקדימה, טבלת נמענים מתכווצת, אזור אישור ושליחה, ריווח, היסטוריה ממלאת ([4.22](#c-messages)) |
| [src/app/pages/secretary-arenas/](../src/app/pages/secretary-arenas/secretary-arenas.component.html) | טופס פנימי, כפתורים משותפים, שמירה מושבתת, כרטיסים, תגיות, ריחוף וסימון בעריכה |

**שינויי סבב 5** (מקומיים, מעל `3cabe05`; לא בקומיט):

| קובץ / קבוצה | מה השתנה |
|---|---|
| [src/app/shared/components/segmented/](../src/app/shared/components/segmented/segmented.component.ts) | **נוסף**: ‏`app-segmented` ([4.19](#c-segmented)) |
| [src/app/shared/components/data-table/](../src/app/shared/components/data-table/data-table.component.ts) | **נוסף**: ‏`app-data-table`, ‏`ColumnState`, ‏`uiCell`, חלון העמודות ([4.21](#c-table)) |
| [src/app/shared/directives/ui-tip.directive.ts](../src/app/shared/directives/ui-tip.directive.ts) | **נוסף**: ‏`uiTip` ו־`UI_TOOLTIP_DEFAULTS` ([4.15](#c-tooltip)) |
| [src/app/app.config.ts](../src/app/app.config.ts) | ‏`MAT_TOOLTIP_DEFAULT_OPTIONS` |
| [src/styles/tokens/_design.scss](../src/styles/tokens/_design.scss) | טוקני כפתורים, תגיות וטבלאות; ‏`--transition-fast` 0.15s; ‏`--control-height-sm` 32px |
| [src/styles/abstracts/_mixins.scss](../src/styles/abstracts/_mixins.scss), ‏[_placeholders.scss](../src/styles/abstracts/_placeholders.scss) | מצבי כפתור (active / selected / busy), ‏`btn-neutral`, ‏`btn-icon.is-danger`, תגיות בלי מסגרת ובפינות 6px, ‏`btn-busy-icon` (פרסות) |
| [src/styles/components/](../src/styles/components/_buttons.scss) (`_buttons`, ‏`_surfaces`, ‏`_tables`, ‏`_overlays`, ‏`_search-filter`), ‏[_material.scss](../src/styles/vendors/_material.scss) | מחלקות חדשות (`.btn-neutral`, ‏`.btn-busy-icon`, ‏`.chip-brand`, ‏`.ui-table*`, ‏`.ui-colpanel*`), מראה ה־Tooltip, רדיוס כפתורי Material ודיאלוג האישור |
| ‏34 רכיבים (HTML + TS) | ‏`uiTip` לכפתורי אייקון, ושמות נגישים חסרים |
| כ־45 קובצי SCSS של מסכים | רדיוס מקומי של כפתורים ותגיות הוחלף בטוקנים |
| [monthly-summary](../src/app/pages/monthly-summary/monthly-summary.html), ‏[schedule](../src/app/custom-widget/schedule/schedule.html), ‏[secretary-children](../src/app/pages/secretary-children/secretary-children.component.html) | ‏`app-segmented` במקום מחליפים מקומיים |
| כפתורי רענון / חיפוש מחדש בכ־15 מסכים | ‏`span.ui-icon`, ‏`is-busy`, ‏`aria-busy`, טקסט קבוע ([4.20](#c-busy)) |
| [farm-settings.component.ts](../src/app/pages/farm-settings/farm-settings.component.ts) | דגל `refreshingHours` לכפתור הרענון של שעות הפעילות (עוטף את הטעינה הקיימת, בלי שינוי לוגיקה) |
| [secretary-messages](../src/app/pages/messages/secretary-messages/secretary-messages.html) | שלוש טבלאות: היסטוריית שליחות (סבב 5), נמענים בתצוגה מקדימה ובפרטי הודעה (סבב 6ב) |
| ‏`docs/UI_DESIGN_GUIDE.md` | המסמך הזה |

**שינויי סבב 4** (נשמרו בקומיט `3cabe05`; לא נוספו או נמחקו קבצים):

| קובץ | מה השתנה |
|---|---|
| [src/styles/base/_page-shell.scss](../src/styles/base/_page-shell.scss) | ‏`scrollbar-gutter: stable` ל־`.content-area` ([4.1](#ch4)) |
| [src/styles/components/_page-header.scss](../src/styles/components/_page-header.scss) | אייקון הכותרת והכותרות מיושרים לראש השורה ([4.2](#ch4)) |
| [src/styles/base/_icons.scss](../src/styles/base/_icons.scss) | רוחב קבוע `1em` ל־`.ui-icon`, כך שהאייקון לא משנה רוחב בזמן טעינת הגופן ([4.16](#ch4)) |
| [src/styles/components/_buttons.scss](../src/styles/components/_buttons.scss) | ‏`.ui-back-link`: גופן המערכת, ו־hover / focus כשהקישור בתוך שורה שלמה לחיצה ([4.14](#ch4)) |
| [src/styles/components/_search-filter.scss](../src/styles/components/_search-filter.scss) | ‏`.ui-search--lg` מודגש, כמו החיפוש בפאנל הסינון ([4.6](#ch4)) |
| [src/app/shared/components/filter-panel/filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) | כפתור "סינון נוסף" / "הסתר סינון" (`moreToggle`, ‏`moreCount`, ‏`expandedChange`), ו־tooltip "ניקוי סינון" מעל הכפתור ([4.5](#ch4)) |
| [src/app/pages/claims-page/claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) | הכפתור הידני הוחלף ב־`moreToggle` |
| [src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html) | הכפתור הידני הוחלף ב־`moreToggle` ו־`moreCount` |
| [src/app/pages/secretary-children/secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | ‏tooltip הניקוי מעל הכפתור (2 מקומות) |
| [src/app/pages/parent-activity-summary/parent-activity-summary.html](../src/app/pages/parent-activity-summary/parent-activity-summary.html) / [.scss](../src/app/pages/parent-activity-summary/parent-activity-summary.scss) | כרטיסי מידע עם אייקונים, בתשתית `ui-stat-*` ([4.11](#ch4)) |
| [src/app/pages/secretary/secretary.component.html](../src/app/pages/secretary/secretary.component.html) / [.ts](../src/app/pages/secretary/secretary.component.ts) / [.scss](../src/app/pages/secretary/secretary.component.scss) | בית מזכירה: ‏`app-loading-panel`, לשוניות "שיעורי היום" ב־`app-tabs-frame`, קישורים ב־`.ui-back-link` ([4.3](#ch4), [4.9](#ch4)) |
| [src/app/pages/waitlist/waitlist-board.page.html](../src/app/pages/waitlist/waitlist-board.page.html) / [.scss](../src/app/pages/waitlist/waitlist-board.page.scss) | דיאלוג "הוספה לרשימת המתנה": שדה `ui-search--lg`, ו"בחירה" ב־`.ui-back-link` |
| [docs/UI_DESIGN_GUIDE.md](UI_DESIGN_GUIDE.md) | עדכון המסמך הזה |

**מקור הנתונים (מכאן והלאה):** `git diff --name-status -M ee2ac40 UI-Design`. סך הכול 315 רשומות.

**עמודת "מקור":**
- **עיצוב**: הקובץ שונה באחד מקומיטי העיצוב (`0891c14`, `fe45704`, `2716566`, `dde8369`).
- **מיזוג waitlist**: הקובץ הגיע או שונה בענף הפונקציונלי `feature/waitlist` (קומיט המיזוג `48f2887`).
- **עיצוב + מיזוג waitlist**: שניהם, כלומר קובץ שנוצר בענף הפונקציונלי ואחר כך הוסב לעיצוב.

**עמודת "תפקיד":** סיווג אוטומטי לפי סוג הקובץ.

**קבצי `.css` שנמחקו:** ברוב המקרים Git מזהה אותם כ"שם שונה" ל־`.scss`. כשהתוכן השתנה מעבר לסף הזיהוי, הם מופיעים כ"נמחק", וקובץ `.scss` חדש מופיע באותה תיקייה.

**angular.json/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [angular.json](../angular.json) | שונה | עיצוב | הגדרות / אחר |

**functions/src/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [functions/src/automaticMatching.ts](../functions/src/automaticMatching.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [functions/src/email-builders/send-parent-offer-email.ts](../functions/src/email-builders/send-parent-offer-email.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [functions/src/index.ts](../functions/src/index.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |
| [functions/src/notifyParentOffer.ts](../functions/src/notifyParentOffer.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |

**package-lock.json/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [package-lock.json](../package-lock.json) | שונה | עיצוב | הגדרות / אחר |

**package.json/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [package.json](../package.json) | שונה | עיצוב | הגדרות / אחר |

**src/app/admin/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/admin/admin-billing/admin-billing.html](../src/app/admin/admin-billing/admin-billing.html) | שונה | עיצוב | תבנית |
| [src/app/admin/admin-billing/admin-billing.scss](../src/app/admin/admin-billing/admin-billing.scss) | שם שונה (מ־`src/app/admin/admin-billing/admin-billing.css`) | עיצוב | עיצוב מקומי |
| [src/app/admin/admin-billing/admin-billing.ts](../src/app/admin/admin-billing/admin-billing.ts) | שונה | עיצוב | לוגיקה / רכיב |
| `src/app/admin/agreements-admin.component/agreements-admin.component.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/admin/agreements-admin.component/agreements-admin.component.html](../src/app/admin/agreements-admin.component/agreements-admin.component.html) | שונה | עיצוב | תבנית |
| [src/app/admin/agreements-admin.component/agreements-admin.component.scss](../src/app/admin/agreements-admin.component/agreements-admin.component.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/admin/agreements-admin.component/agreements-admin.component.ts](../src/app/admin/agreements-admin.component/agreements-admin.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/admin/platform-login.ts](../src/app/admin/platform-login.ts) | שונה | עיצוב | לוגיקה / רכיב |

**src/app/app.routes.ts/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/app.routes.ts](../src/app/app.routes.ts) | שונה | עיצוב + מיזוג waitlist | לוגיקה / רכיב |

**src/app/appointment-scheduler/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/appointment-scheduler/appointment-scheduler.component.html](../src/app/appointment-scheduler/appointment-scheduler.component.html) | שונה | עיצוב | תבנית |
| [src/app/appointment-scheduler/appointment-scheduler.component.scss](../src/app/appointment-scheduler/appointment-scheduler.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/appointment-scheduler/appointment-scheduler.component.ts](../src/app/appointment-scheduler/appointment-scheduler.component.ts) | שונה | עיצוב | לוגיקה / רכיב |

**src/app/billing/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/billing/one-time-payment/one-time-payment.component.html](../src/app/billing/one-time-payment/one-time-payment.component.html) | שונה | עיצוב | תבנית |
| [src/app/billing/one-time-payment/one-time-payment.component.scss](../src/app/billing/one-time-payment/one-time-payment.component.scss) | שונה | עיצוב | עיצוב מקומי |

**src/app/consents/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| `src/app/consents/child-consents.component/child-consents.component.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/consents/child-consents.component/child-consents.component.scss](../src/app/consents/child-consents.component/child-consents.component.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/consents/child-consents.component/child-consents.component.ts](../src/app/consents/child-consents.component/child-consents.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| `src/app/consents/consent-modal.component/consent-modal.component.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/consents/consent-modal.component/consent-modal.component.scss](../src/app/consents/consent-modal.component/consent-modal.component.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/consents/consent-modal.component/consent-modal.component.ts](../src/app/consents/consent-modal.component/consent-modal.component.ts) | שונה | עיצוב | לוגיקה / רכיב |

**src/app/custom-widget/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/custom-widget/schedule/instructor-agenda.html](../src/app/custom-widget/schedule/instructor-agenda.html) | שונה | עיצוב | תבנית |
| [src/app/custom-widget/schedule/instructor-agenda.scss](../src/app/custom-widget/schedule/instructor-agenda.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/custom-widget/schedule/instructor-agenda.ts](../src/app/custom-widget/schedule/instructor-agenda.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/custom-widget/schedule/schedule.html](../src/app/custom-widget/schedule/schedule.html) | שונה | עיצוב | תבנית |
| [src/app/custom-widget/schedule/schedule.scss](../src/app/custom-widget/schedule/schedule.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/custom-widget/schedule/schedule.ts](../src/app/custom-widget/schedule/schedule.ts) | שונה | עיצוב | לוגיקה / רכיב |

**src/app/independent-signup/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/independent-signup/independent-signup.component.html](../src/app/independent-signup/independent-signup.component.html) | שונה | עיצוב | תבנית |
| [src/app/independent-signup/independent-signup.component.scss](../src/app/independent-signup/independent-signup.component.scss) | שונה | עיצוב | עיצוב מקומי |

**src/app/layout/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/layout/layout.html](../src/app/layout/layout.html) | שונה | עיצוב | תבנית |
| [src/app/layout/layout.scss](../src/app/layout/layout.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/layout/layout.ts](../src/app/layout/layout.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |

**src/app/logout-confirmation/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/logout-confirmation/logout-confirmation.scss](../src/app/logout-confirmation/logout-confirmation.scss) | שונה | עיצוב | עיצוב מקומי |

**src/app/pages/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/pages/Notes/note.component.html](../src/app/pages/Notes/note.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/Notes/note.component.scss](../src/app/pages/Notes/note.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/accessibility/accessibility.component.scss](../src/app/pages/accessibility/accessibility.component.scss) | שם שונה (מ־`src/app/pages/accessibility/accessibility.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/accessibility/accessibility.component.ts](../src/app/pages/accessibility/accessibility.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/add-child-wizard/add-child-wizard.component.html](../src/app/pages/add-child-wizard/add-child-wizard.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/add-child-wizard/add-child-wizard.component.scss](../src/app/pages/add-child-wizard/add-child-wizard.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/availability-tab/availability-tab.html](../src/app/pages/availability-tab/availability-tab.html) | שונה | עיצוב | תבנית |
| [src/app/pages/availability-tab/availability-tab.scss](../src/app/pages/availability-tab/availability-tab.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/availability-tab/availability-tab.ts](../src/app/pages/availability-tab/availability-tab.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/booking/booking.component.scss](../src/app/pages/booking/booking.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/child-terms-sign/child-terms-sign.component.html](../src/app/pages/child-terms-sign/child-terms-sign.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/child-terms-sign/child-terms-sign.component.scss](../src/app/pages/child-terms-sign/child-terms-sign.component.scss) | שם שונה (מ־`src/app/pages/child-terms-sign/child-terms-sign.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/child-terms-sign/child-terms-sign.component.ts](../src/app/pages/child-terms-sign/child-terms-sign.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/claims-page/claims-page.component.html](../src/app/pages/claims-page/claims-page.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/claims-page/claims-page.component.scss](../src/app/pages/claims-page/claims-page.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/claims-page/claims-page.component.ts](../src/app/pages/claims-page/claims-page.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/farm-settings/farm-settings.component.html](../src/app/pages/farm-settings/farm-settings.component.html) | שונה | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/farm-settings/farm-settings.component.scss](../src/app/pages/farm-settings/farm-settings.component.scss) | שונה | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/farm-settings/farm-settings.component.ts](../src/app/pages/farm-settings/farm-settings.component.ts) | שונה | עיצוב + מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.html](../src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.scss](../src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/guide/guide.component.html](../src/app/pages/guide/guide.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/guide/guide.component.scss](../src/app/pages/guide/guide.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/guide/guide.component.ts](../src/app/pages/guide/guide.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/home/home.component.scss](../src/app/pages/home/home.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-details/independent-details.component.html](../src/app/pages/independent-details/independent-details.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/independent-details/independent-details.component.scss](../src/app/pages/independent-details/independent-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-details/independent-details.component.ts](../src/app/pages/independent-details/independent-details.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/independent-home/independent-home.component.html](../src/app/pages/independent-home/independent-home.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/independent-home/independent-home.component.scss](../src/app/pages/independent-home/independent-home.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-home/independent-home.component.ts](../src/app/pages/independent-home/independent-home.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/independent-horses/independent-horses.component.html](../src/app/pages/independent-horses/independent-horses.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/independent-horses/independent-horses.component.scss](../src/app/pages/independent-horses/independent-horses.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-horses/independent-horses.component.ts](../src/app/pages/independent-horses/independent-horses.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/independent-my-services/independent-my-services.html](../src/app/pages/independent-my-services/independent-my-services.html) | שונה | עיצוב | תבנית |
| [src/app/pages/independent-my-services/independent-my-services.scss](../src/app/pages/independent-my-services/independent-my-services.scss) | שם שונה (מ־`src/app/pages/independent-my-services/independent-my-services.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-my-services/independent-my-services.ts](../src/app/pages/independent-my-services/independent-my-services.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/independent-rider-payments/independent-rider-payments.html](../src/app/pages/independent-rider-payments/independent-rider-payments.html) | שונה | עיצוב | תבנית |
| [src/app/pages/independent-rider-payments/independent-rider-payments.scss](../src/app/pages/independent-rider-payments/independent-rider-payments.scss) | שם שונה (מ־`src/app/pages/independent-rider-payments/independent-rider-payments.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-rider-payments/independent-rider-payments.ts](../src/app/pages/independent-rider-payments/independent-rider-payments.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/independent-service-request/independent-service-request.component.html](../src/app/pages/independent-service-request/independent-service-request.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/independent-service-request/independent-service-request.component.scss](../src/app/pages/independent-service-request/independent-service-request.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/independent-service-request/independent-service-request.component.ts](../src/app/pages/independent-service-request/independent-service-request.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/instructor-intakes/instructor-intakes.html](../src/app/pages/instructor-intakes/instructor-intakes.html) | שונה | עיצוב | תבנית |
| [src/app/pages/instructor-intakes/instructor-intakes.ts](../src/app/pages/instructor-intakes/instructor-intakes.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/instructor-intakes/intake-details.ts](../src/app/pages/instructor-intakes/intake-details.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/instructor-settings/instructor-settings.html](../src/app/pages/instructor-settings/instructor-settings.html) | שונה | עיצוב | תבנית |
| [src/app/pages/instructor-settings/instructor-settings.scss](../src/app/pages/instructor-settings/instructor-settings.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/instructor-settings/instructor-settings.ts](../src/app/pages/instructor-settings/instructor-settings.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/login/login.component.html](../src/app/pages/login/login.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/login/login.component.scss](../src/app/pages/login/login.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.scss](../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/messages/parent-messages/parent-messages.html](../src/app/pages/messages/parent-messages/parent-messages.html) | שונה | עיצוב | תבנית |
| [src/app/pages/messages/parent-messages/parent-messages.scss](../src/app/pages/messages/parent-messages/parent-messages.scss) | שם שונה (מ־`src/app/pages/messages/parent-messages/parent-messages.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/messages/parent-messages/parent-messages.ts](../src/app/pages/messages/parent-messages/parent-messages.ts) | שונה | עיצוב | לוגיקה / רכיב |
| `src/app/pages/messages/secretary-messages/secretary-messages.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/pages/messages/secretary-messages/secretary-messages.html](../src/app/pages/messages/secretary-messages/secretary-messages.html) | שונה | עיצוב | תבנית |
| [src/app/pages/messages/secretary-messages/secretary-messages.scss](../src/app/pages/messages/secretary-messages/secretary-messages.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/pages/messages/secretary-messages/secretary-messages.ts](../src/app/pages/messages/secretary-messages/secretary-messages.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/monthly-summary/monthly-summary.html](../src/app/pages/monthly-summary/monthly-summary.html) | שונה | עיצוב | תבנית |
| [src/app/pages/monthly-summary/monthly-summary.scss](../src/app/pages/monthly-summary/monthly-summary.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/monthly-summary/monthly-summary.ts](../src/app/pages/monthly-summary/monthly-summary.ts) | שונה | עיצוב | לוגיקה / רכיב |
| `src/app/pages/parent-activity-summary/parent-activity-summary.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/pages/parent-activity-summary/parent-activity-summary.html](../src/app/pages/parent-activity-summary/parent-activity-summary.html) | שונה | עיצוב | תבנית |
| [src/app/pages/parent-activity-summary/parent-activity-summary.scss](../src/app/pages/parent-activity-summary/parent-activity-summary.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/pages/parent-activity-summary/parent-activity-summary.ts](../src/app/pages/parent-activity-summary/parent-activity-summary.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/parent-children/parent-children.html](../src/app/pages/parent-children/parent-children.html) | שונה | עיצוב | תבנית |
| [src/app/pages/parent-children/parent-children.scss](../src/app/pages/parent-children/parent-children.scss) | שם שונה (מ־`src/app/pages/parent-children/parent-children.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/parent-children/parent-children.ts](../src/app/pages/parent-children/parent-children.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/parent-details/parent-details.html](../src/app/pages/parent-details/parent-details.html) | שונה | עיצוב | תבנית |
| [src/app/pages/parent-details/parent-details.scss](../src/app/pages/parent-details/parent-details.scss) | שם שונה (מ־`src/app/pages/parent-details/parent-details.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/parent-details/parent-details.ts](../src/app/pages/parent-details/parent-details.ts) | שונה | עיצוב | לוגיקה / רכיב |
| `src/app/pages/parent-intakes/parent-intakes.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/pages/parent-intakes/parent-intakes.html](../src/app/pages/parent-intakes/parent-intakes.html) | שונה | עיצוב | תבנית |
| [src/app/pages/parent-intakes/parent-intakes.scss](../src/app/pages/parent-intakes/parent-intakes.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/pages/parent-intakes/parent-intakes.ts](../src/app/pages/parent-intakes/parent-intakes.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/parent-payments/parent-payments.component.html](../src/app/pages/parent-payments/parent-payments.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/parent-payments/parent-payments.component.scss](../src/app/pages/parent-payments/parent-payments.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/parent-payments/parent-payments.component.ts](../src/app/pages/parent-payments/parent-payments.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/privacy-policy/privacy-policy.component.scss](../src/app/pages/privacy-policy/privacy-policy.component.scss) | שם שונה (מ־`src/app/pages/privacy-policy/privacy-policy.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/privacy-policy/privacy-policy.component.ts](../src/app/pages/privacy-policy/privacy-policy.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/schedule/instructor-schedule/instructor-schedule.html](../src/app/pages/schedule/instructor-schedule/instructor-schedule.html) | שונה | עיצוב | תבנית |
| [src/app/pages/schedule/instructor-schedule/instructor-schedule.scss](../src/app/pages/schedule/instructor-schedule/instructor-schedule.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/schedule/instructor-schedule/instructor-schedule.ts](../src/app/pages/schedule/instructor-schedule/instructor-schedule.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.html](../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.scss](../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/schedule/parent-schedule/parent-schedule.html](../src/app/pages/schedule/parent-schedule/parent-schedule.html) | שונה | עיצוב | תבנית |
| [src/app/pages/schedule/parent-schedule/parent-schedule.scss](../src/app/pages/schedule/parent-schedule/parent-schedule.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/schedule/parent-schedule/parent-schedule.ts](../src/app/pages/schedule/parent-schedule/parent-schedule.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.html](../src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.html) | שונה | עיצוב | תבנית |
| [src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.scss](../src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html](../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html) | שונה | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.scss](../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.scss) | שונה | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts](../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/schedule/secretary-schedule/secretary-schedule.html](../src/app/pages/schedule/secretary-schedule/secretary-schedule.html) | שונה | עיצוב | תבנית |
| [src/app/pages/schedule/secretary-schedule/secretary-schedule.scss](../src/app/pages/schedule/secretary-schedule/secretary-schedule.scss) | שם שונה (מ־`src/app/pages/schedule/secretary-schedule/secretary-schedule.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/schedule/secretary-schedule/secretary-schedule.ts](../src/app/pages/schedule/secretary-schedule/secretary-schedule.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/schedule/secretary-schedule/staff-overview.scss](../src/app/pages/schedule/secretary-schedule/staff-overview.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-arenas/secretary-arenas.component.html](../src/app/pages/secretary-arenas/secretary-arenas.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-arenas/secretary-arenas.component.scss](../src/app/pages/secretary-arenas/secretary-arenas.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-arenas/secretary-arenas.component.ts](../src/app/pages/secretary-arenas/secretary-arenas.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-children/child-workspace.scss](../src/app/pages/secretary-children/child-workspace.scss) | שם שונה (מ־`src/app/pages/secretary-children/child-workspace.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-children/secretary-children.component.html](../src/app/pages/secretary-children/secretary-children.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-children/secretary-children.component.scss](../src/app/pages/secretary-children/secretary-children.component.scss) | שם שונה (מ־`src/app/pages/secretary-children/secretary-children.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-children/secretary-children.component.ts](../src/app/pages/secretary-children/secretary-children.component.ts) | שונה | עיצוב + מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/secretary-horses/secretary-horses.component.html](../src/app/pages/secretary-horses/secretary-horses.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-horses/secretary-horses.component.scss](../src/app/pages/secretary-horses/secretary-horses.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-horses/secretary-horses.component.ts](../src/app/pages/secretary-horses/secretary-horses.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-independent-riders/secretary-independent-riders.html](../src/app/pages/secretary-independent-riders/secretary-independent-riders.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-independent-riders/secretary-independent-riders.scss](../src/app/pages/secretary-independent-riders/secretary-independent-riders.scss) | שם שונה (מ־`src/app/pages/secretary-independent-riders/secretary-independent-riders.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-independent-riders/secretary-independent-riders.ts](../src/app/pages/secretary-independent-riders/secretary-independent-riders.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.scss](../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.scss) | שם שונה (מ־`src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.ts](../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.html](../src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.scss](../src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.scss) | שם שונה (מ־`src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.ts](../src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-instructors/secretary-instructors.component.html](../src/app/pages/secretary-instructors/secretary-instructors.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-instructors/secretary-instructors.component.scss](../src/app/pages/secretary-instructors/secretary-instructors.component.scss) | שם שונה (מ־`src/app/pages/secretary-instructors/secretary-instructors.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-instructors/secretary-instructors.component.ts](../src/app/pages/secretary-instructors/secretary-instructors.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| `src/app/pages/secretary-intakes/intake-form-editor.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/pages/secretary-intakes/intake-form-editor.html](../src/app/pages/secretary-intakes/intake-form-editor.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-intakes/intake-form-editor.scss](../src/app/pages/secretary-intakes/intake-form-editor.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-intakes/intake-form-editor.ts](../src/app/pages/secretary-intakes/intake-form-editor.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-intakes/secretary-intakes.html](../src/app/pages/secretary-intakes/secretary-intakes.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-intakes/secretary-intakes.scss](../src/app/pages/secretary-intakes/secretary-intakes.scss) | שם שונה (מ־`src/app/pages/secretary-intakes/secretary-intakes.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-intakes/secretary-intakes.ts](../src/app/pages/secretary-intakes/secretary-intakes.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-intakes/secretary-response-editor.scss](../src/app/pages/secretary-intakes/secretary-response-editor.scss) | שם שונה (מ־`src/app/pages/secretary-intakes/secretary-response-editor.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-intakes/secretary-response-editor.ts](../src/app/pages/secretary-intakes/secretary-response-editor.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-offers-management/secretary-offers-management.html](../src/app/pages/secretary-offers-management/secretary-offers-management.html) | נוסף | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/secretary-offers-management/secretary-offers-management.scss](../src/app/pages/secretary-offers-management/secretary-offers-management.scss) | נוסף | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/secretary-offers-management/secretary-offers-management.ts](../src/app/pages/secretary-offers-management/secretary-offers-management.ts) | נוסף | עיצוב + מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts](../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts](../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-parent-billing/credit-dialog.component.ts](../src/app/pages/secretary-parent-billing/credit-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-parent-billing/secretary-parent-billing.component.scss](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts](../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.scss](../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.scss) | שם שונה (מ־`src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.ts](../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-parents/secretary-parents.html](../src/app/pages/secretary-parents/secretary-parents.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-parents/secretary-parents.scss](../src/app/pages/secretary-parents/secretary-parents.scss) | שם שונה (מ־`src/app/pages/secretary-parents/secretary-parents.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-parents/secretary-parents.ts](../src/app/pages/secretary-parents/secretary-parents.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-payments/secretary-payments.component.html](../src/app/pages/secretary-payments/secretary-payments.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-payments/secretary-payments.component.scss](../src/app/pages/secretary-payments/secretary-payments.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-payments/secretary-payments.component.ts](../src/app/pages/secretary-payments/secretary-payments.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts](../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts](../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html](../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-rider-billing/secretary-rider-billing.component.scss](../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-rider-billing/secretary-rider-billing.component.ts](../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.scss](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.scss) | שם שונה (מ־`src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.ts](../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts](../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary-rider-services/secretary-rider-services.html](../src/app/pages/secretary-rider-services/secretary-rider-services.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary-rider-services/secretary-rider-services.scss](../src/app/pages/secretary-rider-services/secretary-rider-services.scss) | שם שונה (מ־`src/app/pages/secretary-rider-services/secretary-rider-services.css`) | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary-rider-services/secretary-rider-services.ts](../src/app/pages/secretary-rider-services/secretary-rider-services.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/pages/secretary/secretary.component.html](../src/app/pages/secretary/secretary.component.html) | שונה | עיצוב | תבנית |
| [src/app/pages/secretary/secretary.component.scss](../src/app/pages/secretary/secretary.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/pages/secretary/secretary.component.ts](../src/app/pages/secretary/secretary.component.ts) | שונה | עיצוב | לוגיקה / רכיב |

**src/app/parent-home/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| `src/app/parent-home/parent-home.css` | נמחק | עיצוב (הוחלף בקובץ `.scss` באותה תיקייה) | עיצוב מקומי |
| [src/app/parent-home/parent-home.html](../src/app/parent-home/parent-home.html) | שונה | עיצוב | תבנית |
| [src/app/parent-home/parent-home.scss](../src/app/parent-home/parent-home.scss) | נוסף | עיצוב | עיצוב מקומי |
| [src/app/parent-home/parent-home.ts](../src/app/parent-home/parent-home.ts) | שונה | עיצוב | לוגיקה / רכיב |

**src/app/parent-offers/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.html](../src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.html) | נוסף | מיזוג waitlist | תבנית |
| [src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.scss](../src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.scss) | נוסף | מיזוג waitlist | עיצוב מקומי |
| [src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.ts](../src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |

**src/app/parent-signup/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/parent-signup/parent-signup.component.html](../src/app/parent-signup/parent-signup.component.html) | שונה | עיצוב | תבנית |
| [src/app/parent-signup/parent-signup.component.scss](../src/app/parent-signup/parent-signup.component.scss) | שונה | עיצוב | עיצוב מקומי |

**src/app/secretarial-requests-page/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.scss](../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.scss) | שם שונה (מ־`src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.ts](../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.scss](../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.scss) | שם שונה (מ־`src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.ts](../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html](../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html) | שונה | עיצוב | תבנית |
| [src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.scss](../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.ts](../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.scss](../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.scss](../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.scss](../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.scss](../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.scss](../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.scss](../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html](../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html) | שונה | עיצוב | תבנית |
| [src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.scss](../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.scss](../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.scss](../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html](../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html) | שונה | עיצוב | תבנית |
| [src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.scss](../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/secretarial-requests-page.component.html](../src/app/secretarial-requests-page/secretarial-requests-page.component.html) | שונה | עיצוב | תבנית |
| [src/app/secretarial-requests-page/secretarial-requests-page.component.scss](../src/app/secretarial-requests-page/secretarial-requests-page.component.scss) | שם שונה (מ־`src/app/secretarial-requests-page/secretarial-requests-page.component.css`) | עיצוב | עיצוב מקומי |
| [src/app/secretarial-requests-page/secretarial-requests-page.component.ts](../src/app/secretarial-requests-page/secretarial-requests-page.component.ts) | שונה | עיצוב + מיזוג waitlist | לוגיקה / רכיב |

**src/app/services/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/services/matching-booking.service.ts](../src/app/services/matching-booking.service.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/services/matching.service.ts](../src/app/services/matching.service.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/services/parent-offers-management.service.ts](../src/app/services/parent-offers-management.service.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/services/parent-offers.service.ts](../src/app/services/parent-offers.service.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/services/tokens.service.ts](../src/app/services/tokens.service.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/services/ui-dialog.service.ts](../src/app/services/ui-dialog.service.ts) | שונה | מיזוג waitlist | לוגיקה / רכיב |

**src/app/shared/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/shared/components/confirm-dialog/confirm-dialog.component.ts](../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) | שונה | מיזוג waitlist | רכיב משותף |
| [src/app/shared/components/filter-panel/filter-panel.component.ts](../src/app/shared/components/filter-panel/filter-panel.component.ts) | נוסף | עיצוב | רכיב משותף |
| [src/app/shared/components/loading-panel/loading-panel.component.html](../src/app/shared/components/loading-panel/loading-panel.component.html) | נוסף | עיצוב | רכיב משותף |
| [src/app/shared/components/loading-panel/loading-panel.component.scss](../src/app/shared/components/loading-panel/loading-panel.component.scss) | נוסף | עיצוב | רכיב משותף |
| [src/app/shared/components/loading-panel/loading-panel.component.ts](../src/app/shared/components/loading-panel/loading-panel.component.ts) | נוסף | עיצוב | רכיב משותף |
| `src/app/shared/components/matching-results/matching-results.component.html` | נמחק | מיזוג waitlist | רכיב משותף |
| `src/app/shared/components/matching-results/matching-results.component.scss` | נמחק | עיצוב | רכיב משותף |
| `src/app/shared/components/matching-results/matching-results.component.ts` | נמחק | מיזוג waitlist | רכיב משותף |
| [src/app/shared/components/page-header/page-header.component.ts](../src/app/shared/components/page-header/page-header.component.ts) | נוסף | עיצוב | רכיב משותף |
| `src/app/shared/components/request-matching-dialog/request-matching-dialog.component.html` | נמחק | עיצוב + מיזוג waitlist | רכיב משותף |
| `src/app/shared/components/request-matching-dialog/request-matching-dialog.component.ts` | נמחק | מיזוג waitlist | רכיב משותף |
| [src/app/shared/components/tabs-frame/tabs-frame.component.ts](../src/app/shared/components/tabs-frame/tabs-frame.component.ts) | נוסף | עיצוב | רכיב משותף |
| [src/app/shared/external-substitutes/external-substitutes.component.ts](../src/app/shared/external-substitutes/external-substitutes.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/shared/header/header.html](../src/app/shared/header/header.html) | שונה | עיצוב | תבנית |
| [src/app/shared/header/header.scss](../src/app/shared/header/header.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/shared/instructor-payroll/instructor-payroll.component.ts](../src/app/shared/instructor-payroll/instructor-payroll.component.ts) | שונה | עיצוב | לוגיקה / רכיב |
| [src/app/shared/slider/slider.html](../src/app/shared/slider/slider.html) | שונה | עיצוב + מיזוג waitlist | תבנית |
| [src/app/shared/slider/slider.scss](../src/app/shared/slider/slider.scss) | שונה | עיצוב | עיצוב מקומי |
| [src/app/shared/slider/slider.ts](../src/app/shared/slider/slider.ts) | שונה | עיצוב + מיזוג waitlist | לוגיקה / רכיב |

**src/app/pages/waitlist/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/app/pages/waitlist/components/button-loading-content/button-loading-content.component.ts](../src/app/pages/waitlist/components/button-loading-content/button-loading-content.component.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html](../src/app/pages/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html) | שם שונה (מ־`src/app/shared/components/external-waitlist-edit/external-waitlist-edit.component.html`) | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.scss](../src/app/pages/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.scss) | שם שונה (מ־`src/app/shared/components/external-waitlist-edit/external-waitlist-edit.component.scss`) | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.ts](../src/app/pages/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.ts) | שם שונה (מ־`src/app/shared/components/external-waitlist-edit/external-waitlist-edit.component.ts`) | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/matching-results/matching-results.component.html](../src/app/pages/waitlist/components/matching-results/matching-results.component.html) | נוסף | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/waitlist/components/matching-results/matching-results.component.scss](../src/app/pages/waitlist/components/matching-results/matching-results.component.scss) | נוסף | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/waitlist/components/matching-results/matching-results.component.ts](../src/app/pages/waitlist/components/matching-results/matching-results.component.ts) | נוסף | עיצוב + מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/matching-skips.component.ts](../src/app/pages/waitlist/components/matching-skips.component.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.html](../src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.html) | נוסף | מיזוג waitlist | תבנית |
| [src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.scss](../src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.scss) | נוסף | מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.ts](../src/app/pages/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.ts) | נוסף | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts](../src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts) | שם שונה (מ־`src/app/shared/components/request-matching-dialog/request-matching-dialog-host.component.ts`) | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.html](../src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.html) | נוסף | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.scss](../src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.scss) | שם שונה (מ־`src/app/shared/components/request-matching-dialog/request-matching-dialog.component.scss`) | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.ts](../src/app/pages/waitlist/components/request-matching-dialog/request-matching-dialog.component.ts) | נוסף | עיצוב + מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/components/waiting-list-dialog/waiting-list-dialog.html](../src/app/pages/waitlist/components/waiting-list-dialog/waiting-list-dialog.html) | שם שונה (מ־`src/app/shared/components/waiting-list-dialog/waiting-list-dialog.html`) | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/waitlist/components/waiting-list-dialog/waiting-list-dialog.scss](../src/app/pages/waitlist/components/waiting-list-dialog/waiting-list-dialog.scss) | שם שונה (מ־`src/app/shared/components/waiting-list-dialog/waiting-list-dialog.scss`) | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/waitlist/components/waiting-list-dialog/waiting-list-dialog.ts](../src/app/pages/waitlist/components/waiting-list-dialog/waiting-list-dialog.ts) | שם שונה (מ־`src/app/shared/components/waiting-list-dialog/waiting-list-dialog.ts`) | מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/waitlist-board.page.html](../src/app/pages/waitlist/waitlist-board.page.html) | שונה | עיצוב + מיזוג waitlist | תבנית |
| [src/app/pages/waitlist/waitlist-board.page.scss](../src/app/pages/waitlist/waitlist-board.page.scss) | שונה | עיצוב + מיזוג waitlist | עיצוב מקומי |
| [src/app/pages/waitlist/waitlist-board.page.ts](../src/app/pages/waitlist/waitlist-board.page.ts) | שונה | עיצוב + מיזוג waitlist | לוגיקה / רכיב |
| [src/app/pages/waitlist/waitlist-my.page.scss](../src/app/pages/waitlist/waitlist-my.page.scss) | שונה | עיצוב | עיצוב מקומי |

**src/assets/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| `src/assets/fonts/material-icon/MaterialIcons-Regular.woff2` | נמחק | עיצוב | נכס (פונט / אייקון / תמונה) |
| `src/assets/fonts/material-icon/material-icons.css` | נמחק | עיצוב | עיצוב מקומי |
| `src/assets/icons/feather-slim.svg` | נמחק | עיצוב | נכס (פונט / אייקון / תמונה) |

**src/index.html/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/index.html](../src/index.html) | שונה | עיצוב | תבנית |

**src/styles/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| [src/styles/_ui.scss](../src/styles/_ui.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/abstracts/_mixins.scss](../src/styles/abstracts/_mixins.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/abstracts/_placeholders.scss](../src/styles/abstracts/_placeholders.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/base/_base.scss](../src/styles/base/_base.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/base/_icons.scss](../src/styles/base/_icons.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/base/_page-shell.scss](../src/styles/base/_page-shell.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_buttons.scss](../src/styles/components/_buttons.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_forms.scss](../src/styles/components/_forms.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_overlays.scss](../src/styles/components/_overlays.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_page-header.scss](../src/styles/components/_page-header.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_search-filter.scss](../src/styles/components/_search-filter.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_surfaces.scss](../src/styles/components/_surfaces.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/components/_tables.scss](../src/styles/components/_tables.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/features/_request-details-common.scss](../src/styles/features/_request-details-common.scss) | שם שונה (מ־`src/styles/request-details-common.scss`) | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/features/_waitlist-notes.scss](../src/styles/features/_waitlist-notes.scss) | שם שונה (מ־`src/app/shared/components/waitlist-styles/_waitlist-notes.scss`) | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/main.scss](../src/styles/main.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/_colors.scss](../src/styles/tokens/_colors.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/_design.scss](../src/styles/tokens/_design.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/bereshit_farm-tokens.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/farms/tokens-bereshit_farm.scss](../src/styles/tokens/farms/tokens-bereshit_farm.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/farms/tokens-good_point_farm.scss](../src/styles/tokens/farms/tokens-good_point_farm.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/farms/tokens-moacha_atarim_app.scss](../src/styles/tokens/farms/tokens-moacha_atarim_app.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/farms/tokens-raanana_farm.scss](../src/styles/tokens/farms/tokens-raanana_farm.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/tokens/farms/tokens-toranto_farm.scss](../src/styles/tokens/farms/tokens-toranto_farm.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/header.tokens.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/sidebar.tokens.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/tokens-good_point_farm.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/tokens-moacha_atarim_app.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/tokens-public.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/tokens-raanana_farm.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/tokens/toranto_farm-tokens.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| `src/styles/variables.scss` | נמחק | עיצוב | תשתית עיצוב גלובלית |
| [src/styles/vendors/_material.scss](../src/styles/vendors/_material.scss) | נוסף | עיצוב | תשתית עיצוב גלובלית |

**src/styles.scss/**

| קובץ | סטטוס | מקור | תפקיד |
|---|---|---|---|
| `src/styles.scss` | נמחק | עיצוב | עיצוב מקומי |
