# מפת נקודות הבדיקה בקוד המקומי

סריקת TypeScript לפי עץ התחביר של הקוד ב־`src/app` וב־`functions/src`, ללא קובצי בדיקות. הנספח מתעד הצהרות וקריאות ישירות. הוא אינו רשימה של גרסאות שנפרסו, אינו מגלה כל שם טבלה שנבנה בזמן ריצה ואינו מאשר את ההגנות הפנימיות ב־SQL.

נמצאו 56 הצהרות onRequest, שמונה onCall, שלושה תזמונים ושלושה אירועי Firestore. יש 47 קריאות ישירות ל־authorizeTenant. מספר הקריאות אינו מספר הפעולות המוגנות. למשל שלוש פעולות משתמשות באותו מטפל ב־rider-service-request-decision. ברירת המחדל בשומר המשותף היא staff. הסימון + service מציין שיש גם פרמטר internal שמחושב במטפל. העמודה האחרונה מציגה את הקריאה בקוד ואינה אישור שההרשאה מספיקה.

## כניסות לשרת, אימות ותהליכי שירות

| קובץ ושורה | פונקציה | קריאה |
|---|---|---|
| `functions/src/approve-add-child-and-notify.ts:61` | `approveAddChildAndNotify` | `onRequest` |
| `functions/src/approve-add-child-and-notify.ts:71` | `approveAddChildAndNotify` | `authorizeTenant + service` |
| `functions/src/approve-instructor-day-off-and-notify.ts:81` | `approveInstructorDayOffAndNotify` | `onRequest` |
| `functions/src/approve-instructor-day-off-and-notify.ts:93` | `approveInstructorDayOffAndNotify` | `authorizeTenant + service` |
| `functions/src/approve-remove-child-and-notify.ts:61` | `approveRemoveChildAndNotify` | `onRequest` |
| `functions/src/approve-remove-child-and-notify.ts:72` | `approveRemoveChildAndNotify` | `authorizeTenant + service` |
| `functions/src/approveCancelOccurrenceAndNotify.ts:72` | `approveCancelOccurrenceAndNotify` | `onRequest` |
| `functions/src/approveCancelOccurrenceAndNotify.ts:79` | `approveCancelOccurrenceAndNotify` | `authorizeTenant + service` |
| `functions/src/approveFillInAndNotify.ts:59` | `approveFillInAndNotify` | `onRequest` |
| `functions/src/approveFillInAndNotify.ts:69` | `approveFillInAndNotify` | `authorizeTenant + service` |
| `functions/src/approveMakeupLessonAndNotify.ts:63` | `approveMakeupLessonAndNotify` | `onRequest` |
| `functions/src/approveMakeupLessonAndNotify.ts:73` | `approveMakeupLessonAndNotify` | `authorizeTenant + service` |
| `functions/src/auto-reject-and-notify.ts:46` | `autoRejectRequestAndNotify` | `onRequest` |
| `functions/src/auto-reject-and-notify.ts:66` | `autoRejectRequestAndNotify` | `authorizeTenant` |
| `functions/src/automation/clalitAgentApi.ts:137` | `clalitAgentApi` | `onRequest` |
| `functions/src/automation/clalitjobs.ts:169` | `createClalitAutomationJob` | `onRequest` |
| `functions/src/automation/clalitjobs.ts:176` | `createClalitAutomationJob` | `authorizeTenant claims` |
| `functions/src/automation/maccabiJobs.ts:8` | `createMaccabiAutomationJob` | `onRequest` |
| `functions/src/automation/maccabiJobs.ts:31` | `createMaccabiAutomationJob` | `authorizeTenant claims` |
| `functions/src/bereshit-payroll.ts:142` | `resolveTenantAccess` | `verifyIdToken` |
| `functions/src/bereshit-payroll.ts:245` | `bereshitPayrollApi` | `onRequest` |
| `functions/src/bereshit-payroll.ts:311` | `bereshitPayrollApi` | `resolveTenantAccess` |
| `functions/src/clalit-claims.ts:309` | `openClaimsClalit` | `onCall` |
| `functions/src/clalit-claims.ts:322` | `openClaimsClalit` | `resolveTenantAccess claims` |
| `functions/src/connectGmailForFarm.ts:96` | `connectGmailForFarm` | `onRequest` |
| `functions/src/connectGmailForFarm.ts:109` | `connectGmailForFarm` | `authorizeTenant admin` |
| `functions/src/connectHmoForFarm.ts:83` | `connectClalitForFarm` | `onRequest` |
| `functions/src/connectHmoForFarm.ts:97` | `connectClalitForFarm` | `authorizeTenant admin` |
| `functions/src/connectHmoForFarm.ts:163` | `connectHmoForFarm` | `onRequest` |
| `functions/src/connectHmoForFarm.ts:178` | `connectHmoForFarm` | `authorizeTenant admin` |
| `functions/src/dailyBilling.ts:23` | `runDailyBilling` | `onSchedule` |
| `functions/src/deactivate-instructor-and-cancel-future-lessons.ts:69` | `deactivateInstructorAndCancelFutureLessons` | `onRequest` |
| `functions/src/deactivate-instructor-and-cancel-future-lessons.ts:81` | `deactivateInstructorAndCancelFutureLessons` | `authorizeTenant + service` |
| `functions/src/email.ts:88` | `sendEmailGmail` | `onRequest` |
| `functions/src/email.ts:108` | `sendEmailGmail` | `authorizeTenant + service` |
| `functions/src/farm-billing.ts:125` | `upsertFarmBillingCustomer` | `onCall` |
| `functions/src/farm-billing.ts:131` | `upsertFarmBillingCustomer` | `requireAdmin` |
| `functions/src/farm-billing.ts:205` | `createFarmBillingPaymentLink` | `onCall` |
| `functions/src/farm-billing.ts:215` | `createFarmBillingPaymentLink` | `requireAdmin` |
| `functions/src/farm-billing.ts:304` | `markFarmBillingPaidManually` | `onCall` |
| `functions/src/farm-billing.ts:310` | `markFarmBillingPaidManually` | `requireAdmin` |
| `functions/src/farm-billing.ts:369` | `setFarmBillingStopped` | `onCall` |
| `functions/src/farm-billing.ts:375` | `setFarmBillingStopped` | `requireAdmin` |
| `functions/src/farm-billing.ts:402` | `cancelFarmBillingPayment` | `onCall` |
| `functions/src/farm-billing.ts:408` | `cancelFarmBillingPayment` | `requireAdmin` |
| `functions/src/farm-billing.ts:495` | `sendFarmBillingReceipt` | `onCall` |
| `functions/src/farm-billing.ts:501` | `sendFarmBillingReceipt` | `requireAdmin` |
| `functions/src/farm-billing.ts:559` | `cronMonthlyFarmBilling` | `onSchedule` |
| `functions/src/index.ts:122` | `testOpenMaccabi` | `onRequest` |
| `functions/src/index.ts:144` | `testOpenMaccabi` | `authorizeTenant admin` |
| `functions/src/loginBootstrap.ts:70` | `loginBootstrap` | `onRequest` |
| `functions/src/loginBootstrap.ts:222` | `verifyIdTokenOr401` | `verifyIdToken` |
| `functions/src/maccabi-agent-api.ts:133` | `maccabiAgentApi` | `onRequest` |
| `functions/src/notify-availability-lesson-action.ts:61` | `notifyAvailabilityLessonAction` | `onRequest` |
| `functions/src/notify-availability-lesson-action.ts:74` | `notifyAvailabilityLessonAction` | `authorizeTenant` |
| `functions/src/notify-single-lesson-approved.ts:111` | `notifySingleLessonApproved` | `onRequest` |
| `functions/src/notify-single-lesson-approved.ts:130` | `notifySingleLessonApproved` | `authorizeTenant + service` |
| `functions/src/notify-single-lesson-rejected.ts:63` | `notifySingleLessonRejected` | `onRequest` |
| `functions/src/notify-single-lesson-rejected.ts:75` | `notifySingleLessonRejected` | `authorizeTenant + service` |
| `functions/src/notifySeriesApproved.ts:70` | `notifySeriesApproved` | `onRequest` |
| `functions/src/notifySeriesApproved.ts:80` | `notifySeriesApproved` | `authorizeTenant + service` |
| `functions/src/notifySeriesRejected.ts:71` | `notifySeriesRejected` | `onRequest` |
| `functions/src/notifySeriesRejected.ts:81` | `notifySeriesRejected` | `authorizeTenant + service` |
| `functions/src/notifyUser.ts:102` | `notifyUser` | `onRequest` |
| `functions/src/notifyUser.ts:124` | `notifyUser` | `authorizeTenant (service only)` |
| `functions/src/parent-messaging-multitenant.ts:88` | `parentMessaging` | `onCall` |
| `functions/src/parent-messaging-multitenant.ts:96` | `parentMessaging` | `requireSecretary` |
| `functions/src/parent-messaging-multitenant.ts:256` | `publishParentMessage` | `onDocumentCreated` |
| `functions/src/parent-messaging-multitenant.ts:365` | `deliverParentMessageEmail` | `onDocumentCreated` |
| `functions/src/parent-messaging-multitenant.ts:374` | `retryParentMessageEmail` | `onDocumentUpdated` |
| `functions/src/preview-instructor-deactivation-impact.ts:74` | `previewInstructorDeactivationImpact` | `onRequest` |
| `functions/src/preview-instructor-deactivation-impact.ts:86` | `previewInstructorDeactivationImpact` | `authorizeTenant + service` |
| `functions/src/processDueChildDeletions.ts:10` | `processDueChildDeletions` | `onSchedule` |
| `functions/src/publicSignup.ts:56` | `publicCreateIndependentSignupRequest` | `onRequest` |
| `functions/src/publicSignup.ts:215` | `publicCreateParentSignupRequest` | `onRequest` |
| `functions/src/publicSignup.ts:460` | `approveParentSignupRequest` | `onRequest` |
| `functions/src/publicSignup.ts:488` | `approveParentSignupRequest` | `authorizeTenant` |
| `functions/src/publicSignup.ts:689` | `rejectParentSignupRequest` | `onRequest` |
| `functions/src/publicSignup.ts:711` | `rejectParentSignupRequest` | `authorizeTenant` |
| `functions/src/publicSignup.ts:813` | `approveIndependentSignupRequest` | `onRequest` |
| `functions/src/publicSignup.ts:846` | `approveIndependentSignupRequest` | `authorizeTenant` |
| `functions/src/publicSignup.ts:1152` | `rejectIndependentSignupRequest` | `onRequest` |
| `functions/src/publicSignup.ts:1181` | `rejectIndependentSignupRequest` | `authorizeTenant` |
| `functions/src/reject-add-child-and-notify.ts:61` | `rejectAddChildAndNotify` | `onRequest` |
| `functions/src/reject-add-child-and-notify.ts:71` | `rejectAddChildAndNotify` | `authorizeTenant + service` |
| `functions/src/reject-instructor-day-off-and-notify.ts:69` | `rejectInstructorDayOffAndNotify` | `onRequest` |
| `functions/src/reject-instructor-day-off-and-notify.ts:76` | `rejectInstructorDayOffAndNotify` | `authorizeTenant + service` |
| `functions/src/rejectCancelOccurrenceAndNotify.ts:62` | `rejectCancelOccurrenceAndNotify` | `onRequest` |
| `functions/src/rejectCancelOccurrenceAndNotify.ts:69` | `rejectCancelOccurrenceAndNotify` | `authorizeTenant + service` |
| `functions/src/rejectFillInAndNotify.ts:60` | `rejectFillInAndNotify` | `onRequest` |
| `functions/src/rejectFillInAndNotify.ts:70` | `rejectFillInAndNotify` | `authorizeTenant + service` |
| `functions/src/rejectMakeupLessonAndNotify.ts:58` | `rejectMakeupLessonAndNotify` | `onRequest` |
| `functions/src/rejectMakeupLessonAndNotify.ts:68` | `rejectMakeupLessonAndNotify` | `authorizeTenant + service` |
| `functions/src/rejectRemoveChildAndNotify.ts:67` | `rejectRemoveChildAndNotify` | `onRequest` |
| `functions/src/rejectRemoveChildAndNotify.ts:81` | `rejectRemoveChildAndNotify` | `authorizeTenant + service` |
| `functions/src/rider-service-request-decision.ts:91` | `handleRiderServiceDecision` | `authorizeTenant + service` |
| `functions/src/rider-service-request-decision.ts:359` | `createRiderServiceBySecretaryAndNotify` | `onRequest` |
| `functions/src/rider-service-request-decision.ts:366` | `approveRiderServiceRequestAndNotify` | `onRequest` |
| `functions/src/rider-service-request-decision.ts:374` | `rejectRiderServiceRequestAndNotify` | `onRequest` |
| `functions/src/secretary-cancel-occurrence-and-notify.ts:60` | `secretaryCancelOccurrenceAndNotify` | `onRequest` |
| `functions/src/secretary-cancel-occurrence-and-notify.ts:74` | `secretaryCancelOccurrenceAndNotify` | `authorizeTenant` |
| `functions/src/secretary-create-instructor-day-off-and-notify.ts:167` | `secretaryCreateInstructorDayOffAndNotify` | `onRequest` |
| `functions/src/secretary-create-instructor-day-off-and-notify.ts:179` | `secretaryCreateInstructorDayOffAndNotify` | `authorizeTenant` |
| `functions/src/send-farm-day-off-cancellation-emails.ts:121` | `sendFarmDayOffCancellationEmails` | `onRequest` |
| `functions/src/send-farm-day-off-cancellation-emails.ts:146` | `sendFarmDayOffCancellationEmails` | `authorizeTenant + service` |
| `functions/src/syncExternalWaitlist.ts:219` | `syncExternalWaitlist` | `onRequest` |
| `functions/src/syncExternalWaitlist.ts:258` | `syncExternalWaitlist` | `verifyIdToken` |
| `functions/src/tenant-access.ts:63` | `authorizeTenant` | `verifyIdToken` |
| `functions/src/tenant-access.ts:76` | `authorizeTenant` | `resolveTenantAccess` |
| `functions/src/tranzila.ts:219` | `createHostedPaymentUrl` | `onRequest` |
| `functions/src/tranzila.ts:278` | `createHostedPaymentUrl` | `authorizeTenant parent` |
| `functions/src/tranzila.ts:604` | `savePaymentProfileFromTx` | `onRequest` |
| `functions/src/tranzila.ts:622` | `savePaymentProfileFromTx` | `authorizeTenant parent` |
| `functions/src/tranzila.ts:804` | `tranzilaHandshake` | `onRequest` |
| `functions/src/tranzila.ts:825` | `tranzilaHandshake` | `authorizeTenant staff / payment-setup` |
| `functions/src/tranzila.ts:1118` | `chargeSelectedChargesForParent` | `onRequest` |
| `functions/src/tranzila.ts:1162` | `chargeSelectedChargesForParent` | `authorizeTenant parent` |
| `functions/src/tranzila.ts:1460` | `createManualPaymentAndInvoice` | `onRequest` |
| `functions/src/tranzila.ts:1538` | `createManualPaymentAndInvoice` | `authorizeTenant` |
| `functions/src/tranzila.ts:1689` | `chargeSelectedChargesForRider` | `onRequest` |
| `functions/src/tranzila.ts:1726` | `chargeSelectedChargesForRider` | `authorizeTenant` |
| `functions/src/tranzila.ts:2075` | `recordOneTimePayment` | `onRequest` |
| `functions/src/tranzila.ts:2102` | `recordOneTimePayment` | `authorizeTenant` |
| `functions/src/tranzila.ts:2239` | `savePaymentMethod` | `onRequest` |
| `functions/src/tranzila.ts:2279` | `savePaymentMethod` | `authorizeTenant independent / parent` |
| `functions/src/tranzilaInvoices.ts:456` | `ensureTranzilaInvoiceForRiderPayment` | `onRequest` |
| `functions/src/tranzilaInvoices.ts:476` | `ensureTranzilaInvoiceForRiderPayment` | `authorizeTenant` |
| `functions/src/tranzilaInvoices.ts:801` | `ensureTranzilaInvoiceForPayment` | `onRequest` |
| `functions/src/tranzilaInvoices.ts:823` | `ensureTranzilaInvoiceForPayment` | `authorizeTenant` |
| `functions/src/tranzilaInvoices.ts:1517` | `resendParentInvoiceEmails` | `onRequest` |
| `functions/src/tranzilaInvoices.ts:1543` | `resendParentInvoiceEmails` | `authorizeTenant` |

## גישה ישירה לחברויות ולבקשות

| קובץ ושורה | פונקציה | קריאה |
|---|---|---|
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:2133` | `requestMakeupFromSecretary` | `secretarial_requests insert` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:2462` | `submitSingleLessonRequestToSecretary` | `secretarial_requests insert` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:3041` | `selectAndRequestOccupancySlot` | `secretarial_requests insert` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:3726` | `submitSeriesRequestToSecretary` | `secretarial_requests insert` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:3981` | `loadExistingSeriesGateForChild` | `v_secretarial_requests select` |
| `src/app/pages/add-child-wizard/add-child-wizard.component.ts:708` | `completeWizard` | `secretarial_requests insert` |
| `src/app/pages/independent-service-request/independent-service-request.component.ts:320` | `submit` | `secretarial_requests insert` |
| `src/app/pages/parent-children/parent-children.ts:590` | `deleteChild` | `secretarial_requests select` |
| `src/app/pages/parent-children/parent-children.ts:697` | `deleteChild` | `secretarial_requests insert` |
| `src/app/pages/parent-children/parent-children.ts:812` | `cancelDeletionRequest` | `secretarial_requests update` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:1003` | `loadRequestsForRange` | `secretarial_requests select` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:2537` | `hasOverlappingDayOffRequest` | `secretarial_requests select` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:2676` | `saveRangeRequest` | `secretarial_requests insert/select` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:2708` | `saveRangeRequest` | `secretarial_requests update` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:2763` | `setRequestStatus` | `secretarial_requests update/select` |
| `src/app/pages/schedule/parent-schedule/parent-schedule.ts:292` | `loadLessons` | `secretarial_requests select` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:1329` | `loadRequestsForRange` | `secretarial_requests select` |
| `src/app/pages/secretary-instructors/secretary-instructors.component.ts:1438` | `checkIfInstructorExists` | `tenant_users select` |
| `src/app/pages/secretary-instructors/secretary-instructors.component.ts:1506` | `createTenantUserInSupabase` | `tenant_users upsert` |
| `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts:1369` | `getSecretaryEmailsForCurrentTenant` | `tenant_users select` |
| `src/app/pages/secretary-parents/secretary-parents.ts:1056` | `checkIfParentExists` | `tenant_users select` |
| `src/app/pages/secretary-parents/secretary-parents.ts:1100` | `createTenantUserInSupabase` | `tenant_users upsert` |
| `src/app/pages/secretary/secretary-dashboard.ts:133` | `loadPending` | `v_secretarial_requests select` |
| `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts:575` | `approveSelected` | `secretarial_requests update/select` |
| `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts:689` | `rejectSelected` | `secretarial_requests update/select` |
| `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts:864` | `approveSelected` | `secretarial_requests update/select` |
| `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts:974` | `rejectSelected` | `secretarial_requests update/select` |
| `src/app/secretarial-requests-page/secretarial-requests-page.component.ts:529` | `loadRequestsFromDb` | `v_secretarial_requests select` |
| `src/app/secretarial-requests-page/secretarial-requests-page.component.ts:821` | `cancelSelected` | `secretarial_requests update` |
| `src/app/secretarial-requests-page/secretarial-requests-page.component.ts:1641` | `rejectBySystem` | `secretarial_requests update/select` |
| `src/app/secretarial-requests-page/secretarial-requests-page.component.ts:1795` | `fetchDecisionMeta` | `secretarial_requests select` |
| `src/app/services/request-badge.service.ts:44` | `reload` | `v_secretarial_requests select` |
| `src/app/services/request-validation.service.ts:1117` | `fetchFreshRequestRow` | `secretarial_requests select` |
| `src/app/services/request-validation.service.ts:1260` | `checkRequestStillPending` | `secretarial_requests select` |
| `src/app/services/supabase-tenant.service.ts:91` | `resolveRoleAndFarm` | `tenant_users select` |
| `src/app/services/supabaseClient.service.ts:287` | `resolveRoleAndFarm` | `tenant_users select` |
| `src/app/services/supabaseClient.service.ts:572` | `listMembershipsForCurrentUser` | `tenant_users select` |
| `src/app/shared/slider/slider.ts:261` | `loadPendingRequestsCount` | `v_secretarial_requests select` |
| `functions/src/approve-add-child-and-notify.ts:104` | `approveAddChildAndNotify` | `secretarial_requests select` |
| `functions/src/approve-add-child-and-notify.ts:127` | `approveAddChildAndNotify` | `secretarial_requests update/select` |
| `functions/src/approve-add-child-and-notify.ts:150` | `approveAddChildAndNotify` | `secretarial_requests select` |
| `functions/src/approve-instructor-day-off-and-notify.ts:114` | `approveInstructorDayOffAndNotify` | `secretarial_requests select` |
| `functions/src/approve-instructor-day-off-and-notify.ts:171` | `approveInstructorDayOffAndNotify` | `secretarial_requests update/select` |
| `functions/src/approve-remove-child-and-notify.ts:140` | `approveRemoveChildAndNotify` | `secretarial_requests update/select` |
| `functions/src/approveCancelOccurrenceAndNotify.ts:100` | `approveCancelOccurrenceAndNotify` | `secretarial_requests select` |
| `functions/src/approveCancelOccurrenceAndNotify.ts:178` | `approveCancelOccurrenceAndNotify` | `secretarial_requests update/select` |
| `functions/src/approveFillInAndNotify.ts:100` | `approveFillInAndNotify` | `secretarial_requests select` |
| `functions/src/approveFillInAndNotify.ts:274` | `approveFillInAndNotify` | `secretarial_requests update/select` |
| `functions/src/approveMakeupLessonAndNotify.ts:93` | `approveMakeupLessonAndNotify` | `secretarial_requests select` |
| `functions/src/approveMakeupLessonAndNotify.ts:257` | `approveMakeupLessonAndNotify` | `secretarial_requests update/select` |
| `functions/src/auto-reject-and-notify.ts:73` | `autoRejectRequestAndNotify` | `secretarial_requests select` |
| `functions/src/auto-reject-and-notify.ts:92` | `autoRejectRequestAndNotify` | `secretarial_requests update` |
| `functions/src/bereshit-payroll.ts:165` | `resolveTenantAccess` | `tenant_users select` |
| `functions/src/notify-single-lesson-approved.ts:159` | `notifySingleLessonApproved` | `secretarial_requests select` |
| `functions/src/notify-single-lesson-rejected.ts:103` | `notifySingleLessonRejected` | `secretarial_requests select` |
| `functions/src/notifySeriesApproved.ts:110` | `notifySeriesApproved` | `secretarial_requests select` |
| `functions/src/notifySeriesRejected.ts:110` | `notifySeriesRejected` | `secretarial_requests select` |
| `functions/src/parent-messaging-multitenant.ts:59` | `requireSecretary` | `tenant_users select` |
| `functions/src/publicSignup.ts:178` | `publicCreateIndependentSignupRequest` | `secretarial_requests insert/select` |
| `functions/src/publicSignup.ts:317` | `publicCreateParentSignupRequest` | `secretarial_requests insert/select` |
| `functions/src/publicSignup.ts:500` | `approveParentSignupRequest` | `secretarial_requests select` |
| `functions/src/publicSignup.ts:564` | `approveParentSignupRequest` | `tenant_users upsert` |
| `functions/src/publicSignup.ts:596` | `approveParentSignupRequest` | `secretarial_requests update` |
| `functions/src/publicSignup.ts:724` | `rejectParentSignupRequest` | `secretarial_requests select` |
| `functions/src/publicSignup.ts:749` | `rejectParentSignupRequest` | `secretarial_requests update` |
| `functions/src/publicSignup.ts:859` | `approveIndependentSignupRequest` | `secretarial_requests select` |
| `functions/src/publicSignup.ts:964` | `approveIndependentSignupRequest` | `tenant_users upsert` |
| `functions/src/publicSignup.ts:1018` | `approveIndependentSignupRequest` | `secretarial_requests update` |
| `functions/src/publicSignup.ts:1197` | `rejectIndependentSignupRequest` | `secretarial_requests select` |
| `functions/src/publicSignup.ts:1233` | `rejectIndependentSignupRequest` | `secretarial_requests update` |
| `functions/src/reject-add-child-and-notify.ts:105` | `rejectAddChildAndNotify` | `secretarial_requests select` |
| `functions/src/reject-add-child-and-notify.ts:127` | `rejectAddChildAndNotify` | `secretarial_requests update/select` |
| `functions/src/reject-instructor-day-off-and-notify.ts:97` | `rejectInstructorDayOffAndNotify` | `secretarial_requests select` |
| `functions/src/reject-instructor-day-off-and-notify.ts:114` | `rejectInstructorDayOffAndNotify` | `secretarial_requests update/select` |
| `functions/src/rejectCancelOccurrenceAndNotify.ts:90` | `rejectCancelOccurrenceAndNotify` | `secretarial_requests select` |
| `functions/src/rejectCancelOccurrenceAndNotify.ts:115` | `rejectCancelOccurrenceAndNotify` | `secretarial_requests update/select` |
| `functions/src/rejectFillInAndNotify.ts:100` | `rejectFillInAndNotify` | `secretarial_requests select` |
| `functions/src/rejectFillInAndNotify.ts:132` | `rejectFillInAndNotify` | `secretarial_requests update/select` |
| `functions/src/rejectMakeupLessonAndNotify.ts:89` | `rejectMakeupLessonAndNotify` | `secretarial_requests select` |
| `functions/src/rejectMakeupLessonAndNotify.ts:125` | `rejectMakeupLessonAndNotify` | `secretarial_requests update/select` |
| `functions/src/rejectRemoveChildAndNotify.ts:125` | `rejectRemoveChildAndNotify` | `secretarial_requests update/select` |
| `functions/src/rejectRemoveChildAndNotify.ts:144` | `rejectRemoveChildAndNotify` | `secretarial_requests select` |
| `functions/src/rider-service-request-decision.ts:120` | `handleRiderServiceDecision` | `secretarial_requests select` |
| `functions/src/rider-service-request-decision.ts:144` | `handleRiderServiceDecision` | `secretarial_requests update/select` |
| `functions/src/tenant-access.ts:48` | `resolveTenantAccess` | `tenant_users select` |

## קריאות RPC שזוהו, כולל פעולות מחוץ למערכת הבקשות

| קובץ ושורה | פונקציה | קריאה |
|---|---|---|
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:620` | `loadCandidateSlots` | `RPC find_makeup_slots_for_lesson_by_id_number` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:1357` | `loadMakeupCandidatesForChild` | `RPC get_child_makeup_candidates` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:1388` | `loadOccupancyCandidatesForChild` | `RPC get_child_occupancy_candidates` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:1526` | `searchRecurringSlots` | `RPC find_open_ended_series_slots_with_skips` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:1557` | `searchRecurringSlots` | `RPC find_series_slots_with_skips` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:1896` | `createSeriesFromSlot` | `RPC create_series_with_validation` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:2019` | `bookMakeupSlot` | `RPC book_makeup_lesson_with_validation` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:2345` | `createSingleLessonFromSlot` | `RPC create_single_lesson_with_validation` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:2910` | `openOccupancySlotsForCandidate` | `RPC find_makeup_slots_week_to_week` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:3166` | `bookOccupancySlotAsSecretary` | `RPC book_occupancy_lesson_with_validation` |
| `src/app/appointment-scheduler/appointment-scheduler.component.ts:3223` | `requestOccupancyFromSecretary` | `RPC request_occupancy_lesson` |
| `src/app/pages/add-child-wizard/add-child-wizard.component.ts:638` | `completeWizard` | `RPC create_child_terms_requirement` |
| `src/app/pages/add-child-wizard/add-child-wizard.component.ts:762` | `signAndAttachTermsPdfAfterChildInsert` | `RPC sign_child_terms` |
| `src/app/pages/add-child-wizard/add-child-wizard.component.ts:788` | `signAndAttachTermsPdfAfterChildInsert` | `RPC attach_signed_terms_pdf` |
| `src/app/pages/availability-tab/availability-tab.ts:993` | `loadParentsImpactCountOnly` | `RPC get_impacted_lessons_by_availability` |
| `src/app/pages/availability-tab/availability-tab.ts:1278` | `endImpactSeries` | `RPC end_lesson_series` |
| `src/app/pages/availability-tab/availability-tab.ts:1328` | `openImpactMoveSingle` | `RPC find_makeup_slots_for_lesson_by_id_number` |
| `src/app/pages/availability-tab/availability-tab.ts:1410` | `approveImpactMoveConfirm` | `RPC move_lesson_occurrence` |
| `src/app/pages/child-terms-sign/child-terms-sign.component.ts:120` | `signNow` | `RPC sign_child_terms` |
| `src/app/pages/child-terms-sign/child-terms-sign.component.ts:154` | `signNow` | `RPC attach_signed_terms_pdf` |
| `src/app/pages/claims-page/claims-page.component.ts:1657` | `deleteClaimRow` | `RPC delete_lesson_claim_clalit` |
| `src/app/pages/farm-settings/farm-settings.component.ts:1291` | `saveSpecialDay` | `RPC preview_farm_day_off_impact` |
| `src/app/pages/farm-settings/farm-settings.component.ts:1344` | `saveSpecialDay` | `RPC create_farm_day_off_and_cancel_lessons` |
| `src/app/pages/farm-settings/farm-settings.component.ts:2399` | `savePlanPriceVersion` | `RPC create_payment_plan_price_version` |
| `src/app/pages/messages/parent-messages/parent-messages.ts:335` | `submitContact` | `RPC send_parent_contact` |
| `src/app/pages/messages/parent-messages/parent-messages.ts:384` | `loadAnnouncements` | `RPC list_my_parent_announcements` |
| `src/app/pages/monthly-summary/monthly-summary.ts:1996` | `refreshManagement` | `RPC get_farm_management_dashboard` |
| `src/app/pages/monthly-summary/monthly-summary.ts:2166` | `loadManagementBilling` | `RPC get_farm_billing_summary` |
| `src/app/pages/parent-activity-summary/parent-activity-summary.ts:278` | `refresh` | `RPC get_parent_activity_from_view` |
| `src/app/pages/parent-children/parent-children.ts:986` | `loadTermsStatuses` | `RPC get_my_children_terms_status` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:1932` | `saveBreakModal` | `RPC add_one_time_instructor_break` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:1941` | `saveBreakModal` | `RPC shorten_weekly_break_occurrence` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:1950` | `saveBreakModal` | `RPC cancel_break_exception` |
| `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts:1957` | `saveBreakModal` | `RPC cancel_weekly_break_occurrence` |
| `src/app/pages/schedule/parent-schedule/parent-schedule.ts:628` | `handleCancelRequest` | `RPC parent_request_cancel_lesson` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.ts:37` | `childMakeups` | `RPC get_quick_makeup_candidates` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:517` | `loadSlotInfo` | `RPC get_quick_booking_slot_info` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:654` | `createViaSeriesValidation` | `RPC create_quick_series_with_override` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:702` | `createViaSingleValidation` | `RPC create_quick_single_lesson_with_override` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:828` | `loadOccupancyCandidates` | `RPC get_quick_occupancy_candidates` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:939` | `save` | `RPC waitlist_book_matching_series` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:1058` | `save` | `RPC book_quick_makeup_lesson_with_override` |
| `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts:1106` | `save` | `RPC book_quick_occupancy_lesson_with_override` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:856` | `confirmEndSeries` | `RPC end_lesson_series` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:1955` | `saveBreakModal` | `RPC add_one_time_instructor_break` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:1964` | `saveBreakModal` | `RPC shorten_weekly_break_occurrence` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:1973` | `saveBreakModal` | `RPC cancel_break_exception` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:1980` | `saveBreakModal` | `RPC cancel_weekly_break_occurrence` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:3738` | `chooseMoveWholeSeries` | `RPC find_series_slots_with_skips` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:4664` | `autoAssignForCurrentDay` | `RPC auto_assign_horses_and_arenas` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:4795` | `chooseMoveSingleOccurrence` | `RPC find_makeup_slots_week_to_week` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:5188` | `executeMove` | `RPC move_lesson_occurrence` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:5217` | `executeMove` | `RPC move_lesson_series` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:5618` | `confirmDeleteLesson` | `RPC delete_lesson_or_series` |
| `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts:5705` | `getRemainingSeriesLessonsCountForMove` | `RPC count_remaining_series_lessons_for_move` |
| `src/app/pages/secretary-children/secretary-children.component.ts:3173` | `saveSeriesPaymentPlan` | `RPC change_series_payment_plan` |
| `src/app/pages/secretary-children/secretary-children.component.ts:3803` | `confirmSeriesEnd` | `RPC end_lesson_series` |
| `src/app/pages/secretary-children/secretary-children.component.ts:3952` | `saveChildEdits` | `RPC schedule_child_inactivation` |
| `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts:139` | `changeDraftItem` | `RPC [dynamic]` |
| `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts:548` | `recalculateParentCharge` | `RPC recalculate_draft_charge` |
| `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts:774` | `openChargeDetails` | `RPC recalc_charge_amount` |
| `src/app/pages/secretary-parents/secretary-parents.ts:804` | `saveParentEdits` | `RPC schedule_parent_inactivation` |
| `src/app/pages/secretary-rider-billing/rider-additional-charge-dialog.component.ts:114` | `save` | `RPC create_rider_additional_charge_item` |
| `src/app/pages/secretary-rider-billing/rider-credit-dialog.component.ts:122` | `submit` | `RPC create_rider_credit` |
| `src/app/pages/secretary-rider-billing/secretary-rider-billing.component.ts:178` | `runBilling` | `RPC get_unbilled_rider_tasks_for_month` |
| `src/app/pages/secretary-rider-billing/secretary-rider-billing.component.ts:203` | `runBilling` | `RPC run_independent_riders_billing` |
| `src/app/pages/secretary-rider-service-tasks/secretary-rider-service-tasks.ts:279` | `refreshTasks` | `RPC generate_next_rider_service_tasks` |
| `src/app/pages/secretary/secretary.component.ts:112` | `refresh` | `RPC get_enabled_features_for_schema` |
| `src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.ts:230` | `loadDetails` | `RPC get_add_child_request_details` |
| `src/app/secretarial-requests-page/request-add-independent-details/request-add-independent-details.component.ts:175` | `rejectBySystem` | `RPC reject_secretarial_request` |
| `src/app/secretarial-requests-page/request-add-parent-details/request-add-parent-details.component.ts:104` | `rejectBySystem` | `RPC reject_secretarial_request` |
| `src/app/secretarial-requests-page/request-cancel-occurrence-details/request-cancel-occurrence-details.component.ts:97` | `loadDetails` | `RPC get_cancel_occurrence_details` |
| `src/app/secretarial-requests-page/request-instructor-day-off-details/request-instructor-day-off-details.component.ts:247` | `loadImpact` | `RPC get_instructor_day_off_impact` |
| `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts:551` | `approveSelected` | `RPC create_series_with_validation` |
| `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts:971` | `loadExistingParticipants` | `RPC get_series_overlap_participants` |
| `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts:665` | `loadExistingParticipants` | `RPC get_single_lesson_overlap_participants` |
| `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts:843` | `approveSelected` | `RPC create_single_lesson_with_validation` |
| `src/app/services/agreements-admin.service.ts:42` | `createAgreement` | `RPC admin_create_agreement` |
| `src/app/services/agreements-admin.service.ts:57` | `addVersion` | `RPC admin_add_version` |
| `src/app/services/agreements-admin.service.ts:76` | `setTarget` | `RPC admin_set_target` |
| `src/app/services/agreements-admin.service.ts:88` | `publishVersion` | `RPC admin_publish_version` |
| `src/app/services/agreements-admin.service.ts:96` | `archiveAgreement` | `RPC admin_archive_agreement` |
| `src/app/services/agreements.service.ts:22` | `getRequiredForChild` | `RPC get_required_agreements` |
| `src/app/services/booking-data.service.ts:18` | `loadFarmsByRidingType` | `RPC get_farms_with_riding_type` |
| `src/app/services/matching-booking.service.ts:142` | `confirmQueuePriority` | `RPC matching_find_earlier_request` |
| `src/app/services/matching.service.ts:137` | `searchWeeklyMatches` | `RPC matching_weekly_series_candidates` |
| `src/app/services/matching.service.ts:155` | `loadLatestRun` | `RPC matching_load_latest_run` |
| `src/app/services/matching.service.ts:164` | `searchAndSaveRun` | `RPC matching_search_and_save_run` |
| `src/app/services/matching.service.ts:176` | `loadLatestRequestRun` | `RPC matching_load_latest_request_run` |
| `src/app/services/matching.service.ts:191` | `searchAndSaveRequestRun` | `RPC matching_search_and_save_request_run` |
| `src/app/services/payments.service.ts:271` | `getParentChargesSummary` | `RPC get_parent_charges_summary` |
| `src/app/services/payments.service.ts:297` | `chargeSelectedParentCharges` | `RPC charge_selected_parent_charges` |
| `src/app/services/series-requests.service.ts:34` | `approve` | `RPC approve_new_series_request` |
| `src/app/services/series-requests.service.ts:44` | `reject` | `RPC reject_new_series_request` |
| `src/app/services/supabase-tenant.service.ts:274` | `rpcGetRequiredAgreements` | `RPC get_required_agreements` |
| `src/app/services/supabaseClient.service.ts:788` | `rpcGetRequiredAgreements` | `RPC get_required_agreements` |
| `src/app/services/waitlist.service.ts:143` | `addEntry` | `RPC waitlist_add_entry` |
| `src/app/services/waitlist.service.ts:180` | `moveEntry` | `RPC waitlist_move_entry` |
| `src/app/services/waitlist.service.ts:190` | `setPriority` | `RPC waitlist_set_priority` |
| `src/app/services/waitlist.service.ts:199` | `normalize` | `RPC waitlist_normalize_positions` |
| `src/app/services/waitlist.service.ts:230` | `changeWaitlistPriority` | `RPC waitlist_change_priority` |
| `src/app/services/waitlist.service.ts:248` | `reorderWaitlistEntry` | `RPC waitlist_reorder_within_priority` |
| `src/app/services/waitlist.service.ts:266` | `reorderExternalRequest` | `RPC waitlist_reorder_external_request` |
| `src/app/services/waitlist.service.ts:284` | `changeWaitlistStatus` | `RPC waitlist_change_status` |
| `src/app/services/waitlist.service.ts:301` | `deleteWaitlistRequest` | `RPC waitlist_delete_request` |
| `src/app/services/waitlist.service.ts:561` | `updateWaitlistRequest` | `RPC waitlist_update_request` |
| `src/app/services/waitlist.service.ts:751` | `updateExternalRequest` | `RPC waitlist_update_external_request` |
| `src/app/services/waitlist.service.ts:788` | `closeExternalRequest` | `RPC waitlist_close_external_request` |
| `src/app/shared/components/waiting-list-dialog/waiting-list-dialog.ts:938` | `saveWaitingList` | `RPC waitlist_create_request` |
| `src/app/shared/components/waiting-list-dialog/waiting-list-dialog.ts:956` | `saveWaitingList` | `RPC waitlist_get_queue_position` |
| `src/app/shared/slider/slider.ts:333` | `loadEnabledFeatures` | `RPC get_enabled_features_for_schema` |
| `src/app/pages/waitlist/waitlist-board.page.ts:1509` | `refreshDetailsQueuePosition` | `RPC waitlist_get_queue_position` |
| `functions/src/approve-remove-child-and-notify.ts:118` | `approveRemoveChildAndNotify` | `RPC schedule_child_deletion` |
| `functions/src/bereshit-payroll.ts:337` | `rpc` | `RPC [dynamic]` |
| `functions/src/bereshit-payroll.ts:353` | `bereshitPayrollApi` | `RPC payroll_reference_data` |
| `functions/src/bereshit-payroll.ts:512` | `bereshitPayrollApi` | `RPC payroll_candidates` |
| `functions/src/bereshit-payroll.ts:556` | `bereshitPayrollApi` | `RPC payroll_assign_external` |
| `functions/src/bereshit-payroll.ts:575` | `bereshitPayrollApi` | `RPC payroll_month_data` |
| `functions/src/bereshit-payroll.ts:606` | `bereshitPayrollApi` | `RPC payroll_month_data` |
| `functions/src/bereshit-payroll.ts:675` | `bereshitPayrollApi` | `RPC payroll_external_lessons` |
| `functions/src/clalit-claims.ts:369` | `openClaimsClalit` | `RPC open_lesson_claim_clalit` |
| `functions/src/connectHmoForFarm.ts:128` | `connectClalitForFarm` | `RPC upsert_integration_secret` |
| `functions/src/connectHmoForFarm.ts:246` | `connectHmoForFarm` | `RPC upsert_integration_secret` |
| `functions/src/dailyBilling.ts:61` | `runDailyBilling` | `RPC try_acquire_billing_lock` |
| `functions/src/parent-billing-run.ts:55` | `unbilledParents` | `RPC get_unbilled_lessons_for_month` |
| `functions/src/parent-billing-run.ts:73` | `calculateCharge` | `RPC create_monthly_charge_for_parent` |
| `functions/src/parent-billing-run.ts:79` | `calculateCharge` | `RPC create_missing_lessons_charge_for_parent` |
| `functions/src/parent-messaging-multitenant.ts:270` | `publishParentMessage` | `RPC publish_parent_message` |
| `functions/src/processDueChildDeletions.ts:22` | `processDueChildDeletions` | `RPC process_due_child_deletions_all_schemas` |
| `functions/src/rider-service-request-decision.ts:251` | `handleRiderServiceDecision` | `RPC generate_rider_service_tasks_for_service` |
