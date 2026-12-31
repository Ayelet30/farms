# כיסוי פעולות בראשית

מקור הנתיבים הוא app.routes.ts. כל נתיב יעד ייחודי נספר פעם אחת. הפניות ונתיב כפול מפורטים בקטלוג. הרשאות תפריט מגיעות מ־slider.ts.

נסרקו 147 תבניות ו־60 מסכים. נמצאו 2028 פקדים עם אירוע, כפתורים וקישורים. ל־1662 זוהו מסך ותווית או מטפל אירוע המאפשרים הוראת ממשק בסיסית. ל־366 חסרה הוראה כזו. אלה ספירות פקדים בקוד. מספר הפעולות העסקיות הייחודיות אינו ידוע.

זוהו 23 נתיבי מזכירות, 19 טפסים, 807 שדות ו־81 מופעים אפשריים של חלוניות. ל־42 פקדים לא זוהה נתיב. תוויות משתנות דורשות בדיקה מול מצב המסך.

[הוראות לפי מסך](instructions.he.md) · [קטלוג מלא](actions.json) כולל מקור, שורה, מסך, תפקיד, טפסים, חלוניות, תנאי תצוגה, חסימות, מתודות, פעולות ישירות והודעות שזוהו. instruction ריק מסמן פער. הודעות ותלויות מזוהות סטטית ודורשות אימות. אין להסיק מהיעדר זיהוי שאין תנאי או השפעה. רכיב משותף נספר פעם אחת בסיכום ויכול להופיע במספר מסכים.

| נתיב | תפקיד | מודול בתפריט | פקדים | עם הוראת ממשק | חסר |
|---|---|---|---:|---:|---:|
| /platform/login | לפי שומר הנתיב | — | 5 | 5 | 0 |
| /platform/billing | לפי שומר הנתיב | — | 45 | 44 | 1 |
| /home | לפי שומר הנתיב | — | 14 | 13 | 1 |
| /accessibility | לפי שומר הנתיב | — | 0 | 0 | 0 |
| /privacy-policy | לפי שומר הנתיב | — | 0 | 0 | 0 |
| /checkout/ride/:productId | לפי שומר הנתיב | — | 4 | 4 | 0 |
| /register-independent/:farm | לפי שומר הנתיב | — | 2 | 2 | 0 |
| /register/:farm | לפי שומר הנתיב | — | 2 | 2 | 0 |
| /booking/:type | לפי שומר הנתיב | — | 15 | 15 | 0 |
| /parent | parent | — | 25 | 23 | 2 |
| /parent/children | parent | — | 72 | 56 | 16 |
| /parent/intakes | parent | — | 32 | 30 | 2 |
| /parent/schedule | parent | — | 44 | 32 | 12 |
| /parent/appointment | parent | — | 62 | 57 | 5 |
| /parent/activity-summary | parent | — | 25 | 24 | 1 |
| /parent/payments | parent | — | 17 | 16 | 1 |
| /parent/messages | parent | — | 25 | 21 | 4 |
| /parent/details | parent | — | 26 | 19 | 7 |
| /parent/requests | parent | — | 161 | 121 | 40 |
| /instructor/schedule | instructor | — | 103 | 81 | 22 |
| /instructor/monthly-summary | instructor | — | 79 | 64 | 15 |
| /instructor/settings | instructor | — | 36 | 25 | 11 |
| /instructor/intakes | instructor | — | 43 | 39 | 4 |
| /instructor/availability | instructor | — | 33 | 27 | 6 |
| /instructor/requests | instructor | — | 161 | 121 | 40 |
| /instructor | instructor | — | 16 | 12 | 4 |
| /instructor/guide | instructor | — | 11 | 10 | 1 |
| /secretary | secretary | — | 28 | 24 | 4 |
| /secretary/parents | secretary | therapeutic_core | 53 | 46 | 7 |
| /secretary/instructors | secretary | therapeutic_core | 127 | 116 | 11 |
| /secretary/independent-riders | secretary | independent_riders | 37 | 33 | 4 |
| /secretary/horses | secretary | therapeutic_core | 71 | 65 | 6 |
| /secretary/arenas | secretary | farm_operations_advanced | 22 | 20 | 2 |
| /secretary/rider-services | secretary | rider_services | 23 | 22 | 1 |
| /secretary/regulations | secretary | — | 34 | 26 | 8 |
| /secretary/children | secretary | therapeutic_core | 230 | 171 | 59 |
| /secretary/intakes | secretary | therapeutic_core | 84 | 72 | 12 |
| /secretary/schedule | secretary | therapeutic_core | 244 | 201 | 43 |
| /secretary/appointment | secretary | therapeutic_core | 62 | 57 | 5 |
| /secretary/messages | secretary | communications | 41 | 32 | 9 |
| /secretary/rider-service-tasks | secretary | rider_services | 45 | 43 | 2 |
| /secretary/rider-billing | secretary | billing | 49 | 45 | 4 |
| /secretary/claims | secretary | claims | 55 | 50 | 5 |
| /secretary/waitlist | secretary | therapeutic_core | 149 | 120 | 29 |
| /secretary/parent-offers | secretary | therapeutic_core | 32 | 28 | 4 |
| /secretary/monthly-summary | secretary | farm_operations_advanced | 79 | 64 | 15 |
| /secretary/requests | secretary | therapeutic_core | 161 | 121 | 40 |
| /secretary/payments | secretary | invoices | 44 | 42 | 2 |
| /secretary/billing | secretary | billing | 124 | 105 | 19 |
| /secretary/settings | secretary | therapeutic_core | 213 | 198 | 15 |
| /admin/email | admin | — | 18 | 7 | 11 |
| /admin/clalit | admin | — | 6 | 1 | 5 |
| /admin/hmo-integrations | admin | — | 12 | 7 | 5 |
| /independent | independent | — | 25 | 23 | 2 |
| /independent/appointment | independent | — | 23 | 20 | 3 |
| /independent/my-services | independent | — | 17 | 16 | 1 |
| /independent/payments | independent | — | 17 | 16 | 1 |
| /independent/requests | independent | — | 161 | 121 | 40 |
| /independent/details | independent | — | 23 | 17 | 6 |
| /independent/horses | independent | — | 21 | 19 | 2 |

## פערי תיעוד לפי קובץ

- src/admin-clalit/admin-clalit.page.html · שורות 8, 17, 20, 23, 26
- src/admin-email/admin-email.page.html · שורות 5, 13, 14, 15, 25, 31, 34, 42, 45, 54, 59
- src/admin-hmo/admin-hmo-integrations.page.html · שורות 9, 35, 38, 49, 57
- src/app/admin/agreements-admin.component/agreements-admin.component.html · שורות 17, 63, 69, 90, 93, 96, 99
- src/app/appointment-scheduler/appointment-scheduler.component.html · שורות 126, 294, 330, 503
- src/app/assistant/host.ts · שורות 24
- src/app/assistant/panel.html · שורות 3, 44, 48, 59, 74
- src/app/billing/billing-error.component.ts · שורות 12
- src/app/billing/billing-success.component.ts · שורות 12
- src/app/consents/child-consents.component/child-consents.component.html · שורות 7, 11
- src/app/consents/consent-modal.component/consent-modal.component.html · שורות 1, 9, 14, 15
- src/app/custom-widget/schedule/instructor-lesson-card.html · שורות 1, 5
- src/app/custom-widget/schedule/instructor-agenda.html · שורות 3, 14, 23, 38, 42
- src/app/custom-widget/schedule/schedule-toolbar.html · שורות 20
- src/app/custom-widget/schedule/schedule.html · שורות 4, 19, 42, 103, 109
- src/app/layout/layout.html · שורות 2, 20, 31, 34
- src/app/pages/Notes/note-suggestions.component.ts · שורות 49
- src/app/pages/Notes/note.component.html · שורות 1, 42, 186, 214, 356
- src/app/pages/add-child-wizard/add-child-wizard.component.html · שורות 91, 123, 151, 156, 162, 168, 173, 183, 188, 193, 227, 347
- src/app/pages/availability-tab/availability-tab.html · שורות 23, 202, 209, 216, 269
- src/app/pages/child-terms-sign/child-terms-sign.component.html · שורות 43
- src/app/pages/claims-page/claims-page.component.html · שורות 34, 55, 308, 318
- src/app/pages/farm-settings/farm-settings.component.html · שורות 28, 45, 947, 965, 993, 994, 1036, 1053, 1066, 1298, 1457, 1463, 1499, 2117
- src/app/pages/independent-details/independent-details.component.html · שורות 44, 61, 77, 87, 97
- src/app/pages/independent-horses/independent-horses.component.html · שורות 15
- src/app/pages/independent-service-request/independent-service-request.component.html · שורות 51, 61
- src/app/pages/instructor-dashboard/instructor-dashboard.html · שורות 45, 63, 77, 110
- src/app/pages/instructor-intakes/instructor-intakes.html · שורות 14, 41
- src/app/pages/instructor-intakes/intake-details.html · שורות 1
- src/app/pages/instructor-settings/instructor-settings.html · שורות 96, 105, 219, 225, 231, 238, 249, 260, 290, 317
- src/app/pages/login/login.component.html · שורות 48
- src/app/pages/messages/parent-messages/parent-messages.html · שורות 165, 179, 206
- src/app/pages/messages/secretary-messages/secretary-messages.html · שורות 97, 110
- src/app/pages/monthly-summary/control-center.html · שורות 19, 31, 39, 40, 41, 119, 126, 130, 150
- src/app/pages/monthly-summary/monthly-summary.html · שורות 54, 181, 220, 228
- src/app/pages/parent-children/parent-children.html · שורות 279, 282
- src/app/pages/parent-details/parent-details.html · שורות 29, 35, 46, 64, 99, 121
- src/app/pages/parent-intakes/parent-intakes.html · שורות 33
- src/app/pages/schedule/instructor-schedule/instructor-schedule.html · שורות 31, 64, 163, 175, 223, 253
- src/app/pages/schedule/parent-schedule/parent-schedule.html · שורות 10, 45
- src/app/pages/schedule/secretary-schedule/month-staff-filter.html · שורות 9, 28
- src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.html · שורות 1, 50, 101, 114, 449, 469, 508
- src/app/pages/schedule/secretary-schedule/secretary-schedule.html · שורות 34, 49, 60, 75, 212, 254, 426, 513, 561, 564, 727, 867, 913, 922, 959, 1103
- src/app/pages/schedule/secretary-schedule/weekly-detail.html · שורות 31
- src/app/pages/secretary-arenas/secretary-arenas.component.html · שורות 38
- src/app/pages/secretary-children/secretary-children.component.html · שורות 7, 22, 27, 28, 133, 134, 143, 144, 149, 150, 155, 156, 185, 234, 252, 383, 420, 423, 424, 457, 469, 486, 541, 625, 803, 1046, 1090, 1599, 1624, 1645, 1693, 1715
- src/app/pages/secretary-horses/secretary-horses.component.html · שורות 59, 159, 167, 175
- src/app/pages/secretary-independent-riders/secretary-independent-riders.html · שורות 52, 87, 262
- src/app/pages/secretary-instructors/secretary-instructors.component.html · שורות 450, 508, 648, 659, 794
- src/app/pages/secretary-intakes/intake-form-editor.html · שורות 2, 13, 14, 78, 83
- src/app/pages/secretary-intakes/secretary-intakes.html · שורות 107, 108, 124, 132, 156
- src/app/pages/secretary-intakes/secretary-response-editor.html · שורות 1
- src/app/pages/secretary-offers-management/secretary-offers-management.html · שורות 278, 283, 315
- src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts · שורות 60
- src/app/pages/secretary-parent-billing/closing-lessons.component.ts · שורות 38, 77, 78, 79, 81, 82
- src/app/pages/secretary-parent-billing/closing-lessons.component.ts · שורות 38, 77, 78, 79, 81, 82
- src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts · שורות 115, 120, 348, 351, 357, 358
- src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts · שורות 115, 120, 348, 351, 357, 358
- src/app/pages/secretary-parent-billing/collection-review.component.ts · שורות 40, 75, 82, 214
- src/app/pages/secretary-parent-billing/collection-review.component.ts · שורות 40, 75, 82, 214
- src/app/pages/secretary-parent-billing/credit-dialog.component.ts · שורות 55
- src/app/pages/secretary-parent-billing/secretary-parent-billing.component.html · שורות 4, 30, 111, 163, 267, 291, 321, 328, 419, 447
- src/app/pages/secretary-parents/secretary-parents.html · שורות 56, 113, 118, 119, 546, 649
- src/app/pages/secretary-payments/secretary-payments.component.html · שורות 349
- src/app/pages/secretary-rider-billing/secretary-rider-billing.component.html · שורות 123
- src/app/pages/secretary-rider-service-tasks/cancel-service-task-dialog.component.ts · שורות 21, 26, 32, 39, 43
- src/app/pages/secretary-rider-service-tasks/service-task-action-dialog.component.ts · שורות 62
- src/app/pages/secretary/secretary.component.html · שורות 87, 123, 173
- src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.html · שורות 84, 98
- src/app/secretarial-requests-page/bulk-run-report-dialog/bulk-run-report-dialog.component.html · שורות 15, 24, 33, 42
- src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.html · שורות 190
- src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.html · שורות 180
- src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.html · שורות 131
- src/app/secretarial-requests-page/secretarial-requests-page.component.html · שורות 48, 183, 188, 255, 274, 363, 432, 489
- src/app/shared/components/data-table/column-settings-panel.component.ts · שורות 27, 35
- src/app/shared/components/data-table/data-table.component.html · שורות 38, 51, 79, 88
- src/app/shared/components/segmented/segmented.component.ts · שורות 33
- src/app/shared/external-substitutes/external-cover.component.ts · שורות 134
- src/app/shared/header/header.html · שורות 37
- src/app/shared/slider/slider.html · שורות 19, 55
- src/app/waitlist/components/external-waitlist-edit/external-waitlist-edit.component.html · שורות 1, 84, 109, 148, 155, 338
- src/app/waitlist/components/offer-start-date-dialog/offer-start-date-dialog.component.html · שורות 34, 51, 60, 65
- src/app/waitlist/components/request-matching-dialog/request-matching-dialog-host.component.ts · שורות 26
- src/app/waitlist/components/request-matching-dialog/request-matching-dialog.component.html · שורות 233
- src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.html · שורות 100, 125, 176, 201, 241, 247, 267, 284, 433, 438, 443
- src/app/waitlist/waitlist-board.page.html · שורות 9, 546, 595, 620, 653, 738, 1322, 1555, 1572
- src/app/waitlist/waitlist-my.page.html · שורות 28, 29
- src/assistant-demo/demo.html · שורות 2, 3, 4, 9, 11, 20, 21, 34

בעיות מיפוי או פענוח · לא זוהו
