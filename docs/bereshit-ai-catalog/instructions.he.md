# הוראות ממשק לפי מסך

הוראות בסיסיות שחולצו מהתבניות. בדקי את ההרשאה ואת מצב הרשומה במסך לפני כל שינוי. תוויות ותנאים דינמיים עשויים להשתנות. תוצאת פעולה עסקית טעונה בדיקה. השורות מקשרות לקוד לצורך בקרת התיעוד.

## platform/login

מסלול `/platform/login` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [platform-login.ts 11](../../src/app/admin/platform-login.ts#L11) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 11 |
| [platform-login.ts 14](../../src/app/admin/platform-login.ts#L14) | עדכני את השדה ״דוא״ל״. | טופס 11 · שדה חובה |
| [platform-login.ts 15](../../src/app/admin/platform-login.ts#L15) | עדכני את השדה ״סיסמה״. | טופס 11 · שדה חובה |
| [platform-login.ts 17](../../src/app/admin/platform-login.ts#L17) | לחצי על ״כניסה לניהול התשלומים״ כשהפעולה זמינה. | טופס 11 |
| [platform-login.ts 18](../../src/app/admin/platform-login.ts#L18) | לחצי על ״חזרה לאתר החווה״. | טופס 11 · הפעולה כוללת ניווט. |

## platform/billing

מסלול `/platform/billing` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [admin-billing.html 3](../../src/app/admin/admin-billing/admin-billing.html#L3) | לחצי על ״יציאה מניהול הפלטפורמה״. |  |
| [admin-billing.html 6](../../src/app/admin/admin-billing/admin-billing.html#L6) | לחצי על ״רענון״ כשהפעולה זמינה. | הודעה אפשרית ״שגיאה בטעינת נתונים״ |
| [admin-billing.html 9](../../src/app/admin/admin-billing/admin-billing.html#L9) | בדקי את מצב הכפתור. התווית משתנה בין ״סגירת הוספה״ ובין ״הוספת חווה לחיוב״. |  |
| [admin-billing.html 24](../../src/app/admin/admin-billing/admin-billing.html#L24) | עדכני את השדה ״שם חווה / לקוח״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 29](../../src/app/admin/admin-billing/admin-billing.html#L29) | עדכני את השדה ״איש קשר״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 34](../../src/app/admin/admin-billing/admin-billing.html#L34) | עדכני את השדה ״אימייל לקבלות״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 39](../../src/app/admin/admin-billing/admin-billing.html#L39) | עדכני את השדה ״טלפון״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 44](../../src/app/admin/admin-billing/admin-billing.html#L44) | עדכני את השדה ״ח.פ / עוסק״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 49](../../src/app/admin/admin-billing/admin-billing.html#L49) | לחצי על ״שמירת חווה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר שם חווה״ · הודעה אפשרית ״חסר אימייל לקבלות״ · הודעה אפשרית ״שגיאה ביצירת חווה לחיוב״ |
| [admin-billing.html 50](../../src/app/admin/admin-billing/admin-billing.html#L50) | לחצי על ״ניקוי״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 63](../../src/app/admin/admin-billing/admin-billing.html#L63) | בחרי ערך בשדה ״לקוח״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 73](../../src/app/admin/admin-billing/admin-billing.html#L73) | בחרי ערך בשדה ״סוג פעולה״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 82](../../src/app/admin/admin-billing/admin-billing.html#L82) | עדכני את השדה ״סכום בש״ח״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [admin-billing.html 87](../../src/app/admin/admin-billing/admin-billing.html#L87) | עדכני את השדה ״תיאור״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 92](../../src/app/admin/admin-billing/admin-billing.html#L92) | עדכני את השדה ״יום חיוב בחודש״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 28 |
| [admin-billing.html 97](../../src/app/admin/admin-billing/admin-billing.html#L97) | בדקי את מצב הכפתור. התווית משתנה בין ״יצירת זיכוי״ ובין ״יצירת קישור תשלום״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר לקוח לחיוב״ · הודעה אפשרית ״חסר סכום תקין״ · הודעה אפשרית ״חסר תיאור חיוב״ · הודעה אפשרית ״שגיאה ביצירת קישור תשלום״ |
| [admin-billing.html 101](../../src/app/admin/admin-billing/admin-billing.html#L101) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 113](../../src/app/admin/admin-billing/admin-billing.html#L113) | עדכני את השדה ״חווה״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 118](../../src/app/admin/admin-billing/admin-billing.html#L118) | בחרי ערך בשדה ״סוג תשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 128](../../src/app/admin/admin-billing/admin-billing.html#L128) | עדכני את השדה ״סכום בש״ח״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [admin-billing.html 133](../../src/app/admin/admin-billing/admin-billing.html#L133) | בחרי ערך בשדה ״אמצעי תשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 145](../../src/app/admin/admin-billing/admin-billing.html#L145) | עדכני את השדה ״תיאור״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 150](../../src/app/admin/admin-billing/admin-billing.html#L150) | בחרי קובץ בשדה ״קבלה פרטית (PDF עד 4 מגה־בייט)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 156](../../src/app/admin/admin-billing/admin-billing.html#L156) | לחצי על ״שמירת תשלום ידני״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״בחירת החווה השתנתה״ · הודעה אפשרית ״שגיאה בסימון תשלום ידני״ |
| [admin-billing.html 160](../../src/app/admin/admin-billing/admin-billing.html#L160) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-billing.html 225](../../src/app/admin/admin-billing/admin-billing.html#L225) | לחצי על ״הורדת קבלה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הורדת הקבלה נכשלה״ |
| [admin-billing.html 277](../../src/app/admin/admin-billing/admin-billing.html#L277) | לחצי על ״הורדת קבלה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הורדת הקבלה נכשלה״ |
| [admin-billing.html 286](../../src/app/admin/admin-billing/admin-billing.html#L286) | לחצי על ״חיוב בודד״. |  |
| [admin-billing.html 290](../../src/app/admin/admin-billing/admin-billing.html#L290) | לחצי על ״חיוב חודשי״. |  |
| [admin-billing.html 294](../../src/app/admin/admin-billing/admin-billing.html#L294) | לחצי על ״זיכוי״. |  |
| [admin-billing.html 298](../../src/app/admin/admin-billing/admin-billing.html#L298) | לחצי על ״סימון התקנה שולמה״. |  |
| [admin-billing.html 302](../../src/app/admin/admin-billing/admin-billing.html#L302) | לחצי על ״שולם בדרך אחרת״. |  |
| [admin-billing.html 365](../../src/app/admin/admin-billing/admin-billing.html#L365) | לחצי על ״הורדת קבלה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הורדת הקבלה נכשלה״ |
| [admin-billing.html 367](../../src/app/admin/admin-billing/admin-billing.html#L367) | לחצי על ״סימון קבלה כנשלחה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בשליחת קבלה״ |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## home

מסלול `/home` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [home.component.html 12](../../src/app/pages/home/home.component.html#L12) | לחצי על ״מדיניות פרטיות״. | הפעולה כוללת ניווט. |
| [home.component.html 13](../../src/app/pages/home/home.component.html#L13) | לחצי על ״הצהרת נגישות״. | הפעולה כוללת ניווט. |
| [login.component.html 1](../../src/app/pages/login/login.component.html#L1) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 1 · הודעה אפשרית ״יש להזין סיסמה.״ · הודעה אפשרית ״כתובת הדוא״ל או הסיסמה שגויה.״ · הודעה אפשרית ״כתובת הדוא״ל אינה תקינה.״ · הודעה אפשרית ״יש להזין סיסמה.״ · הודעה אפשרית ״בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.״ · הודעה אפשרית ״לא הצלחנו להתחבר. נסו שוב בעוד כמה רגעים.״ |
| [login.component.html 11](../../src/app/pages/login/login.component.html#L11) | עדכני את השדה ״כתובת דוא״ל״. | טופס 1 · שדה חובה |
| [login.component.html 24](../../src/app/pages/login/login.component.html#L24) | עדכני את השדה ״סיסמה״. | טופס 1 · שדה חובה |
| [login.component.html 28](../../src/app/pages/login/login.component.html#L28) | בדקי את מצב הכפתור. התווית משתנה בין ״הסתרת הסיסמה״ ובין ״הצגת הסיסמה״. | טופס 1 |
| [login.component.html 41](../../src/app/pages/login/login.component.html#L41) | לחצי על ״שכחתי סיסמה״ כשהפעולה זמינה. | טופס 1 · הודעה אפשרית ״כתובת הדוא״ל אינה תקינה.״ · הודעה אפשרית ״בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.״ · הודעה אפשרית ״אירעה שגיאה בשליחת מייל האיפוס.״ |
| [reset-password-confirm-dialog.component.html 9](../../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.html#L9) | לחצי על ״ביטול״. |  |
| [reset-password-confirm-dialog.component.html 10](../../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.html#L10) | לחצי על ״שליחת קישור״. |  |
| [confirm-dialog.component.ts 22](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L22) | לחצי על ״לא״. |  |
| [confirm-dialog.component.ts 26](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L26) | לחצי על ״כן״. |  |
| [confirm-dialog.component.ts 88](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L88) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [confirm-dialog.component.ts 96](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L96) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |

## accessibility

מסלול `/accessibility` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|

## privacy-policy

מסלול `/privacy-policy` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|

## checkout/ride/:productId

מסלול `/checkout/ride/:productId` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [one-time-payment.component.html 3](../../src/app/billing/one-time-payment/one-time-payment.component.html#L3) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [one-time-payment.component.html 14](../../src/app/billing/one-time-payment/one-time-payment.component.html#L14) | בדקי את השדות בטופס לפני השליחה. | טופס 14 · התצוגה מותנית במצב המסך או הרשומה |
| [one-time-payment.component.html 36](../../src/app/billing/one-time-payment/one-time-payment.component.html#L36) | לחצי על ״אישור תשלום״ כשהפעולה זמינה. | טופס 14 · התצוגה מותנית במצב המסך או הרשומה |
| [one-time-payment.component.html 51](../../src/app/billing/one-time-payment/one-time-payment.component.html#L51) | לחצי על ״סגירה״. |  |

## register-independent/:farm

מסלול `/register-independent/:farm` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [independent-signup.component.html 14](../../src/app/independent-signup/independent-signup.component.html#L14) | בדקי את השדות בטופס לפני השליחה. | טופס 14 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בשליחת הבקשה״ · הודעה אפשרית ״שגיאה לא צפויה. נסי שוב.״ |
| [independent-signup.component.html 93](../../src/app/independent-signup/independent-signup.component.html#L93) | לחצי על ״שליחת בקשה״ כשהפעולה זמינה. | טופס 14 · התצוגה מותנית במצב המסך או הרשומה |

## register/:farm

מסלול `/register/:farm` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [parent-signup.component.html 16](../../src/app/parent-signup/parent-signup.component.html#L16) | בדקי את השדות בטופס לפני השליחה. | טופס 16 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בשליחת הבקשה״ · הודעה אפשרית ״שגיאה לא צפויה. נסי שוב.״ |
| [parent-signup.component.html 89](../../src/app/parent-signup/parent-signup.component.html#L89) | לחצי על ״שליחת בקשה״ כשהפעולה זמינה. | טופס 16 · התצוגה מותנית במצב המסך או הרשומה |

## booking/:type

מסלול `/booking/:type` · לפי שומר הנתיב

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [one-time-payment.component.html 3](../../src/app/billing/one-time-payment/one-time-payment.component.html#L3) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [one-time-payment.component.html 14](../../src/app/billing/one-time-payment/one-time-payment.component.html#L14) | בדקי את השדות בטופס לפני השליחה. | טופס 14 · התצוגה מותנית במצב המסך או הרשומה |
| [one-time-payment.component.html 36](../../src/app/billing/one-time-payment/one-time-payment.component.html#L36) | לחצי על ״אישור תשלום״ כשהפעולה זמינה. | טופס 14 · התצוגה מותנית במצב המסך או הרשומה |
| [one-time-payment.component.html 51](../../src/app/billing/one-time-payment/one-time-payment.component.html#L51) | לחצי על ״סגירה״. |  |
| [booking.component.html 5](../../src/app/pages/booking/booking.component.html#L5) | לחצי על ״חזרה לדף הבית ←״. | הפעולה כוללת ניווט. |
| [booking.component.html 27](../../src/app/pages/booking/booking.component.html#L27) | בדקי את השדות בטופס לפני השליחה. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |
| [booking.component.html 31](../../src/app/pages/booking/booking.component.html#L31) | בחרי ערך בשדה ״בחרי חווה״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |
| [booking.component.html 41](../../src/app/pages/booking/booking.component.html#L41) | עדכני את השדה ״שם מלא״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |
| [booking.component.html 46](../../src/app/pages/booking/booking.component.html#L46) | עדכני את השדה ״טלפון״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |
| [booking.component.html 51](../../src/app/pages/booking/booking.component.html#L51) | עדכני את השדה ״אימייל״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |
| [booking.component.html 57](../../src/app/pages/booking/booking.component.html#L57) | עדכני את השדה ״גיל הרוכב/ת״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [booking.component.html 62](../../src/app/pages/booking/booking.component.html#L62) | עדכני את השדה ״משקל (ק״ג)״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [booking.component.html 67](../../src/app/pages/booking/booking.component.html#L67) | עדכני את השדה ״גובה (ס״מ)״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [booking.component.html 73](../../src/app/pages/booking/booking.component.html#L73) | עדכני את השדה ״הערות נוספות (מצב רפואי, ניסיון רכיבה וכד׳)״. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |
| [booking.component.html 77](../../src/app/pages/booking/booking.component.html#L77) | לחצי על ״מעבר לתשלום״ כשהפעולה זמינה. | טופס 27 · התצוגה מותנית במצב המסך או הרשומה |

## parent

מסלול `/parent` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [home.component.html 12](../../src/app/pages/home/home.component.html#L12) | לחצי על ״מדיניות פרטיות״. | הפעולה כוללת ניווט. |
| [home.component.html 13](../../src/app/pages/home/home.component.html#L13) | לחצי על ״הצהרת נגישות״. | הפעולה כוללת ניווט. |
| [login.component.html 1](../../src/app/pages/login/login.component.html#L1) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 1 · הודעה אפשרית ״יש להזין סיסמה.״ · הודעה אפשרית ״כתובת הדוא״ל או הסיסמה שגויה.״ · הודעה אפשרית ״כתובת הדוא״ל אינה תקינה.״ · הודעה אפשרית ״יש להזין סיסמה.״ · הודעה אפשרית ״בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.״ · הודעה אפשרית ״לא הצלחנו להתחבר. נסו שוב בעוד כמה רגעים.״ |
| [login.component.html 11](../../src/app/pages/login/login.component.html#L11) | עדכני את השדה ״כתובת דוא״ל״. | טופס 1 · שדה חובה |
| [login.component.html 24](../../src/app/pages/login/login.component.html#L24) | עדכני את השדה ״סיסמה״. | טופס 1 · שדה חובה |
| [login.component.html 28](../../src/app/pages/login/login.component.html#L28) | בדקי את מצב הכפתור. התווית משתנה בין ״הסתרת הסיסמה״ ובין ״הצגת הסיסמה״. | טופס 1 |
| [login.component.html 41](../../src/app/pages/login/login.component.html#L41) | לחצי על ״שכחתי סיסמה״ כשהפעולה זמינה. | טופס 1 · הודעה אפשרית ״כתובת הדוא״ל אינה תקינה.״ · הודעה אפשרית ״בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.״ · הודעה אפשרית ״אירעה שגיאה בשליחת מייל האיפוס.״ |
| [reset-password-confirm-dialog.component.html 9](../../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.html#L9) | לחצי על ״ביטול״. |  |
| [reset-password-confirm-dialog.component.html 10](../../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.html#L10) | לחצי על ״שליחת קישור״. |  |
| [confirm-dialog.component.ts 22](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L22) | לחצי על ״לא״. |  |
| [confirm-dialog.component.ts 26](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L26) | לחצי על ״כן״. |  |
| [confirm-dialog.component.ts 88](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L88) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [confirm-dialog.component.ts 96](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L96) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/children

מסלול `/parent/children` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [add-child-wizard.component.html 4](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L4) | לחצי על ״סגירת חלון״. | חלונית 3 |
| [add-child-wizard.component.html 39](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L39) | עדכני את השדה ״הורה אחראי״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 55](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L55) | עדכני את השדה ״שם פרטי״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 61](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L61) | עדכני את השדה ״שם משפחה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 67](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L67) | עדכני את השדה ״תעודת זהות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 74](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L74) | עדכני את השדה ״תאריך לידה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 80](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L80) | בחרי ערך בשדה ״מגדר״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 138](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L138) | עדכני את השדה ״הערות כלליות / רגישויות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 200](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L200) | עדכני את השדה ״פרטים נוספים שחשוב שנדע״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 223](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L223) | לחצי על ״פתיחה בחלון חדש״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 234](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L234) | עדכני את השדה ״שם מלא לחתימה דיגיטלית״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 253](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L253) | לחצי על ״דלג ושמור ללא אשראי״ כשהפעולה זמינה. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 309](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L309) | לחצי על ״שמירת אמצעי תשלום״ כשהפעולה זמינה. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שדות התשלום עדיין נטענים״ · הודעה אפשרית ״שדות התשלום לא מוכנים״ · הודעה אפשרית ״לא זוהה הורה לשמירת אמצעי התשלום״ · הודעה אפשרית ״לא זוהתה סכמת חווה״ · הודעה אפשרית ״שגיאה בפרטי הכרטיס״ · הודעה אפשרית ״שמירת אמצעי תשלום נכשלה״ |
| [add-child-wizard.component.html 334](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L334) | לחצי על ״הקודם״ כשהפעולה זמינה. | חלונית 3 |
| [add-child-wizard.component.html 340](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L340) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 3 |
| [add-child-wizard.component.html 342](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L342) | לחצי על ״המשך״ כשהפעולה זמינה. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [child-terms-sign.component.html 1](../../src/app/pages/child-terms-sign/child-terms-sign.component.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [child-terms-sign.component.html 3](../../src/app/pages/child-terms-sign/child-terms-sign.component.html#L3) | לחצי על ״סגור״. | חלונית 2 |
| [child-terms-sign.component.html 31](../../src/app/pages/child-terms-sign/child-terms-sign.component.html#L31) | לחצי על ״פתיחה בחלון חדש״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [child-terms-sign.component.html 50](../../src/app/pages/child-terms-sign/child-terms-sign.component.html#L50) | עדכני את השדה ״שם מלא לחתימה דיגיטלית״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [child-terms-sign.component.html 59](../../src/app/pages/child-terms-sign/child-terms-sign.component.html#L59) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [child-terms-sign.component.html 68](../../src/app/pages/child-terms-sign/child-terms-sign.component.html#L68) | לחצי על ״חתימה ושמירה״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לאשר שקראת את התקנון לפני חתימה״ · הודעה אפשרית ״נא להזין שם מלא לחתימה״ · הודעה אפשרית ״חסר childId״ · הודעה אפשרית ״חסר מסמך תקנון״ · הודעה אפשרית ״חסר קישור למסמך המקורי״ · הודעה אפשרית ״שגיאה בחתימה על התקנון״ |
| [parent-children.html 5](../../src/app/pages/parent-children/parent-children.html#L5) | לחצי על ״הוסף ילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 15](../../src/app/pages/parent-children/parent-children.html#L15) | בדקי את מצב הכפתור. התווית משתנה בין ״הילד במצב Deleted״ ובין ״מקסימום 4 כרטיסים פתוחים״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [parent-children.html 28](../../src/app/pages/parent-children/parent-children.html#L28) | לחצי על ״הוסף ילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 39](../../src/app/pages/parent-children/parent-children.html#L39) | לחצי על ״סגירת כרטיס״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [parent-children.html 67](../../src/app/pages/parent-children/parent-children.html#L67) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 72](../../src/app/pages/parent-children/parent-children.html#L72) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״חסר מזהה ילד (child_uuid).״ · הודעה אפשרית ״שגיאה בטופס״ · הודעה אפשרית ״שגיאה בשמירה״ |
| [parent-children.html 77](../../src/app/pages/parent-children/parent-children.html#L77) | לחצי על ״מחיקה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בספירת שיעורים לפני מחיקת ילד:״ |
| [parent-children.html 84](../../src/app/pages/parent-children/parent-children.html#L84) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 112](../../src/app/pages/parent-children/parent-children.html#L112) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 118](../../src/app/pages/parent-children/parent-children.html#L118) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 124](../../src/app/pages/parent-children/parent-children.html#L124) | עדכני את השדה ״תאריך לידה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 129](../../src/app/pages/parent-children/parent-children.html#L129) | בחרי ערך בשדה ״קופת חולים״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 138](../../src/app/pages/parent-children/parent-children.html#L138) | עדכני את השדה ״הערות רפואיות״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 144](../../src/app/pages/parent-children/parent-children.html#L144) | לחצי על ״היסטוריה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 148](../../src/app/pages/parent-children/parent-children.html#L148) | לחצי על ״נדרש לחתום על תקנון עבור ילד זה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 154](../../src/app/pages/parent-children/parent-children.html#L154) | לחצי על ״תקנון חתום״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId״ · הודעה אפשרית ״שגיאה בפתיחת תקנון חתום״ |
| [parent-children.html 158](../../src/app/pages/parent-children/parent-children.html#L158) | לחצי על ״ביטול בקשת מחיקה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בביטול הבקשה. נסי שוב.״ · הודעה אפשרית ״הבקשה בוטלה לילד, אבל עדכון סטטוס הבקשה למזכירות נכשל.״ · הודעה אפשרית ״בקשת המחיקה בוטלה״ |
| [parent-children.html 165](../../src/app/pages/parent-children/parent-children.html#L165) | לחצי על ״הוספת הילד טרם אושרה״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. · הודעה אפשרית ״הוספת הילד טרם אושרה״ |
| [parent-children.html 186](../../src/app/pages/parent-children/parent-children.html#L186) | לחצי על ״סגור״. | חלונית 183 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 236](../../src/app/pages/parent-children/parent-children.html#L236) | לחצי על ״לא״ כשהפעולה זמינה. | חלונית 212 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 238](../../src/app/pages/parent-children/parent-children.html#L238) | לחצי על ״כן, שלח בקשה למחיקה״ כשהפעולה זמינה. | חלונית 212 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה: לא נמצאו פרטי הורה מחובר״ |
| [parent-children.html 287](../../src/app/pages/parent-children/parent-children.html#L287) | לחצי על ״תקנון חתום פתיחה בלשונית חדשה סגור עדיין אין תקנון חתום לילד הזה.״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 293](../../src/app/pages/parent-children/parent-children.html#L293) | לחצי על ״פתיחה בלשונית חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-children.html 297](../../src/app/pages/parent-children/parent-children.html#L297) | לחצי על ״סגור״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/intakes

מסלול `/parent/intakes` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [parent-intakes.html 3](../../src/app/pages/parent-intakes/parent-intakes.html#L3) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [parent-intakes.html 6](../../src/app/pages/parent-intakes/parent-intakes.html#L6) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [parent-intakes.html 9](../../src/app/pages/parent-intakes/parent-intakes.html#L9) | לחצי על ״הכול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 10](../../src/app/pages/parent-intakes/parent-intakes.html#L10) | לחצי על ״למילוי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 11](../../src/app/pages/parent-intakes/parent-intakes.html#L11) | לחצי על ״נשלחו״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 24](../../src/app/pages/parent-intakes/parent-intakes.html#L24) | בדקי את מצב הכפתור. התווית משתנה בין ״המשך מילוי הטיוטה״ ובין ״למילוי השאלון״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 27](../../src/app/pages/parent-intakes/parent-intakes.html#L27) | לחצי על ״לצפייה בתשובות״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 34](../../src/app/pages/parent-intakes/parent-intakes.html#L34) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 34 · הודעה אפשרית ״יש למלא את שאלות החובה.״ |
| [parent-intakes.html 36](../../src/app/pages/parent-intakes/parent-intakes.html#L36) | לחצי על ״סגירה״ כשהפעולה זמינה. | טופס 34 |
| [parent-intakes.html 43](../../src/app/pages/parent-intakes/parent-intakes.html#L43) | לחצי על ״טעינה חוזרת״. | טופס 34 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לטעון את השאלון. אפשר לנסות שוב.״ |
| [parent-intakes.html 52](../../src/app/pages/parent-intakes/parent-intakes.html#L52) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 34 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [parent-intakes.html 56](../../src/app/pages/parent-intakes/parent-intakes.html#L56) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 34 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [parent-intakes.html 63](../../src/app/pages/parent-intakes/parent-intakes.html#L63) | לחצי על ״סגירה״. | טופס 34 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 65](../../src/app/pages/parent-intakes/parent-intakes.html#L65) | לחצי על ״שמירת טיוטה״ כשהפעולה זמינה. | טופס 34 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 66](../../src/app/pages/parent-intakes/parent-intakes.html#L66) | לחצי על ״שליחת השאלון״ כשהפעולה זמינה. | טופס 34 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-intakes.html 74](../../src/app/pages/parent-intakes/parent-intakes.html#L74) | לחצי על ״שמירה ויציאה״. |  |
| [parent-intakes.html 75](../../src/app/pages/parent-intakes/parent-intakes.html#L75) | לחצי על ״חזרה לעריכה״. |  |
| [parent-intakes.html 76](../../src/app/pages/parent-intakes/parent-intakes.html#L76) | לחצי על ״יציאה בלי לשמור שינויים״. |  |
| [parent-intakes.html 83](../../src/app/pages/parent-intakes/parent-intakes.html#L83) | לחצי על ״חזרה לעריכה״. |  |
| [parent-intakes.html 84](../../src/app/pages/parent-intakes/parent-intakes.html#L84) | לחצי על ״כן, לשלוח״. |  |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/schedule

מסלול `/parent/schedule` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [instructor-lesson-card.html 26](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L26) | לחצי על ״הגיע״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-lesson-card.html 28](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L28) | לחצי על ״לא הגיע״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-lesson-card.html 31](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L31) | לחצי על ״דיווח לקבוצה״. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 3](../../src/app/custom-widget/schedule/schedule-toolbar.html#L3) | לחצי על ״רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 6](../../src/app/custom-widget/schedule/schedule-toolbar.html#L6) | לחצי על ״לפי שעות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 10](../../src/app/custom-widget/schedule/schedule-toolbar.html#L10) | לחצי על ״שבועי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 15](../../src/app/custom-widget/schedule/schedule-toolbar.html#L15) | לחצי על ״חודשי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 25](../../src/app/custom-widget/schedule/schedule-toolbar.html#L25) | לחצי על ״הבא״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 32](../../src/app/custom-widget/schedule/schedule-toolbar.html#L32) | עדכני את השדה ״בחירת תאריך״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 36](../../src/app/custom-widget/schedule/schedule-toolbar.html#L36) | לחצי על ״קודם״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 42](../../src/app/custom-widget/schedule/schedule-toolbar.html#L42) | לחצי על ״היום״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 47](../../src/app/custom-widget/schedule/schedule-toolbar.html#L47) | לחצי על ״טען מחדש את הלוח״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 53](../../src/app/custom-widget/schedule/schedule-toolbar.html#L53) | בדקי את מצב הכפתור. התווית משתנה בין ״צמצם״ ובין ״מסך מלא״. |  |
| [schedule-toolbar.html 58](../../src/app/custom-widget/schedule/schedule-toolbar.html#L58) | לחצי על ״שבץ סוסים ומגרשים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule.html 1](../../src/app/custom-widget/schedule/schedule.html#L1) | לחצי על ״שעה״. |  |
| [schedule.html 65](../../src/app/custom-widget/schedule/schedule.html#L65) | לחצי על ״זימון או השלמה ·״. | התצוגה מותנית במצב המסך או הרשומה |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [cancel-lesson-dialog.component.html 41](../../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.html#L41) | בחרי ערך בשדה ״סיבת ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [cancel-lesson-dialog.component.html 72](../../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.html#L72) | עדכני את השדה ״פירוט נוסף (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [cancel-lesson-dialog.component.html 87](../../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.html#L87) | לחצי על ״סגור״ כשהפעולה זמינה. |  |
| [cancel-lesson-dialog.component.html 88](../../src/app/pages/schedule/parent-schedule/cancel-lesson-dialog/cancel-lesson-dialog.component.html#L88) | לחצי על ״שליחת בקשת ביטול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-schedule.html 25](../../src/app/pages/schedule/parent-schedule/parent-schedule.html#L25) | לחצי על ״כל הילדים״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-schedule.html 30](../../src/app/pages/schedule/parent-schedule/parent-schedule.html#L30) | בחרי את שורת הילד הרצוי ברשימה. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/appointment

מסלול `/parent/appointment` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [appointment-scheduler.component.html 24](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L24) | בחרי ערך בשדה ״ילד/ה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 28](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L28) | עדכני את השדה ״ילד/ה״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 43](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L43) | לחצי על ״כל המדריכים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 45](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L45) | בחרי ערך בשדה ״בחר/י מדריך״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 51](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L51) | עדכני את השדה ״חיפוש לפי שם מדריך...״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 93](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L93) | לחצי על ״סגירת פרטי מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 145](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L145) | לחצי על ״סדרת טיפולים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 146](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L146) | לחצי על ״קביעת סדרת טיפולים קבועה באותו יום ושעה (לדוגמה: כל חמישי 16:00)״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 153](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L153) | לחצי על ״הזמנת שיעור בודד״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 154](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L154) | לחצי על ״קביעת שיעור בודד בתאריך ושעה מסוימים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 160](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L160) | לחצי על ״שיעור השלמה״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 161](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L161) | לחצי על ״שיעורים עם זכאות להשלמה, בכפוף לזמינות ולתנאי השיבוץ.״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 169](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L169) | לחצי על ״מילוי מקום״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 170](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L170) | לחצי על ״שיעורים שבוטלו על ידי מדריך וזמינים למילוי מקום״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 234](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L234) | לחצי על ״לא״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 235](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L235) | לחצי על ״כן״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 278](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L278) | לחצי על ״לא״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 279](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L279) | לחצי על ״כן״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 292](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L292) | לחצי על ״ללא הגבלה בחר/י כמות מפגשים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 318](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L318) | סמני או הסירי את הסימון ליד ״סדרה ללא הגבלת שיעורים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 328](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L328) | לחצי על ״בחר/י מסלול תשלום יש להעלות תמיד קובץ אחד בלבד.״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 374](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L374) | לבחירת מסמך הפניה פתחי את בורר הקבצים ובחרי את הקובץ המתאים. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 407](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L407) | לחצי על החץ למעבר לחודש הקודם. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 411](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L411) | לחצי על החץ למעבר לחודש הבא. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 425](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L425) | בחרי יום בלוח הסדרה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 461](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L461) | לחצי על ״בקש סדרה במועד זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר ילד או משתמש מחובר״ · הודעה אפשרית ״חסר מספר שיעורים בסדרה״ · הודעה אפשרית ״יש לבחור מסלול תשלום״ |
| [appointment-scheduler.component.html 501](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L501) | לחצי על ״בחר/י מסלול תשלום יש להעלות תמיד קובץ אחד בלבד.״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 545](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L545) | לבחירת מסמך הפניה פתחי את בורר הקבצים ובחרי את הקובץ המתאים. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 576](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L576) | לחצי על החץ למעבר לחודש הקודם. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 580](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L580) | לחצי על החץ למעבר לחודש הבא. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 592](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L592) | בחרי יום בלוח הסדרה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 629](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L629) | לחצי על ״בקש שיעור בודד במועד זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר ילד או משתמש מחובר״ · הודעה אפשרית ״חסר מספר שיעורים בסדרה״ · הודעה אפשרית ״יש לבחור מסלול תשלום״ |
| [appointment-scheduler.component.html 689](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L689) | לחצי על ״להשלמת שיעור זה״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לבחור ילד״ |
| [appointment-scheduler.component.html 740](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L740) | לחצי על ״קבע שיעור מילוי מקום״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 804](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L804) | לחצי על ״להשלמת שיעור זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור ילד״ |
| [appointment-scheduler.component.html 825](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L825) | עדכני את השדה ״חיפוש מתאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 826](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L826) | עדכני את השדה ״עד תאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 827](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L827) | לחצי על ״חיפוש מועדים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לבחור טווח תאריכים תקין.״ · הודעה אפשרית ״שגיאה בחיפוש חורים להשלמה לשיעור זה״ |
| [appointment-scheduler.component.html 858](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L858) | לחצי על ״קבע שיעור השלמה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור ילד/ה ומדריך לפני קביעת שיעור השלמה״ |
| [appointment-scheduler.component.html 890](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L890) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 891](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L891) | לחצי על ״אישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 916](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L916) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 917](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L917) | לחצי על ״אישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 944](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L944) | לחצי על ״ביטול״. |  |
| [appointment-scheduler.component.html 945](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L945) | לחצי על ״שליחת בקשה״. |  |
| [appointment-scheduler.component.html 966](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L966) | לחצי על ״ביטול״. |  |
| [appointment-scheduler.component.html 967](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L967) | לחצי על ״אישור קביעה״. |  |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/activity-summary

מסלול `/parent/activity-summary` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [parent-activity-summary.html 3](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L3) | לחצי על ״רענון״ כשהפעולה זמינה. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [parent-activity-summary.html 6](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L6) | לחצי על ״יצוא CSV״. |  |
| [parent-activity-summary.html 12](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L12) | לחצי על ״פרטי חודש״. |  |
| [parent-activity-summary.html 13](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L13) | לחצי על ״פרטי שנה״. |  |
| [parent-activity-summary.html 14](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L14) | לחצי על ״כל הפרטים״. |  |
| [parent-activity-summary.html 17](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L17) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [parent-activity-summary.html 21](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L21) | בחרי ערך בשדה ״ילד״. |  |
| [parent-activity-summary.html 37](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L37) | בחרי ערך בשדה ״חודש״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-activity-summary.html 44](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L44) | בחרי ערך בשדה ״סוג שיעור״. |  |
| [parent-activity-summary.html 54](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L54) | בחרי ערך בשדה ״סטטוס תשלום״. |  |
| [parent-activity-summary.html 65](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L65) | בחרי ערך בשדה ״שנה״. |  |
| [parent-activity-summary.html 115](../../src/app/pages/parent-activity-summary/parent-activity-summary.html#L115) | לחצי על ״צפייה״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/payments

מסלול `/parent/payments` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [parent-payments.component.html 4](../../src/app/pages/parent-payments/parent-payments.component.html#L4) | לחצי על ״הוספת כרטיס חדש״ כשהפעולה זמינה. |  |
| [parent-payments.component.html 32](../../src/app/pages/parent-payments/parent-payments.component.html#L32) | לחצי על ״קבע כברירת מחדל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-payments.component.html 65](../../src/app/pages/parent-payments/parent-payments.component.html#L65) | לחצי על ״פתיחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-payments.component.html 82](../../src/app/pages/parent-payments/parent-payments.component.html#L82) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 79 |
| [parent-payments.component.html 117](../../src/app/pages/parent-payments/parent-payments.component.html#L117) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 79 |
| [parent-payments.component.html 121](../../src/app/pages/parent-payments/parent-payments.component.html#L121) | לחצי על ״שמירת אמצעי תשלום״ כשהפעולה זמינה. | חלונית 79 · הודעה אפשרית ״שדות התשלום לא מוכנים״ · הודעה אפשרית ״לא זוהה הורה מחובר״ · הודעה אפשרית ״לא זוהתה סכמת חווה״ · הודעה אפשרית ״שגיאה בפרטי הכרטיס״ · הודעה אפשרית ״שמירת אמצעי תשלום נכשלה״ · הודעה אפשרית ״לא התקבל טוקן מהסליקה״ |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/messages

מסלול `/parent/messages` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [parent-messages.html 4](../../src/app/pages/messages/parent-messages/parent-messages.html#L4) | לחצי על ״פנייה חדשה״. |  |
| [parent-messages.html 10](../../src/app/pages/messages/parent-messages/parent-messages.html#L10) | לחצי על ״פנייה חדשה״. |  |
| [parent-messages.html 11](../../src/app/pages/messages/parent-messages/parent-messages.html#L11) | לחצי על ״השיחות שלי״. |  |
| [parent-messages.html 12](../../src/app/pages/messages/parent-messages/parent-messages.html#L12) | לחצי על ״הודעות מהחווה״. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא הצלחנו לטעון את הודעות החווה.״ |
| [parent-messages.html 18](../../src/app/pages/messages/parent-messages/parent-messages.html#L18) | עדכני את השדה ״תוכן הפנייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-messages.html 29](../../src/app/pages/messages/parent-messages/parent-messages.html#L29) | בחרי ערך בשדה ״נושא הפנייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-messages.html 40](../../src/app/pages/messages/parent-messages/parent-messages.html#L40) | לחצי על ״שליחה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-messages.html 53](../../src/app/pages/messages/parent-messages/parent-messages.html#L53) | לחצי על ״בטיפול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-messages.html 100](../../src/app/pages/messages/parent-messages/parent-messages.html#L100) | עדכני את השדה ״תגובה לפנייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-messages.html 107](../../src/app/pages/messages/parent-messages/parent-messages.html#L107) | לחצי על ״שליחה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-messages.html 194](../../src/app/pages/messages/parent-messages/parent-messages.html#L194) | לחצי על ״ניווט במפות״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/details

מסלול `/parent/details` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [parent-details.html 11](../../src/app/pages/parent-details/parent-details.html#L11) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 12](../../src/app/pages/parent-details/parent-details.html#L12) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 15](../../src/app/pages/parent-details/parent-details.html#L15) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 17](../../src/app/pages/parent-details/parent-details.html#L17) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 18](../../src/app/pages/parent-details/parent-details.html#L18) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 117](../../src/app/pages/parent-details/parent-details.html#L117) | סמני או הסירי את הסימון ליד ״דוא"ל״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 125](../../src/app/pages/parent-details/parent-details.html#L125) | סמני או הסירי את הסימון ליד ״ווטסאפ״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 149](../../src/app/pages/parent-details/parent-details.html#L149) | לחצי על ״שמור״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 150](../../src/app/pages/parent-details/parent-details.html#L150) | לחצי על ״ביטול״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## parent/requests

מסלול `/parent/requests` · parent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-details.component.html 19](../../src/app/pages/independent-details/independent-details.component.html#L19) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 21](../../src/app/pages/independent-details/independent-details.component.html#L21) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 25](../../src/app/pages/independent-details/independent-details.component.html#L25) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 102](../../src/app/pages/independent-details/independent-details.component.html#L102) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 106](../../src/app/pages/independent-details/independent-details.component.html#L106) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 263](../../src/app/pages/independent-details/independent-details.component.html#L263) | לחצי על ״שמור״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 267](../../src/app/pages/independent-details/independent-details.component.html#L267) | לחצי על ״ביטול״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 11](../../src/app/pages/parent-details/parent-details.html#L11) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 12](../../src/app/pages/parent-details/parent-details.html#L12) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 15](../../src/app/pages/parent-details/parent-details.html#L15) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 17](../../src/app/pages/parent-details/parent-details.html#L17) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 18](../../src/app/pages/parent-details/parent-details.html#L18) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 117](../../src/app/pages/parent-details/parent-details.html#L117) | סמני או הסירי את הסימון ליד ״דוא"ל״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 125](../../src/app/pages/parent-details/parent-details.html#L125) | סמני או הסירי את הסימון ליד ״ווטסאפ״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 149](../../src/app/pages/parent-details/parent-details.html#L149) | לחצי על ״שמור״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 150](../../src/app/pages/parent-details/parent-details.html#L150) | לחצי על ״ביטול״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 18](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L18) | עדכני את השדה ״סיבת דחייה לכל הבקשות (אופציונלי)״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 58](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L58) | עדכני את השדה ״סיבת דחייה״ כשהפעולה זמינה. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 75](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L75) | לחצי על ״ביטול״. | חלונית 1 |
| [bulk-decision-dialog.component.html 76](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״אשרי בקשות״ ובין ״דחי בקשות״. | חלונית 1 |
| [bulk-run-report-dialog.component.html 8](../../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.html#L8) | לחצי על ״סגור״. |  |
| [instructor-message.ts 19](../../src/app/secretarial-requests-page/instructor-message.ts#L19) | עדכני את השדה ״תשובה למדריך (לא חובה)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-message.ts 21](../../src/app/secretarial-requests-page/instructor-message.ts#L21) | לחצי על ״סיום טיפול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן לסיים את הטיפול. יש לרענן ולבדוק אם הפנייה כבר טופלה.״ |
| [request-add-child-details.component.html 87](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L87) | לחצי על ״תקנון חתום״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בפתיחת תקנון חתום״ |
| [request-add-child-details.component.html 134](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L134) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 138](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L138) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-child-details.component.html 142](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L142) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-add-child-details.component.html 148](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L148) | לחצי על ״הוספה לרשימת המתנה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסרים פרטי ילד או הורה בבקשה״ · הודעה אפשרית ״שגיאה בטעינת המדריכים״ |
| [request-add-child-details.component.html 161](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L161) | לחצי על ״תקנון חתום פתיחה בלשונית חדשה סגור עדיין אין תקנון חתום לילד הזה.״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 167](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L167) | לחצי על ״פתיחה בלשונית חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 171](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L171) | לחצי על ״סגור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 56](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L56) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 64](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L64) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת רוכב עצמאי״ |
| [request-add-independent-details.component.html 69](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L69) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי אושרה בהצלחה ✅״ · הודעה אפשרית ״שגיאה באישור בקשת רוכב עצמאי״ |
| [request-add-parent-details.component.html 42](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L42) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-parent-details.component.html 50](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L50) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-parent-details.component.html 55](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L55) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור בקשת הרשמה״ |
| [request-cancel-occurrence-details.component.html 28](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L28) | עדכני את השדה ״הערה להחלטה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-cancel-occurrence-details.component.html 33](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L33) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ |
| [request-cancel-occurrence-details.component.html 37](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L37) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ |
| [request-fill-in-details.component.html 82](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L82) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-fill-in-details.component.html 86](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L86) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״נדחה ✅״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-fill-in-details.component.html 90](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L90) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״], // אם אין לך סטייל כזה, שימי [״ · הודעה אפשרית ״אושר ✅״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-instructor-day-off-details.component.html 43](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L43) | לחצי על ״צפייה באישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 58](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L58) | לחצי על ״רענון רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בטעינת השיעורים שיתבטלו״ |
| [request-instructor-day-off-details.component.html 94](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L94) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 98](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L98) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״נדחה ✅״ |
| [request-instructor-day-off-details.component.html 102](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L102) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצא מזהה בקשה״ · הודעה אפשרית ״לא נמצא משתמש מאשר״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״לא נמצא Firebase token. ייתכן שהמשתמש לא מחובר״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ |
| [request-makeup-lesson-details.component.html 70](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L70) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-makeup-lesson-details.component.html 74](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L74) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-makeup-lesson-details.component.html 78](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L78) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-new-series-details.component.html 117](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L117) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 168](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L168) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 175](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L175) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״שגיאה בדחייה״ |
| [request-remove-child-details.component.html 88](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L88) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-remove-child-details.component.html 91](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L91) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-remove-child-details.component.html 95](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L95) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור המחיקה״ |
| [request-rider-service-details.component.html 72](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L72) | לחצי על ״פתיחת האישור המצורף״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 93](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L93) | עדכני את השדה ״הערה פנימית / סיבת דחייה...״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 102](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L102) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת השירות״ |
| [request-rider-service-details.component.html 106](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L106) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה אושרה בהצלחה״ · הודעה אפשרית ״שגיאה באישור בקשת השירות״ |
| [request-single-lesson-details.component.html 79](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L79) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 121](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L121) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 126](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L126) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה.״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ |
| [secretarial-requests-page.component.html 24](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L24) | לחצי על ״סגירה״. | חלונית 20 · התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 122](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L122) | לחצי על ״רענון״ כשהפעולה זמינה. |  |
| [secretarial-requests-page.component.html 128](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L128) | לחצי על ״סינון עמוק״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 147](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L147) | לחצי על ״ממתינים״. |  |
| [secretarial-requests-page.component.html 155](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L155) | לחצי על ״הכל״. |  |
| [secretarial-requests-page.component.html 162](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L162) | לחצי על ״מאושרים״. |  |
| [secretarial-requests-page.component.html 170](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L170) | לחצי על ״נדחו״. |  |
| [secretarial-requests-page.component.html 180](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L180) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 193](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L193) | בחרי ערך בשדה ״סינון לפי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 203](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L203) | עדכני את השדה ״שם ילד, מדריך או טקסט חופשי...״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 209](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L209) | בחרי ערך בשדה ״סוג בקשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 233](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L233) | לחצי על ״אשרי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 237](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L237) | לחצי על ״דחי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 241](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L241) | לחצי על ״נקה בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 269](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L269) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 344](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L344) | לחצי על ״פתח/י פרטים״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog-host.component.ts 20](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L20) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [request-matching-dialog-host.component.ts 36](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L36) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 26 |
| [request-matching-dialog.component.html 14](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L14) | לחצי על ״סגירה״. | חלונית 1 |
| [request-matching-dialog.component.html 68](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L68) | לחצי על ״חזרה לכל ההתאמות״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 148](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L148) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״החלפת הצעה״ ובין ״שליחת הצעה״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לבדוק את ההצעות הקיימות.״ · הודעה אפשרית ״קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.״ · הודעה אפשרית ״מועד תחילת הסדרה כבר עבר.״ |
| [request-matching-dialog.component.html 182](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 321](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L321) | בדקי את מצב הכפתור. התווית משתנה בין ״מחפשים התאמות״ ובין ״חיפוש מחדש״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 334](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L334) | לחצי על ״ביטול״. | חלונית 1 |
| [waiting-list-dialog.html 1](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [waiting-list-dialog.html 9](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L9) | לחצי על ״סגירה״. | חלונית 3 |
| [waiting-list-dialog.html 32](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L32) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 36](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L36) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waiting-list-dialog.html 87](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L87) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [waiting-list-dialog.html 93](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L93) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 118](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L118) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 163](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L163) | עדכני את השדה ״כל המדריכים״. | חלונית 3 |
| [waiting-list-dialog.html 169](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L169) | עדכני את השדה ״בחירת מדריכים מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 194](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L194) | עדכני את השדה ״חיפוש מדריך...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 303](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L303) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 309](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L309) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 315](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L315) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 329](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L329) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 358](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L358) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 366](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L366) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 374](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L374) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 389](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L389) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 464](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L464) | עדכני את השדה ״סיבת הפניה״. | חלונית 3 |
| [waiting-list-dialog.html 477](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L477) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 481](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L481) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |

## instructor/schedule

מסלול `/instructor/schedule` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [instructor-lesson-card.html 26](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L26) | לחצי על ״הגיע״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-lesson-card.html 28](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L28) | לחצי על ״לא הגיע״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-lesson-card.html 31](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L31) | לחצי על ״דיווח לקבוצה״. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 3](../../src/app/custom-widget/schedule/schedule-toolbar.html#L3) | לחצי על ״רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 6](../../src/app/custom-widget/schedule/schedule-toolbar.html#L6) | לחצי על ״לפי שעות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 10](../../src/app/custom-widget/schedule/schedule-toolbar.html#L10) | לחצי על ״שבועי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 15](../../src/app/custom-widget/schedule/schedule-toolbar.html#L15) | לחצי על ״חודשי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 25](../../src/app/custom-widget/schedule/schedule-toolbar.html#L25) | לחצי על ״הבא״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 32](../../src/app/custom-widget/schedule/schedule-toolbar.html#L32) | עדכני את השדה ״בחירת תאריך״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 36](../../src/app/custom-widget/schedule/schedule-toolbar.html#L36) | לחצי על ״קודם״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 42](../../src/app/custom-widget/schedule/schedule-toolbar.html#L42) | לחצי על ״היום״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 47](../../src/app/custom-widget/schedule/schedule-toolbar.html#L47) | לחצי על ״טען מחדש את הלוח״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 53](../../src/app/custom-widget/schedule/schedule-toolbar.html#L53) | בדקי את מצב הכפתור. התווית משתנה בין ״צמצם״ ובין ״מסך מלא״. |  |
| [schedule-toolbar.html 58](../../src/app/custom-widget/schedule/schedule-toolbar.html#L58) | לחצי על ״שבץ סוסים ומגרשים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule.html 1](../../src/app/custom-widget/schedule/schedule.html#L1) | לחצי על ״שעה״. |  |
| [schedule.html 65](../../src/app/custom-widget/schedule/schedule.html#L65) | לחצי על ״זימון או השלמה ·״. | התצוגה מותנית במצב המסך או הרשומה |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [note-suggestions.component.ts 34](../../src/app/pages/Notes/note-suggestions.component.ts#L34) | לחצי על ״הערות מוכנות״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 37](../../src/app/pages/Notes/note-suggestions.component.ts#L37) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 41](../../src/app/pages/Notes/note-suggestions.component.ts#L41) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 45](../../src/app/pages/Notes/note-suggestions.component.ts#L45) | עדכני את השדה ״חיפוש בהערות מוכנות״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 55](../../src/app/pages/Notes/note-suggestions.component.ts#L55) | לחצי על ״הקודם״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note-suggestions.component.ts 57](../../src/app/pages/Notes/note-suggestions.component.ts#L57) | לחצי על ״הבא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 67](../../src/app/pages/Notes/note.component.html#L67) | לחצי על ״סגור״ כשהפעולה זמינה. | חלונית 2 |
| [note.component.html 108](../../src/app/pages/Notes/note.component.html#L108) | לחצי על ״לחיצה כפולה להסרת הנוכחות״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 125](../../src/app/pages/Notes/note.component.html#L125) | לחצי על ״לחיצה כפולה להסרת הנוכחות״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 182](../../src/app/pages/Notes/note.component.html#L182) | עדכני את השדה ״כתוב הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 188](../../src/app/pages/Notes/note.component.html#L188) | לחצי על ״הוסף״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 226](../../src/app/pages/Notes/note.component.html#L226) | לחצי על ״מעבר לכרטיס הילד״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [note.component.html 232](../../src/app/pages/Notes/note.component.html#L232) | בדקי את מצב הכפתור. התווית משתנה בין ״צפייה באינטק״ ובין ״אין אינטק״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 294](../../src/app/pages/Notes/note.component.html#L294) | סמני או הסירי את הסימון ליד ״ניתן להשלמה״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין הרשאה לשנות את פרטי הביטול.״ |
| [note.component.html 301](../../src/app/pages/Notes/note.component.html#L301) | סמני או הסירי את הסימון ליד ״מחויב בתשלום״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין הרשאה לשנות את פרטי הביטול.״ |
| [note.component.html 319](../../src/app/pages/Notes/note.component.html#L319) | בחרי ערך בשדה ״סוס״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 325](../../src/app/pages/Notes/note.component.html#L325) | בחרי ערך בשדה ״מגרש״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 360](../../src/app/pages/Notes/note.component.html#L360) | לחצי על ״עריכת הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 364](../../src/app/pages/Notes/note.component.html#L364) | לחצי על ״שמירת הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 368](../../src/app/pages/Notes/note.component.html#L368) | לחצי על ״מחיקת הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 419](../../src/app/pages/Notes/note.component.html#L419) | עדכני את השדה ״הערה לחיוב / משרד״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 423](../../src/app/pages/Notes/note.component.html#L423) | לחצי על ״שמור הערת משרד״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 439](../../src/app/pages/Notes/note.component.html#L439) | לחצי על ״אינטק פתיחת הקובץ בחלון חדש״. | התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 443](../../src/app/pages/Notes/note.component.html#L443) | לחצי על ״סגירה״. | חלונית 440 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 448](../../src/app/pages/Notes/note.component.html#L448) | לחצי על ״פתיחת הקובץ בחלון חדש״. | חלונית 440 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 44](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L44) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 46](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L46) | לחצי על ״הוסף הפסקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 50](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L50) | לחצי על ״קצר הפסקה להיום״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 54](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L54) | בדקי את מצב הכפתור. התווית משתנה בין ״בטל הפסקה חד־פעמית״ ובין ״בטל הפסקה להיום״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 58](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L58) | לחצי על ״יום חופש״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 59](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L59) | לחצי על ״יום מחלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 60](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L60) | לחצי על ״יום אישי״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 61](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L61) | לחצי על ״אחר״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 70](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L70) | לחצי על ״× נוכחות ודיווח לשיעור טוען נוכחות… נסי שוב כרטיס ילד הגיע לא הגיע נשמר״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״ההגעה נשמרה. יש להשלים את שמירת הדיווח לפני הסגירה.״ |
| [instructor-schedule.html 75](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L75) | לחצי על ״× נוכחות ודיווח לשיעור טוען נוכחות… נסי שוב כרטיס ילד הגיע לא הגיע נשמר״. | חלונית 75 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״ההגעה נשמרה. יש להשלים את שמירת הדיווח לפני הסגירה.״ |
| [instructor-schedule.html 85](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L85) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 75 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״ההגעה נשמרה. יש להשלים את שמירת הדיווח לפני הסגירה.״ |
| [instructor-schedule.html 103](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L103) | לחצי על ״נסי שוב״. | חלונית 93 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 113](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L113) | לחצי על ״כרטיס ילד״ כשהפעולה זמינה. | חלונית 93 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 145](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L145) | לחצי על ״הגיע״ כשהפעולה זמינה. | חלונית 93 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 152](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L152) | לחצי על ״לא הגיע״ כשהפעולה זמינה. | חלונית 93 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 179](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L179) | בדקי את מצב הכפתור. התווית משתנה בין ״שמירת הגעה״ ובין ״שמירת היעדרות״ ובין ״שמירה״. | חלונית 93 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להוסיף דיווח לפני שמירת הגעה.״ · הודעה אפשרית ״פרטי המדריך או החווה אינם תואמים ללוח. יש לרענן את העמוד לפני השמירה.״ · הודעה אפשרית ״הנוכחות נשמרה. יש לבדוק את ההערה בכרטיס הילד לפני שמירה נוספת.״ |
| [instructor-schedule.html 200](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L200) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 202](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L202) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 201 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 213](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L213) | עדכני את השדה ״מתאריך״. | חלונית 204 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 218](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L218) | עדכני את השדה ״עד תאריך״. | חלונית 204 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 230](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L230) | בחרי ערך בשדה ״משעה״. | חלונית 204 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 238](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L238) | בחרי ערך בשדה ״עד שעה״. | חלונית 204 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 250](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L250) | בחרי קובץ בשדה ״אישור מחלה (אופציונלי)״. | חלונית 204 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 293](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L293) | לחצי על ״ביטול״. | חלונית 201 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 295](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L295) | לחצי על ״אישור ושליחה״ כשהפעולה זמינה. | חלונית 201 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חובה לבחור מתאריך ועד תאריך״ · הודעה אפשרית ״חובה לבחור שעות התחלה וסיום״ · הודעה אפשרית ״שעת הסיום חייבת להיות אחרי שעת ההתחלה״ · הודעה אפשרית ״שגיאה בשמירת הבקשה״ |
| [instructor-schedule.html 305](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L305) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 308](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L308) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 307 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 327](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L327) | עדכני את השדה ״עד שעה״. | חלונית 310 · התצוגה מותנית במצב המסך או הרשומה · קפיצה 900 |
| [instructor-schedule.html 351](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L351) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 307 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-schedule.html 354](../../src/app/pages/schedule/instructor-schedule/instructor-schedule.html#L354) | בדקי את מצב הכפתור. התווית משתנה בין ״אישור ביטול״ ובין ״שמירה״. | חלונית 307 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״ניתן לקצר את ההפסקה בלבד, ולא להאריך אותה.״ · הודעה אפשרית ״יש לבחור שעת סיום מוקדמת יותר.״ · הודעה אפשרית ״לא ניתן היה לעדכן את ההפסקה.״ |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## instructor/monthly-summary

מסלול `/instructor/monthly-summary` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [control-center.html 7](../../src/app/pages/monthly-summary/control-center.html#L7) | לחצי על ״חודש קודם״. |  |
| [control-center.html 8](../../src/app/pages/monthly-summary/control-center.html#L8) | עדכני את השדה ״חודש הדוח״. |  |
| [control-center.html 9](../../src/app/pages/monthly-summary/control-center.html#L9) | לחצי על ״חודש הבא״. |  |
| [control-center.html 10](../../src/app/pages/monthly-summary/control-center.html#L10) | לחצי על ״רענון״ כשהפעולה זמינה. | הודעה אפשרית ״שכר״ · הודעה אפשרית ״חיבור לחווה״ |
| [control-center.html 46](../../src/app/pages/monthly-summary/control-center.html#L46) | לחצי על ״סגירת הפירוט״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 49](../../src/app/pages/monthly-summary/control-center.html#L49) | לחצי על ״טעינת הפירוט נכשלה · ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 55](../../src/app/pages/monthly-summary/control-center.html#L55) | לחצי על ״כל המשבצות״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 56](../../src/app/pages/monthly-summary/control-center.html#L56) | לחצי על ״מזכות ללא הפסקות״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 57](../../src/app/pages/monthly-summary/control-center.html#L57) | לחצי על ״ללא זכאות״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 58](../../src/app/pages/monthly-summary/control-center.html#L58) | לחצי על ״לבירור״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 63](../../src/app/pages/monthly-summary/control-center.html#L63) | לחצי על ״ייצוא דוח שכר ל־Excel״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שכר״ · הודעה אפשרית ״חיבור לחווה״ · הודעה אפשרית ״ התראות בגיליון הבדיקות״ · הודעה אפשרית ״הייצוא לא הושלם״ |
| [control-center.html 99](../../src/app/pages/monthly-summary/control-center.html#L99) | לחצי על ״למסך הטיפול בחיובי החודש (לפי תנאי הגבייה)״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 106](../../src/app/pages/monthly-summary/control-center.html#L106) | לחצי על ״פתיחת הלוח שלי״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 110](../../src/app/pages/monthly-summary/control-center.html#L110) | לחצי על ״לילדים ללא סדרה״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 111](../../src/app/pages/monthly-summary/control-center.html#L111) | לחצי על ״לכל הילדים הפעילים״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 140](../../src/app/pages/monthly-summary/control-center.html#L140) | לחצי על ״הקודם״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 141](../../src/app/pages/monthly-summary/control-center.html#L141) | לחצי על ״הבא״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 160](../../src/app/pages/monthly-summary/control-center.html#L160) | לחצי על ״לשיעורים ולתעריפים״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 165](../../src/app/pages/monthly-summary/control-center.html#L165) | לחצי על ״לחלונות הפנויים״. |  |
| [control-center.html 166](../../src/app/pages/monthly-summary/control-center.html#L166) | לחצי על ״למגמת התקבולים״. |  |
| [control-center.html 167](../../src/app/pages/monthly-summary/control-center.html#L167) | לחצי על ״דוחות שנתיים וייצוא נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 4](../../src/app/pages/monthly-summary/monthly-summary.html#L4) | לחצי על ״חזרה לכרטיס תלמיד״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [monthly-summary.html 14](../../src/app/pages/monthly-summary/monthly-summary.html#L14) | לחצי על ״רענון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [monthly-summary.html 22](../../src/app/pages/monthly-summary/monthly-summary.html#L22) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [monthly-summary.html 26](../../src/app/pages/monthly-summary/monthly-summary.html#L26) | בחרי ערך בשדה ״שנה״. |  |
| [monthly-summary.html 33](../../src/app/pages/monthly-summary/monthly-summary.html#L33) | בחרי ערך בשדה ״חודש״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 40](../../src/app/pages/monthly-summary/monthly-summary.html#L40) | בחרי ערך בשדה ״מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 47](../../src/app/pages/monthly-summary/monthly-summary.html#L47) | בחרי ערך בשדה ״גורם מממן״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 63](../../src/app/pages/monthly-summary/monthly-summary.html#L63) | לחצי על ״סקירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 64](../../src/app/pages/monthly-summary/monthly-summary.html#L64) | לחצי על ״דיווחי קופות״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 65](../../src/app/pages/monthly-summary/monthly-summary.html#L65) | לחצי על ״חיובים לפי חודש״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 66](../../src/app/pages/monthly-summary/monthly-summary.html#L66) | לחצי על ״דוח שעות מדריכים״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 73](../../src/app/pages/monthly-summary/monthly-summary.html#L73) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [monthly-summary.html 134](../../src/app/pages/monthly-summary/monthly-summary.html#L134) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [monthly-summary.html 155](../../src/app/pages/monthly-summary/monthly-summary.html#L155) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לטעון את פירוט הפעילות השנתית. נסי שוב.״ |
| [monthly-summary.html 167](../../src/app/pages/monthly-summary/monthly-summary.html#L167) | לחצי על ״פרטי / קבוצתי״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 175](../../src/app/pages/monthly-summary/monthly-summary.html#L175) | לחצי על ״שיעור מפגשים שאושרו״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 192](../../src/app/pages/monthly-summary/monthly-summary.html#L192) | לחצי על ״ממתינים״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 197](../../src/app/pages/monthly-summary/monthly-summary.html#L197) | לחצי על ״בוטלו״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 202](../../src/app/pages/monthly-summary/monthly-summary.html#L202) | לחצי על ״בוטלו ע״י הורים״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 208](../../src/app/pages/monthly-summary/monthly-summary.html#L208) | לחצי על ״בוטלו ע״י צוות״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 214](../../src/app/pages/monthly-summary/monthly-summary.html#L214) | לחצי על ״השלמות שבוצעו״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 244](../../src/app/pages/monthly-summary/monthly-summary.html#L244) | לחצי על ״גרפים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 249](../../src/app/pages/monthly-summary/monthly-summary.html#L249) | לחצי על ״דוחות״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 368](../../src/app/pages/monthly-summary/monthly-summary.html#L368) | בדקי את מצב הכפתור. התווית משתנה בין ״ייצוא חודשי ל־Excel״ ובין ״ייצוא שנתי ל־Excel״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר xlsx. להריץ: npm i xlsx״ |
| [monthly-summary.html 372](../../src/app/pages/monthly-summary/monthly-summary.html#L372) | לחצי על ״דוח שעות מדריכים״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הפקת דוח השעות והשכר נכשלה״ |
| [monthly-summary.html 378](../../src/app/pages/monthly-summary/monthly-summary.html#L378) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 382](../../src/app/pages/monthly-summary/monthly-summary.html#L382) | בחרי ערך בשדה ״סוג שיעור״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 391](../../src/app/pages/monthly-summary/monthly-summary.html#L391) | בחרי ערך בשדה ״סטטוס״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 402](../../src/app/pages/monthly-summary/monthly-summary.html#L402) | בחרי ערך בשדה ״מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 414](../../src/app/pages/monthly-summary/monthly-summary.html#L414) | עדכני את השדה ״חיפוש״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 422](../../src/app/pages/monthly-summary/monthly-summary.html#L422) | עדכני את השדה ״חיפוש לפי שם ילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## instructor/settings

מסלול `/instructor/settings` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [instructor-settings.html 5](../../src/app/pages/instructor-settings/instructor-settings.html#L5) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״❌ גיל מקסימלי חייב להיות גדול מגיל מינימלי״ · הודעה אפשרית ״יש שגיאה בבחירת מגדרים/טווח גילאים. תקני ונסי שוב.״ · הודעה אפשרית ״אין משתמש מחובר״ · הודעה אפשרית ״הפרטים נשמרו בהצלחה!״ · הודעה אפשרית ״❌ שגיאה בשמירת פרטים״ |
| [instructor-settings.html 16](../../src/app/pages/instructor-settings/instructor-settings.html#L16) | לחצי על ״העלאת תמונת פרופיל״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 25](../../src/app/pages/instructor-settings/instructor-settings.html#L25) | עדכני את השדה ״שם מלא *״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [instructor-settings.html 35](../../src/app/pages/instructor-settings/instructor-settings.html#L35) | עדכני את השדה ״דוא"ל״ כשהפעולה זמינה. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 48](../../src/app/pages/instructor-settings/instructor-settings.html#L48) | עדכני את השדה ״טלפון״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 53](../../src/app/pages/instructor-settings/instructor-settings.html#L53) | עדכני את השדה ״כתובת״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 60](../../src/app/pages/instructor-settings/instructor-settings.html#L60) | בחרי קובץ בשדה ״השכלה / תעודה״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 65](../../src/app/pages/instructor-settings/instructor-settings.html#L65) | בחרי ערך בשדה ״מגדר״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 76](../../src/app/pages/instructor-settings/instructor-settings.html#L76) | עדכני את השדה ״תעודת מדריך״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 135](../../src/app/pages/instructor-settings/instructor-settings.html#L135) | עדכני את השדה ״מגיל״ כשהפעולה זמינה. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [instructor-settings.html 148](../../src/app/pages/instructor-settings/instructor-settings.html#L148) | עדכני את השדה ״עד גיל״ כשהפעולה זמינה. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [instructor-settings.html 171](../../src/app/pages/instructor-settings/instructor-settings.html#L171) | עדכני את השדה ״מגיל״ כשהפעולה זמינה. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [instructor-settings.html 184](../../src/app/pages/instructor-settings/instructor-settings.html#L184) | עדכני את השדה ״עד גיל״ כשהפעולה זמינה. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [instructor-settings.html 278](../../src/app/pages/instructor-settings/instructor-settings.html#L278) | עדכני את השדה ״מדריכת רכיבה מוסמכת עם ניסיון רב...״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-settings.html 334](../../src/app/pages/instructor-settings/instructor-settings.html#L334) | לחצי על ״שמור פרטים אישיים״. | טופס 5 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## instructor/intakes

מסלול `/instructor/intakes` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [instructor-intakes.html 3](../../src/app/pages/instructor-intakes/instructor-intakes.html#L3) | לחצי על ״רענון״ כשהפעולה זמינה. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [instructor-intakes.html 13](../../src/app/pages/instructor-intakes/instructor-intakes.html#L13) | לחצי על ״ממתינים למילוי״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-intakes.html 23](../../src/app/pages/instructor-intakes/instructor-intakes.html#L23) | לחצי על ״צפייה באינטק״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לפתוח את השאלון. יש לרענן ולבדוק את השיוך למדריך.״ |
| [instructor-intakes.html 34](../../src/app/pages/instructor-intakes/instructor-intakes.html#L34) | בדקי את מצב הכפתור. התווית משתנה בין ״עריכת האינטק״ ובין ״מילוי אינטק״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לפתוח את השאלון. יש לרענן ולבדוק את השיוך למדריך.״ |
| [instructor-intakes.html 35](../../src/app/pages/instructor-intakes/instructor-intakes.html#L35) | לחצי על ״תשובות ההורה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לפתוח את השאלון. יש לרענן ולבדוק את השיוך למדריך.״ |
| [instructor-intakes.html 42](../../src/app/pages/instructor-intakes/instructor-intakes.html#L42) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 42 · הודעה אפשרית ״יש להשלים את שאלות החובה.״ · הודעה אפשרית ״יש למלא את מטרות הטיפול או להסיר שורות ריקות.״ |
| [instructor-intakes.html 44](../../src/app/pages/instructor-intakes/instructor-intakes.html#L44) | לחצי על ״סגירה״ כשהפעולה זמינה. | טופס 42 |
| [instructor-intakes.html 47](../../src/app/pages/instructor-intakes/instructor-intakes.html#L47) | לחצי על ״צפייה ועריכה של תשובות ההורה״ כשהפעולה זמינה. | טופס 42 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לפתוח את השאלון. יש לרענן ולבדוק את השיוך למדריך.״ |
| [instructor-intakes.html 51](../../src/app/pages/instructor-intakes/instructor-intakes.html#L51) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 42 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [instructor-intakes.html 56](../../src/app/pages/instructor-intakes/instructor-intakes.html#L56) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 42 · שדה חובה |
| [instructor-intakes.html 64](../../src/app/pages/instructor-intakes/instructor-intakes.html#L64) | לחצי על ״הגשת האינטק״ כשהפעולה זמינה. | טופס 42 |
| [instructor-intakes.html 65](../../src/app/pages/instructor-intakes/instructor-intakes.html#L65) | לחצי על ״ביטול״ כשהפעולה זמינה. | טופס 42 |
| [instructor-intakes.html 73](../../src/app/pages/instructor-intakes/instructor-intakes.html#L73) | לחצי על ״חזרה לעריכה״. |  |
| [instructor-intakes.html 74](../../src/app/pages/instructor-intakes/instructor-intakes.html#L74) | לחצי על ״אישור והגשה״. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האינטק כבר הוגש או אינו משויך אליך. יש לסגור ולרענן את הרשימה.״ · הודעה אפשרית ״לא התקבל אישור לשמירה. התשובות עדיין כאן, אפשר לנסות שוב.״ |
| [instructor-intakes.html 81](../../src/app/pages/instructor-intakes/instructor-intakes.html#L81) | לחצי על ״חזרה לעריכה״. |  |
| [instructor-intakes.html 82](../../src/app/pages/instructor-intakes/instructor-intakes.html#L82) | לחצי על ״סגירה ללא שמירה״. |  |
| [intake-details.html 3](../../src/app/pages/instructor-intakes/intake-details.html#L3) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש למלא את כל שאלות החובה.״ · הודעה אפשרית ״התשובות עודכנו בחלון אחר. העתיקו את השינויים ופתחו מחדש את האינטק.״ · הודעה אפשרית ״שמירת התיקונים לא אושרה. בדקו את התשובות ואת השיוך לאינטק.״ |
| [intake-details.html 5](../../src/app/pages/instructor-intakes/intake-details.html#L5) | לחצי על ״סגירה״ כשהפעולה זמינה. | טופס 3 |
| [intake-details.html 14](../../src/app/pages/instructor-intakes/intake-details.html#L14) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 3 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [intake-details.html 19](../../src/app/pages/instructor-intakes/intake-details.html#L19) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 3 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [intake-details.html 41](../../src/app/pages/instructor-intakes/intake-details.html#L41) | לחצי על ״שמירת תיקונים״ כשהפעולה זמינה. | טופס 3 · התצוגה מותנית במצב המסך או הרשומה |
| [intake-details.html 42](../../src/app/pages/instructor-intakes/intake-details.html#L42) | לחצי על ״ביטול עריכה״ כשהפעולה זמינה. | טופס 3 · התצוגה מותנית במצב המסך או הרשומה |
| [intake-details.html 43](../../src/app/pages/instructor-intakes/intake-details.html#L43) | לחצי על ״עריכת תשובות ההורה״. | טופס 3 · התצוגה מותנית במצב המסך או הרשומה |
| [intake-details.html 44](../../src/app/pages/instructor-intakes/intake-details.html#L44) | לחצי על ״סגירה״. | טופס 3 · התצוגה מותנית במצב המסך או הרשומה |
| [intake-details.html 51](../../src/app/pages/instructor-intakes/intake-details.html#L51) | לחצי על ״חזרה לעריכה״. |  |
| [intake-details.html 52](../../src/app/pages/instructor-intakes/intake-details.html#L52) | לחצי על ״סגירה ללא שמירה״. |  |
| [intake-goals.ts 15](../../src/app/pages/instructor-intakes/intake-goals.ts#L15) | עדכני את השדה ״לדוגמה, חיזוק הביטחון העצמי״. | שדה חובה |
| [intake-goals.ts 18](../../src/app/pages/instructor-intakes/intake-goals.ts#L18) | לחצי על ״הסרת מטרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-goals.ts 21](../../src/app/pages/instructor-intakes/intake-goals.ts#L21) | לחצי על ״＋ הוספת מטרה״. |  |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## instructor/availability

מסלול `/instructor/availability` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [availability-tab.html 69](../../src/app/pages/availability-tab/availability-tab.html#L69) | לחצי על ״הזז סדרה״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הזזת סדרה עדיין לא זמינה — חסרה פונקציית move_lesson_series״ |
| [availability-tab.html 74](../../src/app/pages/availability-tab/availability-tab.html#L74) | לחצי על ״בטל סדרה״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״הסדרה הסתיימה״ · הודעה אפשרית ״שגיאה בסיום הסדרה״ |
| [availability-tab.html 81](../../src/app/pages/availability-tab/availability-tab.html#L81) | לחצי על ״הזז שיעור״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״חסרים נתוני ילד או תאריך״ · הודעה אפשרית ״שגיאה בטעינת אפשרויות להזזה״ |
| [availability-tab.html 86](../../src/app/pages/availability-tab/availability-tab.html#L86) | לחצי על ״ביטול שיעור״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר תאריך מופע לשיעור הזה״ · הודעה אפשרית ״לא ניתן לזהות את המופע. יש לרענן את הרשימה״ · הודעה אפשרית ״המופע כבר טופל או שאינו זמין לביטול. יש לרענן את הרשימה״ · הודעה אפשרית ״השיעור בוטל עם אפשרות השלמה״ · הודעה אפשרית ״שגיאה בביטול השיעור״ |
| [availability-tab.html 114](../../src/app/pages/availability-tab/availability-tab.html#L114) | לחצי על ״הבנתי״. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 115](../../src/app/pages/availability-tab/availability-tab.html#L115) | לחצי על ״אישור ושמירה״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״רק מזכירה יכולה לאשר שינוי שמשפיע על שיעורים קיימים״ · הודעה אפשרית ״יש לטפל בכל השיעורים המושפעים לפני שמירת הזמינות״ |
| [availability-tab.html 153](../../src/app/pages/availability-tab/availability-tab.html#L153) | לחצי על ״שמור זמינות״ כשהפעולה זמינה. | הודעה אפשרית ״יש שגיאה בטווח שעות״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״הזמינות נעולה לעריכה״ · הודעה אפשרית ״אין שינויים לשמירה״ · הודעה אפשרית ״קיימים שיעורים שיושפעו מהשינוי. יש לפנות למזכירה לצורך טיפול.״ |
| [availability-tab.html 176](../../src/app/pages/availability-tab/availability-tab.html#L176) | סמני או בטלי את בחירת היום המתאים. |  |
| [availability-tab.html 192](../../src/app/pages/availability-tab/availability-tab.html#L192) | לחצי על ״מחיקת משבצת״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 227](../../src/app/pages/availability-tab/availability-tab.html#L227) | לחצי על ״הוספת טווח זמן חדש״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 239](../../src/app/pages/availability-tab/availability-tab.html#L239) | לחצי על ״שמור זמינות״ כשהפעולה זמינה. | הודעה אפשרית ״יש שגיאה בטווח שעות״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״הזמינות נעולה לעריכה״ · הודעה אפשרית ״אין שינויים לשמירה״ · הודעה אפשרית ״קיימים שיעורים שיושפעו מהשינוי. יש לפנות למזכירה לצורך טיפול.״ |
| [availability-tab.html 251](../../src/app/pages/availability-tab/availability-tab.html#L251) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 250 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 278](../../src/app/pages/availability-tab/availability-tab.html#L278) | לחצי על ״ביטול״. | חלונית 250 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 279](../../src/app/pages/availability-tab/availability-tab.html#L279) | לחצי על ״אישור״ כשהפעולה זמינה. | חלונית 250 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 288](../../src/app/pages/availability-tab/availability-tab.html#L288) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 287 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 310](../../src/app/pages/availability-tab/availability-tab.html#L310) | לחצי על ״ביטול״. | חלונית 287 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 311](../../src/app/pages/availability-tab/availability-tab.html#L311) | לחצי על ״אישור הזזה״. | חלונית 287 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״חסר סלוט להזזה״ · הודעה אפשרית ״השיעור הוזז בהצלחה״ · הודעה אפשרית ״שגיאה בהזזת השיעור״ |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## instructor/requests

מסלול `/instructor/requests` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-details.component.html 19](../../src/app/pages/independent-details/independent-details.component.html#L19) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 21](../../src/app/pages/independent-details/independent-details.component.html#L21) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 25](../../src/app/pages/independent-details/independent-details.component.html#L25) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 102](../../src/app/pages/independent-details/independent-details.component.html#L102) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 106](../../src/app/pages/independent-details/independent-details.component.html#L106) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 263](../../src/app/pages/independent-details/independent-details.component.html#L263) | לחצי על ״שמור״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 267](../../src/app/pages/independent-details/independent-details.component.html#L267) | לחצי על ״ביטול״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 11](../../src/app/pages/parent-details/parent-details.html#L11) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 12](../../src/app/pages/parent-details/parent-details.html#L12) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 15](../../src/app/pages/parent-details/parent-details.html#L15) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 17](../../src/app/pages/parent-details/parent-details.html#L17) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 18](../../src/app/pages/parent-details/parent-details.html#L18) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 117](../../src/app/pages/parent-details/parent-details.html#L117) | סמני או הסירי את הסימון ליד ״דוא"ל״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 125](../../src/app/pages/parent-details/parent-details.html#L125) | סמני או הסירי את הסימון ליד ״ווטסאפ״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 149](../../src/app/pages/parent-details/parent-details.html#L149) | לחצי על ״שמור״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 150](../../src/app/pages/parent-details/parent-details.html#L150) | לחצי על ״ביטול״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 18](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L18) | עדכני את השדה ״סיבת דחייה לכל הבקשות (אופציונלי)״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 58](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L58) | עדכני את השדה ״סיבת דחייה״ כשהפעולה זמינה. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 75](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L75) | לחצי על ״ביטול״. | חלונית 1 |
| [bulk-decision-dialog.component.html 76](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״אשרי בקשות״ ובין ״דחי בקשות״. | חלונית 1 |
| [bulk-run-report-dialog.component.html 8](../../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.html#L8) | לחצי על ״סגור״. |  |
| [instructor-message.ts 19](../../src/app/secretarial-requests-page/instructor-message.ts#L19) | עדכני את השדה ״תשובה למדריך (לא חובה)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-message.ts 21](../../src/app/secretarial-requests-page/instructor-message.ts#L21) | לחצי על ״סיום טיפול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן לסיים את הטיפול. יש לרענן ולבדוק אם הפנייה כבר טופלה.״ |
| [request-add-child-details.component.html 87](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L87) | לחצי על ״תקנון חתום״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בפתיחת תקנון חתום״ |
| [request-add-child-details.component.html 134](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L134) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 138](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L138) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-child-details.component.html 142](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L142) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-add-child-details.component.html 148](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L148) | לחצי על ״הוספה לרשימת המתנה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסרים פרטי ילד או הורה בבקשה״ · הודעה אפשרית ״שגיאה בטעינת המדריכים״ |
| [request-add-child-details.component.html 161](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L161) | לחצי על ״תקנון חתום פתיחה בלשונית חדשה סגור עדיין אין תקנון חתום לילד הזה.״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 167](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L167) | לחצי על ״פתיחה בלשונית חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 171](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L171) | לחצי על ״סגור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 56](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L56) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 64](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L64) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת רוכב עצמאי״ |
| [request-add-independent-details.component.html 69](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L69) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי אושרה בהצלחה ✅״ · הודעה אפשרית ״שגיאה באישור בקשת רוכב עצמאי״ |
| [request-add-parent-details.component.html 42](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L42) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-parent-details.component.html 50](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L50) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-parent-details.component.html 55](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L55) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור בקשת הרשמה״ |
| [request-cancel-occurrence-details.component.html 28](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L28) | עדכני את השדה ״הערה להחלטה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-cancel-occurrence-details.component.html 33](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L33) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ |
| [request-cancel-occurrence-details.component.html 37](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L37) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ |
| [request-fill-in-details.component.html 82](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L82) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-fill-in-details.component.html 86](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L86) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״נדחה ✅״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-fill-in-details.component.html 90](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L90) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״], // אם אין לך סטייל כזה, שימי [״ · הודעה אפשרית ״אושר ✅״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-instructor-day-off-details.component.html 43](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L43) | לחצי על ״צפייה באישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 58](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L58) | לחצי על ״רענון רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בטעינת השיעורים שיתבטלו״ |
| [request-instructor-day-off-details.component.html 94](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L94) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 98](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L98) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״נדחה ✅״ |
| [request-instructor-day-off-details.component.html 102](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L102) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצא מזהה בקשה״ · הודעה אפשרית ״לא נמצא משתמש מאשר״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״לא נמצא Firebase token. ייתכן שהמשתמש לא מחובר״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ |
| [request-makeup-lesson-details.component.html 70](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L70) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-makeup-lesson-details.component.html 74](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L74) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-makeup-lesson-details.component.html 78](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L78) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-new-series-details.component.html 117](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L117) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 168](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L168) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 175](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L175) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״שגיאה בדחייה״ |
| [request-remove-child-details.component.html 88](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L88) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-remove-child-details.component.html 91](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L91) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-remove-child-details.component.html 95](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L95) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור המחיקה״ |
| [request-rider-service-details.component.html 72](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L72) | לחצי על ״פתיחת האישור המצורף״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 93](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L93) | עדכני את השדה ״הערה פנימית / סיבת דחייה...״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 102](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L102) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת השירות״ |
| [request-rider-service-details.component.html 106](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L106) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה אושרה בהצלחה״ · הודעה אפשרית ״שגיאה באישור בקשת השירות״ |
| [request-single-lesson-details.component.html 79](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L79) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 121](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L121) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 126](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L126) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה.״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ |
| [secretarial-requests-page.component.html 24](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L24) | לחצי על ״סגירה״. | חלונית 20 · התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 122](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L122) | לחצי על ״רענון״ כשהפעולה זמינה. |  |
| [secretarial-requests-page.component.html 128](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L128) | לחצי על ״סינון עמוק״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 147](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L147) | לחצי על ״ממתינים״. |  |
| [secretarial-requests-page.component.html 155](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L155) | לחצי על ״הכל״. |  |
| [secretarial-requests-page.component.html 162](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L162) | לחצי על ״מאושרים״. |  |
| [secretarial-requests-page.component.html 170](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L170) | לחצי על ״נדחו״. |  |
| [secretarial-requests-page.component.html 180](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L180) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 193](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L193) | בחרי ערך בשדה ״סינון לפי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 203](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L203) | עדכני את השדה ״שם ילד, מדריך או טקסט חופשי...״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 209](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L209) | בחרי ערך בשדה ״סוג בקשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 233](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L233) | לחצי על ״אשרי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 237](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L237) | לחצי על ״דחי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 241](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L241) | לחצי על ״נקה בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 269](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L269) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 344](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L344) | לחצי על ״פתח/י פרטים״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog-host.component.ts 20](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L20) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [request-matching-dialog-host.component.ts 36](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L36) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 26 |
| [request-matching-dialog.component.html 14](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L14) | לחצי על ״סגירה״. | חלונית 1 |
| [request-matching-dialog.component.html 68](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L68) | לחצי על ״חזרה לכל ההתאמות״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 148](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L148) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״החלפת הצעה״ ובין ״שליחת הצעה״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לבדוק את ההצעות הקיימות.״ · הודעה אפשרית ״קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.״ · הודעה אפשרית ״מועד תחילת הסדרה כבר עבר.״ |
| [request-matching-dialog.component.html 182](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 321](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L321) | בדקי את מצב הכפתור. התווית משתנה בין ״מחפשים התאמות״ ובין ״חיפוש מחדש״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 334](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L334) | לחצי על ״ביטול״. | חלונית 1 |
| [waiting-list-dialog.html 1](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [waiting-list-dialog.html 9](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L9) | לחצי על ״סגירה״. | חלונית 3 |
| [waiting-list-dialog.html 32](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L32) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 36](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L36) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waiting-list-dialog.html 87](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L87) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [waiting-list-dialog.html 93](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L93) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 118](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L118) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 163](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L163) | עדכני את השדה ״כל המדריכים״. | חלונית 3 |
| [waiting-list-dialog.html 169](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L169) | עדכני את השדה ״בחירת מדריכים מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 194](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L194) | עדכני את השדה ״חיפוש מדריך...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 303](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L303) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 309](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L309) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 315](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L315) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 329](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L329) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 358](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L358) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 366](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L366) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 374](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L374) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 389](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L389) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 464](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L464) | עדכני את השדה ״סיבת הפניה״. | חלונית 3 |
| [waiting-list-dialog.html 477](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L477) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 481](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L481) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |

## instructor

מסלול `/instructor` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [instructor-dashboard.html 7](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L7) | לחצי על ״רענון הנתונים״ כשהפעולה זמינה. |  |
| [instructor-dashboard.html 12](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L12) | לחצי על ״ללוח שלי״. | הפעולה כוללת ניווט. |
| [instructor-dashboard.html 13](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L13) | לחצי על ״הודעה למשרד״. |  |
| [instructor-dashboard.html 25](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L25) | לחצי על ״שיעורים היום״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [instructor-dashboard.html 55](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L55) | לחצי על ״הצגת משימות נוספות״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-dashboard.html 68](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L68) | לחצי על ״הצגת סדרות נוספות״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-dashboard.html 89](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L89) | לחצי על ״צפי שכר חודשי״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [instructor-dashboard.html 103](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L103) | לחצי על ״לפירוט השכר ‹״. | הפעולה כוללת ניווט. |
| [instructor-dashboard.html 119](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L119) | לחצי על ״לכל הבקשות ‹״. | הפעולה כוללת ניווט. |
| [instructor-dashboard.html 126](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L126) | עדכני את השדה ״הודעה למשרד״. |  |
| [instructor-dashboard.html 128](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L128) | לחצי על ״שליחה למשרד״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [instructor-dashboard.html 133](../../src/app/pages/instructor-dashboard/instructor-dashboard.html#L133) | לחצי על ״מדריך לשימוש במערכת ‹״. | הפעולה כוללת ניווט. |

## instructor/guide

מסלול `/instructor/guide` · instructor

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## secretary

מסלול `/secretary` · secretary

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary.component.html 3](../../src/app/pages/secretary/secretary.component.html#L3) | לחצי על ״רענון הנתונים״ כשהפעולה זמינה. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [secretary.component.html 8](../../src/app/pages/secretary/secretary.component.html#L8) | לחצי על ״זימון תור״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary.component.html 24](../../src/app/pages/secretary/secretary.component.html#L24) | לחצי על ״שיעורים פעילים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 28](../../src/app/pages/secretary/secretary.component.html#L28) | לחצי על ״עכשיו ובהמשך״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 32](../../src/app/pages/secretary/secretary.component.html#L32) | לחצי על ״חסרים סימוני נוכחות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 36](../../src/app/pages/secretary/secretary.component.html#L36) | לחצי על ״בקשות ממתינות״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary.component.html 56](../../src/app/pages/secretary/secretary.component.html#L56) | לחצי על ״הורים״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary.component.html 62](../../src/app/pages/secretary/secretary.component.html#L62) | לחצי על ״רוכבים עצמאיים״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary.component.html 109](../../src/app/pages/secretary/secretary.component.html#L109) | לחצי על ״ללוח המלא״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary.component.html 113](../../src/app/pages/secretary/secretary.component.html#L113) | לחצי על ״עכשיו ובהמשך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 114](../../src/app/pages/secretary/secretary.component.html#L114) | לחצי על ״כל היום״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 115](../../src/app/pages/secretary/secretary.component.html#L115) | לחצי על ״ללא סימון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 159](../../src/app/pages/secretary/secretary.component.html#L159) | לחצי על ״ללא סימון״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary.component.html 168](../../src/app/pages/secretary/secretary.component.html#L168) | לחצי על ״לכל הבקשות״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## הורים בחווה

מסלול `/secretary/parents` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [add-parent-dialog.component.html 3](../../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.html#L3) | לחצי על ״סגירת חלון״. | הודעה אפשרית ״את/אתה בטוח/ה שתרצי/ה לבטל? הנתונים לא יישמרו.״ |
| [add-parent-dialog.component.html 14](../../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.html#L14) | בדקי את השדות בטופס לפני השליחה. | טופס 14 · הודעה אפשרית ״לשמור את ההורה החדש?״ |
| [add-parent-dialog.component.html 162](../../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.html#L162) | לחצי על ״ביטול״ כשהפעולה זמינה. | טופס 14 · הודעה אפשרית ״את/אתה בטוח/ה שתרצי/ה לבטל? הנתונים לא יישמרו.״ |
| [add-parent-dialog.component.html 170](../../src/app/pages/secretary-parents/add-parent-dialog/add-parent-dialog.component.html#L170) | לחצי על ״שמור״ כשהפעולה זמינה. | טופס 14 |
| [secretary-parents.html 3](../../src/app/pages/secretary-parents/secretary-parents.html#L3) | לחצי על ״יצוא לאקסל״. | הודעה אפשרית ״אין נתונים לייצוא.״ · הודעה אפשרית ״אירעה שגיאה בעת ייצוא לאקסל.״ |
| [secretary-parents.html 6](../../src/app/pages/secretary-parents/secretary-parents.html#L6) | לחצי על ״הוספת הורה״. | הודעה אפשרית ״לא נמצא tenant פעיל. התחברי מחדש או בחרי חווה פעילה.״ · הודעה אפשרית ״משתמש עם המייל הזה כבר קיים כהורה בחווה הנוכחית.״ · הודעה אפשרית ״שגיאה ביצירת / בדיקת המשתמש.״ · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״שדות חובה חסרים: ״ · הודעה אפשרית ״הורה נוצר/שויך בהצלחה + נשלח מייל״ |
| [secretary-parents.html 51](../../src/app/pages/secretary-parents/secretary-parents.html#L51) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-parents.html 63](../../src/app/pages/secretary-parents/secretary-parents.html#L63) | בחרי ערך בשדה ״חיפוש לפי״. |  |
| [secretary-parents.html 72](../../src/app/pages/secretary-parents/secretary-parents.html#L72) | בחרי ערך בשדה ״סטטוס הורה״. |  |
| [secretary-parents.html 82](../../src/app/pages/secretary-parents/secretary-parents.html#L82) | בחרי ערך בשדה ״ילדים״. |  |
| [secretary-parents.html 93](../../src/app/pages/secretary-parents/secretary-parents.html#L93) | בחרי ערך בשדה ״אמצעי תשלום״. |  |
| [secretary-parents.html 104](../../src/app/pages/secretary-parents/secretary-parents.html#L104) | לחצי על ״עמודות״. |  |
| [secretary-parents.html 141](../../src/app/pages/secretary-parents/secretary-parents.html#L141) | לחצי על ״ילדים פעילים ילדים לא פעילים — אין אמצעי תשלום״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה: uid ריק. לא ניתן לפתוח פרטי הורה.״ |
| [secretary-parents.html 236](../../src/app/pages/secretary-parents/secretary-parents.html#L236) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 223 |
| [secretary-parents.html 254](../../src/app/pages/secretary-parents/secretary-parents.html#L254) | לחצי על ״עריכה״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 260](../../src/app/pages/secretary-parents/secretary-parents.html#L260) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 264](../../src/app/pages/secretary-parents/secretary-parents.html#L264) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״עדכון נכשל: לא נמצא הורה עם ה-uid הזה.״ · הודעה אפשרית ״חובה לבחור תאריך הפיכת הורה ללא פעיל״ · הודעה אפשרית ״שמירת השינויים נכשלה״ |
| [secretary-parents.html 353](../../src/app/pages/secretary-parents/secretary-parents.html#L353) | לחצי על ״מעבר לתשלומים וחשבוניות של ההורה הזה ›״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary-parents.html 361](../../src/app/pages/secretary-parents/secretary-parents.html#L361) | לחצי על ״הוסף אשראי חדש״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נבחר הורה תקין להוספת כרטיס.״ |
| [secretary-parents.html 396](../../src/app/pages/secretary-parents/secretary-parents.html#L396) | לחצי על ״קבע ברירת מחדל״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן היה לשנות כרטיס ברירת מחדל״ |
| [secretary-parents.html 401](../../src/app/pages/secretary-parents/secretary-parents.html#L401) | לחצי על ״הסרה״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״להסיר את אמצעי התשלום הזה?״ · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״שגיאה״ |
| [secretary-parents.html 412](../../src/app/pages/secretary-parents/secretary-parents.html#L412) | בדקי את השדות בטופס לפני השליחה. | טופס 412 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״עדכון נכשל: לא נמצא הורה עם ה-uid הזה.״ · הודעה אפשרית ״חובה לבחור תאריך הפיכת הורה ללא פעיל״ · הודעה אפשרית ״שמירת השינויים נכשלה״ |
| [secretary-parents.html 436](../../src/app/pages/secretary-parents/secretary-parents.html#L436) | עדכני את השדה ״תעודת זהות *״. | טופס 412 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 462](../../src/app/pages/secretary-parents/secretary-parents.html#L462) | עדכני את השדה ״טלפון *״. | טופס 412 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 558](../../src/app/pages/secretary-parents/secretary-parents.html#L558) | לחצי על ״שינוי שיוך להורה עבור״ כשהפעולה זמינה. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 609](../../src/app/pages/secretary-parents/secretary-parents.html#L609) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 586 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 631](../../src/app/pages/secretary-parents/secretary-parents.html#L631) | לחצי על ״מספר כרטיס״. | חלונית 586 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 640](../../src/app/pages/secretary-parents/secretary-parents.html#L640) | לחצי על ״תוקף״. | חלונית 586 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 668](../../src/app/pages/secretary-parents/secretary-parents.html#L668) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 586 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 677](../../src/app/pages/secretary-parents/secretary-parents.html#L677) | לחצי על ״שמירת אמצעי תשלום״ כשהפעולה זמינה. | חלונית 586 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חלון האשראי אינו שייך להורה הנוכחי. סגרי ופתחי מחדש.״ · הודעה אפשרית ״ההורה השתנה בזמן שמירת הכרטיס. סגרי ופתחי מחדש.״ · הודעה אפשרית ״שדות התשלום לא מוכנים״ · הודעה אפשרית ״לא זוהתה סכמת חווה״ · הודעה אפשרית ״שגיאה בפרטי הכרטיס״ · הודעה אפשרית ״שמירת אמצעי תשלום נכשלה״ |
| [secretary-parents.html 705](../../src/app/pages/secretary-parents/secretary-parents.html#L705) | עדכני את השדה ״חיפוש הורה״ כשהפעולה זמינה. | חלונית 692 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 716](../../src/app/pages/secretary-parents/secretary-parents.html#L716) | בחרי ערך בשדה ״הורה חדש״ כשהפעולה זמינה. | חלונית 692 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parents.html 738](../../src/app/pages/secretary-parents/secretary-parents.html#L738) | לחצי על ״אישור שינוי שיוך״ כשהפעולה זמינה. | חלונית 692 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-parents.html 747](../../src/app/pages/secretary-parents/secretary-parents.html#L747) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 692 · התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## מדריכים בחווה

מסלול `/secretary/instructors` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [availability-tab.html 69](../../src/app/pages/availability-tab/availability-tab.html#L69) | לחצי על ״הזז סדרה״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הזזת סדרה עדיין לא זמינה — חסרה פונקציית move_lesson_series״ |
| [availability-tab.html 74](../../src/app/pages/availability-tab/availability-tab.html#L74) | לחצי על ״בטל סדרה״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״הסדרה הסתיימה״ · הודעה אפשרית ״שגיאה בסיום הסדרה״ |
| [availability-tab.html 81](../../src/app/pages/availability-tab/availability-tab.html#L81) | לחצי על ״הזז שיעור״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״חסרים נתוני ילד או תאריך״ · הודעה אפשרית ״שגיאה בטעינת אפשרויות להזזה״ |
| [availability-tab.html 86](../../src/app/pages/availability-tab/availability-tab.html#L86) | לחצי על ״ביטול שיעור״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר תאריך מופע לשיעור הזה״ · הודעה אפשרית ״לא ניתן לזהות את המופע. יש לרענן את הרשימה״ · הודעה אפשרית ״המופע כבר טופל או שאינו זמין לביטול. יש לרענן את הרשימה״ · הודעה אפשרית ״השיעור בוטל עם אפשרות השלמה״ · הודעה אפשרית ״שגיאה בביטול השיעור״ |
| [availability-tab.html 114](../../src/app/pages/availability-tab/availability-tab.html#L114) | לחצי על ״הבנתי״. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 115](../../src/app/pages/availability-tab/availability-tab.html#L115) | לחצי על ״אישור ושמירה״ כשהפעולה זמינה. | חלונית 21 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״רק מזכירה יכולה לאשר שינוי שמשפיע על שיעורים קיימים״ · הודעה אפשרית ״יש לטפל בכל השיעורים המושפעים לפני שמירת הזמינות״ |
| [availability-tab.html 153](../../src/app/pages/availability-tab/availability-tab.html#L153) | לחצי על ״שמור זמינות״ כשהפעולה זמינה. | הודעה אפשרית ״יש שגיאה בטווח שעות״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״הזמינות נעולה לעריכה״ · הודעה אפשרית ״אין שינויים לשמירה״ · הודעה אפשרית ״קיימים שיעורים שיושפעו מהשינוי. יש לפנות למזכירה לצורך טיפול.״ |
| [availability-tab.html 176](../../src/app/pages/availability-tab/availability-tab.html#L176) | סמני או בטלי את בחירת היום המתאים. |  |
| [availability-tab.html 192](../../src/app/pages/availability-tab/availability-tab.html#L192) | לחצי על ״מחיקת משבצת״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 227](../../src/app/pages/availability-tab/availability-tab.html#L227) | לחצי על ״הוספת טווח זמן חדש״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 239](../../src/app/pages/availability-tab/availability-tab.html#L239) | לחצי על ״שמור זמינות״ כשהפעולה זמינה. | הודעה אפשרית ״יש שגיאה בטווח שעות״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״חובה לבחור סוג רכיבה״ · הודעה אפשרית ״הזמינות נעולה לעריכה״ · הודעה אפשרית ״אין שינויים לשמירה״ · הודעה אפשרית ״קיימים שיעורים שיושפעו מהשינוי. יש לפנות למזכירה לצורך טיפול.״ |
| [availability-tab.html 251](../../src/app/pages/availability-tab/availability-tab.html#L251) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 250 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 278](../../src/app/pages/availability-tab/availability-tab.html#L278) | לחצי על ״ביטול״. | חלונית 250 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 279](../../src/app/pages/availability-tab/availability-tab.html#L279) | לחצי על ״אישור״ כשהפעולה זמינה. | חלונית 250 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 288](../../src/app/pages/availability-tab/availability-tab.html#L288) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 287 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 310](../../src/app/pages/availability-tab/availability-tab.html#L310) | לחצי על ״ביטול״. | חלונית 287 · התצוגה מותנית במצב המסך או הרשומה |
| [availability-tab.html 311](../../src/app/pages/availability-tab/availability-tab.html#L311) | לחצי על ״אישור הזזה״. | חלונית 287 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״חסר סלוט להזזה״ · הודעה אפשרית ״השיעור הוזז בהצלחה״ · הודעה אפשרית ״שגיאה בהזזת השיעור״ |
| [add-instructor-dialog.component.html 3](../../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.html#L3) | לחצי על ״סגירת חלון״. | הודעה אפשרית ״לבטל ללא שמירה?״ |
| [add-instructor-dialog.component.html 14](../../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.html#L14) | בדקי את השדות בטופס לפני השליחה. | טופס 14 · הודעה אפשרית ״יש שדות חסרים/לא תקינים. בדקי את הטופס.״ · הודעה אפשרית ״להוסיף את המדריך למערכת?״ |
| [add-instructor-dialog.component.html 123](../../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.html#L123) | לחצי על ״ביטול״ כשהפעולה זמינה. | טופס 14 · הודעה אפשרית ״לבטל ללא שמירה?״ |
| [add-instructor-dialog.component.html 131](../../src/app/pages/secretary-instructors/add-instructor-dialog/add-instructor-dialog.component.html#L131) | לחצי על ״שמור״ כשהפעולה זמינה. | טופס 14 |
| [instructor-availability-dialog.component.html 10](../../src/app/pages/secretary-instructors/instructor-availability-dialog/instructor-availability-dialog.component.html#L10) | לחצי על ״סגירה״. |  |
| [instructor-deactivation-impact-dialog.component.ts 70](../../src/app/pages/secretary-instructors/instructor-deactivation-impact-dialog/instructor-deactivation-impact-dialog.component.ts#L70) | לחצי על ״ביטול״. |  |
| [instructor-deactivation-impact-dialog.component.ts 71](../../src/app/pages/secretary-instructors/instructor-deactivation-impact-dialog/instructor-deactivation-impact-dialog.component.ts#L71) | לחצי על ״כן, להפוך ללא פעיל/ה״. |  |
| [secretary-instructors.component.html 7](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L7) | לחצי על ״ייצוא רשימת מדריכים״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין מדריכים התואמים לחיפוש ולסינון.״ |
| [secretary-instructors.component.html 10](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L10) | לחצי על ״דוח שעות מדריכים״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין מדריכים התואמים לחיפוש ולסינון.״ · הודעה אפשרית ״מכינים דוח שעות מדריכים...״ · הודעה אפשרית ״הפקת דוח השעות נכשלה.״ |
| [secretary-instructors.component.html 13](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L13) | לחצי על ״הוספת מדריך״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצא tenant פעיל. התחברי מחדש או בחרי חווה פעילה.״ · הודעה אפשרית ״מדריך עם המייל הזה כבר קיים בחווה הנוכחית.״ · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״שדות חובה חסרים: ״ · הודעה אפשרית ״טלפון לא תקין. בדקי קידומת ומספר (10 ספרות).״ · הודעה אפשרית ״אימייל לא תקין.״ |
| [secretary-instructors.component.html 17](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L17) | לחצי על ״הוספת מחליף״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 65](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L65) | לחצי על ״מדריכים״. |  |
| [secretary-instructors.component.html 68](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L68) | לחצי על ״מחליפים חיצוניים״. |  |
| [secretary-instructors.component.html 82](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L82) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-instructors.component.html 87](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L87) | עדכני את השדה ״שם, ת״ז, טלפון או אימייל״. |  |
| [secretary-instructors.component.html 93](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L93) | בחרי ערך בשדה ״חיפוש לפי״. |  |
| [secretary-instructors.component.html 104](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L104) | בחרי ערך בשדה ״סטטוס מדריך״. |  |
| [secretary-instructors.component.html 113](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L113) | בחרי ערך בשדה ״קבלת שיעורי השלמה״. |  |
| [secretary-instructors.component.html 122](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L122) | בחרי ערך בשדה ״מגדר מדריך״. |  |
| [secretary-instructors.component.html 149](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L149) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 188](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L188) | לחצי על ״סגור״. |  |
| [secretary-instructors.component.html 195](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L195) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 197](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L197) | לחצי על ״עריכת שעות עבודה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 201](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L201) | לחצי על ״תעריפי שכר״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 214](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L214) | לחצי על ״ביטול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לבטל את השינויים ?״ |
| [secretary-instructors.component.html 218](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L218) | לחצי על ״שמור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאת טווח גילאים״ · הודעה אפשרית ״שדות חובה חסרים: ״ · הודעה אפשרית ״טלפון לא תקין. בדקי קידומת ומספר (10 ספרות).״ · הודעה אפשרית ״אימייל לא תקין.״ · הודעה אפשרית ״הנתונים נשמרים...״ · הודעה אפשרית ״נבדקת השפעת השינוי על שיעורים עתידיים...״ |
| [secretary-instructors.component.html 376](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L376) | לחצי על ״פתיחת תעודה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 417](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L417) | לחצי על ״ימי חופש / היעדרויות ▼״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 455](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L455) | לחצי על ״צפייה באישורי מחלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 478](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L478) | לחצי על ״לא הועלו אישורים ליום זה.״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 492](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L492) | לחצי על ״סגירה״. | חלונית 480 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 512](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L512) | לחצי על ״מחיקת קובץ״ כשהפעולה זמינה. | חלונית 480 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״האם למחוק את הקובץ?״ · הודעה אפשרית ״מחיקת הקובץ נכשלה״ |
| [secretary-instructors.component.html 548](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L548) | לחצי על ״צפייה באישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 576](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L576) | עדכני את השדה ״שם פרטי *״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 582](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L582) | עדכני את השדה ״שם משפחה *״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 598](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L598) | עדכני את השדה ״טלפון *״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 604](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L604) | עדכני את השדה ״אימייל *״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 616](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L616) | בחרי ערך בשדה ״סטטוס״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 630](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L630) | סמני או הסירי את הסימון ליד ״מקבל שיעורי השלמה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 635](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L635) | סמני או הסירי את הסימון ליד ״יכול לערוך זמינות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 668](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L668) | עדכני את השדה ״השכלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 674](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L674) | עדכני את השדה ״רישיון מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 687](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L687) | עדכני את השדה ״מגיל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [secretary-instructors.component.html 693](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L693) | עדכני את השדה ״עד גיל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [secretary-instructors.component.html 708](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L708) | עדכני את השדה ״מגיל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [secretary-instructors.component.html 714](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L714) | עדכני את השדה ״עד גיל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [secretary-instructors.component.html 724](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L724) | סמני או הסירי את הסימון ליד ״רוכבים (זכר)״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 729](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L729) | סמני או הסירי את הסימון ליד ״רוכבות (נקבה)״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 745](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L745) | עדכני את השדה ״כתובת״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 751](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L751) | עדכני את השדה ״על המדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 766](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L766) | לחצי על ״תעריפי שכר סגירה ×״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-instructors.component.html 784](../../src/app/pages/secretary-instructors/secretary-instructors.component.html#L784) | לחצי על ״סגירה ×״ כשהפעולה זמינה. | חלונית 771 · התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 40](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L40) | לחצי על ״הוספת מחליף״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 59](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L59) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [external-substitutes.component.ts 67](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L67) | עדכני את השדה ״שם, טלפון או מייל״. |  |
| [external-substitutes.component.ts 107](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L107) | לחצי על ״עריכה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 114](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L114) | לחצי על ״שיעורים ששויכו״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״טעינת השיעורים נכשלה״ |
| [external-substitutes.component.ts 122](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L122) | לחצי על ״בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 148](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L148) | לחצי על ״סגירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 248](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L248) | עדכני את השדה ״שם מלא *״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 258](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L258) | עדכני את השדה ״טלפון״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 268](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L268) | עדכני את השדה ״מייל״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 278](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L278) | עדכני את השדה ״הערות״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 287](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L287) | סמני או הסירי את הסימון ליד ״פעיל לבחירה בשיבוצים חדשים״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 296](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L296) | לחצי על ״שמירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש להזין שם מלא״ · הודעה אפשרית ״שמירת המחליף נכשלה״ |
| [external-substitutes.component.ts 304](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L304) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 86](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L86) | לחצי על ״תעריפי המדריך״. |  |
| [instructor-payroll.component.ts 94](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L94) | לחצי על ״סוגי תשלום״. |  |
| [instructor-payroll.component.ts 102](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L102) | לחצי על ״שיוך לסוגי רכיבה״. |  |
| [instructor-payroll.component.ts 116](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L116) | עדכני את השדה ״תאריך תחולה לתעריפים שנשמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 145](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L145) | עדכני את השדה ״תעריף לשעה עבור״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 0.01 |
| [instructor-payroll.component.ts 166](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L166) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר מדריך או תאריך תחולה״ |
| [instructor-payroll.component.ts 191](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L191) | לחצי על ״הוספת סוג תשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 210](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L210) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 226](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L226) | עדכני את השדה ״שם סוג התשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 230](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L230) | סמני או הסירי את הסימון ליד ״פעיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 234](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L234) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש להזין שם לסוג התשלום״ |
| [instructor-payroll.component.ts 236](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L236) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 249](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L249) | לחצי על ״הוספת שיוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 274](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L274) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 290](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L290) | בחרי ערך בשדה ״סוג רכיבה״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 304](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L304) | עדכני את השדה ״ממספר ילדים״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [instructor-payroll.component.ts 314](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L314) | עדכני את השדה ״עד מספר ילדים״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [instructor-payroll.component.ts 325](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L325) | בחרי ערך בשדה ״סוג תשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 339](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L339) | סמני או הסירי את הסימון ליד ״שיוך פעיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-payroll.component.ts 343](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L343) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור סוג רכיבה וסוג תשלום״ · הודעה אפשרית ״יש להזין טווח תקין של מספר ילדים״ |
| [instructor-payroll.component.ts 345](../../src/app/shared/instructor-payroll/instructor-payroll.component.ts#L345) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |

## רוכבים עצמאיים

מסלול `/secretary/independent-riders` · secretary · מודול `independent_riders`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-independent-riders.html 2](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L2) | לחצי על ״הוספת רוכב״. | הודעה אפשרית ״בשלב הבא נוסיף חלון הוספת רוכב עצמאי.״ |
| [secretary-independent-riders.html 47](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L47) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-independent-riders.html 59](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L59) | בחרי ערך בשדה ״חיפוש לפי״. |  |
| [secretary-independent-riders.html 68](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L68) | בחרי ערך בשדה ״סטטוס״. |  |
| [secretary-independent-riders.html 78](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L78) | לחצי על ״עמודות״. |  |
| [secretary-independent-riders.html 110](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L110) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 162](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L162) | לחצי על ״סגירה״. |  |
| [secretary-independent-riders.html 176](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L176) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 183](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L183) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 184](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L184) | לחצי על ״שמירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שמירת רוכב נכשלה״ |
| [secretary-independent-riders.html 235](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L235) | לחצי על ״סוסים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 240](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L240) | לחצי על ״שירותים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 245](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L245) | לחצי על ״חיובים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 249](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L249) | לחצי על ״אמצעי תשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-independent-riders.html 332](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L332) | לחצי על ״הוסף אשראי חדש״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נבחר רוכב״ |
| [secretary-independent-riders.html 372](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L372) | לחצי על ״קבע ברירת מחדל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן להגדיר כרטיס שפג תוקפו כברירת מחדל.״ · הודעה אפשרית ״לא ניתן היה לשנות כרטיס ברירת מחדל״ |
| [secretary-independent-riders.html 378](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L378) | לחצי על ״הסרה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״להסיר את אמצעי התשלום מהרוכב?״ · הודעה אפשרית ״לא ניתן להסיר אמצעי תשלום״ |
| [secretary-independent-riders.html 389](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L389) | בדקי את השדות בטופס לפני השליחה. | טופס 389 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שמירת רוכב נכשלה״ |
| [secretary-independent-riders.html 459](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L459) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 457 |
| [secretary-independent-riders.html 501](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L501) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 457 |
| [secretary-independent-riders.html 505](../../src/app/pages/secretary-independent-riders/secretary-independent-riders.html#L505) | לחצי על ״שמירת אמצעי תשלום״ כשהפעולה זמינה. | חלונית 457 |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## סוסים בחווה

מסלול `/secretary/horses` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-horses.component.html 3](../../src/app/pages/secretary-horses/secretary-horses.component.html#L3) | לחצי על ״הוספת סוס חדש״. |  |
| [secretary-horses.component.html 10](../../src/app/pages/secretary-horses/secretary-horses.component.html#L10) | לחצי על ״סוסים פעילים״. |  |
| [secretary-horses.component.html 15](../../src/app/pages/secretary-horses/secretary-horses.component.html#L15) | לחצי על ״סוסים לא פעילים״. |  |
| [secretary-horses.component.html 22](../../src/app/pages/secretary-horses/secretary-horses.component.html#L22) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-horses.component.html 25](../../src/app/pages/secretary-horses/secretary-horses.component.html#L25) | בחרי ערך בשדה ״סוג סוס״. |  |
| [secretary-horses.component.html 35](../../src/app/pages/secretary-horses/secretary-horses.component.html#L35) | בחרי ערך בשדה ״שם סוס״. |  |
| [secretary-horses.component.html 45](../../src/app/pages/secretary-horses/secretary-horses.component.html#L45) | בחרי ערך בשדה ״אחראי / בעלים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 62](../../src/app/pages/secretary-horses/secretary-horses.component.html#L62) | לחצי על ״→ חזרה לרוכב״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary-horses.component.html 70](../../src/app/pages/secretary-horses/secretary-horses.component.html#L70) | לחצי על ״סגירה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 81](../../src/app/pages/secretary-horses/secretary-horses.component.html#L81) | עדכני את השדה ״שם הסוס״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 93](../../src/app/pages/secretary-horses/secretary-horses.component.html#L93) | עדכני את השדה ״גיל״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 60 |
| [secretary-horses.component.html 103](../../src/app/pages/secretary-horses/secretary-horses.component.html#L103) | עדכני את השדה ״צבע״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 114](../../src/app/pages/secretary-horses/secretary-horses.component.html#L114) | בחרי ערך בשדה ״מין״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 124](../../src/app/pages/secretary-horses/secretary-horses.component.html#L124) | בחרי ערך בשדה ״גודל הסוס״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 133](../../src/app/pages/secretary-horses/secretary-horses.component.html#L133) | בחרי ערך בשדה ״אחראי / בעלים״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 151](../../src/app/pages/secretary-horses/secretary-horses.component.html#L151) | בחרי ערך בשדה ״סוג סוס״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 182](../../src/app/pages/secretary-horses/secretary-horses.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״פעיל״ ובין ״לא פעיל״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 195](../../src/app/pages/secretary-horses/secretary-horses.component.html#L195) | עדכני את השדה ״הערות לפרזול״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 209](../../src/app/pages/secretary-horses/secretary-horses.component.html#L209) | עדכני את השדה ״תוספות מזון״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 223](../../src/app/pages/secretary-horses/secretary-horses.component.html#L223) | עדכני את השדה ״ציוד של הסוס״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 235](../../src/app/pages/secretary-horses/secretary-horses.component.html#L235) | עדכני את השדה ״הערות כלליות״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 271](../../src/app/pages/secretary-horses/secretary-horses.component.html#L271) | לחצי על ״עריכה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 278](../../src/app/pages/secretary-horses/secretary-horses.component.html#L278) | עדכני את השדה ״תאריך התחלה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 283](../../src/app/pages/secretary-horses/secretary-horses.component.html#L283) | עדכני את השדה ״תאריך סיום״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 287](../../src/app/pages/secretary-horses/secretary-horses.component.html#L287) | לחצי על ״סיום שירות״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 295](../../src/app/pages/secretary-horses/secretary-horses.component.html#L295) | עדכני את השדה ״מחיר באגורות״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [secretary-horses.component.html 300](../../src/app/pages/secretary-horses/secretary-horses.component.html#L300) | עדכני את השדה ״הערות שירות״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 305](../../src/app/pages/secretary-horses/secretary-horses.component.html#L305) | עדכני את השדה ״סיבת ביטול שירות״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 310](../../src/app/pages/secretary-horses/secretary-horses.component.html#L310) | בחרי ערך בשדה ״בוטל על ידי״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 324](../../src/app/pages/secretary-horses/secretary-horses.component.html#L324) | לחצי על ״ביטול״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 328](../../src/app/pages/secretary-horses/secretary-horses.component.html#L328) | לחצי על ״שמירת שירות״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שמירת השירות נכשלה.״ · הודעה אפשרית ״השירות נשמר בהצלחה.״ |
| [secretary-horses.component.html 365](../../src/app/pages/secretary-horses/secretary-horses.component.html#L365) | לחצי על ״עריכה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 373](../../src/app/pages/secretary-horses/secretary-horses.component.html#L373) | עדכני את השדה ״תאריך לביצוע״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 378](../../src/app/pages/secretary-horses/secretary-horses.component.html#L378) | בחרי ערך בשדה ״סטטוס משימה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 386](../../src/app/pages/secretary-horses/secretary-horses.component.html#L386) | בחרי ערך בשדה ״בוצע על ידי״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 396](../../src/app/pages/secretary-horses/secretary-horses.component.html#L396) | עדכני את השדה ״הערת ביצוע״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 401](../../src/app/pages/secretary-horses/secretary-horses.component.html#L401) | בחרי ערך בשדה ״בוטל על ידי״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 410](../../src/app/pages/secretary-horses/secretary-horses.component.html#L410) | עדכני את השדה ״הערות משימה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 416](../../src/app/pages/secretary-horses/secretary-horses.component.html#L416) | עדכני את השדה ״סיבת ביטול משימה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 421](../../src/app/pages/secretary-horses/secretary-horses.component.html#L421) | לחצי על ״ביטול״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 425](../../src/app/pages/secretary-horses/secretary-horses.component.html#L425) | לחצי על ״שמירת משימה״. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שמירת המשימה נכשלה.״ · הודעה אפשרית ״המשימה נשמרה בהצלחה.״ |
| [secretary-horses.component.html 438](../../src/app/pages/secretary-horses/secretary-horses.component.html#L438) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 441](../../src/app/pages/secretary-horses/secretary-horses.component.html#L441) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 60 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין שם לסוס״ · הודעה אפשרית ״שם הסוס יכול להכיל עד 15 תווים״ · הודעה אפשרית ״יש להזין גיל בין 0 ל־60״ |
| [secretary-horses.component.html 476](../../src/app/pages/secretary-horses/secretary-horses.component.html#L476) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 479](../../src/app/pages/secretary-horses/secretary-horses.component.html#L479) | לחצי על ״היסטוריה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 562](../../src/app/pages/secretary-horses/secretary-horses.component.html#L562) | לחצי על ״משימות שירותים סוג שירות כל סוגי השירותים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 567](../../src/app/pages/secretary-horses/secretary-horses.component.html#L567) | לחצי על ״סגירה״. | חלונית 563 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 571](../../src/app/pages/secretary-horses/secretary-horses.component.html#L571) | לחצי על ״משימות״. | חלונית 563 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 575](../../src/app/pages/secretary-horses/secretary-horses.component.html#L575) | לחצי על ״שירותים״. | חלונית 563 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-horses.component.html 583](../../src/app/pages/secretary-horses/secretary-horses.component.html#L583) | בחרי ערך בשדה ״סוג שירות״. | חלונית 563 · התצוגה מותנית במצב המסך או הרשומה |
| [service-task-action-dialog.component.ts 40](../../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts#L40) | בחרי ערך בשדה ״מבצע הפעולה״. | חלונית 33 |
| [service-task-action-dialog.component.ts 50](../../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts#L50) | עדכני את השדה ״מבצע הפעולה״. | חלונית 33 |
| [service-task-action-dialog.component.ts 58](../../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts#L58) | לחצי על ״ביטול״. | חלונית 33 |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## מגרשים בחווה

מסלול `/secretary/arenas` · secretary · מודול `farm_operations_advanced`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-arenas.component.html 3](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L3) | לחצי על ״הוספת מגרש״. |  |
| [secretary-arenas.component.html 19](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L19) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 27](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L27) | עדכני את השדה ״שם המגרש״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 50](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L50) | בדקי את מצב הכפתור. התווית משתנה בין ״פעיל״ ובין ״לא פעיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 62](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L62) | עדכני את השדה ״הערות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 72](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L72) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 75](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L75) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שם המגרש הוא שדה חובה.״ · הודעה אפשרית ״אירעה שגיאה בעדכון המגרש.״ · הודעה אפשרית ״אירעה שגיאה ביצירת המגרש.״ |
| [secretary-arenas.component.html 84](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L84) | לחצי על ״עריכה מחיקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 100](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L100) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-arenas.component.html 107](../../src/app/pages/secretary-arenas/secretary-arenas.component.html#L107) | לחצי על ״מחיקה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא מזהה למגרש (id).״ · הודעה אפשרית ״המגרש נמחק בהצלחה.״ · הודעה אפשרית ״אירעה שגיאה במחיקת המגרש: ״ · הודעה אפשרית ״שגיאה״ |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## זימון שירות לסוס

מסלול `/secretary/rider-services` · secretary · מודול `rider_services`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-rider-services.html 19](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L19) | בדקי את השדות בטופס לפני השליחה. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בהוספת השירות״ |
| [secretary-rider-services.html 23](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L23) | בחרי ערך בשדה ״רוכב/אחראי סוס״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 33](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L33) | בחרי ערך בשדה ״סוס״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 43](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L43) | בחרי ערך בשדה ״סוג שירות״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 57](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L57) | עדכני את השדה ״מחיר״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 |
| [secretary-rider-services.html 63](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L63) | בחרי ערך בשדה ״אופי שירות״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 72](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L72) | עדכני את השדה ״תאריך התחלה״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 77](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L77) | עדכני את השדה ״תאריך סיום״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 83](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L83) | בחרי ערך בשדה ״יחידת חזרתיות״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 92](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L92) | עדכני את השדה ״כל כמה זמן״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 |
| [secretary-rider-services.html 99](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L99) | עדכני את השדה ״הערות״. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-services.html 103](../../src/app/pages/secretary-rider-services/secretary-rider-services.html#L103) | לחצי על ״הוספת שירות״ כשהפעולה זמינה. | טופס 19 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## secretary/regulations

מסלול `/secretary/regulations` · secretary

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [agreements-admin.component.html 11](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L11) | עדכני את השדה ״קוד״. |  |
| [agreements-admin.component.html 14](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L14) | עדכני את השדה ״כותרת״. |  |
| [agreements-admin.component.html 23](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L23) | עדכני את השדה ״Renewal ISO8601 (אופציונלי)״. |  |
| [agreements-admin.component.html 26](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L26) | עדכני את השדה ״התרעה לפני (ימים)״. |  |
| [agreements-admin.component.html 29](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L29) | לחצי על ״צור מסמך״ כשהפעולה זמינה. |  |
| [agreements-admin.component.html 42](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L42) | לחצי על ״גרסאות״. |  |
| [agreements-admin.component.html 55](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L55) | לחצי על ״פרסם״. | התצוגה מותנית במצב המסך או הרשומה |
| [agreements-admin.component.html 72](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L72) | עדכני את השדה ״Markdown (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [agreements-admin.component.html 75](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L75) | בחרי קובץ בשדה ״PDF (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [agreements-admin.component.html 78](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L78) | סמני או הסירי את הסימון ליד ״פרסום מיידי״. | התצוגה מותנית במצב המסך או הרשומה |
| [agreements-admin.component.html 82](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L82) | לחצי על ״הוסף גרסה״. | התצוגה מותנית במצב המסך או הרשומה |
| [agreements-admin.component.html 83](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L83) | לחצי על ״ארכוב מסמך״. | התצוגה מותנית במצב המסך או הרשומה |
| [agreements-admin.component.html 102](../../src/app/admin/agreements-admin.component/agreements-admin.component.html#L102) | לחצי על ״שמור Target״. | התצוגה מותנית במצב המסך או הרשומה |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [admin.component.html 1](../../src/app/pages/admin/admin.component.html#L1) | לחצי על ״אימיילים ניהול״. | הפעולה כוללת ניווט. |
| [admin.component.html 2](../../src/app/pages/admin/admin.component.html#L2) | לחצי על ״כללית ניהול״. | הפעולה כוללת ניווט. |
| [admin.component.html 3](../../src/app/pages/admin/admin.component.html#L3) | לחצי על ״ניהול אינטגרציות קופות חולים״. | הפעולה כוללת ניווט. |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## ילדים בחווה

מסלול `/secretary/children` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [add-child-wizard.component.html 4](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L4) | לחצי על ״סגירת חלון״. | חלונית 3 |
| [add-child-wizard.component.html 39](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L39) | עדכני את השדה ״הורה אחראי״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 55](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L55) | עדכני את השדה ״שם פרטי״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 61](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L61) | עדכני את השדה ״שם משפחה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 67](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L67) | עדכני את השדה ״תעודת זהות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 74](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L74) | עדכני את השדה ״תאריך לידה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 80](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L80) | בחרי ערך בשדה ״מגדר״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 138](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L138) | עדכני את השדה ״הערות כלליות / רגישויות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 200](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L200) | עדכני את השדה ״פרטים נוספים שחשוב שנדע״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 223](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L223) | לחצי על ״פתיחה בחלון חדש״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 234](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L234) | עדכני את השדה ״שם מלא לחתימה דיגיטלית״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 253](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L253) | לחצי על ״דלג ושמור ללא אשראי״ כשהפעולה זמינה. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [add-child-wizard.component.html 309](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L309) | לחצי על ״שמירת אמצעי תשלום״ כשהפעולה זמינה. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שדות התשלום עדיין נטענים״ · הודעה אפשרית ״שדות התשלום לא מוכנים״ · הודעה אפשרית ״לא זוהה הורה לשמירת אמצעי התשלום״ · הודעה אפשרית ״לא זוהתה סכמת חווה״ · הודעה אפשרית ״שגיאה בפרטי הכרטיס״ · הודעה אפשרית ״שמירת אמצעי תשלום נכשלה״ |
| [add-child-wizard.component.html 334](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L334) | לחצי על ״הקודם״ כשהפעולה זמינה. | חלונית 3 |
| [add-child-wizard.component.html 340](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L340) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 3 |
| [add-child-wizard.component.html 342](../../src/app/pages/add-child-wizard/add-child-wizard.component.html#L342) | לחצי על ״המשך״ כשהפעולה זמינה. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 3](../../src/app/pages/secretary-children/secretary-children.component.html#L3) | לחצי על ״הוספת ילד/ה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 4](../../src/app/pages/secretary-children/secretary-children.component.html#L4) | לחצי על ״ייצוא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין נתונים לייצוא.״ · הודעה אפשרית ״הייצוא לא הושלם. יש לרענן את הרשימה ולנסות שוב.״ |
| [secretary-children.component.html 13](../../src/app/pages/secretary-children/secretary-children.component.html#L13) | לחצי על ״עמודות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 36](../../src/app/pages/secretary-children/secretary-children.component.html#L36) | לחצי על ״כל הילדים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 37](../../src/app/pages/secretary-children/secretary-children.component.html#L37) | לחצי על ״פעילים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 38](../../src/app/pages/secretary-children/secretary-children.component.html#L38) | לחצי על ״ממתינים לאישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 39](../../src/app/pages/secretary-children/secretary-children.component.html#L39) | לחצי על ״ללא הורה משויך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 43](../../src/app/pages/secretary-children/secretary-children.component.html#L43) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 52](../../src/app/pages/secretary-children/secretary-children.component.html#L52) | עדכני את השדה ״חיפוש ילדים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 57](../../src/app/pages/secretary-children/secretary-children.component.html#L57) | לחצי על ״סינון מתקדם הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 68](../../src/app/pages/secretary-children/secretary-children.component.html#L68) | לחצי על ״ניסיון חוזר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 74](../../src/app/pages/secretary-children/secretary-children.component.html#L74) | עדכני את השדה ״לפי שם או תעודת זהות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 80](../../src/app/pages/secretary-children/secretary-children.component.html#L80) | עדכני את השדה ״לפי תעודת זהות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 91](../../src/app/pages/secretary-children/secretary-children.component.html#L91) | בחרי ערך בשדה ״תקנון״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 98](../../src/app/pages/secretary-children/secretary-children.component.html#L98) | עדכני את השדה ״שם הורה, טלפון או דוא״ל״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 100](../../src/app/pages/secretary-children/secretary-children.component.html#L100) | בחרי ערך בשדה ״שיוך להורה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 107](../../src/app/pages/secretary-children/secretary-children.component.html#L107) | בחרי ערך בשדה ״סטטוס ילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 119](../../src/app/pages/secretary-children/secretary-children.component.html#L119) | בחרי ערך בשדה ״קופת חולים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 125](../../src/app/pages/secretary-children/secretary-children.component.html#L125) | בחרי ערך בשדה ״מגדר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 174](../../src/app/pages/secretary-children/secretary-children.component.html#L174) | לחצי על ״בחרי הכול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 177](../../src/app/pages/secretary-children/secretary-children.component.html#L177) | לחצי על ״ללא סינון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 198](../../src/app/pages/secretary-children/secretary-children.component.html#L198) | בחרי ערך בשדה ״מסלול תשלום״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 203](../../src/app/pages/secretary-children/secretary-children.component.html#L203) | בחרי ערך בשדה ״סוג שיעור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 209](../../src/app/pages/secretary-children/secretary-children.component.html#L209) | בחרי ערך בשדה ״יום בשבוע״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 215](../../src/app/pages/secretary-children/secretary-children.component.html#L215) | בחרי ערך בשדה ״סדרה פעילה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 222](../../src/app/pages/secretary-children/secretary-children.component.html#L222) | בחרי ערך בשדה ״הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 241](../../src/app/pages/secretary-children/secretary-children.component.html#L241) | בחרי ערך בשדה ״מסמכים נדרשים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 256](../../src/app/pages/secretary-children/secretary-children.component.html#L256) | לחצי על ״מחיקת הסינון השמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 265](../../src/app/pages/secretary-children/secretary-children.component.html#L265) | לחצי על ״שמירת סינון קבוע״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 270](../../src/app/pages/secretary-children/secretary-children.component.html#L270) | לחצי על ״הסרת הסינון:״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 278](../../src/app/pages/secretary-children/secretary-children.component.html#L278) | לחצי על ״ניסיון חוזר״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״טעינת רשימת הילדים נכשלה. בדקו את החיבור ונסו שוב.״ |
| [secretary-children.component.html 282](../../src/app/pages/secretary-children/secretary-children.component.html#L282) | בחרי ערך בשדה ״ילדים בעמוד״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 288](../../src/app/pages/secretary-children/secretary-children.component.html#L288) | לחצי על ״עמוד קודם״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 292](../../src/app/pages/secretary-children/secretary-children.component.html#L292) | לחצי על ״עמוד הבא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 314](../../src/app/pages/secretary-children/secretary-children.component.html#L314) | לחצי על ״לכרטיס״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 364](../../src/app/pages/secretary-children/secretary-children.component.html#L364) | לחצי על ״פתיחת כרטיס״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 375](../../src/app/pages/secretary-children/secretary-children.component.html#L375) | לחצי על ״הצגת כל הילדים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 382](../../src/app/pages/secretary-children/secretary-children.component.html#L382) | לחצי על ״חזרה לרשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 385](../../src/app/pages/secretary-children/secretary-children.component.html#L385) | עדכני את השדה ״מעבר לילד אחר״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 388](../../src/app/pages/secretary-children/secretary-children.component.html#L388) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 395](../../src/app/pages/secretary-children/secretary-children.component.html#L395) | לחצי על ״הילד הקודם״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 397](../../src/app/pages/secretary-children/secretary-children.component.html#L397) | לחצי על ״הילד הבא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 402](../../src/app/pages/secretary-children/secretary-children.component.html#L402) | לחצי על ״ניסיון חוזר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 436](../../src/app/pages/secretary-children/secretary-children.component.html#L436) | לחצי על ״עריכת פרטים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 440](../../src/app/pages/secretary-children/secretary-children.component.html#L440) | לחצי על ״הוספה לרשימת המתנה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 445](../../src/app/pages/secretary-children/secretary-children.component.html#L445) | לחצי על ״ביטול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 449](../../src/app/pages/secretary-children/secretary-children.component.html#L449) | לחצי על ״שמירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [secretary-children.component.html 464](../../src/app/pages/secretary-children/secretary-children.component.html#L464) | לחצי על ״ניסיון חוזר״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 470](../../src/app/pages/secretary-children/secretary-children.component.html#L470) | לחצי על ״רענון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בטעינת היסטוריית השיעורים״ |
| [secretary-children.component.html 476](../../src/app/pages/secretary-children/secretary-children.component.html#L476) | לחצי על ״שיעורים בטווח״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 477](../../src/app/pages/secretary-children/secretary-children.component.html#L477) | לחצי על ״נרשמה נוכחות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 478](../../src/app/pages/secretary-children/secretary-children.component.html#L478) | לחצי על ״שולמו״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 479](../../src/app/pages/secretary-children/secretary-children.component.html#L479) | לחצי על ״בחיוב פתוח״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 483](../../src/app/pages/secretary-children/secretary-children.component.html#L483) | לחצי על ״קיזוזים שמומשו״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 494](../../src/app/pages/secretary-children/secretary-children.component.html#L494) | עדכני את השדה ״מתאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 499](../../src/app/pages/secretary-children/secretary-children.component.html#L499) | עדכני את השדה ״עד תאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 504](../../src/app/pages/secretary-children/secretary-children.component.html#L504) | בחרי ערך בשדה ״סטטוס״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 518](../../src/app/pages/secretary-children/secretary-children.component.html#L518) | בחרי ערך בשדה ״נוכחות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 523](../../src/app/pages/secretary-children/secretary-children.component.html#L523) | בחרי ערך בשדה ״מצב כספי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 529](../../src/app/pages/secretary-children/secretary-children.component.html#L529) | לחצי על ״ייצוא לאקסל״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 534](../../src/app/pages/secretary-children/secretary-children.component.html#L534) | לחצי על ״עמודות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 547](../../src/app/pages/secretary-children/secretary-children.component.html#L547) | לחצי על ״ניסיון חוזר״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בטעינת היסטוריית השיעורים״ |
| [secretary-children.component.html 552](../../src/app/pages/secretary-children/secretary-children.component.html#L552) | לחצי על ״ניסיון חוזר״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בטעינת היסטוריית השיעורים״ |
| [secretary-children.component.html 571](../../src/app/pages/secretary-children/secretary-children.component.html#L571) | בדקי את מצב הכפתור. התווית משתנה בין ״מיון תאריכים מהחדש לישן״ ובין ״מיון תאריכים מהישן לחדש״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 609](../../src/app/pages/secretary-children/secretary-children.component.html#L609) | בדקי את מצב הכפתור. התווית משתנה בין ״סיום עריכת שורה״ ובין ״עריכת שורה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 637](../../src/app/pages/secretary-children/secretary-children.component.html#L637) | בדקי את מצב הכפתור. התווית משתנה בין ״אינטייק0 — שינוי סימון״ ובין ״שיעור אינטייק — שינוי סימון״ ובין ״סימון שיעור כאינטייק״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 681](../../src/app/pages/secretary-children/secretary-children.component.html#L681) | לחצי על ״אינטייק0 ללא חיוב שיעור אינטייק חיוב כשיעור רגיל החזרה לרגיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 690](../../src/app/pages/secretary-children/secretary-children.component.html#L690) | לחצי על ״אינטייק0 ללא חיוב״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 699](../../src/app/pages/secretary-children/secretary-children.component.html#L699) | לחצי על ״שיעור אינטייק חיוב כשיעור רגיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 708](../../src/app/pages/secretary-children/secretary-children.component.html#L708) | לחצי על ״החזרה לרגיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 726](../../src/app/pages/secretary-children/secretary-children.component.html#L726) | בחרי ערך בשדה ״נוכחות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שמירת הנוכחות נכשלה: ״ |
| [secretary-children.component.html 762](../../src/app/pages/secretary-children/secretary-children.component.html#L762) | לחצי על ״לחשבונית״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 766](../../src/app/pages/secretary-children/secretary-children.component.html#L766) | בחרי ערך בשדה ״מחויב״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שמירת השינוי נכשלה: ״ |
| [secretary-children.component.html 769](../../src/app/pages/secretary-children/secretary-children.component.html#L769) | בחרי ערך בשדה ״ניתן להשלמה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שמירת השינוי נכשלה: ״ |
| [secretary-children.component.html 772](../../src/app/pages/secretary-children/secretary-children.component.html#L772) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 774](../../src/app/pages/secretary-children/secretary-children.component.html#L774) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 786](../../src/app/pages/secretary-children/secretary-children.component.html#L786) | לחצי על ״רענון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 790](../../src/app/pages/secretary-children/secretary-children.component.html#L790) | עדכני את השדה ״מספר חשבונית או תאריך שיעור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 792](../../src/app/pages/secretary-children/secretary-children.component.html#L792) | עדכני את השדה ״חודש הפקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 793](../../src/app/pages/secretary-children/secretary-children.component.html#L793) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 818](../../src/app/pages/secretary-children/secretary-children.component.html#L818) | לחצי על ״הצגת חשבונית״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 821](../../src/app/pages/secretary-children/secretary-children.component.html#L821) | לחצי על ״פתיחה בכרטיסייה חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 837](../../src/app/pages/secretary-children/secretary-children.component.html#L837) | בדקי את השדות בטופס לפני השליחה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [secretary-children.component.html 990](../../src/app/pages/secretary-children/secretary-children.component.html#L990) | לחצי על ״ביטול הפיכה עתידית ללא פעיל״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לבטל את ההפיכה העתידית ללא פעיל? הילד יישאר פעיל והתאריכים יימחקו.״ · הודעה אפשרית ״המחיקה העתידית בוטלה בהצלחה.״ |
| [secretary-children.component.html 1027](../../src/app/pages/secretary-children/secretary-children.component.html#L1027) | לחצי על ״צפייה בתקנון (PDF)״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין תקנון חתום להצגה לילד זה.״ |
| [secretary-children.component.html 1267](../../src/app/pages/secretary-children/secretary-children.component.html#L1267) | לחצי על ״צפייה״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין מסמך להצגה עבור סדרה זו.״ |
| [secretary-children.component.html 1268](../../src/app/pages/secretary-children/secretary-children.component.html#L1268) | לחצי על ״הורדה״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1318](../../src/app/pages/secretary-children/secretary-children.component.html#L1318) | לחצי על ״צפייה״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין מסמך להצגה עבור סדרה זו.״ |
| [secretary-children.component.html 1326](../../src/app/pages/secretary-children/secretary-children.component.html#L1326) | לחצי על ״הורדת״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1336](../../src/app/pages/secretary-children/secretary-children.component.html#L1336) | לחצי על ״מחיקת״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1356](../../src/app/pages/secretary-children/secretary-children.component.html#L1356) | בחרי קובץ בשדה ״בחירת קובץ״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1372](../../src/app/pages/secretary-children/secretary-children.component.html#L1372) | עדכני את השדה ״(לא חובה)״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1380](../../src/app/pages/secretary-children/secretary-children.component.html#L1380) | לחצי על ״שמירת הפניה״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נוצר קישור למסמך.״ |
| [secretary-children.component.html 1404](../../src/app/pages/secretary-children/secretary-children.component.html#L1404) | לחצי על ״שינוי מסלול תשלום״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1419](../../src/app/pages/secretary-children/secretary-children.component.html#L1419) | בחרי ערך בשדה ״מסלול תשלום חדש״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1447](../../src/app/pages/secretary-children/secretary-children.component.html#L1447) | עדכני את השדה ״החל מתאריך״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1474](../../src/app/pages/secretary-children/secretary-children.component.html#L1474) | לחצי על ״שמור שינוי״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לבחור מסלול תשלום.״ · הודעה אפשרית ״יש לבחור תאריך תחולה.״ · הודעה אפשרית ״שמירת מסלול התשלום נכשלה.״ |
| [secretary-children.component.html 1491](../../src/app/pages/secretary-children/secretary-children.component.html#L1491) | לחצי על ״ביטול״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1511](../../src/app/pages/secretary-children/secretary-children.component.html#L1511) | לחצי על ״סיים סדרה״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1535](../../src/app/pages/secretary-children/secretary-children.component.html#L1535) | עדכני את השדה ״סיום הסדרה מתאריך״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1557](../../src/app/pages/secretary-children/secretary-children.component.html#L1557) | לחצי על ״אישור סיום״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לבחור תאריך סיום.״ · הודעה אפשרית ״אירעה שגיאה בסיום הסדרה.״ |
| [secretary-children.component.html 1571](../../src/app/pages/secretary-children/secretary-children.component.html#L1571) | לחצי על ״ביטול״ כשהפעולה זמינה. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1612](../../src/app/pages/secretary-children/secretary-children.component.html#L1612) | לחצי על ״צפייה באינטק״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין קישור זמין למסמך.״ |
| [secretary-children.component.html 1641](../../src/app/pages/secretary-children/secretary-children.component.html#L1641) | עדכני את השדה ״שם הקובץ / המסמך״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1673](../../src/app/pages/secretary-children/secretary-children.component.html#L1673) | לחצי על ״צפייה במסמך״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין קישור זמין למסמך.״ |
| [secretary-children.component.html 1678](../../src/app/pages/secretary-children/secretary-children.component.html#L1678) | לחצי על ״מחיקת מסמך״. | טופס 837 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״הקובץ נמחק בהצלחה.״ · הודעה אפשרית ״מחיקת הקובץ נכשלה: ״ · הודעה אפשרית ״שגיאה״ |
| [secretary-children.component.html 1700](../../src/app/pages/secretary-children/secretary-children.component.html#L1700) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1704](../../src/app/pages/secretary-children/secretary-children.component.html#L1704) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1709](../../src/app/pages/secretary-children/secretary-children.component.html#L1709) | לחצי על ״הערה חדשה ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1716](../../src/app/pages/secretary-children/secretary-children.component.html#L1716) | עדכני את השדה ״הערה חדשה״ כשהפעולה זמינה. | חלונית 1710 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1718](../../src/app/pages/secretary-children/secretary-children.component.html#L1718) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 1710 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.html 1718](../../src/app/pages/secretary-children/secretary-children.component.html#L1718) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 1710 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״אין לרוקן הערה קיימת. ניתן לערוך את תוכנה.״ · הודעה אפשרית ״הערה השתנתה במקביל או שאין הרשאת עריכה. רענני את הרשימה.״ · הודעה אפשרית ״שמירת ההערות נכשלה״ |
| [secretary-children.component.ts 3906](../../src/app/pages/secretary-children/secretary-children.component.ts#L3906) | לחצי על ״פתיחה בכרטיסייה חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-children.component.ts 3907](../../src/app/pages/secretary-children/secretary-children.component.ts#L3907) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog-host.component.ts 20](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L20) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [request-matching-dialog-host.component.ts 36](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L36) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 26 |
| [request-matching-dialog.component.html 14](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L14) | לחצי על ״סגירה״. | חלונית 1 |
| [request-matching-dialog.component.html 68](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L68) | לחצי על ״חזרה לכל ההתאמות״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 148](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L148) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״החלפת הצעה״ ובין ״שליחת הצעה״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לבדוק את ההצעות הקיימות.״ · הודעה אפשרית ״קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.״ · הודעה אפשרית ״מועד תחילת הסדרה כבר עבר.״ |
| [request-matching-dialog.component.html 182](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 321](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L321) | בדקי את מצב הכפתור. התווית משתנה בין ״מחפשים התאמות״ ובין ״חיפוש מחדש״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 334](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L334) | לחצי על ״ביטול״. | חלונית 1 |
| [waiting-list-dialog.html 1](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [waiting-list-dialog.html 9](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L9) | לחצי על ״סגירה״. | חלונית 3 |
| [waiting-list-dialog.html 32](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L32) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 36](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L36) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waiting-list-dialog.html 87](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L87) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [waiting-list-dialog.html 93](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L93) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 118](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L118) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 163](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L163) | עדכני את השדה ״כל המדריכים״. | חלונית 3 |
| [waiting-list-dialog.html 169](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L169) | עדכני את השדה ״בחירת מדריכים מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 194](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L194) | עדכני את השדה ״חיפוש מדריך...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 303](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L303) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 309](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L309) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 315](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L315) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 329](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L329) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 358](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L358) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 366](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L366) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 374](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L374) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 389](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L389) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 464](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L464) | עדכני את השדה ״סיבת הפניה״. | חלונית 3 |
| [waiting-list-dialog.html 477](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L477) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 481](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L481) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |

## אינטקים

מסלול `/secretary/intakes` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [intake-goals.ts 15](../../src/app/pages/instructor-intakes/intake-goals.ts#L15) | עדכני את השדה ״לדוגמה, חיזוק הביטחון העצמי״. | שדה חובה |
| [intake-goals.ts 18](../../src/app/pages/instructor-intakes/intake-goals.ts#L18) | לחצי על ״הסרת מטרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-goals.ts 21](../../src/app/pages/instructor-intakes/intake-goals.ts#L21) | לחצי על ״＋ הוספת מטרה״. |  |
| [intake-form-editor.html 1](../../src/app/pages/secretary-intakes/intake-form-editor.html#L1) | לחצי על ״ניהול שאלוני אינטק״. |  |
| [intake-form-editor.html 5](../../src/app/pages/secretary-intakes/intake-form-editor.html#L5) | לחצי על ״סגירה״ כשהפעולה זמינה. |  |
| [intake-form-editor.html 15](../../src/app/pages/secretary-intakes/intake-form-editor.html#L15) | לחצי על ״היסטוריית גרסאות״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 22](../../src/app/pages/secretary-intakes/intake-form-editor.html#L22) | לחצי על ״עריכת שאלון״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 26](../../src/app/pages/secretary-intakes/intake-form-editor.html#L26) | בדקי את מצב הכפתור. התווית משתנה בין ״המשך עריכה״ ובין ״המשך עריכת הטיוטה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 30](../../src/app/pages/secretary-intakes/intake-form-editor.html#L30) | לחצי על ״חזרה לשאלון הפעיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 31](../../src/app/pages/secretary-intakes/intake-form-editor.html#L31) | בדקי את מצב הכפתור. התווית משתנה בין ״חזרה לעריכה״ ובין ״תצוגה מקדימה של״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 54](../../src/app/pages/secretary-intakes/intake-form-editor.html#L54) | עדכני את השדה ״נוסח השאלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 57](../../src/app/pages/secretary-intakes/intake-form-editor.html#L57) | בחרי ערך בשדה ״סוג תשובה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 60](../../src/app/pages/secretary-intakes/intake-form-editor.html#L60) | סמני או הסירי את הסימון ליד ״חובה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 61](../../src/app/pages/secretary-intakes/intake-form-editor.html#L61) | לחצי על ״העברה למעלה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 62](../../src/app/pages/secretary-intakes/intake-form-editor.html#L62) | לחצי על ״העברה למטה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 63](../../src/app/pages/secretary-intakes/intake-form-editor.html#L63) | לחצי על ״הסרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 67](../../src/app/pages/secretary-intakes/intake-form-editor.html#L67) | לחצי על ״＋ הוספת שאלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 77](../../src/app/pages/secretary-intakes/intake-form-editor.html#L77) | לחצי על ״שמירת טיוטה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש למלא את נוסח כל השאלות.״ · הודעה אפשרית ״נדרשת לפחות שאלה אחת להורים.״ · הודעה אפשרית ״הגרסה השתנתה בחלון אחר. השינויים כאן לא נשמרו. יש לפתוח מחדש את העורך.״ · הודעה אפשרית ״יש לבדוק את נוסח השאלות וסוגי התשובות.״ |
| [intake-form-editor.html 86](../../src/app/pages/secretary-intakes/intake-form-editor.html#L86) | לחצי על ״סגירה״. |  |
| [intake-form-editor.html 98](../../src/app/pages/secretary-intakes/intake-form-editor.html#L98) | לחצי על ״חזרה לרשימה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 99](../../src/app/pages/secretary-intakes/intake-form-editor.html#L99) | לחצי על ״שחזור לעריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [intake-form-editor.html 110](../../src/app/pages/secretary-intakes/intake-form-editor.html#L110) | לחצי על ״צפייה״. |  |
| [intake-form-editor.html 120](../../src/app/pages/secretary-intakes/intake-form-editor.html#L120) | לחצי על ״ביטול״. |  |
| [intake-form-editor.html 121](../../src/app/pages/secretary-intakes/intake-form-editor.html#L121) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [secretary-intakes.html 3](../../src/app/pages/secretary-intakes/secretary-intakes.html#L3) | לחצי על ״רענון״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [secretary-intakes.html 12](../../src/app/pages/secretary-intakes/secretary-intakes.html#L12) | לחצי על ״ניסיון שליחה נוסף״ כשהפעולה זמינה. |  |
| [secretary-intakes.html 17](../../src/app/pages/secretary-intakes/secretary-intakes.html#L17) | לחצי על ״הצגת כל הילדים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 18](../../src/app/pages/secretary-intakes/secretary-intakes.html#L18) | לחצי על ״שאלוני הורים הוגשו וממתינים לשיוך למדריך להצגה ←״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 23](../../src/app/pages/secretary-intakes/secretary-intakes.html#L23) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 28](../../src/app/pages/secretary-intakes/secretary-intakes.html#L28) | עדכני את השדה ״חיפוש ילד או מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 33](../../src/app/pages/secretary-intakes/secretary-intakes.html#L33) | בחרי ערך בשדה ״סינון לפי סטטוס הילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 42](../../src/app/pages/secretary-intakes/secretary-intakes.html#L42) | בחרי ערך בשדה ״סינון אינטקים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 72](../../src/app/pages/secretary-intakes/secretary-intakes.html#L72) | בדקי את מצב הכפתור. התווית משתנה בין ״עריכת תשובות ההורה״ ובין ״מילוי בשם ההורה״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 79](../../src/app/pages/secretary-intakes/secretary-intakes.html#L79) | בדקי את מצב הכפתור. התווית משתנה בין ״עריכת תשובות המדריך״ ובין ״מילוי בשם המדריך״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 85](../../src/app/pages/secretary-intakes/secretary-intakes.html#L85) | לחצי על ״＋ שיוך מדריך״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 87](../../src/app/pages/secretary-intakes/secretary-intakes.html#L87) | לחצי על ״החלפת מדריך״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 91](../../src/app/pages/secretary-intakes/secretary-intakes.html#L91) | לחצי על ״צפייה״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 92](../../src/app/pages/secretary-intakes/secretary-intakes.html#L92) | בדקי את מצב הכפתור. התווית משתנה בין ״פתיחה לעריכת ההורה״ ובין ״פתיחה לעריכת המדריך״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 95](../../src/app/pages/secretary-intakes/secretary-intakes.html#L95) | לחצי על ״צפייה בסריקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-intakes.html 96](../../src/app/pages/secretary-intakes/secretary-intakes.html#L96) | לחצי על ״צפייה בסריקה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא צורף קובץ סריקה.״ · הודעה אפשרית ״יש לאפשר פתיחת חלונות קופצים כדי לצפות בסריקה.״ · הודעה אפשרית ״קובץ הסריקה לא נמצא או שאין הרשאה לצפות בו.״ |
| [secretary-intakes.html 98](../../src/app/pages/secretary-intakes/secretary-intakes.html#L98) | בדקי את מצב הכפתור. התווית משתנה בין ״פתיחת אינטק דיגיטלי״ ובין ״בקשת מילוי מההורה״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 120](../../src/app/pages/secretary-intakes/secretary-intakes.html#L120) | לחצי על ״ביטול״ כשהפעולה זמינה. |  |
| [secretary-intakes.html 121](../../src/app/pages/secretary-intakes/secretary-intakes.html#L121) | לחצי על ״פתיחה מחדש״ כשהפעולה זמינה. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״המדריך שהגיש את האינטק אינו פעיל.״ · הודעה אפשרית ״מטרות הטיפול השתנו מאז ההגשה. יש לבדוק אותן לפני פתיחת האינטק.״ · הודעה אפשרית ״לא ניתן לפתוח את השאלון במצבו הנוכחי. יש לרענן ולבדוק את השיוך.״ · הודעה אפשרית ״לא התקבל אישור לפתיחה מחדש. יש לרענן את הרשימה.״ · הודעה אפשרית ״לא ניתן להציג את התשובות כרגע.״ |
| [secretary-intakes.html 129](../../src/app/pages/secretary-intakes/secretary-intakes.html#L129) | לחצי על ״ביטול״ כשהפעולה זמינה. |  |
| [secretary-intakes.html 130](../../src/app/pages/secretary-intakes/secretary-intakes.html#L130) | לחצי על ״שליחת בקשה״ כשהפעולה זמינה. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לפתוח את הבקשה. יש לרענן ולבדוק אם כבר קיים אינטק פתוח.״ |
| [secretary-intakes.html 136](../../src/app/pages/secretary-intakes/secretary-intakes.html#L136) | בחרי ערך בשדה ״בחירת מדריך״ כשהפעולה זמינה. |  |
| [secretary-intakes.html 141](../../src/app/pages/secretary-intakes/secretary-intakes.html#L141) | לחצי על ״ביטול״ כשהפעולה זמינה. |  |
| [secretary-intakes.html 142](../../src/app/pages/secretary-intakes/secretary-intakes.html#L142) | לחצי על ״המשך לאישור״ כשהפעולה זמינה. |  |
| [secretary-intakes.html 152](../../src/app/pages/secretary-intakes/secretary-intakes.html#L152) | לחצי על ״חזרה לבחירת מדריך״. |  |
| [secretary-intakes.html 153](../../src/app/pages/secretary-intakes/secretary-intakes.html#L153) | בדקי את מצב הכפתור. התווית משתנה בין ״כן, להעביר״ ובין ״כן, לשייך״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לבצע שיוך. ייתכן שהאינטק כבר שויך. יש לסגור ולרענן את הרשימה.״ |
| [secretary-intakes.html 157](../../src/app/pages/secretary-intakes/secretary-intakes.html#L157) | לחצי על ״סגירה״. |  |
| [secretary-response-editor.html 2](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L2) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 2 · הודעה אפשרית ״יש להשלים את שאלות החובה ואת מטרות הטיפול או להסיר שורות ריקות.״ |
| [secretary-response-editor.html 5](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L5) | לחצי על ״סגירה״ כשהפעולה זמינה. | טופס 2 |
| [secretary-response-editor.html 10](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L10) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 2 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [secretary-response-editor.html 14](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L14) | מלאי את התשובה המתאימה לשאלה המוצגת. | טופס 2 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [secretary-response-editor.html 22](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L22) | בדקי את מצב הכפתור. התווית משתנה בין ״שמירת שינויים״ ובין ״הגשה בשם״. | טופס 2 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-response-editor.html 33](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L33) | לחצי על ״חזרה לעריכה״. |  |
| [secretary-response-editor.html 34](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L34) | בדקי את מצב הכפתור. התווית משתנה בין ״אישור ושמירה״ ובין ״אישור והגשה״. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״התשובות של ״ |
| [secretary-response-editor.html 40](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L40) | לחצי על ״חזרה לעריכה״. |  |
| [secretary-response-editor.html 41](../../src/app/pages/secretary-intakes/secretary-response-editor.html#L41) | לחצי על ״סגירה ללא שמירה״. |  |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## לו״ז ומעקב

מסלול `/secretary/schedule` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [instructor-lesson-card.html 26](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L26) | לחצי על ״הגיע״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-lesson-card.html 28](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L28) | לחצי על ״לא הגיע״. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-lesson-card.html 31](../../src/app/custom-widget/schedule/instructor-lesson-card.html#L31) | לחצי על ״דיווח לקבוצה״. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 3](../../src/app/custom-widget/schedule/schedule-toolbar.html#L3) | לחצי על ״רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 6](../../src/app/custom-widget/schedule/schedule-toolbar.html#L6) | לחצי על ״לפי שעות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 10](../../src/app/custom-widget/schedule/schedule-toolbar.html#L10) | לחצי על ״שבועי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 15](../../src/app/custom-widget/schedule/schedule-toolbar.html#L15) | לחצי על ״חודשי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule-toolbar.html 25](../../src/app/custom-widget/schedule/schedule-toolbar.html#L25) | לחצי על ״הבא״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 32](../../src/app/custom-widget/schedule/schedule-toolbar.html#L32) | עדכני את השדה ״בחירת תאריך״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 36](../../src/app/custom-widget/schedule/schedule-toolbar.html#L36) | לחצי על ״קודם״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 42](../../src/app/custom-widget/schedule/schedule-toolbar.html#L42) | לחצי על ״היום״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 47](../../src/app/custom-widget/schedule/schedule-toolbar.html#L47) | לחצי על ״טען מחדש את הלוח״ כשהפעולה זמינה. |  |
| [schedule-toolbar.html 53](../../src/app/custom-widget/schedule/schedule-toolbar.html#L53) | בדקי את מצב הכפתור. התווית משתנה בין ״צמצם״ ובין ״מסך מלא״. |  |
| [schedule-toolbar.html 58](../../src/app/custom-widget/schedule/schedule-toolbar.html#L58) | לחצי על ״שבץ סוסים ומגרשים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [schedule.html 1](../../src/app/custom-widget/schedule/schedule.html#L1) | לחצי על ״שעה״. |  |
| [schedule.html 65](../../src/app/custom-widget/schedule/schedule.html#L65) | לחצי על ״זימון או השלמה ·״. | התצוגה מותנית במצב המסך או הרשומה |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [note-suggestions.component.ts 34](../../src/app/pages/Notes/note-suggestions.component.ts#L34) | לחצי על ״הערות מוכנות״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 37](../../src/app/pages/Notes/note-suggestions.component.ts#L37) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 41](../../src/app/pages/Notes/note-suggestions.component.ts#L41) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 45](../../src/app/pages/Notes/note-suggestions.component.ts#L45) | עדכני את השדה ״חיפוש בהערות מוכנות״. | התצוגה מותנית במצב המסך או הרשומה |
| [note-suggestions.component.ts 55](../../src/app/pages/Notes/note-suggestions.component.ts#L55) | לחצי על ״הקודם״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note-suggestions.component.ts 57](../../src/app/pages/Notes/note-suggestions.component.ts#L57) | לחצי על ״הבא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 67](../../src/app/pages/Notes/note.component.html#L67) | לחצי על ״סגור״ כשהפעולה זמינה. | חלונית 2 |
| [note.component.html 108](../../src/app/pages/Notes/note.component.html#L108) | לחצי על ״לחיצה כפולה להסרת הנוכחות״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 125](../../src/app/pages/Notes/note.component.html#L125) | לחצי על ״לחיצה כפולה להסרת הנוכחות״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 182](../../src/app/pages/Notes/note.component.html#L182) | עדכני את השדה ״כתוב הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 188](../../src/app/pages/Notes/note.component.html#L188) | לחצי על ״הוסף״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 226](../../src/app/pages/Notes/note.component.html#L226) | לחצי על ״מעבר לכרטיס הילד״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [note.component.html 232](../../src/app/pages/Notes/note.component.html#L232) | בדקי את מצב הכפתור. התווית משתנה בין ״צפייה באינטק״ ובין ״אין אינטק״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 294](../../src/app/pages/Notes/note.component.html#L294) | סמני או הסירי את הסימון ליד ״ניתן להשלמה״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין הרשאה לשנות את פרטי הביטול.״ |
| [note.component.html 301](../../src/app/pages/Notes/note.component.html#L301) | סמני או הסירי את הסימון ליד ״מחויב בתשלום״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אין הרשאה לשנות את פרטי הביטול.״ |
| [note.component.html 319](../../src/app/pages/Notes/note.component.html#L319) | בחרי ערך בשדה ״סוס״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 325](../../src/app/pages/Notes/note.component.html#L325) | בחרי ערך בשדה ״מגרש״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 360](../../src/app/pages/Notes/note.component.html#L360) | לחצי על ״עריכת הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 364](../../src/app/pages/Notes/note.component.html#L364) | לחצי על ״שמירת הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 368](../../src/app/pages/Notes/note.component.html#L368) | לחצי על ״מחיקת הערה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 419](../../src/app/pages/Notes/note.component.html#L419) | עדכני את השדה ״הערה לחיוב / משרד״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 423](../../src/app/pages/Notes/note.component.html#L423) | לחצי על ״שמור הערת משרד״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [note.component.html 439](../../src/app/pages/Notes/note.component.html#L439) | לחצי על ״אינטק פתיחת הקובץ בחלון חדש״. | התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 443](../../src/app/pages/Notes/note.component.html#L443) | לחצי על ״סגירה״. | חלונית 440 · התצוגה מותנית במצב המסך או הרשומה |
| [note.component.html 448](../../src/app/pages/Notes/note.component.html#L448) | לחצי על ״פתיחת הקובץ בחלון חדש״. | חלונית 440 · התצוגה מותנית במצב המסך או הרשומה |
| [month-staff-filter.html 1](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L1) | בדקי את מצב הכפתור. התווית משתנה בין ״בחירת מדריכים, נבחרו״ ובין ״מתוך״. |  |
| [month-staff-filter.html 13](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L13) | לחצי על ״בחירת מדריכים״. | חלונית 13 |
| [month-staff-filter.html 17](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L17) | עדכני את השדה ״חיפוש מדריכים״. | חלונית 13 |
| [month-staff-filter.html 21](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L21) | לחצי על ״בחירת כולם״. | חלונית 13 |
| [month-staff-filter.html 22](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L22) | לחצי על ״ניקוי״. | חלונית 13 |
| [month-staff-filter.html 36](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L36) | לחצי על ״הצגה בלוח״ כשהפעולה זמינה. | חלונית 13 |
| [month-staff-filter.html 37](../../src/app/pages/schedule/secretary-schedule/month-staff-filter.html#L37) | לחצי על ״ביטול״. | חלונית 13 |
| [makeup-roster.html 7](../../src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.html#L7) | עדכני את השדה ״חיפוש לפי שם״. |  |
| [makeup-roster.html 8](../../src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.html#L8) | לחצי על ״רק מי שלמדו עם המדריך הזה״. |  |
| [makeup-roster.html 15](../../src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.html#L15) | לחצי על ״ניסיון חוזר״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא הצלחנו לבדוק את כל הילדים. הרשימה חלקית.״ · הודעה אפשרית ״לא ניתן לטעון את רשימת ההשלמות כרגע.״ |
| [makeup-roster.html 20](../../src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.html#L20) | לחצי על ״בחירה ‹״. | התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 3](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L3) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 2 |
| [quick-appointment.component.html 124](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L124) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 299](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L299) | לחצי על ״זימון רגיל״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 301](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L301) | לחצי על ״השלמות פתוחות״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 311](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L311) | עדכני את השדה ״ילד/ה״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 323](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L323) | בחרי את שורת הילד הרצוי ברשימה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 336](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L336) | בחרי ערך בשדה ״מסלול זימון״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 347](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L347) | בחרי ערך בשדה ״סוג שיעור בודד״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 356](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L356) | בחרי ערך בשדה ״סוג סדרה״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 364](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L364) | עדכני את השדה ״כמה מפגשים״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 50 |
| [quick-appointment.component.html 373](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L373) | בחרי ערך בשדה ״סוג מיוחד״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 383](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L383) | בחרי ערך בשדה ״מסלול תשלום״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 405](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L405) | בחרי קובץ בשדה ״העלאת הפניה / מסמך (אופציונלי)״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״ניתן להעלות רק PDF או תמונה״ · הודעה אפשרית ״הקובץ גדול מדי. ניתן להעלות עד 10MB״ |
| [quick-appointment.component.html 458](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L458) | לחצי על ״חזרה לכל ההשלמות״ כשהפעולה זמינה. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 502](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L502) | לחצי על ״מילוי מקום״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 522](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L522) | בדקי את מצב הכפתור. התווית משתנה בין ״סגירה״ ובין ״ביטול״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה |
| [quick-appointment.component.html 526](../../src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html#L526) | בדקי את מצב הכפתור. התווית משתנה בין ״נסי שוב לשמור אינטק״ ובין ״שיבוץ השלמה״ ובין ״שמור זימון״. | חלונית 2 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא התקבל אישור לשמירת השיבוץ.״ · הודעה אפשרית ״לא נמצא סוג שיעור עבור הסלוט״ · הודעה אפשרית ״לא ניתן ליצור שיעור בודד״ · הודעה אפשרית ״השיעור נוצר ללא מזהה בתשובת השרת. אפשר לסמן אינטק בהיסטוריית השיעורים של הילד.״ · הודעה אפשרית ״לא נמצא סוג שיעור עבור הסלוט״ · הודעה אפשרית ״לא ניתן ליצור שיעור/סדרה״ |
| [secretary-schedule.html 17](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L17) | לחצי על ״עובדים ביום זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 19](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L19) | לחצי על ״כל המדריכים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 21](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L21) | לחצי על ״ניקוי בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 25](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L25) | בדקי את מצב הכפתור. התווית משתנה בין ״ניקוי בחירה״ ובין ״בחירת כולם״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 30](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L30) | לחצי על ״ניקוי בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 35](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L35) | בחרי במדריך כדי להחליף את מצב הבחירה שלו. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 65](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L65) | בחרי במדריך כדי להחליף את מצב הבחירה שלו. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 86](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L86) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 89](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L89) | לחצי על ״מחליף חיצוני לטווח שעות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 107](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L107) | לחצי על ״זימון מהיר לשעה זו״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 117](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L117) | לחצי על ״שיבוץ השלמה מרשימה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 121](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L121) | לחצי על ״היעדרות מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 128](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L128) | לחצי על ״הוסף הפסקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 132](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L132) | לחצי על ״קצר הפסקה להיום״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 137](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L137) | בדקי את מצב הכפתור. התווית משתנה בין ״בטל הפסקה להיום״ ובין ״בטל הפסקה חד־פעמית״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 143](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L143) | לחצי על ״ביטול שיעור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 147](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L147) | לחצי על ״החזר שיעור״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-schedule.html 151](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L151) | לחצי על ״סיים סדרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 155](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L155) | לחצי על ״הזז לזמן / מדריך אחר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 159](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L159) | לחצי על ״מחיקת שיעור / סדרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 169](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L169) | לחצי על ״היעדרות מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 179](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L179) | לחצי על ״← חזרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 183](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L183) | לחצי על ״יום חופש״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 187](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L187) | לחצי על ״יום מחלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 191](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L191) | לחצי על ״יום אישי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 195](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L195) | לחצי על ״אחר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 221](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L221) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 213 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 232](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L232) | בחרי ערך בשדה ״מדריך״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 244](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L244) | עדכני את השדה ״מתאריך״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 249](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L249) | עדכני את השדה ״עד תאריך״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 261](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L261) | בחרי ערך בשדה ״משעה״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 269](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L269) | בחרי ערך בשדה ״עד שעה״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 276](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L276) | סמני או הסירי את הסימון ליד ״שליחת מייל להורים על ביטול השיעורים״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 288](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L288) | בחרי קובץ בשדה ״אישור מחלה (אופציונלי)״. | חלונית 223 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 330](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L330) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 213 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 333](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L333) | בדקי את מצב הכפתור. התווית משתנה בין ״בדיקת השפעה״ ובין ״אישור ושליחת מיילים״ ובין ״אישור ללא מייל להורים״. | חלונית 213 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חובה לבחור מדריך״ · הודעה אפשרית ״חובה לבחור מתאריך ועד תאריך״ · הודעה אפשרית ״חובה לבחור שעות התחלה וסיום״ · הודעה אפשרית ״שעת הסיום חייבת להיות אחרי שעת ההתחלה״ · הודעה אפשרית ״שגיאה בבדיקת ההשפעה של הבקשה״ · הודעה אפשרית ״שגיאה בשמירת הבקשה״ |
| [secretary-schedule.html 346](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L346) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 349](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L349) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 348 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 376](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L376) | לחצי על ״אישור״ כשהפעולה זמינה. | חלונית 348 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בסיום הסדרה״ |
| [secretary-schedule.html 380](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L380) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 348 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 387](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L387) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 390](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L390) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 389 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 409](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L409) | לחצי על ״השיעור הספציפי הזה״. | חלונית 392 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בטעינת אפשרויות להזזת שיעור״ |
| [secretary-schedule.html 414](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L414) | לחצי על ״כל הסדרה״. | חלונית 392 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 439](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L439) | לחצי על ״חפש אפשרויות״ כשהפעולה זמינה. | חלונית 392 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [secretary-schedule.html 445](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L445) | לחצי על ״חזרה״. | חלונית 392 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 455](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L455) | לחצי על ״ביטול״. | חלונית 389 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 460](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L460) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 463](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L463) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 462 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 485](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L485) | בחרי ערך בשדה ״מדריך״. | חלונית 465 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 499](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L499) | בחרי ערך בשדה ״יום בשבוע״. | חלונית 465 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 522](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L522) | לחצי על ״חשב מחדש אפשרויות פנויות״ כשהפעולה זמינה. | חלונית 465 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור תאריך״ |
| [secretary-schedule.html 579](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L579) | לחצי על ״← הבאים״ כשהפעולה זמינה. | חלונית 465 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 586](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L586) | לחצי על ״הקודמים→״ כשהפעולה זמינה. | חלונית 465 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 595](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L595) | לחצי על ״הזזה לזמן ספציפי״ כשהפעולה זמינה. | חלונית 462 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 600](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L600) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 462 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 604](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L604) | לחצי על ״אישור״ כשהפעולה זמינה. | חלונית 462 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 613](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L613) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 617](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L617) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 615 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 661](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L661) | עדכני את השדה ״תאריך חדש״. | חלונית 621 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 668](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L668) | בחרי ערך בשדה ״מדריך״. | חלונית 621 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 689](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L689) | בחרי ערך בשדה ״שעת התחלה״. | חלונית 621 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 705](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L705) | בחרי ערך בשדה ״שעת סיום״. | חלונית 621 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 722](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L722) | עדכני את השדה ״סיבת החריגה (חובה, לתיעוד פנימי)״. | חלונית 621 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 754](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L754) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 615 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 759](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L759) | לחצי על ״המשך לאישור״ כשהפעולה זמינה. | חלונית 615 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור תאריך״ · הודעה אפשרית ״יש לבחור שעת התחלה״ · הודעה אפשרית ״יש לבחור שעת סיום״ · הודעה אפשרית ״יש לבחור מדריך״ · הודעה אפשרית ״יש לתעד את הסיבה לדריסה הידנית״ |
| [secretary-schedule.html 777](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L777) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 781](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L781) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 779 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 856](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L856) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 779 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 860](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L860) | לחצי על ״אישור״ כשהפעולה זמינה. | חלונית 779 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 871](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L871) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 869 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 907](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L907) | עדכני את השדה ״סיבת ביטול״. | חלונית 875 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 933](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L933) | לחצי על ״אישור ביטול״ כשהפעולה זמינה. | חלונית 875 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצא טוקן משתמש״ · הודעה אפשרית ״ביטול השיעור נכשל״ · הודעה אפשרית ״שגיאה בביטול השיעור״ |
| [secretary-schedule.html 938](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L938) | לחצי על ״חזרה״ כשהפעולה זמינה. | חלונית 875 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 964](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L964) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 962 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 1003](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1003) | לחצי על ״אישור מחיקה״ כשהפעולה זמינה. | חלונית 962 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן למחוק״ · הודעה אפשרית ״שגיאה במחיקה״ |
| [secretary-schedule.html 1008](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1008) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 962 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 1017](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1017) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 1020](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1020) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 1019 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 1039](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1039) | עדכני את השדה ״עד שעה״. | חלונית 1022 · התצוגה מותנית במצב המסך או הרשומה · קפיצה 900 |
| [secretary-schedule.html 1054](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1054) | לחצי על ״חזרה״ כשהפעולה זמינה. | חלונית 1019 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 1055](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1055) | בדקי את מצב הכפתור. התווית משתנה בין ״אישור ביטול״ ובין ״שמירה״. | חלונית 1019 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״ניתן לקצר את ההפסקה בלבד, ולא להאריך אותה.״ · הודעה אפשרית ״יש לבחור שעת סיום מוקדמת יותר.״ · הודעה אפשרית ״לא ניתן היה לעדכן את ההפסקה.״ |
| [secretary-schedule.html 1063](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1063) | לחצי על ״מחליף חיצוני סגירה × מרענן את הלוח…״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-schedule.html 1081](../../src/app/pages/schedule/secretary-schedule/secretary-schedule.html#L1081) | לחצי על ״סגירת חלון המחליף״ כשהפעולה זמינה. | חלונית 1068 · התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 14](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L14) | לחצי על ״פירוט לפי יום״. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 24](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L24) | בחרי את היום הרצוי לפתיחת הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 47](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L47) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 50](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L50) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 61](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L61) | בחרי את היום הרצוי לפתיחת הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 70](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L70) | בחרי את היום הרצוי לפתיחת הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 83](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L83) | לחצי על ״פירוט שבועי של״. | התצוגה מותנית במצב המסך או הרשומה |
| [staff-overview.html 90](../../src/app/pages/schedule/secretary-schedule/staff-overview.html#L90) | לחצי על ״· פתיחת לוח יומי״. | התצוגה מותנית במצב המסך או הרשומה |
| [weekly-detail.html 6](../../src/app/pages/schedule/secretary-schedule/weekly-detail.html#L6) | לחצי על ״גלילה ימינה״. | התצוגה מותנית במצב המסך או הרשומה |
| [weekly-detail.html 7](../../src/app/pages/schedule/secretary-schedule/weekly-detail.html#L7) | לחצי על ״גלילה שמאלה״. | התצוגה מותנית במצב המסך או הרשומה |
| [weekly-detail.html 12](../../src/app/pages/schedule/secretary-schedule/weekly-detail.html#L12) | בחרי את היום הרצוי לפתיחת הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [weekly-detail.html 20](../../src/app/pages/schedule/secretary-schedule/weekly-detail.html#L20) | בחרי את היום הרצוי לפתיחת הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [weekly-detail.html 35](../../src/app/pages/schedule/secretary-schedule/weekly-detail.html#L35) | בחרי את היום הרצוי לפתיחת הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-cover.component.ts 76](../../src/app/shared/external-substitutes/external-cover.component.ts#L76) | בחרי ערך בשדה ״מדריך מקורי״. |  |
| [external-cover.component.ts 94](../../src/app/shared/external-substitutes/external-cover.component.ts#L94) | עדכני את השדה ״תאריך״. |  |
| [external-cover.component.ts 104](../../src/app/shared/external-substitutes/external-cover.component.ts#L104) | עדכני את השדה ״משעה״. |  |
| [external-cover.component.ts 114](../../src/app/shared/external-substitutes/external-cover.component.ts#L114) | עדכני את השדה ״עד שעה״. |  |
| [external-cover.component.ts 126](../../src/app/shared/external-substitutes/external-cover.component.ts#L126) | בדקי את מצב הכפתור. התווית משתנה בין ״סגירת הרשימה״ ובין ״בחירה / הוספת מחליף״. |  |
| [external-cover.component.ts 141](../../src/app/shared/external-substitutes/external-cover.component.ts#L141) | לחצי על ״בדיקת שיעורים בטווח״ כשהפעולה זמינה. | הודעה אפשרית ״בדיקת השיעורים נכשלה״ |
| [external-cover.component.ts 174](../../src/app/shared/external-substitutes/external-cover.component.ts#L174) | סמני או הסירי את הסימון ליד ״בחירת שיעור של״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-cover.component.ts 208](../../src/app/shared/external-substitutes/external-cover.component.ts#L208) | סמני או הסירי את הסימון ליד ״להחזיר ולרשום הודעת ״נמצא מחליף והשיעור הוחזר״״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-cover.component.ts 238](../../src/app/shared/external-substitutes/external-cover.component.ts#L238) | לחצי על ״שמירת השיבוץ״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור מחליף פעיל״ · הודעה אפשרית ״יש לבצע שוב בדיקת שיעורים״ · הודעה אפשרית ״יש לבחור שיעורים לשיבוץ״ · הודעה אפשרית ״נבחר שיעור שאינו ניתן לשיבוץ״ · הודעה אפשרית ״שמירת השיבוץ נכשלה״ |
| [external-substitutes.component.ts 40](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L40) | לחצי על ״הוספת מחליף״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 59](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L59) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [external-substitutes.component.ts 67](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L67) | עדכני את השדה ״שם, טלפון או מייל״. |  |
| [external-substitutes.component.ts 107](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L107) | לחצי על ״עריכה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 114](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L114) | לחצי על ״שיעורים ששויכו״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״טעינת השיעורים נכשלה״ |
| [external-substitutes.component.ts 122](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L122) | לחצי על ״בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 148](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L148) | לחצי על ״סגירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 248](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L248) | עדכני את השדה ״שם מלא *״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 258](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L258) | עדכני את השדה ״טלפון״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 268](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L268) | עדכני את השדה ״מייל״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 278](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L278) | עדכני את השדה ״הערות״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 287](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L287) | סמני או הסירי את הסימון ליד ״פעיל לבחירה בשיבוצים חדשים״. | התצוגה מותנית במצב המסך או הרשומה |
| [external-substitutes.component.ts 296](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L296) | לחצי על ״שמירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש להזין שם מלא״ · הודעה אפשרית ״שמירת המחליף נכשלה״ |
| [external-substitutes.component.ts 304](../../src/app/shared/external-substitutes/external-substitutes.component.ts#L304) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## זימון תורים

מסלול `/secretary/appointment` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [appointment-scheduler.component.html 24](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L24) | בחרי ערך בשדה ״ילד/ה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 28](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L28) | עדכני את השדה ״ילד/ה״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 43](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L43) | לחצי על ״כל המדריכים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 45](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L45) | בחרי ערך בשדה ״בחר/י מדריך״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 51](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L51) | עדכני את השדה ״חיפוש לפי שם מדריך...״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 93](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L93) | לחצי על ״סגירת פרטי מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 145](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L145) | לחצי על ״סדרת טיפולים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 146](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L146) | לחצי על ״קביעת סדרת טיפולים קבועה באותו יום ושעה (לדוגמה: כל חמישי 16:00)״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 153](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L153) | לחצי על ״הזמנת שיעור בודד״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 154](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L154) | לחצי על ״קביעת שיעור בודד בתאריך ושעה מסוימים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 160](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L160) | לחצי על ״שיעור השלמה״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 161](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L161) | לחצי על ״שיעורים עם זכאות להשלמה, בכפוף לזמינות ולתנאי השיבוץ.״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 169](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L169) | לחצי על ״מילוי מקום״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 170](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L170) | לחצי על ״שיעורים שבוטלו על ידי מדריך וזמינים למילוי מקום״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 234](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L234) | לחצי על ״לא״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 235](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L235) | לחצי על ״כן״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 278](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L278) | לחצי על ״לא״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 279](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L279) | לחצי על ״כן״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 292](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L292) | לחצי על ״ללא הגבלה בחר/י כמות מפגשים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 318](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L318) | סמני או הסירי את הסימון ליד ״סדרה ללא הגבלת שיעורים״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 328](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L328) | לחצי על ״בחר/י מסלול תשלום יש להעלות תמיד קובץ אחד בלבד.״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 374](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L374) | לבחירת מסמך הפניה פתחי את בורר הקבצים ובחרי את הקובץ המתאים. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 407](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L407) | לחצי על החץ למעבר לחודש הקודם. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 411](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L411) | לחצי על החץ למעבר לחודש הבא. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 425](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L425) | בחרי יום בלוח הסדרה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 461](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L461) | לחצי על ״בקש סדרה במועד זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר ילד או משתמש מחובר״ · הודעה אפשרית ״חסר מספר שיעורים בסדרה״ · הודעה אפשרית ״יש לבחור מסלול תשלום״ |
| [appointment-scheduler.component.html 501](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L501) | לחצי על ״בחר/י מסלול תשלום יש להעלות תמיד קובץ אחד בלבד.״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 545](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L545) | לבחירת מסמך הפניה פתחי את בורר הקבצים ובחרי את הקובץ המתאים. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 576](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L576) | לחצי על החץ למעבר לחודש הקודם. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 580](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L580) | לחצי על החץ למעבר לחודש הבא. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 592](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L592) | בחרי יום בלוח הסדרה. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 629](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L629) | לחצי על ״בקש שיעור בודד במועד זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר ילד או משתמש מחובר״ · הודעה אפשרית ״חסר מספר שיעורים בסדרה״ · הודעה אפשרית ״יש לבחור מסלול תשלום״ |
| [appointment-scheduler.component.html 689](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L689) | לחצי על ״להשלמת שיעור זה״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לבחור ילד״ |
| [appointment-scheduler.component.html 740](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L740) | לחצי על ״קבע שיעור מילוי מקום״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 804](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L804) | לחצי על ״להשלמת שיעור זה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור ילד״ |
| [appointment-scheduler.component.html 825](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L825) | עדכני את השדה ״חיפוש מתאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 826](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L826) | עדכני את השדה ״עד תאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 827](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L827) | לחצי על ״חיפוש מועדים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש לבחור טווח תאריכים תקין.״ · הודעה אפשרית ״שגיאה בחיפוש חורים להשלמה לשיעור זה״ |
| [appointment-scheduler.component.html 858](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L858) | לחצי על ״קבע שיעור השלמה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש לבחור ילד/ה ומדריך לפני קביעת שיעור השלמה״ |
| [appointment-scheduler.component.html 890](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L890) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 891](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L891) | לחצי על ״אישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 916](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L916) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 917](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L917) | לחצי על ״אישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [appointment-scheduler.component.html 944](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L944) | לחצי על ״ביטול״. |  |
| [appointment-scheduler.component.html 945](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L945) | לחצי על ״שליחת בקשה״. |  |
| [appointment-scheduler.component.html 966](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L966) | לחצי על ״ביטול״. |  |
| [appointment-scheduler.component.html 967](../../src/app/appointment-scheduler/appointment-scheduler.component.html#L967) | לחצי על ״אישור קביעה״. |  |
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## יצירת קשר

מסלול `/secretary/messages` · secretary · מודול `communications`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-messages.html 10](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L10) | לחצי על ״הודעה חדשה״ כשהפעולה זמינה. |  |
| [secretary-messages.html 13](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L13) | לחצי על ״היסטוריית שליחות״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-messages.html 24](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L24) | בחרי ערך בשדה ״חיבור בין תנאים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 27](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L27) | בחרי ערך בשדה ״סוג תנאי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 34](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L34) | עדכני את השדה ״תאריך השיעור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 35](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L35) | בחרי ערך בשדה ״מדריכים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 39](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L39) | בחרי ערך בשדה ״קופת חולים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 43](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L43) | לחצי על ״הסרת תנאי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 45](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L45) | לחצי על ״＋ הוספת תנאי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 49](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L49) | עדכני את השדה ״נושא״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 51](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L51) | לחצי על ״הדגשת הטקסט שנבחר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 63](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L63) | עדכני את השדה ״הודעה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 70](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L70) | לחצי על ״תצוגה מקדימה של נמענים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 76](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L76) | סמני או הסירי את הסימון ליד ״בדקתי את הנמענים ואת תוכן ההודעה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 78](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L78) | לחצי על ״שליחת מייל ופרסום באזור ההורים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-messages.html 83](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L83) | לחצי על ״חזרה להיסטוריית שליחות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-messages.html 119](../../src/app/pages/messages/secretary-messages/secretary-messages.html#L119) | לחצי על ״שליחות נוספות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [column-settings-panel.component.ts 19](../../src/app/shared/components/data-table/column-settings-panel.component.ts#L19) | לחצי על ״הגדרת עמודות״. | חלונית 19 |
| [column-settings-panel.component.ts 22](../../src/app/shared/components/data-table/column-settings-panel.component.ts#L22) | לחצי על ״איפוס״ כשהפעולה זמינה. | חלונית 19 |
| [column-settings-panel.component.ts 40](../../src/app/shared/components/data-table/column-settings-panel.component.ts#L40) | בדקי את מצב הכפתור. התווית משתנה בין ״הזזת העמודה״ ובין ״למעלה״. | חלונית 19 · התצוגה מותנית במצב המסך או הרשומה |
| [column-settings-panel.component.ts 43](../../src/app/shared/components/data-table/column-settings-panel.component.ts#L43) | בדקי את מצב הכפתור. התווית משתנה בין ״הזזת העמודה״ ובין ״למטה״. | חלונית 19 · התצוגה מותנית במצב המסך או הרשומה |
| [data-table.component.html 73](../../src/app/shared/components/data-table/data-table.component.html#L73) | לחצי על ״הגדרת עמודות״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## משימות שירותים

מסלול `/secretary/rider-service-tasks` · secretary · מודול `rider_services`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-rider-service-tasks.html 3](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L3) | לחצי על ״רענון משימות״ כשהפעולה זמינה. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה ברענון המשימות״ |
| [secretary-rider-service-tasks.html 10](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L10) | לחצי על ״תצוגת רשימה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 13](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L13) | לחצי על ״לוח משימות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 19](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L19) | סמני או הסירי את הסימון ליד ״הצג גם שירותים פעילים ללא משימה פתוחה״. |  |
| [secretary-rider-service-tasks.html 41](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L41) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 44](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L44) | בחרי ערך בשדה ״סוג משימה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 54](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L54) | בחרי ערך בשדה ״רוכב״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 64](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L64) | בחרי ערך בשדה ״סוס״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 74](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L74) | עדכני את השדה ״מתאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 79](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L79) | עדכני את השדה ״עד תאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 177](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L177) | לחצי על ״סיים שירות״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 181](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L181) | בדקי את מצב הכפתור. התווית משתנה בין ״הסתר״ ובין ״מועדים״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-rider-service-tasks.html 203](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L203) | לחצי על ״ביצוע״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בסימון המשימה כבוצעה״ |
| [secretary-rider-service-tasks.html 206](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L206) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 230](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L230) | לחצי על ״⋮⋮ ! לטיפול גרירת משימות לכאן״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-rider-service-tasks.html 232](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L232) | לחצי על ״⋮⋮ ! לטיפול״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 286](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L286) | לחצי על ״לטיפול״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בהעברת המשימה לטיפול״ |
| [secretary-rider-service-tasks.html 308](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L308) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 310](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L310) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 352](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L352) | עדכני את השדה ״תאריך לביצוע״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 357](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L357) | בחרי ערך בשדה ״בוצע על ידי״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 372](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L372) | עדכני את השדה ״הערת ביצוע״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 379](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L379) | לחצי על ״סגירה״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 382](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L382) | לחצי על ״ביטול משימה״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-service-tasks.html 385](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L385) | לחצי על ״העבר לטיפול״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בהעברת המשימה לטיפול״ |
| [secretary-rider-service-tasks.html 390](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L390) | לחצי על ״בוצע״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בסימון המשימה כבוצעה״ |
| [secretary-rider-service-tasks.html 396](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L396) | לחצי על ״החזר לטיפול״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בהחזרת המשימה לטיפול״ |
| [secretary-rider-service-tasks.html 401](../../src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.html#L401) | לחצי על ״שמירת שינויים״. | חלונית 309 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״חובה לבחור מי ביצע״ |
| [service-task-action-dialog.component.ts 40](../../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts#L40) | בחרי ערך בשדה ״מבצע הפעולה״. | חלונית 33 |
| [service-task-action-dialog.component.ts 50](../../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts#L50) | עדכני את השדה ״מבצע הפעולה״. | חלונית 33 |
| [service-task-action-dialog.component.ts 58](../../src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts#L58) | לחצי על ״ביטול״. | חלונית 33 |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## חיובי רוכבים

מסלול `/secretary/rider-billing` · secretary · מודול `billing`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [additional-charge-dialog.component.ts 43](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L43) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 34 |
| [additional-charge-dialog.component.ts 95](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L95) | עדכני את השדה ״סכום (₪)״. | חלונית 34 |
| [additional-charge-dialog.component.ts 105](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L105) | עדכני את השדה ״תיאור החיוב״. | חלונית 34 |
| [additional-charge-dialog.component.ts 117](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L117) | לחצי על ״ביטול״. | חלונית 34 |
| [additional-charge-dialog.component.ts 118](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L118) | לחצי על ״שמירת חיוב״. | חלונית 34 · הודעה אפשרית ״יש לבחור ילד/ה עבור החיוב״ · הודעה אפשרית ״יש להזין סכום חיובי תקין״ · הודעה אפשרית ״יש להזין הסבר לחיוב״ |
| [credit-dialog.component.ts 36](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L36) | לחצי על ״סגירה״. | חלונית 27 |
| [credit-dialog.component.ts 90](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L90) | עדכני את השדה ״סכום הזיכוי (₪)״. | חלונית 27 · מינימום 0 · קפיצה 0.01 |
| [credit-dialog.component.ts 103](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L103) | עדכני את השדה ״סיבה לזיכוי״. | חלונית 27 |
| [credit-dialog.component.ts 115](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L115) | לחצי על ״ביטול״. | חלונית 27 |
| [credit-dialog.component.ts 119](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L119) | לחצי על ״שמירת זיכוי״ כשהפעולה זמינה. | חלונית 27 · הודעה אפשרית ״יש לבחור ילד/ה עבור הזיכוי״ · הודעה אפשרית ״יש להזין סכום זיכוי חיובי בש״ · הודעה אפשרית ״יש להזין סיבה לזיכוי״ · הודעה אפשרית ״שגיאה בשמירת הזיכוי״ |
| [rider-additional-charge-dialog.component.ts 26](../../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts#L26) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 19 |
| [rider-additional-charge-dialog.component.ts 39](../../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts#L39) | עדכני את השדה ״סכום (₪)״. | חלונית 19 |
| [rider-additional-charge-dialog.component.ts 44](../../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts#L44) | עדכני את השדה ״תיאור החיוב״. | חלונית 19 |
| [rider-additional-charge-dialog.component.ts 56](../../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts#L56) | לחצי על ״ביטול״. | חלונית 19 |
| [rider-additional-charge-dialog.component.ts 57](../../src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts#L57) | לחצי על ״שמירת חיוב״ כשהפעולה זמינה. | חלונית 19 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש להזין סכום חיובי תקין״ · הודעה אפשרית ״יש להזין הסבר לחיוב״ · הודעה אפשרית ״שגיאה בשמירת החיוב״ |
| [rider-credit-dialog.component.ts 26](../../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts#L26) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 19 |
| [rider-credit-dialog.component.ts 39](../../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts#L39) | עדכני את השדה ״סכום הזיכוי (₪)״. | חלונית 19 · מינימום 0 · קפיצה 0.01 |
| [rider-credit-dialog.component.ts 52](../../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts#L52) | עדכני את השדה ״סיבה לזיכוי״. | חלונית 19 |
| [rider-credit-dialog.component.ts 64](../../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts#L64) | לחצי על ״ביטול״. | חלונית 19 |
| [rider-credit-dialog.component.ts 65](../../src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts#L65) | לחצי על ״שמירת זיכוי״ כשהפעולה זמינה. | חלונית 19 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״יש להזין סכום זיכוי חיובי״ · הודעה אפשרית ״יש להזין סיבה לזיכוי״ · הודעה אפשרית ״שגיאה בשמירת הזיכוי״ |
| [secretary-rider-billing.component.html 28](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L28) | לחצי על ״חיובים פתוחים״. |  |
| [secretary-rider-billing.component.html 33](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L33) | לחצי על ״כל החיובים״. |  |
| [secretary-rider-billing.component.html 39](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L39) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-rider-billing.component.html 44](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L44) | עדכני את השדה ״לדוגמה: ישראל ישראלי״. |  |
| [secretary-rider-billing.component.html 51](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L51) | עדכני את השדה ״חישוב חיוב לפי חודש״. |  |
| [secretary-rider-billing.component.html 54](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L54) | לחצי על ״הרץ חישוב חיוב״. | יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בהרצת חיוב רוכבים״ |
| [secretary-rider-billing.component.html 66](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L66) | לחצי על ״חייב עכשיו״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״החיובים חויבו בהצלחה והחשבוניות הופקו.״ · הודעה אפשרית ״שגיאה בחיוב רוכבים״ |
| [secretary-rider-billing.component.html 79](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L79) | לחצי על ״סגור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-billing.component.html 83](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L83) | לחצי על ״המשך בכל זאת״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בהרצת חיוב רוכבים״ |
| [secretary-rider-billing.component.html 192](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L192) | לחצי על ״פירוט״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בטעינת פירוט חיוב״ |
| [secretary-rider-billing.component.html 197](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L197) | לחצי על ״זיכוי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-billing.component.html 203](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L203) | לחצי על ״חיוב נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-rider-billing.component.html 218](../../src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html#L218) | לחצי על ״סגירת הפרטים״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## טיפול בתביעות

מסלול `/secretary/claims` · secretary · מודול `claims`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [claims-page.component.html 5](../../src/app/pages/claims-page/claims-page.component.html#L5) | עדכני את השדה ״חודש דיווח״ כשהפעולה זמינה. | שדה חובה |
| [claims-page.component.html 8](../../src/app/pages/claims-page/claims-page.component.html#L8) | לחצי על ״רענון״ כשהפעולה זמינה. |  |
| [claims-page.component.html 20](../../src/app/pages/claims-page/claims-page.component.html#L20) | בחרי את המסנן הרצוי בדוח. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 46](../../src/app/pages/claims-page/claims-page.component.html#L46) | לחצי על ״עדכון סיבות דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש להתחבר מחדש.״ |
| [claims-page.component.html 47](../../src/app/pages/claims-page/claims-page.component.html#L47) | לחצי על ״סריקה וצירוף חשבוניות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״יש להתחבר מחדש.״ |
| [claims-page.component.html 52](../../src/app/pages/claims-page/claims-page.component.html#L52) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 64](../../src/app/pages/claims-page/claims-page.component.html#L64) | בדקי את מצב הכפתור. התווית משתנה בין ״הורדת עדכון״ ובין ״הורדת התוכנה״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 67](../../src/app/pages/claims-page/claims-page.component.html#L67) | לחצי על ״בדיקת חיבור מחדש״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 68](../../src/app/pages/claims-page/claims-page.component.html#L68) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 79](../../src/app/pages/claims-page/claims-page.component.html#L79) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [claims-page.component.html 84](../../src/app/pages/claims-page/claims-page.component.html#L84) | עדכני את השדה ״חיפוש בתביעות״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 90](../../src/app/pages/claims-page/claims-page.component.html#L90) | בחרי ערך בשדה ״מצב דיווח״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 110](../../src/app/pages/claims-page/claims-page.component.html#L110) | עדכני את השדה ״מדריך״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 115](../../src/app/pages/claims-page/claims-page.component.html#L115) | בחרי ערך בשדה ״נוכחות״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 126](../../src/app/pages/claims-page/claims-page.component.html#L126) | בחרי ערך בשדה ״התקיים״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 136](../../src/app/pages/claims-page/claims-page.component.html#L136) | בחרי ערך בשדה ״מחויב לקופה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 149](../../src/app/pages/claims-page/claims-page.component.html#L149) | בחרי ערך בשדה ״תעודת זהות״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 159](../../src/app/pages/claims-page/claims-page.component.html#L159) | עדכני את השדה ״מתאריך״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 170](../../src/app/pages/claims-page/claims-page.component.html#L170) | עדכני את השדה ״עד תאריך״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 183](../../src/app/pages/claims-page/claims-page.component.html#L183) | בדקי את מצב הכפתור. התווית משתנה בין ״ביטול קיבוץ״ ובין ״קיבוץ לפי ת״ז״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 186](../../src/app/pages/claims-page/claims-page.component.html#L186) | לחצי על ״בחירת מוכנים לדיווח״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 187](../../src/app/pages/claims-page/claims-page.component.html#L187) | לחצי על ״בחירת כל הניתנים לעדכון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 192](../../src/app/pages/claims-page/claims-page.component.html#L192) | לחצי על ״ניקוי בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 195](../../src/app/pages/claims-page/claims-page.component.html#L195) | לחצי על ״עדכון שלב לנבחרות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 198](../../src/app/pages/claims-page/claims-page.component.html#L198) | לחצי על ״שליחה לתור הדיווח של״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״בדיקת החיבור המקומי נכשלה.״ |
| [claims-page.component.html 204](../../src/app/pages/claims-page/claims-page.component.html#L204) | לחצי על ״בדיקת חיבור מחדש״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 215](../../src/app/pages/claims-page/claims-page.component.html#L215) | לחצי על ״סגירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 221](../../src/app/pages/claims-page/claims-page.component.html#L221) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 228](../../src/app/pages/claims-page/claims-page.component.html#L228) | לחצי על ״בחירת כל השורות הזמינות בעמוד״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 233](../../src/app/pages/claims-page/claims-page.component.html#L233) | לחצי על ״בחירת״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [claims-page.component.html 285](../../src/app/pages/claims-page/claims-page.component.html#L285) | לחצי על ״עדכון שלב״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 292](../../src/app/pages/claims-page/claims-page.component.html#L292) | לחצי על ״פורטל כללית״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 293](../../src/app/pages/claims-page/claims-page.component.html#L293) | לחצי על ״מחיקת תביעה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״מחיקת התביעה נכשלה.״ |
| [claims-page.component.html 301](../../src/app/pages/claims-page/claims-page.component.html#L301) | לחצי על ״איפוס סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 311](../../src/app/pages/claims-page/claims-page.component.html#L311) | לחצי על ״סגירה״ כשהפעולה זמינה. |  |
| [claims-page.component.html 329](../../src/app/pages/claims-page/claims-page.component.html#L329) | עדכני את השדה ״מספר תביעה״. | התצוגה מותנית במצב המסך או הרשומה |
| [claims-page.component.html 337](../../src/app/pages/claims-page/claims-page.component.html#L337) | לחצי על ״ביטול״ כשהפעולה זמינה. |  |
| [claims-page.component.html 338](../../src/app/pages/claims-page/claims-page.component.html#L338) | לחצי על ״שמירת עדכון במערכת״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להתחבר מחדש״ · הודעה אפשרית ״לא התקבל אישור לשמירה״ · הודעה אפשרית ״לא ניתן לעדכן כרגע. יש לבדוק את החיבור למערכת.״ |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## רשימת המתנה

מסלול `/secretary/waitlist` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [external-waitlist-edit.component.html 11](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L11) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 3 |
| [external-waitlist-edit.component.html 37](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L37) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 3 |
| [external-waitlist-edit.component.html 41](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L41) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · הודעה אפשרית ״לא ניתן לשמור את השינויים.״ |
| [external-waitlist-edit.component.html 69](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L69) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [external-waitlist-edit.component.html 76](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L76) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [external-waitlist-edit.component.html 102](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L102) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [external-waitlist-edit.component.html 173](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L173) | סמני או בטלי את בחירת היום המתאים. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [external-waitlist-edit.component.html 208](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L208) | עדכני את השדה ״זמין/ה החל משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [external-waitlist-edit.component.html 258](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L258) | בחרי ערך בשדה ״קופת חולים״. | חלונית 3 |
| [external-waitlist-edit.component.html 274](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L274) | עדכני את השדה ״שם קופת חולים *״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [external-waitlist-edit.component.html 293](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L293) | עדכני את השדה ״שם ההורה״. | חלונית 3 |
| [external-waitlist-edit.component.html 299](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L299) | עדכני את השדה ״טלפון״. | חלונית 3 |
| [external-waitlist-edit.component.html 309](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L309) | עדכני את השדה ״טלפון נוסף״. | חלונית 3 |
| [external-waitlist-edit.component.html 319](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L319) | עדכני את השדה ״כתובת מייל״. | חלונית 3 |
| [external-waitlist-edit.component.html 359](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L359) | עדכני את השדה ״פירוט הניסיון הקודם״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [external-waitlist-edit.component.html 380](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L380) | עדכני את השדה ״סיבת הפנייה״. | חלונית 3 |
| [external-waitlist-edit.component.html 394](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L394) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 3 |
| [external-waitlist-edit.component.html 398](../../src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html#L398) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · הודעה אפשרית ״לא ניתן לשמור את השינויים.״ |
| [matching-results.component.html 2](../../src/app/waitlist/components/matching-results/matching-results.component.html#L2) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [matching-results.component.html 13](../../src/app/waitlist/components/matching-results/matching-results.component.html#L13) | עדכני את השדה ״חיפוש לפי שם הילד/ה״. | התצוגה מותנית במצב המסך או הרשומה |
| [matching-results.component.html 25](../../src/app/waitlist/components/matching-results/matching-results.component.html#L25) | עדכני את השדה ״חיפוש לפי מדריך, סוג רכיבה, שעה״. | התצוגה מותנית במצב המסך או הרשומה |
| [matching-results.component.html 35](../../src/app/waitlist/components/matching-results/matching-results.component.html#L35) | בחרי ערך בשדה ״יום בשבוע״. | התצוגה מותנית במצב המסך או הרשומה |
| [matching-results.component.html 53](../../src/app/waitlist/components/matching-results/matching-results.component.html#L53) | בחרי ערך בשדה ״סוג משבצת״. | התצוגה מותנית במצב המסך או הרשומה |
| [matching-results.component.html 113](../../src/app/waitlist/components/matching-results/matching-results.component.html#L113) | בדקי את מצב הכפתור. התווית משתנה בין ״הצגת״ ובין ״ילדים מתאימים ביום״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [matching-results.component.html 181](../../src/app/waitlist/components/matching-results/matching-results.component.html#L181) | לחצי על ״חזרה לכל המשבצות״. | התצוגה מותנית במצב המסך או הרשומה |
| [matching-results.component.html 294](../../src/app/waitlist/components/matching-results/matching-results.component.html#L294) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״שליחת הצעה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן ליצור את ההצעה.״ |
| [matching-results.component.html 363](../../src/app/waitlist/components/matching-results/matching-results.component.html#L363) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [request-matching-dialog-host.component.ts 20](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L20) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [request-matching-dialog-host.component.ts 36](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L36) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 26 |
| [request-matching-dialog.component.html 14](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L14) | לחצי על ״סגירה״. | חלונית 1 |
| [request-matching-dialog.component.html 68](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L68) | לחצי על ״חזרה לכל ההתאמות״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 148](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L148) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״החלפת הצעה״ ובין ״שליחת הצעה״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לבדוק את ההצעות הקיימות.״ · הודעה אפשרית ״קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.״ · הודעה אפשרית ״מועד תחילת הסדרה כבר עבר.״ |
| [request-matching-dialog.component.html 182](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 321](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L321) | בדקי את מצב הכפתור. התווית משתנה בין ״מחפשים התאמות״ ובין ״חיפוש מחדש״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 334](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L334) | לחצי על ״ביטול״. | חלונית 1 |
| [waiting-list-dialog.html 1](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [waiting-list-dialog.html 9](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L9) | לחצי על ״סגירה״. | חלונית 3 |
| [waiting-list-dialog.html 32](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L32) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 36](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L36) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waiting-list-dialog.html 87](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L87) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [waiting-list-dialog.html 93](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L93) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 118](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L118) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 163](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L163) | עדכני את השדה ״כל המדריכים״. | חלונית 3 |
| [waiting-list-dialog.html 169](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L169) | עדכני את השדה ״בחירת מדריכים מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 194](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L194) | עדכני את השדה ״חיפוש מדריך...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 303](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L303) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 309](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L309) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 315](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L315) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 329](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L329) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 358](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L358) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 366](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L366) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 374](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L374) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 389](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L389) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 464](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L464) | עדכני את השדה ״סיבת הפניה״. | חלונית 3 |
| [waiting-list-dialog.html 477](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L477) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 481](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L481) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waitlist-board.page.html 26](../../src/app/waitlist/waitlist-board.page.html#L26) | לחצי על ״הוספה לרשימת המתנה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בטעינת ילדי החווה״ |
| [waitlist-board.page.html 34](../../src/app/waitlist/waitlist-board.page.html#L34) | לחצי על ״חיפוש התאמות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [waitlist-board.page.html 46](../../src/app/waitlist/waitlist-board.page.html#L46) | לחצי על ״בקשות פעילות״. |  |
| [waitlist-board.page.html 56](../../src/app/waitlist/waitlist-board.page.html#L56) | לחצי על ״בקשות מושהות״. |  |
| [waitlist-board.page.html 66](../../src/app/waitlist/waitlist-board.page.html#L66) | לחצי על ״בקשות חיצוניות״. |  |
| [waitlist-board.page.html 78](../../src/app/waitlist/waitlist-board.page.html#L78) | לחצי על ״התאמות שיעורים״. |  |
| [waitlist-board.page.html 94](../../src/app/waitlist/waitlist-board.page.html#L94) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 107](../../src/app/waitlist/waitlist-board.page.html#L107) | עדכני את השדה ״חיפוש לפי שם הילד/ה״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 120](../../src/app/waitlist/waitlist-board.page.html#L120) | בחרי ערך בשדה ״סוג רכיבה״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 138](../../src/app/waitlist/waitlist-board.page.html#L138) | בחרי ערך בשדה ״העדפת מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 194](../../src/app/waitlist/waitlist-board.page.html#L194) | לחצי על ״אין בקשות בעדיפות גבוהה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בשינוי מיקום:״ · הודעה אפשרית ״לא ניתן לשנות את המיקום בתור.״ |
| [waitlist-board.page.html 201](../../src/app/waitlist/waitlist-board.page.html#L201) | בחרי בשורה כדי להרחיב או לכווץ את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 246](../../src/app/waitlist/waitlist-board.page.html#L246) | לחצי על ״אין בקשות בעדיפות בינונית״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בשינוי מיקום:״ · הודעה אפשרית ״לא ניתן לשנות את המיקום בתור.״ |
| [waitlist-board.page.html 253](../../src/app/waitlist/waitlist-board.page.html#L253) | בחרי בשורה כדי להרחיב או לכווץ את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 301](../../src/app/waitlist/waitlist-board.page.html#L301) | לחצי על ״אין בקשות בעדיפות נמוכה״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בשינוי מיקום:״ · הודעה אפשרית ״לא ניתן לשנות את המיקום בתור.״ |
| [waitlist-board.page.html 308](../../src/app/waitlist/waitlist-board.page.html#L308) | בחרי בשורה כדי להרחיב או לכווץ את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 364](../../src/app/waitlist/waitlist-board.page.html#L364) | לחצי על ״— הפעלה מחיקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 400](../../src/app/waitlist/waitlist-board.page.html#L400) | לחצי על ״הפעלה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בשינוי סטטוס:״ · הודעה אפשרית ״לא ניתן לעדכן את סטטוס הבקשה.״ |
| [waitlist-board.page.html 409](../../src/app/waitlist/waitlist-board.page.html#L409) | לחצי על ״מחיקה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה במחיקת בקשה:״ · הודעה אפשרית ״לא ניתן למחוק את הבקשה.״ |
| [waitlist-board.page.html 434](../../src/app/waitlist/waitlist-board.page.html#L434) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 446](../../src/app/waitlist/waitlist-board.page.html#L446) | עדכני את השדה ״שם ילד, שם הורה או טלפון״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 459](../../src/app/waitlist/waitlist-board.page.html#L459) | בחרי ערך בשדה ״סוג רכיבה״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 477](../../src/app/waitlist/waitlist-board.page.html#L477) | עדכני את השדה ״תאריך הגשת הבקשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 487](../../src/app/waitlist/waitlist-board.page.html#L487) | בדקי את מצב הכפתור. התווית משתנה בין ״מסנכרנים בקשות״ ובין ״סנכרון בקשות״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 539](../../src/app/waitlist/waitlist-board.page.html#L539) | לחצי על ״אין בקשות פתוחות ממקור חיצוני״. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 687](../../src/app/waitlist/waitlist-board.page.html#L687) | לחצי על ״סגירת בקשה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 716](../../src/app/waitlist/waitlist-board.page.html#L716) | בחרי ערך בשדה ״שינוי עדיפות״ כשהפעולה זמינה. |  |
| [waitlist-board.page.html 778](../../src/app/waitlist/waitlist-board.page.html#L778) | לחצי על ״חיפוש התאמות״ כשהפעולה זמינה. |  |
| [waitlist-board.page.html 783](../../src/app/waitlist/waitlist-board.page.html#L783) | לחצי על ״השהיית בקשה״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בשינוי סטטוס:״ · הודעה אפשרית ״לא ניתן לעדכן את סטטוס הבקשה.״ |
| [waitlist-board.page.html 788](../../src/app/waitlist/waitlist-board.page.html#L788) | לחצי על ״מחיקת בקשה״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה במחיקת בקשה:״ · הודעה אפשרית ״לא ניתן למחוק את הבקשה.״ |
| [waitlist-board.page.html 815](../../src/app/waitlist/waitlist-board.page.html#L815) | לחצי על ״סגירה״. | חלונית 805 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 832](../../src/app/waitlist/waitlist-board.page.html#L832) | לחצי על ״עריכה״ כשהפעולה זמינה. | חלונית 805 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 842](../../src/app/waitlist/waitlist-board.page.html#L842) | לחצי על ״ביטול״. | חלונית 805 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1039](../../src/app/waitlist/waitlist-board.page.html#L1039) | לחצי על ״סגירת בקשה״ כשהפעולה זמינה. | חלונית 805 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1075](../../src/app/waitlist/waitlist-board.page.html#L1075) | לחצי על ״סגירה״. | חלונית 1064 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1091](../../src/app/waitlist/waitlist-board.page.html#L1091) | לחצי על ״עריכה״ כשהפעולה זמינה. | חלונית 1064 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצאו פרטי ילד והורה תקינים לבקשה״ · הודעה אפשרית ״לא ניתן לפתוח את טופס העריכה״ |
| [waitlist-board.page.html 1100](../../src/app/waitlist/waitlist-board.page.html#L1100) | לחצי על ״ביטול״. | חלונית 1064 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1286](../../src/app/waitlist/waitlist-board.page.html#L1286) | לחצי על ״חיפוש התאמה״ כשהפעולה זמינה. | חלונית 1064 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1296](../../src/app/waitlist/waitlist-board.page.html#L1296) | בדקי את מצב הכפתור. התווית משתנה בין ״הפעלה״ ובין ״השהיה״. | חלונית 1064 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בשינוי סטטוס:״ · הודעה אפשרית ״לא ניתן לעדכן את סטטוס הבקשה.״ |
| [waitlist-board.page.html 1305](../../src/app/waitlist/waitlist-board.page.html#L1305) | לחצי על ״מחיקה״ כשהפעולה זמינה. | חלונית 1064 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה במחיקת בקשה:״ · הודעה אפשרית ״לא ניתן למחוק את הבקשה.״ |
| [waitlist-board.page.html 1343](../../src/app/waitlist/waitlist-board.page.html#L1343) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 1327 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1362](../../src/app/waitlist/waitlist-board.page.html#L1362) | בחרי ערך בשדה ״סיבת סגירה *״ כשהפעולה זמינה. | חלונית 1327 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1411](../../src/app/waitlist/waitlist-board.page.html#L1411) | עדכני את השדה ״הערות״ כשהפעולה זמינה. | חלונית 1327 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1426](../../src/app/waitlist/waitlist-board.page.html#L1426) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 1327 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1435](../../src/app/waitlist/waitlist-board.page.html#L1435) | לחצי על ״אישור סגירת בקשה״ כשהפעולה זמינה. | חלונית 1327 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן לסגור את הבקשה.״ |
| [waitlist-board.page.html 1451](../../src/app/waitlist/waitlist-board.page.html#L1451) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1470](../../src/app/waitlist/waitlist-board.page.html#L1470) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 1456 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1483](../../src/app/waitlist/waitlist-board.page.html#L1483) | עדכני את השדה ״חיפוש ילד/ה״. | חלונית 1456 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1505](../../src/app/waitlist/waitlist-board.page.html#L1505) | לחצי על ״בחירה״. | חלונית 1456 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בהכנת טופס ההמתנה״ |
| [waitlist-board.page.html 1528](../../src/app/waitlist/waitlist-board.page.html#L1528) | לחצי על ״ביטול״. | חלונית 1456 · התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1541](../../src/app/waitlist/waitlist-board.page.html#L1541) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [waitlist-board.page.html 1586](../../src/app/waitlist/waitlist-board.page.html#L1586) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |

## ניהול הצעות

מסלול `/secretary/parent-offers` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-offers-management.html 4](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L4) | בדקי את מצב הכפתור. התווית משתנה בין ״מרעננים נתונים״ ובין ״רענון נתונים״. | הודעה אפשרית ״לא ניתן לטעון את ההצעות. נסי שוב.״ |
| [secretary-offers-management.html 22](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L22) | לחצי על ״סה״כ הצעות״. |  |
| [secretary-offers-management.html 34](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L34) | לחצי על ״ממתינות לתשובה״. |  |
| [secretary-offers-management.html 46](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L46) | לחצי על ״אושרו – ממתינות לטיפול״. |  |
| [secretary-offers-management.html 58](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L58) | לחצי על ״נדחו״. |  |
| [secretary-offers-management.html 70](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L70) | לחצי על ״פג תוקף / בוטלו / טופלו״. |  |
| [secretary-offers-management.html 84](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L84) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-offers-management.html 95](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L95) | עדכני את השדה ״חיפוש לפי שם הילד/ה״. |  |
| [secretary-offers-management.html 108](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L108) | בחרי ערך בשדה ״יום בשבוע״. |  |
| [secretary-offers-management.html 128](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L128) | בחרי ערך בשדה ״מדריך/ה״. |  |
| [secretary-offers-management.html 237](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L237) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-offers-management.html 254](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L254) | לחצי על ״סגירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-offers-management.html 299](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L299) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 283 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-offers-management.html 337](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L337) | עדכני את השדה ״סיבת סגירה (חובה)״ כשהפעולה זמינה. | חלונית 283 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-offers-management.html 355](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L355) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 283 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-offers-management.html 364](../../src/app/pages/secretary-offers-management/secretary-offers-management.html#L364) | בדקי את מצב הכפתור. התווית משתנה בין ״אישור דחייה״ ובין ״אישור סגירה״. | חלונית 283 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״חובה להזין סיבת סגירה.״ · הודעה אפשרית ״לא ניתן לסגור את ההצעה.״ |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## סיכום וגרפים

מסלול `/secretary/monthly-summary` · secretary · מודול `farm_operations_advanced`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [control-center.html 7](../../src/app/pages/monthly-summary/control-center.html#L7) | לחצי על ״חודש קודם״. |  |
| [control-center.html 8](../../src/app/pages/monthly-summary/control-center.html#L8) | עדכני את השדה ״חודש הדוח״. |  |
| [control-center.html 9](../../src/app/pages/monthly-summary/control-center.html#L9) | לחצי על ״חודש הבא״. |  |
| [control-center.html 10](../../src/app/pages/monthly-summary/control-center.html#L10) | לחצי על ״רענון״ כשהפעולה זמינה. | הודעה אפשרית ״שכר״ · הודעה אפשרית ״חיבור לחווה״ |
| [control-center.html 46](../../src/app/pages/monthly-summary/control-center.html#L46) | לחצי על ״סגירת הפירוט״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 49](../../src/app/pages/monthly-summary/control-center.html#L49) | לחצי על ״טעינת הפירוט נכשלה · ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 55](../../src/app/pages/monthly-summary/control-center.html#L55) | לחצי על ״כל המשבצות״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 56](../../src/app/pages/monthly-summary/control-center.html#L56) | לחצי על ״מזכות ללא הפסקות״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 57](../../src/app/pages/monthly-summary/control-center.html#L57) | לחצי על ״ללא זכאות״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 58](../../src/app/pages/monthly-summary/control-center.html#L58) | לחצי על ״לבירור״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 63](../../src/app/pages/monthly-summary/control-center.html#L63) | לחצי על ״ייצוא דוח שכר ל־Excel״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שכר״ · הודעה אפשרית ״חיבור לחווה״ · הודעה אפשרית ״ התראות בגיליון הבדיקות״ · הודעה אפשרית ״הייצוא לא הושלם״ |
| [control-center.html 99](../../src/app/pages/monthly-summary/control-center.html#L99) | לחצי על ״למסך הטיפול בחיובי החודש (לפי תנאי הגבייה)״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 106](../../src/app/pages/monthly-summary/control-center.html#L106) | לחצי על ״פתיחת הלוח שלי״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 110](../../src/app/pages/monthly-summary/control-center.html#L110) | לחצי על ״לילדים ללא סדרה״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 111](../../src/app/pages/monthly-summary/control-center.html#L111) | לחצי על ״לכל הילדים הפעילים״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [control-center.html 140](../../src/app/pages/monthly-summary/control-center.html#L140) | לחצי על ״הקודם״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 141](../../src/app/pages/monthly-summary/control-center.html#L141) | לחצי על ״הבא״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 160](../../src/app/pages/monthly-summary/control-center.html#L160) | לחצי על ״לשיעורים ולתעריפים״. | התצוגה מותנית במצב המסך או הרשומה |
| [control-center.html 165](../../src/app/pages/monthly-summary/control-center.html#L165) | לחצי על ״לחלונות הפנויים״. |  |
| [control-center.html 166](../../src/app/pages/monthly-summary/control-center.html#L166) | לחצי על ״למגמת התקבולים״. |  |
| [control-center.html 167](../../src/app/pages/monthly-summary/control-center.html#L167) | לחצי על ״דוחות שנתיים וייצוא נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 4](../../src/app/pages/monthly-summary/monthly-summary.html#L4) | לחצי על ״חזרה לכרטיס תלמיד״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [monthly-summary.html 14](../../src/app/pages/monthly-summary/monthly-summary.html#L14) | לחצי על ״רענון״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [monthly-summary.html 22](../../src/app/pages/monthly-summary/monthly-summary.html#L22) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [monthly-summary.html 26](../../src/app/pages/monthly-summary/monthly-summary.html#L26) | בחרי ערך בשדה ״שנה״. |  |
| [monthly-summary.html 33](../../src/app/pages/monthly-summary/monthly-summary.html#L33) | בחרי ערך בשדה ״חודש״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 40](../../src/app/pages/monthly-summary/monthly-summary.html#L40) | בחרי ערך בשדה ״מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 47](../../src/app/pages/monthly-summary/monthly-summary.html#L47) | בחרי ערך בשדה ״גורם מממן״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 63](../../src/app/pages/monthly-summary/monthly-summary.html#L63) | לחצי על ״סקירה״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 64](../../src/app/pages/monthly-summary/monthly-summary.html#L64) | לחצי על ״דיווחי קופות״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 65](../../src/app/pages/monthly-summary/monthly-summary.html#L65) | לחצי על ״חיובים לפי חודש״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 66](../../src/app/pages/monthly-summary/monthly-summary.html#L66) | לחצי על ״דוח שעות מדריכים״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 73](../../src/app/pages/monthly-summary/monthly-summary.html#L73) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [monthly-summary.html 134](../../src/app/pages/monthly-summary/monthly-summary.html#L134) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. |
| [monthly-summary.html 155](../../src/app/pages/monthly-summary/monthly-summary.html#L155) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לטעון את פירוט הפעילות השנתית. נסי שוב.״ |
| [monthly-summary.html 167](../../src/app/pages/monthly-summary/monthly-summary.html#L167) | לחצי על ״פרטי / קבוצתי״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 175](../../src/app/pages/monthly-summary/monthly-summary.html#L175) | לחצי על ״שיעור מפגשים שאושרו״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 192](../../src/app/pages/monthly-summary/monthly-summary.html#L192) | לחצי על ״ממתינים״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 197](../../src/app/pages/monthly-summary/monthly-summary.html#L197) | לחצי על ״בוטלו״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 202](../../src/app/pages/monthly-summary/monthly-summary.html#L202) | לחצי על ״בוטלו ע״י הורים״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 208](../../src/app/pages/monthly-summary/monthly-summary.html#L208) | לחצי על ״בוטלו ע״י צוות״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 214](../../src/app/pages/monthly-summary/monthly-summary.html#L214) | לחצי על ״השלמות שבוצעו״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 244](../../src/app/pages/monthly-summary/monthly-summary.html#L244) | לחצי על ״גרפים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 249](../../src/app/pages/monthly-summary/monthly-summary.html#L249) | לחצי על ״דוחות״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 368](../../src/app/pages/monthly-summary/monthly-summary.html#L368) | בדקי את מצב הכפתור. התווית משתנה בין ״ייצוא חודשי ל־Excel״ ובין ״ייצוא שנתי ל־Excel״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר xlsx. להריץ: npm i xlsx״ |
| [monthly-summary.html 372](../../src/app/pages/monthly-summary/monthly-summary.html#L372) | לחצי על ״דוח שעות מדריכים״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הפקת דוח השעות והשכר נכשלה״ |
| [monthly-summary.html 378](../../src/app/pages/monthly-summary/monthly-summary.html#L378) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 382](../../src/app/pages/monthly-summary/monthly-summary.html#L382) | בחרי ערך בשדה ״סוג שיעור״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 391](../../src/app/pages/monthly-summary/monthly-summary.html#L391) | בחרי ערך בשדה ״סטטוס״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 402](../../src/app/pages/monthly-summary/monthly-summary.html#L402) | בחרי ערך בשדה ״מדריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 414](../../src/app/pages/monthly-summary/monthly-summary.html#L414) | עדכני את השדה ״חיפוש״. | התצוגה מותנית במצב המסך או הרשומה |
| [monthly-summary.html 422](../../src/app/pages/monthly-summary/monthly-summary.html#L422) | עדכני את השדה ״חיפוש לפי שם ילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## בקשות ואישורים

מסלול `/secretary/requests` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-details.component.html 19](../../src/app/pages/independent-details/independent-details.component.html#L19) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 21](../../src/app/pages/independent-details/independent-details.component.html#L21) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 25](../../src/app/pages/independent-details/independent-details.component.html#L25) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 102](../../src/app/pages/independent-details/independent-details.component.html#L102) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 106](../../src/app/pages/independent-details/independent-details.component.html#L106) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 263](../../src/app/pages/independent-details/independent-details.component.html#L263) | לחצי על ״שמור״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 267](../../src/app/pages/independent-details/independent-details.component.html#L267) | לחצי על ״ביטול״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 11](../../src/app/pages/parent-details/parent-details.html#L11) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 12](../../src/app/pages/parent-details/parent-details.html#L12) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 15](../../src/app/pages/parent-details/parent-details.html#L15) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 17](../../src/app/pages/parent-details/parent-details.html#L17) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 18](../../src/app/pages/parent-details/parent-details.html#L18) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 117](../../src/app/pages/parent-details/parent-details.html#L117) | סמני או הסירי את הסימון ליד ״דוא"ל״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 125](../../src/app/pages/parent-details/parent-details.html#L125) | סמני או הסירי את הסימון ליד ״ווטסאפ״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 149](../../src/app/pages/parent-details/parent-details.html#L149) | לחצי על ״שמור״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 150](../../src/app/pages/parent-details/parent-details.html#L150) | לחצי על ״ביטול״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 18](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L18) | עדכני את השדה ״סיבת דחייה לכל הבקשות (אופציונלי)״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 58](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L58) | עדכני את השדה ״סיבת דחייה״ כשהפעולה זמינה. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 75](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L75) | לחצי על ״ביטול״. | חלונית 1 |
| [bulk-decision-dialog.component.html 76](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״אשרי בקשות״ ובין ״דחי בקשות״. | חלונית 1 |
| [bulk-run-report-dialog.component.html 8](../../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.html#L8) | לחצי על ״סגור״. |  |
| [instructor-message.ts 19](../../src/app/secretarial-requests-page/instructor-message.ts#L19) | עדכני את השדה ״תשובה למדריך (לא חובה)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-message.ts 21](../../src/app/secretarial-requests-page/instructor-message.ts#L21) | לחצי על ״סיום טיפול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן לסיים את הטיפול. יש לרענן ולבדוק אם הפנייה כבר טופלה.״ |
| [request-add-child-details.component.html 87](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L87) | לחצי על ״תקנון חתום״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בפתיחת תקנון חתום״ |
| [request-add-child-details.component.html 134](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L134) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 138](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L138) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-child-details.component.html 142](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L142) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-add-child-details.component.html 148](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L148) | לחצי על ״הוספה לרשימת המתנה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסרים פרטי ילד או הורה בבקשה״ · הודעה אפשרית ״שגיאה בטעינת המדריכים״ |
| [request-add-child-details.component.html 161](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L161) | לחצי על ״תקנון חתום פתיחה בלשונית חדשה סגור עדיין אין תקנון חתום לילד הזה.״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 167](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L167) | לחצי על ״פתיחה בלשונית חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 171](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L171) | לחצי על ״סגור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 56](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L56) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 64](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L64) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת רוכב עצמאי״ |
| [request-add-independent-details.component.html 69](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L69) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי אושרה בהצלחה ✅״ · הודעה אפשרית ״שגיאה באישור בקשת רוכב עצמאי״ |
| [request-add-parent-details.component.html 42](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L42) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-parent-details.component.html 50](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L50) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-parent-details.component.html 55](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L55) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור בקשת הרשמה״ |
| [request-cancel-occurrence-details.component.html 28](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L28) | עדכני את השדה ״הערה להחלטה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-cancel-occurrence-details.component.html 33](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L33) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ |
| [request-cancel-occurrence-details.component.html 37](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L37) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ |
| [request-fill-in-details.component.html 82](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L82) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-fill-in-details.component.html 86](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L86) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״נדחה ✅״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-fill-in-details.component.html 90](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L90) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״], // אם אין לך סטייל כזה, שימי [״ · הודעה אפשרית ״אושר ✅״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-instructor-day-off-details.component.html 43](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L43) | לחצי על ״צפייה באישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 58](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L58) | לחצי על ״רענון רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בטעינת השיעורים שיתבטלו״ |
| [request-instructor-day-off-details.component.html 94](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L94) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 98](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L98) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״נדחה ✅״ |
| [request-instructor-day-off-details.component.html 102](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L102) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצא מזהה בקשה״ · הודעה אפשרית ״לא נמצא משתמש מאשר״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״לא נמצא Firebase token. ייתכן שהמשתמש לא מחובר״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ |
| [request-makeup-lesson-details.component.html 70](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L70) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-makeup-lesson-details.component.html 74](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L74) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-makeup-lesson-details.component.html 78](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L78) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-new-series-details.component.html 117](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L117) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 168](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L168) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 175](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L175) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״שגיאה בדחייה״ |
| [request-remove-child-details.component.html 88](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L88) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-remove-child-details.component.html 91](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L91) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-remove-child-details.component.html 95](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L95) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור המחיקה״ |
| [request-rider-service-details.component.html 72](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L72) | לחצי על ״פתיחת האישור המצורף״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 93](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L93) | עדכני את השדה ״הערה פנימית / סיבת דחייה...״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 102](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L102) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת השירות״ |
| [request-rider-service-details.component.html 106](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L106) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה אושרה בהצלחה״ · הודעה אפשרית ״שגיאה באישור בקשת השירות״ |
| [request-single-lesson-details.component.html 79](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L79) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 121](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L121) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 126](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L126) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה.״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ |
| [secretarial-requests-page.component.html 24](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L24) | לחצי על ״סגירה״. | חלונית 20 · התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 122](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L122) | לחצי על ״רענון״ כשהפעולה זמינה. |  |
| [secretarial-requests-page.component.html 128](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L128) | לחצי על ״סינון עמוק״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 147](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L147) | לחצי על ״ממתינים״. |  |
| [secretarial-requests-page.component.html 155](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L155) | לחצי על ״הכל״. |  |
| [secretarial-requests-page.component.html 162](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L162) | לחצי על ״מאושרים״. |  |
| [secretarial-requests-page.component.html 170](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L170) | לחצי על ״נדחו״. |  |
| [secretarial-requests-page.component.html 180](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L180) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 193](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L193) | בחרי ערך בשדה ״סינון לפי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 203](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L203) | עדכני את השדה ״שם ילד, מדריך או טקסט חופשי...״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 209](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L209) | בחרי ערך בשדה ״סוג בקשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 233](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L233) | לחצי על ״אשרי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 237](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L237) | לחצי על ״דחי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 241](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L241) | לחצי על ״נקה בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 269](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L269) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 344](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L344) | לחצי על ״פתח/י פרטים״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog-host.component.ts 20](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L20) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [request-matching-dialog-host.component.ts 36](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L36) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 26 |
| [request-matching-dialog.component.html 14](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L14) | לחצי על ״סגירה״. | חלונית 1 |
| [request-matching-dialog.component.html 68](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L68) | לחצי על ״חזרה לכל ההתאמות״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 148](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L148) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״החלפת הצעה״ ובין ״שליחת הצעה״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לבדוק את ההצעות הקיימות.״ · הודעה אפשרית ״קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.״ · הודעה אפשרית ״מועד תחילת הסדרה כבר עבר.״ |
| [request-matching-dialog.component.html 182](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 321](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L321) | בדקי את מצב הכפתור. התווית משתנה בין ״מחפשים התאמות״ ובין ״חיפוש מחדש״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 334](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L334) | לחצי על ״ביטול״. | חלונית 1 |
| [waiting-list-dialog.html 1](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [waiting-list-dialog.html 9](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L9) | לחצי על ״סגירה״. | חלונית 3 |
| [waiting-list-dialog.html 32](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L32) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 36](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L36) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waiting-list-dialog.html 87](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L87) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [waiting-list-dialog.html 93](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L93) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 118](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L118) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 163](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L163) | עדכני את השדה ״כל המדריכים״. | חלונית 3 |
| [waiting-list-dialog.html 169](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L169) | עדכני את השדה ״בחירת מדריכים מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 194](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L194) | עדכני את השדה ״חיפוש מדריך...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 303](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L303) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 309](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L309) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 315](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L315) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 329](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L329) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 358](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L358) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 366](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L366) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 374](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L374) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 389](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L389) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 464](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L464) | עדכני את השדה ״סיבת הפניה״. | חלונית 3 |
| [waiting-list-dialog.html 477](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L477) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 481](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L481) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |

## תשלומים וחשבוניות

מסלול `/secretary/payments` · secretary · מודול `invoices`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [secretary-payments.component.html 5](../../src/app/pages/secretary-payments/secretary-payments.component.html#L5) | לחצי על ״חזרה לכרטיס ההורה״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [secretary-payments.component.html 16](../../src/app/pages/secretary-payments/secretary-payments.component.html#L16) | לחצי על ״תשלומי הורים״. |  |
| [secretary-payments.component.html 20](../../src/app/pages/secretary-payments/secretary-payments.component.html#L20) | לחצי על ״תשלומי רוכבים״. |  |
| [secretary-payments.component.html 25](../../src/app/pages/secretary-payments/secretary-payments.component.html#L25) | השתמשי באיפוס המסננים לניקוי הבחירה. |  |
| [secretary-payments.component.html 30](../../src/app/pages/secretary-payments/secretary-payments.component.html#L30) | עדכני את השדה ״חיפוש לפי שם, טלפון, מייל או 4 ספרות אחרונות...״. |  |
| [secretary-payments.component.html 101](../../src/app/pages/secretary-payments/secretary-payments.component.html#L101) | לחצי על ״חשבונית״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-payments.component.html 108](../../src/app/pages/secretary-payments/secretary-payments.component.html#L108) | לחצי על ״חשבונית ילד״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 170](../../src/app/pages/secretary-payments/secretary-payments.component.html#L170) | לחצי על ״חשבונית״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 176](../../src/app/pages/secretary-payments/secretary-payments.component.html#L176) | לחצי על ״הפקת חשבונית״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-payments.component.html 229](../../src/app/pages/secretary-payments/secretary-payments.component.html#L229) | לחצי על ״פתיחת חשבונית״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 236](../../src/app/pages/secretary-payments/secretary-payments.component.html#L236) | לחצי על ״הפקת חשבונית״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-payments.component.html 292](../../src/app/pages/secretary-payments/secretary-payments.component.html#L292) | לחצי על ״פתיחת חשבונית״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 298](../../src/app/pages/secretary-payments/secretary-payments.component.html#L298) | לחצי על ״הפקת חשבונית״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-payments.component.html 316](../../src/app/pages/secretary-payments/secretary-payments.component.html#L316) | לחצי על ״קודם״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 321](../../src/app/pages/secretary-payments/secretary-payments.component.html#L321) | לחצי על ״הבא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 331](../../src/app/pages/secretary-payments/secretary-payments.component.html#L331) | לחצי על ״בדיקת מסמכים״ כשהפעולה זמינה. |  |
| [secretary-payments.component.html 337](../../src/app/pages/secretary-payments/secretary-payments.component.html#L337) | לחצי על ״סגירה״. |  |
| [secretary-payments.component.html 350](../../src/app/pages/secretary-payments/secretary-payments.component.html#L350) | לחצי על ״שחזור קובץ״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [secretary-payments.component.html 352](../../src/app/pages/secretary-payments/secretary-payments.component.html#L352) | לחצי על ״שחזור המסמך הקיים״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [secretary-payments.component.html 354](../../src/app/pages/secretary-payments/secretary-payments.component.html#L354) | סמני או הסירי את הסימון ליד ״בדקתי את החלוקה ומאשרת להפיק רק את החסר״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 355](../../src/app/pages/secretary-payments/secretary-payments.component.html#L355) | לחצי על ״הפקת מסמכים חסרים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [secretary-payments.component.html 362](../../src/app/pages/secretary-payments/secretary-payments.component.html#L362) | עדכני את השדה ״אסמכתה לבירור באותיות אנגליות וספרות, ללא פרטי כרטיס״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 364](../../src/app/pages/secretary-payments/secretary-payments.component.html#L364) | עדכני את השדה ״מזהה מסמך קיים בטרנזילה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 365](../../src/app/pages/secretary-payments/secretary-payments.component.html#L365) | עדכני את השדה ״מספר מסמך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 366](../../src/app/pages/secretary-payments/secretary-payments.component.html#L366) | עדכני את השדה ״תאריך הפקה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 368](../../src/app/pages/secretary-payments/secretary-payments.component.html#L368) | סמני או הסירי את הסימון ליד ״אימתתי בפועל את המשפחה, הילד, התשלום, הסכום ותוצאת הבירור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-payments.component.html 369](../../src/app/pages/secretary-payments/secretary-payments.component.html#L369) | לחצי על ״שמירת חלוקה מאומתת ללא הפקה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [secretary-payments.component.html 372](../../src/app/pages/secretary-payments/secretary-payments.component.html#L372) | לחצי על ״קישור ושחזור מסמך קיים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [secretary-payments.component.html 374](../../src/app/pages/secretary-payments/secretary-payments.component.html#L374) | לחצי על ״אומת שלא הופק מסמך · שחרור ללא הפקה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [secretary-payments.component.html 380](../../src/app/pages/secretary-payments/secretary-payments.component.html#L380) | לחצי על ״רענון מצב״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש להזין אסמכתה תקינה באורך 3 עד 48 תווים, ללא פרטי כרטיס.״ · הודעה אפשרית ״הפעולה לא אושרה או שהתשובה לא התקבלה. בדקו את המצב המעודכן לפני המשך הטיפול.״ |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## ניהול חיובים

מסלול `/secretary/billing` · secretary · מודול `billing`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [additional-charge-dialog.component.ts 43](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L43) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 34 |
| [additional-charge-dialog.component.ts 95](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L95) | עדכני את השדה ״סכום (₪)״. | חלונית 34 |
| [additional-charge-dialog.component.ts 105](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L105) | עדכני את השדה ״תיאור החיוב״. | חלונית 34 |
| [additional-charge-dialog.component.ts 117](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L117) | לחצי על ״ביטול״. | חלונית 34 |
| [additional-charge-dialog.component.ts 118](../../src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L118) | לחצי על ״שמירת חיוב״. | חלונית 34 · הודעה אפשרית ״יש לבחור ילד/ה עבור החיוב״ · הודעה אפשרית ״יש להזין סכום חיובי תקין״ · הודעה אפשרית ״יש להזין הסבר לחיוב״ |
| [closing-lessons.component.ts 46](../../src/app/pages/secretary-parent-billing/closing-lessons.component.ts#L46) | לחצי על ״תיעוד החזר שכבר בוצע״. | התצוגה מותנית במצב המסך או הרשומה |
| [collect-payments-dialog.component.ts 49](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L49) | בדקי את מצב הכפתור. התווית משתנה בין ״חישוב מחדש״ ובין ״רענון הרשימה״ ובין ״פירוט החיוב״. | חלונית 14 · התצוגה מותנית במצב המסך או הרשומה |
| [collect-payments-dialog.component.ts 53](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L53) | לחצי על ״לחייב בכל זאת״. | חלונית 14 · התצוגה מותנית במצב המסך או הרשומה |
| [collect-payments-dialog.component.ts 70](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L70) | לחצי על ״ביטול החריגה ברשימה״. | חלונית 14 · התצוגה מותנית במצב המסך או הרשומה |
| [collect-payments-dialog.component.ts 78](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L78) | בחרי ערך בשדה ״אמצעי תשלום עבור״. | חלונית 14 |
| [collect-payments-dialog.component.ts 88](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L88) | עדכני את השדה ״מספר אסמכתא״. | חלונית 14 · התצוגה מותנית במצב המסך או הרשומה |
| [collect-payments-dialog.component.ts 95](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L95) | עדכני את השדה ״מספר שיק״. | חלונית 14 · התצוגה מותנית במצב המסך או הרשומה |
| [collect-payments-dialog.component.ts 102](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L102) | סמני או הסירי את הסימון ליד ״להפיק חשבונית/קבלה״. | חלונית 14 |
| [collect-payments-dialog.component.ts 111](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L111) | לחצי על ״ביטול״. | חלונית 14 |
| [collect-payments-dialog.component.ts 113](../../src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L113) | לחצי על ״בדיקה חוזרת״. | חלונית 14 · התצוגה מותנית במצב המסך או הרשומה |
| [collection-review.component.ts 26](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L26) | לחצי על ״סגירה״ כשהפעולה זמינה. |  |
| [collection-review.component.ts 32](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L32) | לחצי על ״טעינה מחדש״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לטעון עסקאות. יש לבדוק את החיבור ואת הרשאת הבירור.״ |
| [collection-review.component.ts 57](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L57) | עדכני את השדה ״נגבה בפועל — רישום תשלום קיים בלבד״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [collection-review.component.ts 59](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L59) | עדכני את השדה ״לא נגבה — שחרור הנעילה והשארת החוב פתוח״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [collection-review.component.ts 61](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L61) | עדכני את השדה ״עדיין בבירור — שמירת הנעילה״. | התצוגה מותנית במצב המסך או הרשומה |
| [collection-review.component.ts 69](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L69) | עדכני את השדה ״אסמכתה מהספק או מספר פנייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [collection-review.component.ts 86](../../src/app/pages/secretary-parent-billing/collection-review.component.ts#L86) | בדקי את מצב הכפתור. התווית משתנה בין ״רישום ללא סליקה״ ובין ״אישור סגירה ללא תשלום״ ובין ״תיעוד והמשך בירור״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״התשלום הקיים נרשם ללא סליקה. יש לבדוק אם נדרש מסמך חשבונאי.״ · הודעה אפשרית ״נמצאה סתירה מול עסקה או תשלום. הנעילה נשמרה. יש לבדוק את האסמכתה.״ |
| [credit-dialog.component.ts 36](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L36) | לחצי על ״סגירה״. | חלונית 27 |
| [credit-dialog.component.ts 90](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L90) | עדכני את השדה ״סכום הזיכוי (₪)״. | חלונית 27 · מינימום 0 · קפיצה 0.01 |
| [credit-dialog.component.ts 103](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L103) | עדכני את השדה ״סיבה לזיכוי״. | חלונית 27 |
| [credit-dialog.component.ts 115](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L115) | לחצי על ״ביטול״. | חלונית 27 |
| [credit-dialog.component.ts 119](../../src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L119) | לחצי על ״שמירת זיכוי״ כשהפעולה זמינה. | חלונית 27 · הודעה אפשרית ״יש לבחור ילד/ה עבור הזיכוי״ · הודעה אפשרית ״יש להזין סכום זיכוי חיובי בש״ · הודעה אפשרית ״יש להזין סיבה לזיכוי״ · הודעה אפשרית ״שגיאה בשמירת הזיכוי״ |
| [secretary-parent-billing.component.html 7](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L7) | עדכני את השדה ״חודש חיוב״ כשהפעולה זמינה. | שדה חובה |
| [secretary-parent-billing.component.html 10](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L10) | לחצי על ״טווח תאריכים״ כשהפעולה זמינה. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-parent-billing.component.html 13](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L13) | לחצי על ״רענון״ כשהפעולה זמינה. | הודעה אפשרית ״שגיאה בטעינת החיובים״ |
| [secretary-parent-billing.component.html 18](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L18) | עדכני את השדה ״תחילת תקופת החיוב מתאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 19](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L19) | עדכני את השדה ״עד תאריך״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 20](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L20) | לחצי על ״הצגה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 22](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L22) | לחצי על ״החודש הנוכחי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 23](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L23) | לחצי על ״כל התקופות״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 31](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L31) | לחצי על ״ייבוא רשימה מאומתת״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 38](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L38) | לחצי על ״יציאה מהרשימה וניקוי בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 45](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L45) | סמני או הסירי את הסימון ליד ״בדקתי את ההפרשים. להמשיך לבדיקה של השורות התואמות בלבד״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 53](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L53) | לחצי על ״פתוחים״. |  |
| [secretary-parent-billing.component.html 54](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L54) | לחצי על ״כל החיובים״. |  |
| [secretary-parent-billing.component.html 55](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L55) | לחצי על ״נבחרו לגבייה״ כשהפעולה זמינה. |  |
| [secretary-parent-billing.component.html 57](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L57) | לחצי על ״חישוב חיובים״ כשהפעולה זמינה. |  |
| [secretary-parent-billing.component.html 63](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L63) | עדכני את השדה ״תאריך לחישוב חיובים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 65](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L65) | בדקי את מצב הכפתור. התווית משתנה בין ״תצוגה מקדימה״ ובין ״הפעלת חישוב״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בהרצת חיוב יזום״ |
| [secretary-parent-billing.component.html 147](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L147) | סמני או הסירי את הסימון ליד ״בדקתי ואני מאשרת במפורש את תיקוני העבר, הקיזוזים וההסרות המפורטים בתצוגה זו״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 151](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L151) | לחצי על ״שמירת החישוב ללא סליקה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״החישוב הופסק״ |
| [secretary-parent-billing.component.html 152](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L152) | לחצי על ״ביטול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 175](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L175) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 180](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L180) | עדכני את השדה ״חיפוש חיובים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 186](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L186) | בחרי ערך בשדה ״סטטוס חיוב״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 196](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L196) | עדכני את השדה ״שם מדריך או מדריכה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 198](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L198) | עדכני את השדה ״שם ילד בחיוב״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 201](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L201) | בחרי ערך בשדה ״כרטיס שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 207](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L207) | בחרי ערך בשדה ״תשלום אחרון״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 212](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L212) | עדכני את השדה ״יתרה מינימלית (₪)״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 0.01 |
| [secretary-parent-billing.component.html 214](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L214) | סמני או הסירי את הסימון ליד ״רק עם זיכויים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 219](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L219) | לחצי על ״חזרה לרשימה״. |  |
| [secretary-parent-billing.component.html 234](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L234) | בדקי את מצב הכפתור. התווית משתנה בין ״חישוב מחדש״ ובין ״רענון הרשימה״ ובין ״פירוט החיוב״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 238](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L238) | לחצי על ״לחייב בכל זאת״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לאמת את אישור החריגה של ״ |
| [secretary-parent-billing.component.html 240](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L240) | לחצי על ״הסרה מהבחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretary-parent-billing.component.html 274](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L274) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 278](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L278) | לחצי על ״ניסיון נוסף״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 298](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L298) | בחרי ערך בשדה ״מיון החיובים״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 316](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L316) | סמני או הסירי את הסימון ליד ״בחירת חיוב של״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 348](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L348) | לחצי על ״פירוט״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״לא ניתן לטעון את תיעוד ההחזרים הבנקאיים.״ · הודעה אפשרית ״שגיאה בטעינת פירוט חיוב״ |
| [secretary-parent-billing.component.html 350](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L350) | לחצי על ״חישוב מחדש״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״טיוטה לא תואמת. יש לרענן את רשימת החיובים.״ · הודעה אפשרית ״ לא ניתן לאמת את היתרה המעודכנת. יש לרענן ולבדוק שוב לפני הגבייה.״ · הודעה אפשרית ״ לא נותרה יתרה לגבייה.״ · הודעה אפשרית ״ הגבייה עדיין חסומה. ״ · הודעה אפשרית ״ בדיקת הגבייה עברה. יתרה לאישור ״ · הודעה אפשרית ״ יש לבדוק את מצב החיוב והיתרה לפני גבייה.״ |
| [secretary-parent-billing.component.html 355](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L355) | לחצי על ״הוספת זיכוי״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 356](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L356) | לחצי על ״חיוב נוסף״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה ביצירת חיוב נוסף״ |
| [secretary-parent-billing.component.html 366](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L366) | בחרי ערך בשדה ״חיובים בעמוד״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 371](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L371) | לחצי על ״הקודם״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 373](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L373) | לחצי על ״הבא״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 379](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L379) | לחצי על ״הצגת כל החיובים בתקופה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 407](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L407) | לחצי על ״ניקוי בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 409](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L409) | לחצי על ״הצגת הבחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 411](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L411) | בדקי את מצב הכפתור. התווית משתנה בין ״בדיקה חוזרת והמשך לגבייה״ ובין ״המשך לגבייה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 428](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L428) | לחצי על ״סגירת חלון הפירוט״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 469](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L469) | עדכני את השדה ״טקסט נוסף לחשבונית״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 522](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L522) | בדקי את מצב הכפתור. התווית משתנה בין ״החזר לחיוב״ ובין ״הסר מהחיוב״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 549](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L549) | לחצי על ״מחיקת זיכוי״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״החווה השתנתה״ · הודעה אפשרית ״שגיאה במחיקת הזיכוי״ |
| [secretary-parent-billing.component.html 567](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L567) | לחצי על ״הוספת זיכוי״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.html 569](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L569) | לחצי על ״חיוב נוסף״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה ביצירת חיוב נוסף״ |
| [secretary-parent-billing.component.html 572](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html#L572) | לחצי על ״סגירה״. | חלונית 420 · התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.ts 2224](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2224) | לחצי על ״לא״. | חלונית 2212 |
| [secretary-parent-billing.component.ts 2225](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2225) | לחצי על ״כן״. | חלונית 2212 |
| [secretary-parent-billing.component.ts 2414](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2414) | לחצי על ״אישור וסגירת הדוח״. |  |
| [secretary-parent-billing.component.ts 2497](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2497) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [secretary-parent-billing.component.ts 2512](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2512) | סמני או הסירי את הסימון ליד ״בדקתי ואני מאשרת את תיקוני העבר המפורטים כאן״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretary-parent-billing.component.ts 2516](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2516) | לחצי על ״ביטול״. |  |
| [secretary-parent-billing.component.ts 2517](../../src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L2517) | לחצי על ״שמירה ללא סליקה״ כשהפעולה זמינה. |  |
| [confirm-dialog.component.ts 22](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L22) | לחצי על ״לא״. |  |
| [confirm-dialog.component.ts 26](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L26) | לחצי על ״כן״. |  |
| [confirm-dialog.component.ts 88](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L88) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [confirm-dialog.component.ts 96](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L96) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## הגדרות חווה

מסלול `/secretary/settings` · secretary · מודול `therapeutic_core`

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [farm-settings.component.html 27](../../src/app/pages/farm-settings/farm-settings.component.html#L27) | לחצי על ״נושאי הגדרות״. |  |
| [farm-settings.component.html 37](../../src/app/pages/farm-settings/farm-settings.component.html#L37) | עדכני את השדה ״חיפוש בהגדרות״. |  |
| [farm-settings.component.html 56](../../src/app/pages/farm-settings/farm-settings.component.html#L56) | לחצי על ״ניקוי החיפוש״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 64](../../src/app/pages/farm-settings/farm-settings.component.html#L64) | לחצי על ״ניסיון חוזר״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לטעון את הגדרות החווה.״ |
| [farm-settings.component.html 66](../../src/app/pages/farm-settings/farm-settings.component.html#L66) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״החווה הפעילה השתנתה. יש לטעון מחדש את ההגדרות.״ · הודעה אפשרית ״יש שגיאה בשעות פעילות המשרד.״ · הודעה אפשרית ״לא ניתן לשמור: יש שגיאה בשעות פעילות המשרד.״ · הודעה אפשרית ״שמירת ההגדרות נכשלה. נסה/י שוב.״ · הודעה אפשרית ״שמירת ההגדרות נכשלה. נסה/י שוב.״ |
| [farm-settings.component.html 91](../../src/app/pages/farm-settings/farm-settings.component.html#L91) | סמני או הסירי את הסימון ליד ״פתיחת החווה ביום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 98](../../src/app/pages/farm-settings/farm-settings.component.html#L98) | עדכני את השדה ״תחילת פעילות החווה ביום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 102](../../src/app/pages/farm-settings/farm-settings.component.html#L102) | עדכני את השדה ״סיום פעילות החווה ביום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 110](../../src/app/pages/farm-settings/farm-settings.component.html#L110) | סמני או הסירי את הסימון ליד ״פתיחת המשרד ביום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 117](../../src/app/pages/farm-settings/farm-settings.component.html#L117) | עדכני את השדה ״תחילת פעילות המשרד ביום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 121](../../src/app/pages/farm-settings/farm-settings.component.html#L121) | עדכני את השדה ״סיום פעילות המשרד ביום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 132](../../src/app/pages/farm-settings/farm-settings.component.html#L132) | לחצי על ״רענון״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 146](../../src/app/pages/farm-settings/farm-settings.component.html#L146) | לחצי על ״＋ הוספת יום מיוחד״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 181](../../src/app/pages/farm-settings/farm-settings.component.html#L181) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לבטל (להפוך ללא פעיל) את היום המיוחד הזה?״ · הודעה אפשרית ״ביטול יום מיוחד נכשל.״ · הודעה אפשרית ״ביטול יום מיוחד נכשל.״ · הודעה אפשרית ״יום מיוחד בוטל.״ |
| [farm-settings.component.html 206](../../src/app/pages/farm-settings/farm-settings.component.html#L206) | סמני או הסירי את הסימון ליד ״מס׳ שיעורים בסדרה (ברירת מחדל)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 212](../../src/app/pages/farm-settings/farm-settings.component.html#L212) | עדכני את השדה ״מס׳ שיעורים בסדרה (ברירת מחדל)״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 |
| [farm-settings.component.html 223](../../src/app/pages/farm-settings/farm-settings.component.html#L223) | עדכני את השדה ״אורך שיעור (דקות)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 15 · מקסימום 540 · קפיצה 15 |
| [farm-settings.component.html 232](../../src/app/pages/farm-settings/farm-settings.component.html#L232) | עדכני את השדה ״מחיר שיעור רגיל (₪)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 1000 · קפיצה 0.5 |
| [farm-settings.component.html 243](../../src/app/pages/farm-settings/farm-settings.component.html#L243) | עדכני את השדה ״מקס׳ רוכבים בשיעור קבוצתי״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 10 |
| [farm-settings.component.html 254](../../src/app/pages/farm-settings/farm-settings.component.html#L254) | סמני או הסירי את הסימון ליד ״מקס׳ שיעורים בשבוע לילד״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 260](../../src/app/pages/farm-settings/farm-settings.component.html#L260) | עדכני את השדה ״מקס׳ שיעורים בשבוע לילד״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 |
| [farm-settings.component.html 273](../../src/app/pages/farm-settings/farm-settings.component.html#L273) | סמני או הסירי את הסימון ליד ״אפשר זימון שיעורים ע״י הורים״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 283](../../src/app/pages/farm-settings/farm-settings.component.html#L283) | עדכני את השדה ״כמה ימים קדימה לחשב לוח זמינות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 365 |
| [farm-settings.component.html 293](../../src/app/pages/farm-settings/farm-settings.component.html#L293) | עדכני את השדה ״כמה ימים קדימה הורים יכולים לקבוע שיעור״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 365 |
| [farm-settings.component.html 325](../../src/app/pages/farm-settings/farm-settings.component.html#L325) | סמני או הסירי את הסימון ליד ״הפעלת חיפוש התאמות אוטומטי״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 343](../../src/app/pages/farm-settings/farm-settings.component.html#L343) | בחרי ערך בשדה ״תדירות ההרצה״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״מחיר שיעור חייב להיות בין 0 ל־999 ₪״ · הודעה אפשרית ״טווח חישוב זמינות חייב להיות בין 1 ל־365 ימים״ · הודעה אפשרית ״מספר שיעורים בסדרה חייב להיות בין 1 ל־100״ · הודעה אפשרית ״ביטול מראש חייב להיות בין 0 ל־168 שעות״ · הודעה אפשרית ״קביעת שיעור קדימה – עד שנה בלבד״ · הודעה אפשרית ״גודל קבוצה חייב להיות בין 1 ל־10״ |
| [farm-settings.component.html 359](../../src/app/pages/farm-settings/farm-settings.component.html#L359) | בחרי ערך בשדה ״שעת הרצה״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״מחיר שיעור חייב להיות בין 0 ל־999 ₪״ · הודעה אפשרית ״טווח חישוב זמינות חייב להיות בין 1 ל־365 ימים״ · הודעה אפשרית ״מספר שיעורים בסדרה חייב להיות בין 1 ל־100״ · הודעה אפשרית ״ביטול מראש חייב להיות בין 0 ל־168 שעות״ · הודעה אפשרית ״קביעת שיעור קדימה – עד שנה בלבד״ · הודעה אפשרית ״גודל קבוצה חייב להיות בין 1 ל־10״ |
| [farm-settings.component.html 390](../../src/app/pages/farm-settings/farm-settings.component.html#L390) | בחרי ערך בשדה ״שעת הרצה נוספת״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״מחיר שיעור חייב להיות בין 0 ל־999 ₪״ · הודעה אפשרית ״טווח חישוב זמינות חייב להיות בין 1 ל־365 ימים״ · הודעה אפשרית ״מספר שיעורים בסדרה חייב להיות בין 1 ל־100״ · הודעה אפשרית ״ביטול מראש חייב להיות בין 0 ל־168 שעות״ · הודעה אפשרית ״קביעת שיעור קדימה – עד שנה בלבד״ · הודעה אפשרית ״גודל קבוצה חייב להיות בין 1 ל־10״ |
| [farm-settings.component.html 420](../../src/app/pages/farm-settings/farm-settings.component.html#L420) | בחרי ערך בשדה ״יום ההרצה״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״מחיר שיעור חייב להיות בין 0 ל־999 ₪״ · הודעה אפשרית ״טווח חישוב זמינות חייב להיות בין 1 ל־365 ימים״ · הודעה אפשרית ״מספר שיעורים בסדרה חייב להיות בין 1 ל־100״ · הודעה אפשרית ״ביטול מראש חייב להיות בין 0 ל־168 שעות״ · הודעה אפשרית ״קביעת שיעור קדימה – עד שנה בלבד״ · הודעה אפשרית ״גודל קבוצה חייב להיות בין 1 ל־10״ |
| [farm-settings.component.html 451](../../src/app/pages/farm-settings/farm-settings.component.html#L451) | סמני או הסירי את הסימון ליד ״שליחת הצעות אוטומטיות להורים״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 472](../../src/app/pages/farm-settings/farm-settings.component.html#L472) | סמני או הסירי את הסימון ליד ״שליחת מייל אוטומטי להורים״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 503](../../src/app/pages/farm-settings/farm-settings.component.html#L503) | עדכני את השדה ״ימים אחורה למימוש השלמה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 365 |
| [farm-settings.component.html 509](../../src/app/pages/farm-settings/farm-settings.component.html#L509) | עדכני את השדה ״ימים קדימה לקביעת השלמה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 365 |
| [farm-settings.component.html 515](../../src/app/pages/farm-settings/farm-settings.component.html#L515) | עדכני את השדה ״מספר השלמות להצגה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 |
| [farm-settings.component.html 520](../../src/app/pages/farm-settings/farm-settings.component.html#L520) | עדכני את השדה ״הפרש מינימלי בין ביטולים״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 540](../../src/app/pages/farm-settings/farm-settings.component.html#L540) | עדכני את השדה ״מספר השלמות בתקופה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 50 |
| [farm-settings.component.html 546](../../src/app/pages/farm-settings/farm-settings.component.html#L546) | עדכני את השדה ״אורך התקופה (ימים)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 365 |
| [farm-settings.component.html 553](../../src/app/pages/farm-settings/farm-settings.component.html#L553) | עדכני את השדה ״ביטול בזמן (שעות לפני)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 168 |
| [farm-settings.component.html 559](../../src/app/pages/farm-settings/farm-settings.component.html#L559) | בחרי ערך בשדה ״זכאות להשלמה בביטול הורה בזמן״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 572](../../src/app/pages/farm-settings/farm-settings.component.html#L572) | סמני או הסירי את הסימון ליד ״הביטול מחויב כשבוצע בזמן״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 578](../../src/app/pages/farm-settings/farm-settings.component.html#L578) | סמני או הסירי את הסימון ליד ״הביטול מחויב כשבוצע באיחור״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 584](../../src/app/pages/farm-settings/farm-settings.component.html#L584) | סמני או הסירי את הסימון ליד ״שיעור ההשלמה מחויב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 590](../../src/app/pages/farm-settings/farm-settings.component.html#L590) | בחרי ערך בשדה ״מועד יצירת החיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 611](../../src/app/pages/farm-settings/farm-settings.component.html#L611) | עדכני את השדה ״מספר השלמות בתקופה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 50 |
| [farm-settings.component.html 617](../../src/app/pages/farm-settings/farm-settings.component.html#L617) | עדכני את השדה ״אורך התקופה (ימים)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 365 |
| [farm-settings.component.html 623](../../src/app/pages/farm-settings/farm-settings.component.html#L623) | בחרי ערך בשדה ״זכאות להשלמה בביטול חווה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 636](../../src/app/pages/farm-settings/farm-settings.component.html#L636) | סמני או הסירי את הסימון ליד ״השיעור שבוטל מחויב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 642](../../src/app/pages/farm-settings/farm-settings.component.html#L642) | סמני או הסירי את הסימון ליד ״שיעור ההשלמה מחויב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 647](../../src/app/pages/farm-settings/farm-settings.component.html#L647) | בחרי ערך בשדה ״יעד החיוב במנגנון הקיים״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 660](../../src/app/pages/farm-settings/farm-settings.component.html#L660) | בחרי ערך בשדה ״מדיניות ביטול מאוחר״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 667](../../src/app/pages/farm-settings/farm-settings.component.html#L667) | בחרי ערך בשדה ״ברירת מחדל לנוכחות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 678](../../src/app/pages/farm-settings/farm-settings.component.html#L678) | סמני או הסירי את הסימון ליד ״חובת הערה אחרי סימון ״הגיע״״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 707](../../src/app/pages/farm-settings/farm-settings.component.html#L707) | סמני או הסירי את הסימון ליד ״שליחת תזכורת לשיעור״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 715](../../src/app/pages/farm-settings/farm-settings.component.html#L715) | עדכני את השדה ״כמה שעות לפני״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 168 |
| [farm-settings.component.html 724](../../src/app/pages/farm-settings/farm-settings.component.html#L724) | בחרי ערך בשדה ״ערוץ תזכורת״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 738](../../src/app/pages/farm-settings/farm-settings.component.html#L738) | עדכני את השדה ״שעת שקט – התחלה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 743](../../src/app/pages/farm-settings/farm-settings.component.html#L743) | עדכני את השדה ״שעת שקט – סיום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 762](../../src/app/pages/farm-settings/farm-settings.component.html#L762) | סמני או הסירי את הסימון ליד ״להציע שיעור השלמה בעת ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 773](../../src/app/pages/farm-settings/farm-settings.component.html#L773) | סמני או הסירי את הסימון ליד ״תזכורת עם אישור הגעה״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 784](../../src/app/pages/farm-settings/farm-settings.component.html#L784) | סמני או הסירי את הסימון ליד ״לאפשר ביטול מתוך תזכורת״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 797](../../src/app/pages/farm-settings/farm-settings.component.html#L797) | סמני או הסירי את הסימון ליד ״לשלוח הודעה להורים לפני חופש חווה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 805](../../src/app/pages/farm-settings/farm-settings.component.html#L805) | עדכני את השדה ״כמה שעות לפני״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · קפיצה 1 |
| [farm-settings.component.html 827](../../src/app/pages/farm-settings/farm-settings.component.html#L827) | עדכני את השדה ״יום חיוב חודשי (1–28)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 · מקסימום 28 |
| [farm-settings.component.html 835](../../src/app/pages/farm-settings/farm-settings.component.html#L835) | סמני או הסירי את הסימון ליד ״אפשר הנחות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 845](../../src/app/pages/farm-settings/farm-settings.component.html#L845) | עדכני את השדה ״קנס פיגור (₪)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 0.5 |
| [farm-settings.component.html 851](../../src/app/pages/farm-settings/farm-settings.component.html#L851) | עדכני את השדה ״אחרי כמה ימים נחשב פיגור״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [farm-settings.component.html 858](../../src/app/pages/farm-settings/farm-settings.component.html#L858) | עדכני את השדה ״ריבית חודשית (%)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 100 · קפיצה 0.1 |
| [farm-settings.component.html 873](../../src/app/pages/farm-settings/farm-settings.component.html#L873) | לחצי על ״＋ הוספת חיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 885](../../src/app/pages/farm-settings/farm-settings.component.html#L885) | עדכני את השדה ״פריט״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 894](../../src/app/pages/farm-settings/farm-settings.component.html#L894) | עדכני את השדה ״סכום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 0.5 |
| [farm-settings.component.html 908](../../src/app/pages/farm-settings/farm-settings.component.html#L908) | בחרי ערך בשדה ״סוג חיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [farm-settings.component.html 921](../../src/app/pages/farm-settings/farm-settings.component.html#L921) | עדכני את השדה ״תאריך תשלום״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 928](../../src/app/pages/farm-settings/farm-settings.component.html#L928) | בחרי ערך בשדה ״תדירות חיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 938](../../src/app/pages/farm-settings/farm-settings.component.html#L938) | עדכני את השדה ״תאריך לפעם ראשונה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 956](../../src/app/pages/farm-settings/farm-settings.component.html#L956) | עדכני את השדה ״הערת אזהרה אם ההורה לא מסמן״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 973](../../src/app/pages/farm-settings/farm-settings.component.html#L973) | עדכני את השדה ״הערות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 978](../../src/app/pages/farm-settings/farm-settings.component.html#L978) | לחצי על ״שמירה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״יש למלא את כל שדות החובה בחיוב המיוחד.״ · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״שמירת החיוב נכשלה.״ |
| [farm-settings.component.html 982](../../src/app/pages/farm-settings/farm-settings.component.html#L982) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1001](../../src/app/pages/farm-settings/farm-settings.component.html#L1001) | בחרי ערך בשדה ״סוג חיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1011](../../src/app/pages/farm-settings/farm-settings.component.html#L1011) | עדכני את השדה ״תאריך חיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1017](../../src/app/pages/farm-settings/farm-settings.component.html#L1017) | בחרי ערך בשדה ״תדירות חיוב״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1027](../../src/app/pages/farm-settings/farm-settings.component.html#L1027) | עדכני את השדה ״תאריך לפעם ראשונה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1044](../../src/app/pages/farm-settings/farm-settings.component.html#L1044) | עדכני את השדה ״הערת אזהרה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1062](../../src/app/pages/farm-settings/farm-settings.component.html#L1062) | עדכני את השדה ״הערות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1072](../../src/app/pages/farm-settings/farm-settings.component.html#L1072) | לחצי על ״שמירה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״עדכון החיוב נכשל.״ |
| [farm-settings.component.html 1073](../../src/app/pages/farm-settings/farm-settings.component.html#L1073) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1112](../../src/app/pages/farm-settings/farm-settings.component.html#L1112) | לחצי על ״עריכה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1113](../../src/app/pages/farm-settings/farm-settings.component.html#L1113) | לחצי על ״מחיקה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״ביטול החיוב נכשל.״ |
| [farm-settings.component.html 1134](../../src/app/pages/farm-settings/farm-settings.component.html#L1134) | לחצי על ״＋ הוספת שירות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1147](../../src/app/pages/farm-settings/farm-settings.component.html#L1147) | עדכני את השדה ״שם שירות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1157](../../src/app/pages/farm-settings/farm-settings.component.html#L1157) | בחרי ערך בשדה ״קטגוריה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1172](../../src/app/pages/farm-settings/farm-settings.component.html#L1172) | עדכני את השדה ״מחיר ברירת מחדל (₪)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 0.5 |
| [farm-settings.component.html 1195](../../src/app/pages/farm-settings/farm-settings.component.html#L1195) | סמני או הסירי את הסימון ליד ״חובה להעלות מסמך למזכירה לאישור״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1208](../../src/app/pages/farm-settings/farm-settings.component.html#L1208) | סמני או הסירי את הסימון ליד ״נדרשת משימה לביצוע השירות״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1224](../../src/app/pages/farm-settings/farm-settings.component.html#L1224) | סמני או הסירי את הסימון ליד ״פעיל״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1235](../../src/app/pages/farm-settings/farm-settings.component.html#L1235) | לחצי על ״שמירה״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״הוספת סוג שירות נכשלה.״ · הודעה אפשרית ״סוג השירות נוסף בהצלחה.״ |
| [farm-settings.component.html 1243](../../src/app/pages/farm-settings/farm-settings.component.html#L1243) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1277](../../src/app/pages/farm-settings/farm-settings.component.html#L1277) | לחצי על ״עריכה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1280](../../src/app/pages/farm-settings/farm-settings.component.html#L1280) | לחצי על ״מחיקה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״מחיקת סוג שירות נכשלה. ייתכן שהוא כבר בשימוש.״ |
| [farm-settings.component.html 1291](../../src/app/pages/farm-settings/farm-settings.component.html#L1291) | עדכני את השדה ״מחיר ₪״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 0.5 |
| [farm-settings.component.html 1304](../../src/app/pages/farm-settings/farm-settings.component.html#L1304) | לחצי על ״שמירה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״חובה למלא שם שירות.״ · הודעה אפשרית ״מחיר חייב להיות 0 ומעלה.״ · הודעה אפשרית ״עדכון סוג שירות נכשל.״ · הודעה אפשרית ״סוג השירות עודכן בהצלחה.״ |
| [farm-settings.component.html 1307](../../src/app/pages/farm-settings/farm-settings.component.html#L1307) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1318](../../src/app/pages/farm-settings/farm-settings.component.html#L1318) | לחצי על ״הוספת שירות ראשון״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1334](../../src/app/pages/farm-settings/farm-settings.component.html#L1334) | לחצי על ״＋ הוספת סוג רכיבה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1347](../../src/app/pages/farm-settings/farm-settings.component.html#L1347) | עדכני את השדה ״שם״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1353](../../src/app/pages/farm-settings/farm-settings.component.html#L1353) | עדכני את השדה ״קוד (אנגלית ללא רווחים)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חובה למלא קוד״ · הודעה אפשרית ״רק אנגלית, מספרים וקו תחתון ללא רווחים״ |
| [farm-settings.component.html 1363](../../src/app/pages/farm-settings/farm-settings.component.html#L1363) | עדכני את השדה ״תיאור״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1370](../../src/app/pages/farm-settings/farm-settings.component.html#L1370) | עדכני את השדה ״מינ׳ משתתפים״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה · מינימום 1 · מקסימום 50 · הודעה אפשרית ״חובה למלא מינימום משתתפים״ · הודעה אפשרית ״מינימום חייב להיות בין 1 ל־50״ · הודעה אפשרית ״חובה למלא מקסימום משתתפים״ · הודעה אפשרית ״מקסימום חייב להיות בין 1 ל־50״ · הודעה אפשרית ״מינימום לא יכול להיות גדול ממקסימום״ · הודעה אפשרית ״מקסימום לא יכול להיות קטן ממינימום״ |
| [farm-settings.component.html 1380](../../src/app/pages/farm-settings/farm-settings.component.html#L1380) | עדכני את השדה ״מקס׳ משתתפים״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה · מינימום 1 · מקסימום 50 · הודעה אפשרית ״חובה למלא מינימום משתתפים״ · הודעה אפשרית ״מינימום חייב להיות בין 1 ל־50״ · הודעה אפשרית ״חובה למלא מקסימום משתתפים״ · הודעה אפשרית ״מקסימום חייב להיות בין 1 ל־50״ · הודעה אפשרית ״מינימום לא יכול להיות גדול ממקסימום״ · הודעה אפשרית ״מקסימום לא יכול להיות קטן ממינימום״ |
| [farm-settings.component.html 1390](../../src/app/pages/farm-settings/farm-settings.component.html#L1390) | עדכני את השדה ״מחיר מיוחד״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1396](../../src/app/pages/farm-settings/farm-settings.component.html#L1396) | עדכני את השדה ״משך מיוחד (דקות)״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1405](../../src/app/pages/farm-settings/farm-settings.component.html#L1405) | סמני או הסירי את הסימון ליד ״פעיל״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1414](../../src/app/pages/farm-settings/farm-settings.component.html#L1414) | לחצי על ״שמירה״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״חובה למלא מינימום ומקסימום משתתפים תקינים לפני שמירת סוג רכיבה.״ · הודעה אפשרית ״חובה למלא שם סוג רכיבה.״ · הודעה אפשרית ״חובה למלא קוד.״ · הודעה אפשרית ״הקוד חייב להיות באנגלית ללא רווחים.״ · הודעה אפשרית ״הקוד כבר קיים במערכת.״ |
| [farm-settings.component.html 1424](../../src/app/pages/farm-settings/farm-settings.component.html#L1424) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1450](../../src/app/pages/farm-settings/farm-settings.component.html#L1450) | לחצי על ״עריכה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1451](../../src/app/pages/farm-settings/farm-settings.component.html#L1451) | לחצי על ״מחיקה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״מחיקת סוג רכיבה נכשלה.״ |
| [farm-settings.component.html 1469](../../src/app/pages/farm-settings/farm-settings.component.html#L1469) | לחצי על ״שמירה״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״עדכון סוג רכיבה נכשל.״ |
| [farm-settings.component.html 1470](../../src/app/pages/farm-settings/farm-settings.component.html#L1470) | לחצי על ״ביטול״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1479](../../src/app/pages/farm-settings/farm-settings.component.html#L1479) | לחצי על ״הוספת סוג ראשון״. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1491](../../src/app/pages/farm-settings/farm-settings.component.html#L1491) | לחצי על ״שמירת שעות הפעילות״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״שמירת שעות לפי יום נכשלה.״ · הודעה אפשרית ״שמירת שעות לפי יום נכשלה.״ |
| [farm-settings.component.html 1507](../../src/app/pages/farm-settings/farm-settings.component.html#L1507) | לחצי על ״שמירת הגדרות״ כשהפעולה זמינה. | טופס 66 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1522](../../src/app/pages/farm-settings/farm-settings.component.html#L1522) | לחצי על ״＋ הוספת מסלול חדש״. |  |
| [farm-settings.component.html 1535](../../src/app/pages/farm-settings/farm-settings.component.html#L1535) | עדכני את השדה ״שם המסלול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1540](../../src/app/pages/farm-settings/farm-settings.component.html#L1540) | עדכני את השדה ״מחיר לשיעור (₪)״. | התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · מקסימום 1000 |
| [farm-settings.component.html 1545](../../src/app/pages/farm-settings/farm-settings.component.html#L1545) | עדכני את השדה ״סבסוד (₪)״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1550](../../src/app/pages/farm-settings/farm-settings.component.html#L1550) | בחרי ערך בשדה ״גורם מימון״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1560](../../src/app/pages/farm-settings/farm-settings.component.html#L1560) | עדכני את השדה ״דרישת מסמכים״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1569](../../src/app/pages/farm-settings/farm-settings.component.html#L1569) | סמני או הסירי את הסימון ליד ״חובה מסמכים בזמן קביעת סדרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1577](../../src/app/pages/farm-settings/farm-settings.component.html#L1577) | לחצי על ״שמירת מסלול חדש״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״חובה למלא שם מסלול ומחיר לשיעור.״ · הודעה אפשרית ״לא ניתן להוסיף מסלול תשלום.״ · הודעה אפשרית ״לא ניתן להוסיף מסלול תשלום.״ · הודעה אפשרית ״מסלול התשלום נוסף.״ |
| [farm-settings.component.html 1578](../../src/app/pages/farm-settings/farm-settings.component.html#L1578) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1668](../../src/app/pages/farm-settings/farm-settings.component.html#L1668) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1675](../../src/app/pages/farm-settings/farm-settings.component.html#L1675) | לחצי על ״מחיקה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״מחיקת מסלול התשלום נכשלה.״ · הודעה אפשרית ״מחיקת מסלול התשלום נכשלה.״ · הודעה אפשרית ״מסלול התשלום נמחק.״ |
| [farm-settings.component.html 1700](../../src/app/pages/farm-settings/farm-settings.component.html#L1700) | עדכני את השדה ״שם המסלול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1713](../../src/app/pages/farm-settings/farm-settings.component.html#L1713) | עדכני את השדה ״מחיר נוכחי לשיעור (₪)״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1725](../../src/app/pages/farm-settings/farm-settings.component.html#L1725) | עדכני את השדה ״סבסוד נוכחי (₪)״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1737](../../src/app/pages/farm-settings/farm-settings.component.html#L1737) | בחרי ערך בשדה ״גורם מימון״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1767](../../src/app/pages/farm-settings/farm-settings.component.html#L1767) | עדכני את השדה ״מסמכים נדרשים״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1791](../../src/app/pages/farm-settings/farm-settings.component.html#L1791) | סמני או הסירי את הסימון ליד ״חובה מסמכים בזמן קביעת סדרה״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1813](../../src/app/pages/farm-settings/farm-settings.component.html#L1813) | סמני או הסירי את הסימון ליד ״מסלול פעיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1835](../../src/app/pages/farm-settings/farm-settings.component.html#L1835) | עדכני את השדה ״תאריך תחולה לשינוי מחיר״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1852](../../src/app/pages/farm-settings/farm-settings.component.html#L1852) | עדכני את השדה ״מחיר חדש לשיעור (₪)״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1866](../../src/app/pages/farm-settings/farm-settings.component.html#L1866) | עדכני את השדה ״סבסוד חדש (₪)״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1916](../../src/app/pages/farm-settings/farm-settings.component.html#L1916) | לחצי על ״שמירת שינוי מחיר עם היסטוריה״. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״חובה לבחור תאריך תחולה לשינוי המחיר.״ · הודעה אפשרית ״חובה למלא מחיר חדש לשיעור.״ · הודעה אפשרית ״שמירת שינוי המחיר נכשלה. נסה/י שוב.״ · הודעה אפשרית ״שמירת שינוי המחיר נכשלה. נסה/י שוב.״ · הודעה אפשרית ״שינוי המחיר נשמר ונוספה היסטוריה חדשה.״ |
| [farm-settings.component.html 1925](../../src/app/pages/farm-settings/farm-settings.component.html#L1925) | לחצי על ״שמירת שינויים כלליים״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״עדכון מסלול תשלום נכשל.״ · הודעה אפשרית ״עדכון מסלול תשלום נכשל.״ · הודעה אפשרית ״מסלול התשלום עודכן.״ |
| [farm-settings.component.html 1934](../../src/app/pages/farm-settings/farm-settings.component.html#L1934) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1953](../../src/app/pages/farm-settings/farm-settings.component.html#L1953) | לחצי על ״הוספת מסלול ראשון״. |  |
| [farm-settings.component.html 1967](../../src/app/pages/farm-settings/farm-settings.component.html#L1967) | לחצי על ״＋ הוספת גורם מימון״. |  |
| [farm-settings.component.html 1980](../../src/app/pages/farm-settings/farm-settings.component.html#L1980) | עדכני את השדה ״שם גורם המימון״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 1986](../../src/app/pages/farm-settings/farm-settings.component.html#L1986) | לחצי על ״שמירת גורם מימון״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן להוסיף גורם מימון חדש.״ |
| [farm-settings.component.html 1987](../../src/app/pages/farm-settings/farm-settings.component.html#L1987) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2017](../../src/app/pages/farm-settings/farm-settings.component.html#L2017) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2018](../../src/app/pages/farm-settings/farm-settings.component.html#L2018) | לחצי על ״מחיקה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״אי אפשר למחוק גורם מימון מערכת.״ · הודעה אפשרית ״מחיקת גורם המימון נכשלה.״ · הודעה אפשרית ״מחיקת גורם המימון נכשלה.״ · הודעה אפשרית ״גורם המימון נמחק.״ |
| [farm-settings.component.html 2033](../../src/app/pages/farm-settings/farm-settings.component.html#L2033) | עדכני את השדה ״שם גורם מימון״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2041](../../src/app/pages/farm-settings/farm-settings.component.html#L2041) | סמני או הסירי את הסימון ליד ״פעיל״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2049](../../src/app/pages/farm-settings/farm-settings.component.html#L2049) | לחצי על ״שמירת שינויים״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״עדכון גורם מימון נכשל.״ |
| [farm-settings.component.html 2050](../../src/app/pages/farm-settings/farm-settings.component.html#L2050) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2059](../../src/app/pages/farm-settings/farm-settings.component.html#L2059) | לחצי על ״הוספת גורם ראשון״. |  |
| [farm-settings.component.html 2073](../../src/app/pages/farm-settings/farm-settings.component.html#L2073) | לחצי על ״＋ הוספת הודעה״. |  |
| [farm-settings.component.html 2085](../../src/app/pages/farm-settings/farm-settings.component.html#L2085) | עדכני את השדה ״תוכן ההודעה״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2092](../../src/app/pages/farm-settings/farm-settings.component.html#L2092) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״חובה לכתוב הודעה.״ · הודעה אפשרית ״אורך ההודעה מוגבל ל־250 תווים.״ · הודעה אפשרית ״הוספת הודעה נכשלה.״ · הודעה אפשרית ״הוספת הודעה נכשלה.״ |
| [farm-settings.component.html 2093](../../src/app/pages/farm-settings/farm-settings.component.html#L2093) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2110](../../src/app/pages/farm-settings/farm-settings.component.html#L2110) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2111](../../src/app/pages/farm-settings/farm-settings.component.html#L2111) | לחצי על ״מחיקה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״מחיקת הודעה נכשלה.״ · הודעה אפשרית ״ההודעה נמחקה.״ · הודעה אפשרית ״מחיקת הודעה נכשלה.״ |
| [farm-settings.component.html 2122](../../src/app/pages/farm-settings/farm-settings.component.html#L2122) | לחצי על ״שמירה״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״הודעה לא יכולה להיות ריקה.״ · הודעה אפשרית ״אורך ההודעה מוגבל ל־250 תווים.״ · הודעה אפשרית ״עדכון הודעה נכשל.״ · הודעה אפשרית ״ההודעה עודכנה.״ · הודעה אפשרית ״עדכון הודעה נכשל.״ |
| [farm-settings.component.html 2123](../../src/app/pages/farm-settings/farm-settings.component.html#L2123) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2132](../../src/app/pages/farm-settings/farm-settings.component.html#L2132) | לחצי על ״הוספת הודעה ראשונה״. |  |
| [farm-settings.component.html 2142](../../src/app/pages/farm-settings/farm-settings.component.html#L2142) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2150](../../src/app/pages/farm-settings/farm-settings.component.html#L2150) | לחצי על ״סגירה״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2156](../../src/app/pages/farm-settings/farm-settings.component.html#L2156) | בחרי ערך בשדה ״סוג תאריך״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2165](../../src/app/pages/farm-settings/farm-settings.component.html#L2165) | בחרי ערך בשדה ״חזרתיות״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2177](../../src/app/pages/farm-settings/farm-settings.component.html#L2177) | סמני או הסירי את הסימון ליד ״כל היום״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2186](../../src/app/pages/farm-settings/farm-settings.component.html#L2186) | עדכני את השדה ״מתאריך״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2192](../../src/app/pages/farm-settings/farm-settings.component.html#L2192) | עדכני את השדה ״עד תאריך״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2201](../../src/app/pages/farm-settings/farm-settings.component.html#L2201) | בחרי ערך בשדה ״מתאריך (עברי)״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2207](../../src/app/pages/farm-settings/farm-settings.component.html#L2207) | בחרי ערך בשדה ״מתאריך (עברי)״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2220](../../src/app/pages/farm-settings/farm-settings.component.html#L2220) | בחרי ערך בשדה ״עד תאריך (עברי)״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2226](../../src/app/pages/farm-settings/farm-settings.component.html#L2226) | בחרי ערך בשדה ״עד תאריך (עברי)״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2245](../../src/app/pages/farm-settings/farm-settings.component.html#L2245) | עדכני את השדה ״משעה״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2251](../../src/app/pages/farm-settings/farm-settings.component.html#L2251) | עדכני את השדה ״עד שעה״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2259](../../src/app/pages/farm-settings/farm-settings.component.html#L2259) | עדכני את השדה ״סיבה״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2266](../../src/app/pages/farm-settings/farm-settings.component.html#L2266) | סמני או הסירי את הסימון ליד ״יום מיוחד״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2285](../../src/app/pages/farm-settings/farm-settings.component.html#L2285) | סמני או הסירי את הסימון ליד ״לשלוח הודעה להורים לפני החופש״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [farm-settings.component.html 2294](../../src/app/pages/farm-settings/farm-settings.component.html#L2294) | עדכני את השדה ״כמה ימים לפני״ כשהפעולה זמינה. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה · מינימום 0 · קפיצה 1 |
| [farm-settings.component.html 2302](../../src/app/pages/farm-settings/farm-settings.component.html#L2302) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה״ · הודעה אפשרית ״חובה למלא סיבה.״ · הודעה אפשרית ״חובה למלא ״ · הודעה אפשרית ״כשזה לא ״ · הודעה אפשרית ״שעת סיום חייבת להיות אחרי שעת התחלה.״ · הודעה אפשרית ״חובה לבחור תאריך עברי (חודש + יום).״ |
| [farm-settings.component.html 2303](../../src/app/pages/farm-settings/farm-settings.component.html#L2303) | לחצי על ״ביטול״. | חלונית 2143 · התצוגה מותנית במצב המסך או הרשומה |
| [special-day-impact-dialog.component.html 11](../../src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.html#L11) | לחצי על ״סגירה״. | חלונית 1 |
| [special-day-impact-dialog.component.html 100](../../src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.html#L100) | לחצי על ״ביטול״. | חלונית 1 |
| [special-day-impact-dialog.component.html 101](../../src/app/pages/farm-settings/special-day-impact-dialog/special-day-impact-dialog.component.html#L101) | לחצי על ״אישור והמשך״. | חלונית 1 |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## admin/email

מסלול `/admin/email` · admin

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [admin-email.page.html 12](../../src/admin-email/admin-email.page.html#L12) | עדכני את השדה ״כתובת Gmail״. |  |
| [admin-email.page.html 16](../../src/admin-email/admin-email.page.html#L16) | לחצי על ״חבר Gmail״. | הודעה אפשרית ״Gmail חובר בהצלחה״ |
| [admin-email.page.html 36](../../src/admin-email/admin-email.page.html#L36) | לחצי על ״חבר Gmail״. | הודעה אפשרית ״Gmail חובר בהצלחה״ |
| [admin-email.page.html 48](../../src/admin-email/admin-email.page.html#L48) | סמני או הסירי את הסימון ליד ״לשלוח כ-HTML״. |  |
| [admin-email.page.html 64](../../src/admin-email/admin-email.page.html#L64) | בחרי קובץ בשדה ״מצורפים (עד 5):״. | הודעה אפשרית ״מקסימום 5 קבצים מצורפים״ |
| [admin-email.page.html 67](../../src/admin-email/admin-email.page.html#L67) | לחצי על ״הסר״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-email.page.html 72](../../src/admin-email/admin-email.page.html#L72) | לחצי על ״שלח בדיקה״. | הודעה אפשרית ״חסר אימייל יעד (testTo)״ · הודעה אפשרית ״חסר נושא״ · הודעה אפשרית ״מייל נשלח״ |

## admin/clalit

מסלול `/admin/clalit` · admin

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [admin-clalit.page.html 29](../../src/admin-clalit/admin-clalit.page.html#L29) | לחצי על ״שמור (מוצפן)״ כשהפעולה זמינה. | הודעה אפשרית ״חסר schema״ · הודעה אפשרית ״חסר username״ · הודעה אפשרית ״חסר password״ · הודעה אפשרית ״חסר supplierId״ · הודעה אפשרית ״חסר endpoint״ |

## admin/hmo-integrations

מסלול `/admin/hmo-integrations` · admin

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [admin-hmo-integrations.page.html 12](../../src/admin-hmo/admin-hmo-integrations.page.html#L12) | בחרי ערך בשדה ״קופה״. |  |
| [admin-hmo-integrations.page.html 23](../../src/admin-hmo/admin-hmo-integrations.page.html#L23) | עדכני את השדה ״שם משתמש״. |  |
| [admin-hmo-integrations.page.html 26](../../src/admin-hmo/admin-hmo-integrations.page.html#L26) | עדכני את השדה ״סיסמה״. |  |
| [admin-hmo-integrations.page.html 43](../../src/admin-hmo/admin-hmo-integrations.page.html#L43) | עדכני את השדה ״סוג נותן שירות״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-hmo-integrations.page.html 46](../../src/admin-hmo/admin-hmo-integrations.page.html#L46) | עדכני את השדה ״קוד נותן שירות״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-hmo-integrations.page.html 54](../../src/admin-hmo/admin-hmo-integrations.page.html#L54) | עדכני את השדה ״קוד ספק / נותן שירות״. | התצוגה מותנית במצב המסך או הרשומה |
| [admin-hmo-integrations.page.html 61](../../src/admin-hmo/admin-hmo-integrations.page.html#L61) | לחצי על ״שמור מוצפן״ כשהפעולה זמינה. |  |

## independent

מסלול `/independent` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [home.component.html 12](../../src/app/pages/home/home.component.html#L12) | לחצי על ״מדיניות פרטיות״. | הפעולה כוללת ניווט. |
| [home.component.html 13](../../src/app/pages/home/home.component.html#L13) | לחצי על ״הצהרת נגישות״. | הפעולה כוללת ניווט. |
| [login.component.html 1](../../src/app/pages/login/login.component.html#L1) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 1 · הודעה אפשרית ״יש להזין סיסמה.״ · הודעה אפשרית ״כתובת הדוא״ל או הסיסמה שגויה.״ · הודעה אפשרית ״כתובת הדוא״ל אינה תקינה.״ · הודעה אפשרית ״יש להזין סיסמה.״ · הודעה אפשרית ״בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.״ · הודעה אפשרית ״לא הצלחנו להתחבר. נסו שוב בעוד כמה רגעים.״ |
| [login.component.html 11](../../src/app/pages/login/login.component.html#L11) | עדכני את השדה ״כתובת דוא״ל״. | טופס 1 · שדה חובה |
| [login.component.html 24](../../src/app/pages/login/login.component.html#L24) | עדכני את השדה ״סיסמה״. | טופס 1 · שדה חובה |
| [login.component.html 28](../../src/app/pages/login/login.component.html#L28) | בדקי את מצב הכפתור. התווית משתנה בין ״הסתרת הסיסמה״ ובין ״הצגת הסיסמה״. | טופס 1 |
| [login.component.html 41](../../src/app/pages/login/login.component.html#L41) | לחצי על ״שכחתי סיסמה״ כשהפעולה זמינה. | טופס 1 · הודעה אפשרית ״כתובת הדוא״ל אינה תקינה.״ · הודעה אפשרית ״בוצעו ניסיונות רבים מדי. נסו שוב מאוחר יותר.״ · הודעה אפשרית ״אירעה שגיאה בשליחת מייל האיפוס.״ |
| [reset-password-confirm-dialog.component.html 9](../../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.html#L9) | לחצי על ״ביטול״. |  |
| [reset-password-confirm-dialog.component.html 10](../../src/app/pages/login/reset-password-confirm-dialog/reset-password-confirm-dialog.component.html#L10) | לחצי על ״שליחת קישור״. |  |
| [confirm-dialog.component.ts 22](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L22) | לחצי על ״לא״. |  |
| [confirm-dialog.component.ts 26](../../src/app/secretarial-requests-page/confirm-dialog.component.ts#L26) | לחצי על ״כן״. |  |
| [confirm-dialog.component.ts 88](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L88) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [confirm-dialog.component.ts 96](../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts#L96) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## independent/appointment

מסלול `/independent/appointment` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-service-request.component.html 17](../../src/app/pages/independent-service-request/independent-service-request.component.html#L17) | בדקי את השדות בטופס לפני השליחה. יש למלא את השדות המסומנים כחובה. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״בחירה לא תקינה״ · הודעה אפשרית ״יש לך את השירות הזה כבר באופן קבוע ולכן לא ניתן להזמין שוב״ · הודעה אפשרית ״שגיאה בבדיקת שירות קיים״ · הודעה אפשרית ״שגיאה בשליחת הבקשה״ |
| [independent-service-request.component.html 24](../../src/app/pages/independent-service-request/independent-service-request.component.html#L24) | בחרי ערך בשדה ״סוג שירות״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [independent-service-request.component.html 35](../../src/app/pages/independent-service-request/independent-service-request.component.html#L35) | בחרי ערך בשדה ״סוס״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [independent-service-request.component.html 68](../../src/app/pages/independent-service-request/independent-service-request.component.html#L68) | עדכני את השדה ״מתאריך״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-service-request.component.html 74](../../src/app/pages/independent-service-request/independent-service-request.component.html#L74) | עדכני את השדה ״עד תאריך״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה · שדה חובה |
| [independent-service-request.component.html 82](../../src/app/pages/independent-service-request/independent-service-request.component.html#L82) | בחרי ערך בשדה ״יחידת ביצוע״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-service-request.component.html 93](../../src/app/pages/independent-service-request/independent-service-request.component.html#L93) | עדכני את השדה ״כל כמה זמן״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה · מינימום 1 |
| [independent-service-request.component.html 135](../../src/app/pages/independent-service-request/independent-service-request.component.html#L135) | בחרי קובץ בשדה ״מסמך אישור חובה״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״ניתן לצרף רק PDF או תמונה״ · הודעה אפשרית ״הקובץ גדול מדי. מקסימום 5MB״ |
| [independent-service-request.component.html 149](../../src/app/pages/independent-service-request/independent-service-request.component.html#L149) | עדכני את השדה ״הערות לבקשה״. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-service-request.component.html 155](../../src/app/pages/independent-service-request/independent-service-request.component.html#L155) | לחצי על ״שליחת בקשה״ כשהפעולה זמינה. | טופס 17 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## independent/my-services

מסלול `/independent/my-services` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-my-services.html 3](../../src/app/pages/independent-my-services/independent-my-services.html#L3) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-my-services.html 6](../../src/app/pages/independent-my-services/independent-my-services.html#L6) | בחרי ערך בשדה ״סינון לפי סוס״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״משתמש לא מחובר״ · הודעה אפשרית ״שגיאה בסינון השירותים״ |
| [independent-my-services.html 16](../../src/app/pages/independent-my-services/independent-my-services.html#L16) | בחרי ערך בשדה ״סינון לפי שירות״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״משתמש לא מחובר״ · הודעה אפשרית ״שגיאה בסינון השירותים״ |
| [independent-my-services.html 26](../../src/app/pages/independent-my-services/independent-my-services.html#L26) | בחרי ערך בשדה ״סינון לפי סטטוס״. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״משתמש לא מחובר״ · הודעה אפשרית ״שגיאה בסינון השירותים״ |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## independent/payments

מסלול `/independent/payments` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-rider-payments.html 2](../../src/app/pages/independent-rider-payments/independent-rider-payments.html#L2) | לחצי על ״הוספת כרטיס חדש״ כשהפעולה זמינה. |  |
| [independent-rider-payments.html 45](../../src/app/pages/independent-rider-payments/independent-rider-payments.html#L45) | לחצי על ״קבע כברירת מחדל״. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״שגיאה בהגדרת כרטיס ברירת מחדל״ |
| [independent-rider-payments.html 71](../../src/app/pages/independent-rider-payments/independent-rider-payments.html#L71) | לחצי על ״פתיחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-rider-payments.html 90](../../src/app/pages/independent-rider-payments/independent-rider-payments.html#L90) | לחצי על ״סגירה״ כשהפעולה זמינה. | חלונית 86 |
| [independent-rider-payments.html 127](../../src/app/pages/independent-rider-payments/independent-rider-payments.html#L127) | לחצי על ״ביטול״ כשהפעולה זמינה. | חלונית 86 |
| [independent-rider-payments.html 131](../../src/app/pages/independent-rider-payments/independent-rider-payments.html#L131) | לחצי על ״שמירת אמצעי תשלום״ כשהפעולה זמינה. | חלונית 86 · הודעה אפשרית ״שדות התשלום לא מוכנים״ · הודעה אפשרית ״לא זוהה רוכב עצמאי מחובר״ · הודעה אפשרית ״לא זוהתה סכמת חווה״ · הודעה אפשרית ״שגיאה בפרטי הכרטיס״ · הודעה אפשרית ״שמירת אמצעי תשלום נכשלה״ · הודעה אפשרית ״לא התקבל טוקן מהסליקה״ |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## independent/requests

מסלול `/independent/requests` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-details.component.html 19](../../src/app/pages/independent-details/independent-details.component.html#L19) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 21](../../src/app/pages/independent-details/independent-details.component.html#L21) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 25](../../src/app/pages/independent-details/independent-details.component.html#L25) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 102](../../src/app/pages/independent-details/independent-details.component.html#L102) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 106](../../src/app/pages/independent-details/independent-details.component.html#L106) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 263](../../src/app/pages/independent-details/independent-details.component.html#L263) | לחצי על ״שמור״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 267](../../src/app/pages/independent-details/independent-details.component.html#L267) | לחצי על ״ביטול״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 11](../../src/app/pages/parent-details/parent-details.html#L11) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 12](../../src/app/pages/parent-details/parent-details.html#L12) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 15](../../src/app/pages/parent-details/parent-details.html#L15) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 17](../../src/app/pages/parent-details/parent-details.html#L17) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 18](../../src/app/pages/parent-details/parent-details.html#L18) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 117](../../src/app/pages/parent-details/parent-details.html#L117) | סמני או הסירי את הסימון ליד ״דוא"ל״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 125](../../src/app/pages/parent-details/parent-details.html#L125) | סמני או הסירי את הסימון ליד ״ווטסאפ״. | התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 149](../../src/app/pages/parent-details/parent-details.html#L149) | לחצי על ״שמור״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [parent-details.html 150](../../src/app/pages/parent-details/parent-details.html#L150) | לחצי על ״ביטול״. | חלונית 144 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 18](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L18) | עדכני את השדה ״סיבת דחייה לכל הבקשות (אופציונלי)״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 58](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L58) | עדכני את השדה ״סיבת דחייה״ כשהפעולה זמינה. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [bulk-decision-dialog.component.html 75](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L75) | לחצי על ״ביטול״. | חלונית 1 |
| [bulk-decision-dialog.component.html 76](../../src/app/secretarial-requests-page/bulk-decision-dialog/bulk-decision-dialog.component.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״אשרי בקשות״ ובין ״דחי בקשות״. | חלונית 1 |
| [bulk-run-report-dialog.component.html 8](../../src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.html#L8) | לחצי על ״סגור״. |  |
| [instructor-message.ts 19](../../src/app/secretarial-requests-page/instructor-message.ts#L19) | עדכני את השדה ״תשובה למדריך (לא חובה)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [instructor-message.ts 21](../../src/app/secretarial-requests-page/instructor-message.ts#L21) | לחצי על ״סיום טיפול״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא ניתן לסיים את הטיפול. יש לרענן ולבדוק אם הפנייה כבר טופלה.״ |
| [request-add-child-details.component.html 87](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L87) | לחצי על ״תקנון חתום״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״שגיאה בפתיחת תקנון חתום״ |
| [request-add-child-details.component.html 134](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L134) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 138](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L138) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-child-details.component.html 142](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L142) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-add-child-details.component.html 148](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L148) | לחצי על ״הוספה לרשימת המתנה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסרים פרטי ילד או הורה בבקשה״ · הודעה אפשרית ״שגיאה בטעינת המדריכים״ |
| [request-add-child-details.component.html 161](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L161) | לחצי על ״תקנון חתום פתיחה בלשונית חדשה סגור עדיין אין תקנון חתום לילד הזה.״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 167](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L167) | לחצי על ״פתיחה בלשונית חדשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-child-details.component.html 171](../../src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html#L171) | לחצי על ״סגור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 56](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L56) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-independent-details.component.html 64](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L64) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת רוכב עצמאי״ |
| [request-add-independent-details.component.html 69](../../src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.html#L69) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל לרוכב העצמאי״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״בקשת הרוכב העצמאי אושרה בהצלחה ✅״ · הודעה אפשרית ״שגיאה באישור בקשת רוכב עצמאי״ |
| [request-add-parent-details.component.html 42](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L42) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-add-parent-details.component.html 50](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L50) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-add-parent-details.component.html 55](../../src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.html#L55) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור בקשת הרשמה״ |
| [request-cancel-occurrence-details.component.html 28](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L28) | עדכני את השדה ״הערה להחלטה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-cancel-occurrence-details.component.html 33](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L33) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ |
| [request-cancel-occurrence-details.component.html 37](../../src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.html#L37) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה אוטומטית ע״י המערכת״ · הודעה אפשרית ״נדחה אוטומטית״ · הודעה אפשרית ״שגיאה בדחייה אוטומטית״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ |
| [request-fill-in-details.component.html 82](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L82) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-fill-in-details.component.html 86](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L86) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״נדחה ✅״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-fill-in-details.component.html 90](../../src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.html#L90) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״], // אם אין לך סטייל כזה, שימי [״ · הודעה אפשרית ״אושר ✅״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-instructor-day-off-details.component.html 43](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L43) | לחצי על ״צפייה באישור״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 58](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L58) | לחצי על ״רענון רשימה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״שגיאה בטעינת השיעורים שיתבטלו״ |
| [request-instructor-day-off-details.component.html 94](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L94) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-instructor-day-off-details.component.html 98](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L98) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״נדחה ✅ אבל שליחת מייל נכשלה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה ״ · הודעה אפשרית ״נדחה ✅״ |
| [request-instructor-day-off-details.component.html 102](../../src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.html#L102) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא נמצא מזהה בקשה״ · הודעה אפשרית ״לא נמצא משתמש מאשר״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״הבקשה כבר אינה זמינה לאישור״ · הודעה אפשרית ״לא נמצא Firebase token. ייתכן שהמשתמש לא מחובר״ · הודעה אפשרית ״אושר ✅ אבל שליחת מייל נכשלה״ |
| [request-makeup-lesson-details.component.html 70](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L70) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-makeup-lesson-details.component.html 74](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L74) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-makeup-lesson-details.component.html 78](../../src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.html#L78) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור הבקשה״ |
| [request-new-series-details.component.html 117](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L117) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 168](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L168) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-new-series-details.component.html 175](../../src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html#L175) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״שגיאה בדחייה״ |
| [request-remove-child-details.component.html 88](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L88) | עדכני את השדה ״הערה פנימית / סיבת דחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-remove-child-details.component.html 91](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L91) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״נדחתה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית הבקשה״ |
| [request-remove-child-details.component.html 95](../../src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.html#L95) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״חסר childId בבקשה״ · הודעה אפשרית ״המשתמש לא מחובר״ · הודעה אפשרית ״אושרה ✅ אבל לא נשלח מייל להורה״ · הודעה אפשרית ״הבקשה אושרה בהצלחה ״ · הודעה אפשרית ״שגיאה באישור המחיקה״ |
| [request-rider-service-details.component.html 72](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L72) | לחצי על ״פתיחת האישור המצורף״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 93](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L93) | עדכני את השדה ״הערה פנימית / סיבת דחייה...״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-rider-service-details.component.html 102](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L102) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה נדחתה בהצלחה״ · הודעה אפשרית ״שגיאה בדחיית בקשת השירות״ |
| [request-rider-service-details.component.html 106](../../src/app/secretarial-requests-page/request-rider-service-details/request-rider-service-details.component.html#L106) | לחצי על ״אישור״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״הבקשה אושרה בהצלחה״ · הודעה אפשרית ״שגיאה באישור בקשת השירות״ |
| [request-single-lesson-details.component.html 79](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L79) | לחצי על ״פתיחת קובץ הפניה״. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 121](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L121) | עדכני את השדה ״סיבה לדחייה (אופציונלי)״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [request-single-lesson-details.component.html 126](../../src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html#L126) | לחצי על ״דחייה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא נמצא משתמש מאשר (uid)״ · הודעה אפשרית ״הבקשה כבר לא במצב ממתין (ייתכן שכבר עודכנה).״ · הודעה אפשרית ״הבקשה נדחתה בהצלחה.״ · הודעה אפשרית ״סגור״ · הודעה אפשרית ״הבקשה נדחתה, אך שליחת המייל נכשלה״ · הודעה אפשרית ״סגור״ |
| [secretarial-requests-page.component.html 24](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L24) | לחצי על ״סגירה״. | חלונית 20 · התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 122](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L122) | לחצי על ״רענון״ כשהפעולה זמינה. |  |
| [secretarial-requests-page.component.html 128](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L128) | לחצי על ״סינון עמוק״. | הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 147](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L147) | לחצי על ״ממתינים״. |  |
| [secretarial-requests-page.component.html 155](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L155) | לחצי על ״הכל״. |  |
| [secretarial-requests-page.component.html 162](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L162) | לחצי על ״מאושרים״. |  |
| [secretarial-requests-page.component.html 170](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L170) | לחצי על ״נדחו״. |  |
| [secretarial-requests-page.component.html 180](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L180) | השתמשי באיפוס המסננים לניקוי הבחירה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 193](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L193) | בחרי ערך בשדה ״סינון לפי״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 203](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L203) | עדכני את השדה ״שם ילד, מדריך או טקסט חופשי...״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 209](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L209) | בחרי ערך בשדה ״סוג בקשה״. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 233](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L233) | לחצי על ״אשרי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 237](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L237) | לחצי על ״דחי מסומנים״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [secretarial-requests-page.component.html 241](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L241) | לחצי על ״נקה בחירה״ כשהפעולה זמינה. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 269](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L269) | בחרי את הרשומה כדי לפתוח את הפירוט. | התצוגה מותנית במצב המסך או הרשומה |
| [secretarial-requests-page.component.html 344](../../src/app/secretarial-requests-page/secretarial-requests-page.component.html#L344) | לחצי על ״פתח/י פרטים״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 50](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L50) | לחצי על ״הסתר סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [filter-panel.component.ts 61](../../src/app/shared/components/filter-panel/filter-panel.component.ts#L61) | לחצי על ״ניקוי סינון״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog-host.component.ts 20](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L20) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [request-matching-dialog-host.component.ts 36](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts#L36) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 26 |
| [request-matching-dialog.component.html 14](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L14) | לחצי על ״סגירה״. | חלונית 1 |
| [request-matching-dialog.component.html 68](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L68) | לחצי על ״חזרה לכל ההתאמות״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 148](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L148) | בדקי את מצב הכפתור. התווית משתנה בין ״שולחים הצעה״ ובין ״החלפת הצעה״ ובין ״שליחת הצעה״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה · הודעה אפשרית ״לא ניתן לבדוק את ההצעות הקיימות.״ · הודעה אפשרית ״קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.״ · הודעה אפשרית ״מועד תחילת הסדרה כבר עבר.״ |
| [request-matching-dialog.component.html 182](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L182) | בדקי את מצב הכפתור. התווית משתנה בין ״בודקים התאמה״ ובין ״שיבוץ״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 321](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L321) | בדקי את מצב הכפתור. התווית משתנה בין ״מחפשים התאמות״ ובין ״חיפוש מחדש״. | חלונית 1 · התצוגה מותנית במצב המסך או הרשומה |
| [request-matching-dialog.component.html 334](../../src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html#L334) | לחצי על ״ביטול״. | חלונית 1 |
| [waiting-list-dialog.html 1](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L1) | לסגירה השתמשי בלחצן הסגירה בחלונית. |  |
| [waiting-list-dialog.html 9](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L9) | לחצי על ״סגירה״. | חלונית 3 |
| [waiting-list-dialog.html 32](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L32) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 36](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L36) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |
| [waiting-list-dialog.html 87](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L87) | עדכני את השדה ״כל סוגי הרכיבה״. | חלונית 3 |
| [waiting-list-dialog.html 93](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L93) | עדכני את השדה ״בחירת סוגי רכיבה מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 118](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L118) | עדכני את השדה ״חיפוש סוג רכיבה...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 163](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L163) | עדכני את השדה ״כל המדריכים״. | חלונית 3 |
| [waiting-list-dialog.html 169](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L169) | עדכני את השדה ״בחירת מדריכים מסוימים״. | חלונית 3 |
| [waiting-list-dialog.html 194](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L194) | עדכני את השדה ״חיפוש מדריך...״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 303](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L303) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 309](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L309) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 315](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L315) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 329](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L329) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 358](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L358) | עדכני את השדה ״משעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 366](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L366) | עדכני את השדה ״עד שעה״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 374](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L374) | לחצי על ״הסרת טווח״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 389](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L389) | לחצי על ״הוספת טווח שעות״. | חלונית 3 · התצוגה מותנית במצב המסך או הרשומה |
| [waiting-list-dialog.html 464](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L464) | עדכני את השדה ״סיבת הפניה״. | חלונית 3 |
| [waiting-list-dialog.html 477](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L477) | לחצי על ״ביטול״. | חלונית 3 |
| [waiting-list-dialog.html 481](../../src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html#L481) | לחצי על ״שמירה״ כשהפעולה זמינה. | חלונית 3 · יש לבדוק את השלכות קריאת השרת במימוש הפעולה. · הודעה אפשרית ״האישור הסתיים ללא מזהי ילד והורה תקינים״ · הודעה אפשרית ״הבקשה נשמרה אך לא התקבל מזהה בקשת המתנה״ · הודעה אפשרית ״מיקום בתור אינו זמין:״ · הודעה אפשרית ״פתיחת חיפוש התאמות לאחר שמירת הבקשה נכשלה:״ · הודעה אפשרית ״שגיאה בשמירת רשימת המתנה:״ · הודעה אפשרית ״לא הצלחנו לשמור את הבקשה. נסי שוב.״ |

## independent/details

מסלול `/independent/details` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-details.component.html 19](../../src/app/pages/independent-details/independent-details.component.html#L19) | עדכני את השדה ״שם פרטי״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 21](../../src/app/pages/independent-details/independent-details.component.html#L21) | עדכני את השדה ״שם משפחה״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 25](../../src/app/pages/independent-details/independent-details.component.html#L25) | לחצי על ״ערוך״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 102](../../src/app/pages/independent-details/independent-details.component.html#L102) | לחצי על ״שמור״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 106](../../src/app/pages/independent-details/independent-details.component.html#L106) | לחצי על ״ביטול״. | התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 263](../../src/app/pages/independent-details/independent-details.component.html#L263) | לחצי על ״שמור״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-details.component.html 267](../../src/app/pages/independent-details/independent-details.component.html#L267) | לחצי על ״ביטול״. | חלונית 253 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |

## independent/horses

מסלול `/independent/horses` · independent

| מקור | הוראה | בדיקות והשלכות שזוהו בקוד |
|---|---|---|
| [logout-confirmation.html 5](../../src/app/logout-confirmation/logout-confirmation.html#L5) | לחצי על ״כן״. | חלונית 1 |
| [logout-confirmation.html 6](../../src/app/logout-confirmation/logout-confirmation.html#L6) | לחצי על ״לא״. | חלונית 1 |
| [independent-horses.component.html 21](../../src/app/pages/independent-horses/independent-horses.component.html#L21) | לחצי על ״סגירה״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-horses.component.html 35](../../src/app/pages/independent-horses/independent-horses.component.html#L35) | עדכני את השדה ״צבע״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-horses.component.html 42](../../src/app/pages/independent-horses/independent-horses.component.html#L42) | בדקי את מצב הכפתור. התווית משתנה בין ״פעיל״ ובין ״לא פעיל״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-horses.component.html 78](../../src/app/pages/independent-horses/independent-horses.component.html#L78) | לחצי על ״ביטול שירות״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [independent-horses.component.html 123](../../src/app/pages/independent-horses/independent-horses.component.html#L123) | לחצי על ״ביטול משימה״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. |
| [independent-horses.component.html 132](../../src/app/pages/independent-horses/independent-horses.component.html#L132) | לחצי על ״ביטול״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה |
| [independent-horses.component.html 136](../../src/app/pages/independent-horses/independent-horses.component.html#L136) | לחצי על ״שמירה״. | חלונית 16 · התצוגה מותנית במצב המסך או הרשומה · הקוד כולל כתיבה למסד. ודאי את הרשומה לפני אישור. · הודעה אפשרית ״לא בוצעו שינויים לשמירה.״ · הודעה אפשרית ״שמירת הסוס נכשלה.״ · הודעה אפשרית ״ביטול השירותים נכשל.״ · הודעה אפשרית ״ביטול המשימות נכשל.״ · הודעה אפשרית ״השינויים נשמרו בהצלחה.״ |
| [independent-horses.component.html 180](../../src/app/pages/independent-horses/independent-horses.component.html#L180) | לחצי על ״זימון שירות״. | התצוגה מותנית במצב המסך או הרשומה · הפעולה כוללת ניווט. |
| [independent-horses.component.html 184](../../src/app/pages/independent-horses/independent-horses.component.html#L184) | לחצי על ״עריכה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 3](../../src/app/shared/header/header.html#L3) | בדקי את מצב הכפתור. התווית משתנה בין ״לוח ניהול המזכירות״ ובין ״עמוד הבית״. | הפעולה כוללת ניווט. |
| [header.html 27](../../src/app/shared/header/header.html#L27) | לחצי על ״החלפת תפקיד״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 56](../../src/app/shared/header/header.html#L56) | לחצי על ״התקנת האפליקציה״. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 67](../../src/app/shared/header/header.html#L67) | לחצי על ״מדיניות פרטיות״. |  |
| [header.html 76](../../src/app/shared/header/header.html#L76) | בדקי את מצב הכפתור. התווית משתנה בין ״התנתק״ ובין ״התחבר״. | הפעולה כוללת ניווט. |
| [header.html 87](../../src/app/shared/header/header.html#L87) | לסגירה השתמשי בלחצן הסגירה בחלונית. | התצוגה מותנית במצב המסך או הרשומה |
| [header.html 89](../../src/app/shared/header/header.html#L89) | לסגירה השתמשי בלחצן הסגירה בחלונית. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
| [header.html 109](../../src/app/shared/header/header.html#L109) | לחצי על ״הבנתי״. | חלונית 88 · התצוגה מותנית במצב המסך או הרשומה |
