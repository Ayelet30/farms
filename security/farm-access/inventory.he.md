# מיפוי מקומי לפי סכמה ואובייקט

סדר שלשות ההרשאות הוא anon, authenticated, service_role. המספרים מציינים USAGE ו־SELECT לפני סינון שורות. העמודה האחרונה היא יעד מותנה בהתקנה ובבדיקות. סימן שאלה מציין שחסרה ראיה.

|סכמה|אובייקט|סוג|שימוש|קריאה|RLS / מספר מדיניות קריאה|עקיפת בעלים|סכמה חשופה לפי Data API|יעד בנוסף למשרד מורשה ושירות קיים|
|---|---|---|---|---|---|---|---|---|
|bereshit_farm|children|r|1/1/1|1/1/1|0/3|1|כן|פרטי ילד ורקע רפואי / הורה בעלים או מדריך משויך|
|bereshit_farm|farm_working_hours|r|1/1/1|1/1/1|0/0|1|כן|שעות פתיחה / חבר פעיל|
|bereshit_farm|instructor_weekly_availability|r|1/1/1|1/1/1|0/2|1|כן|זמינות / חבר פעיל, עריכת עצמי מותנית|
|bereshit_farm|instructors|r|1/1/1|1/1/1|0/1|1|כן|פרופיל מדריך / עצמי, ספרייה מצומצמת להזמנה|
|bereshit_farm|lesson_claims|r|1/1/1|1/1/1|0/0|1|כן|תביעות / צוות תביעות|
|bereshit_farm|lesson_notes_simple|r|1/1/1|1/1/1|0/0|1|כן|דיווח / מדריך במופע המדויק|
|bereshit_farm|parent_credits|r|1/1/1|1/1/1|0/0|1|כן|זיכויים / הורה בעלים|
|bereshit_farm|payment_plans|r|1/1/1|1/1/1|0/0|1|כן|מסלולים / חבר פעיל|
|bereshit_farm|riding_types|r|1/1/1|1/1/1|0/0|1|כן|סוגי רכיבה / חבר פעיל, נדרש אימות RPC הזמנה|
|bereshit_farm|secretarial_requests|r|1/1/1|1/1/1|0/0|1|כן|בקשות / יוצר בתפקיד המקורי|
|bereshit_farm|claims_clalit_occurrences_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|bereshit_farm|claims_lessons_clalit_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|bereshit_farm|claims_lessons_maccabi_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|bereshit_farm|claims_lessons_meuhedet_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|bereshit_farm|instructor_break_occurrences|v|1/1/1|1/1/1|0/0|1|כן|הפסקות / חבר פעיל|
|bereshit_farm|lesson_billing_items_with_office_note|v|1/1/1|1/1/1|0/0|1|כן|פריטי חיוב והערות משרד / משרד|
|bereshit_farm|lessons_occurrences|v|1/1/1|1/1/1|0/0|1|כן|מופעים / הורה בעלים או מדריך בפועל|
|bereshit_farm|lessons_occurrences_with_attendance|v|1/1/1|1/1/1|0/0|1|כן|נוכחות / הורה בעלים או מדריך בפועל|
|bereshit_farm|lessons_schedule_view|v|1/1/1|1/1/1|0/0|1|כן|לו״ז / משרד או מדריך בפועל, הערות למשרד|
|bereshit_farm|v_parent_charges|v|1/1/1|1/1/1|0/0|1|כן|חיובים / הורה בעלים|
|good_point_farm|children|r|1/1/1|1/1/1|0/3|1|כן|פרטי ילד ורקע רפואי / הורה בעלים או מדריך משויך|
|good_point_farm|farm_working_hours|r|1/1/1|1/1/1|0/0|1|כן|שעות פתיחה / חבר פעיל|
|good_point_farm|instructor_weekly_availability|r|1/1/1|1/1/1|0/2|1|כן|זמינות / חבר פעיל, עריכת עצמי מותנית|
|good_point_farm|instructors|r|1/1/1|1/1/1|0/1|1|כן|פרופיל מדריך / עצמי, ספרייה מצומצמת להזמנה|
|good_point_farm|lesson_claims|r|1/1/1|1/1/1|0/0|1|כן|תביעות / צוות תביעות|
|good_point_farm|lesson_notes_simple|r|1/1/1|1/1/1|0/0|1|כן|דיווח / מדריך במופע המדויק|
|good_point_farm|parent_credits|r|1/1/1|1/1/1|0/0|1|כן|זיכויים / הורה בעלים|
|good_point_farm|payment_plans|r|1/1/1|1/1/1|0/0|1|כן|מסלולים / חבר פעיל|
|good_point_farm|riding_types|r|1/1/1|1/1/1|0/0|1|כן|סוגי רכיבה / חבר פעיל, נדרש אימות RPC הזמנה|
|good_point_farm|secretarial_requests|r|1/1/1|1/1/1|0/0|1|כן|בקשות / יוצר בתפקיד המקורי|
|good_point_farm|claims_clalit_occurrences_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|good_point_farm|claims_lessons_clalit_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|good_point_farm|claims_lessons_maccabi_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|good_point_farm|claims_lessons_meuhedet_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|good_point_farm|instructor_break_occurrences|v|1/1/1|1/1/1|0/0|1|כן|הפסקות / חבר פעיל|
|good_point_farm|lesson_billing_items_with_office_note|v|1/1/1|1/1/1|0/0|1|כן|פריטי חיוב והערות משרד / משרד|
|good_point_farm|lessons_occurrences|v|1/1/1|1/1/1|0/0|1|כן|מופעים / הורה בעלים או מדריך בפועל|
|good_point_farm|lessons_occurrences_with_attendance|v|1/1/1|1/1/1|0/0|1|כן|נוכחות / הורה בעלים או מדריך בפועל|
|good_point_farm|lessons_schedule_view|v|1/1/1|1/1/1|0/0|1|כן|לו״ז / משרד או מדריך בפועל, הערות למשרד|
|good_point_farm|v_parent_charges|v|1/1/1|1/1/1|0/0|1|כן|חיובים / הורה בעלים|
|moacha_atarim_app|farm_working_hours|r|1/1/1|1/1/1|0/0|1|כן|שעות פתיחה / חבר פעיל|
|moacha_atarim_app|instructor_weekly_availability|r|1/1/1|1/1/1|0/2|1|כן|זמינות / חבר פעיל, עריכת עצמי מותנית|
|moacha_atarim_app|instructors|r|1/1/1|1/1/1|0/1|1|כן|פרופיל מדריך / עצמי, ספרייה מצומצמת להזמנה|
|moacha_atarim_app|lesson_claims|r|1/1/1|1/1/1|0/0|1|כן|תביעות / צוות תביעות|
|moacha_atarim_app|lesson_notes_simple|r|1/1/1|1/1/1|0/0|1|כן|דיווח / מדריך במופע המדויק|
|moacha_atarim_app|parent_credits|r|1/1/1|1/1/1|0/1|1|כן|זיכויים / הורה בעלים|
|moacha_atarim_app|payment_plans|r|1/1/1|1/1/1|0/0|1|כן|מסלולים / חבר פעיל|
|moacha_atarim_app|riding_types|r|1/1/1|1/1/1|0/0|1|כן|סוגי רכיבה / חבר פעיל, נדרש אימות RPC הזמנה|
|moacha_atarim_app|secretarial_requests|r|1/1/1|1/1/1|0/0|1|כן|בקשות / יוצר בתפקיד המקורי|
|moacha_atarim_app|claims_clalit_occurrences_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|moacha_atarim_app|claims_lessons_clalit_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|moacha_atarim_app|claims_lessons_maccabi_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|moacha_atarim_app|claims_lessons_meuhedet_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|moacha_atarim_app|instructor_break_occurrences|v|1/1/1|1/1/1|0/0|1|כן|הפסקות / חבר פעיל|
|moacha_atarim_app|lesson_billing_items_with_office_note|v|1/1/1|1/1/1|0/0|1|כן|פריטי חיוב והערות משרד / משרד|
|moacha_atarim_app|lessons_occurrences|v|1/1/1|1/1/1|0/0|1|כן|מופעים / הורה בעלים או מדריך בפועל|
|moacha_atarim_app|lessons_occurrences_with_attendance|v|1/1/1|1/1/1|0/0|1|כן|נוכחות / הורה בעלים או מדריך בפועל|
|moacha_atarim_app|lessons_schedule_view|v|1/1/1|1/1/1|0/0|1|כן|לו״ז / משרד או מדריך בפועל, הערות למשרד|
|moacha_atarim_app|v_parent_charges|v|1/1/1|1/1/1|0/0|1|כן|חיובים / הורה בעלים|
|raanana_farm|farm_working_hours|r|1/1/1|1/1/1|0/0|1|כן|שעות פתיחה / חבר פעיל|
|raanana_farm|instructor_weekly_availability|r|1/1/1|1/1/1|0/2|1|כן|זמינות / חבר פעיל, עריכת עצמי מותנית|
|raanana_farm|instructors|r|1/1/1|1/1/1|0/1|1|כן|פרופיל מדריך / עצמי, ספרייה מצומצמת להזמנה|
|raanana_farm|lesson_claims|r|1/1/1|1/1/1|0/0|1|כן|תביעות / צוות תביעות|
|raanana_farm|lesson_notes_simple|r|1/1/1|1/1/1|0/0|1|כן|דיווח / מדריך במופע המדויק|
|raanana_farm|parent_credits|r|1/1/1|1/1/1|0/1|1|כן|זיכויים / הורה בעלים|
|raanana_farm|payment_plans|r|1/1/1|1/1/1|0/0|1|כן|מסלולים / חבר פעיל|
|raanana_farm|riding_types|r|1/1/1|1/1/1|0/0|1|כן|סוגי רכיבה / חבר פעיל, נדרש אימות RPC הזמנה|
|raanana_farm|secretarial_requests|r|1/1/1|1/1/1|0/0|1|כן|בקשות / יוצר בתפקיד המקורי|
|raanana_farm|claims_clalit_occurrences_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|raanana_farm|claims_lessons_clalit_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|raanana_farm|claims_lessons_maccabi_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|raanana_farm|claims_lessons_meuhedet_v|v|1/1/1|1/1/1|0/0|1|כן|דיווח לקופה / צוות תביעות|
|raanana_farm|lesson_billing_items_with_office_note|v|1/1/1|1/1/1|0/0|1|כן|פריטי חיוב והערות משרד / משרד|
|raanana_farm|lessons_occurrences|v|1/1/1|1/1/1|0/0|1|כן|מופעים / הורה בעלים או מדריך בפועל|
|raanana_farm|lessons_occurrences_with_attendance|v|1/1/1|1/1/1|0/0|1|כן|נוכחות / הורה בעלים או מדריך בפועל|
|raanana_farm|lessons_schedule_view|v|1/1/1|1/1/1|0/0|1|כן|לו״ז / משרד או מדריך בפועל, הערות למשרד|
|raanana_farm|v_parent_charges|v|1/1/1|1/1/1|0/0|1|כן|חיובים / הורה בעלים|
|toranto_farm|riding_types|r|1/1/0|1/1/0|0/0|1|כן|סוגי רכיבה / חבר פעיל, נדרש אימות RPC הזמנה|
|toranto_farm|lessons_occurrences|v|1/1/0|1/1/0|0/0|1|כן|מופעים / הורה בעלים או מדריך בפועל|

## פונקציות בקטלוג

הרשאות EXECUTE לפי אותו סדר. הגדרת search_path נבחנת בנפרד עבור כל חתימה.

|חתימה|בעלים מואצל|הרצה|נתיב מקובע|
|---|---|---|---|
|bereshit_farm.get_farm_billing_summary(p_year integer)|0|0/1/1|1|
|bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)|0|0/1/1|1|
|bereshit_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)|0|1/1/1|0|
|bereshit_farm.my_completed_intakes()|1|0/1/0|1|
|bereshit_farm.my_instructor_intakes()|1|0/1/0|1|
|bereshit_farm.payroll_assign_external(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone, p_external uuid, p_items jsonb, p_actor text)|0|0/0/1|?|
|bereshit_farm.payroll_cancel_for_dayoff(p_instructor text, p_lesson uuid, p_date date, p_note text)|0|0/0/1|?|
|bereshit_farm.payroll_candidates(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone)|0|0/0/1|?|
|bereshit_farm.payroll_claim_mails()|0|0/0/1|?|
|bereshit_farm.payroll_external_lessons(p_external uuid)|0|0/0/1|1|
|bereshit_farm.payroll_month_data(p_month date)|0|0/0/1|1|
|bereshit_farm.payroll_reference_data()|0|0/0/1|1|
|bereshit_farm.secretary_children_page(p_request jsonb)|0|0/1/0|1|
|bereshit_farm.validate_payroll_type_rule()|0|0/0/1|?|
|good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)|0|0/1/1|1|
|good_point_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)|0|1/1/1|0|
|good_point_farm.my_completed_intakes()|1|0/1/0|1|
|good_point_farm.my_instructor_intakes()|1|0/1/0|1|
|good_point_farm.secretary_children_page(p_request jsonb)|0|0/1/0|1|
|moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)|0|0/1/1|1|
|moacha_atarim_app.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)|0|1/1/1|0|
|moacha_atarim_app.my_completed_intakes()|1|0/1/1|1|
|moacha_atarim_app.my_instructor_intakes()|1|0/1/1|1|
|moacha_atarim_app.validate_payroll_type_rule()|0|1/1/1|?|
|public.get_enabled_features_for_schema(p_schema_name text)|1|1/1/1|1|
|raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)|0|0/1/1|1|
|raanana_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)|0|1/1/1|0|
|raanana_farm.my_completed_intakes()|1|0/1/0|1|
|raanana_farm.my_instructor_intakes()|1|0/1/0|1|
|raanana_farm.secretary_children_page(p_request jsonb)|0|0/1/0|1|
|toranto_farm.secretary_children_page(p_request jsonb)|0|0/1/0|1|

## תלויות ישירות ומועמדות לבדיקה

סריקה סטטית של שמות ומחרוזות, כולל SQL מקומי. אזכור עשוי להיות גם מפתח ממשק או קוד היסטורי. שאילתות דינמיות דורשות בדיקה נוספת. תלויות SQL מהקטלוג רשומות לפי סכמה. אין כאן גופי פונקציות או נתוני משתמשים.

## מקורות התצוגות לפי הקטלוג

- bereshit_farm.claims_clalit_occurrences_v — bereshit_farm.lessons_occurrences_with_attendance, bereshit_farm.payment_plans, bereshit_farm.funding_sources, bereshit_farm.lesson_claims, bereshit_farm.children, bereshit_farm.instructors
- bereshit_farm.claims_lessons_clalit_v — bereshit_farm.lessons_occurrences_with_attendance, bereshit_farm.payment_plans, bereshit_farm.funding_sources, bereshit_farm.lesson_claims, bereshit_farm.instructors, bereshit_farm.children
- bereshit_farm.claims_lessons_maccabi_v — bereshit_farm.automation_jobs, bereshit_farm.lessons_occurrences_with_attendance, bereshit_farm.payment_plans, bereshit_farm.funding_sources, bereshit_farm.lesson_claims, bereshit_farm.instructors, bereshit_farm.children
- bereshit_farm.claims_lessons_meuhedet_v — bereshit_farm.lessons_occurrences_with_attendance, bereshit_farm.payment_plans, bereshit_farm.funding_sources, bereshit_farm.lesson_claims, bereshit_farm.instructors, bereshit_farm.children
- bereshit_farm.instructor_break_occurrences — bereshit_farm.instructor_weekly_availability, bereshit_farm.riding_types, bereshit_farm.instructor_break_exceptions
- bereshit_farm.lesson_billing_items_with_office_note — חסרה הגדרה מלאה
- bereshit_farm.lessons_occurrences — bereshit_farm.day_name_to_offset, bereshit_farm.lessons, bereshit_farm.lesson_occurrence_exceptions, bereshit_farm.lesson_occurrence_changes, bereshit_farm.instructors, bereshit_farm.get_lesson_payment_plan_id, bereshit_farm.get_lesson_effective_price_agorot, bereshit_farm.farm_days_off
- bereshit_farm.lessons_occurrences_with_attendance — bereshit_farm.lessons_occurrences, bereshit_farm.lesson_attendance
- bereshit_farm.lessons_schedule_view — bereshit_farm.child_status, bereshit_farm.lessons_occurrences, bereshit_farm.lessons, bereshit_farm.children, bereshit_farm.instructors, bereshit_farm.riding_types
- bereshit_farm.v_parent_charges — bereshit_farm.lesson_billing_items, bereshit_farm.payments, bereshit_farm.parent_credits, bereshit_farm.lesson_billing_items_with_office_note, bereshit_farm.charges, bereshit_farm.parents
- good_point_farm.claims_clalit_occurrences_v — good_point_farm.lessons_occurrences_with_attendance, good_point_farm.payment_plans, good_point_farm.funding_sources, good_point_farm.lesson_claims, good_point_farm.children, good_point_farm.instructors
- good_point_farm.claims_lessons_clalit_v — good_point_farm.lessons_occurrences_with_attendance, good_point_farm.payment_plans, good_point_farm.funding_sources, good_point_farm.lesson_claims, good_point_farm.instructors, good_point_farm.children
- good_point_farm.claims_lessons_maccabi_v — good_point_farm.automation_jobs, good_point_farm.lessons_occurrences_with_attendance, good_point_farm.payment_plans, good_point_farm.funding_sources, good_point_farm.lesson_claims, good_point_farm.instructors, good_point_farm.children
- good_point_farm.claims_lessons_meuhedet_v — good_point_farm.lessons_occurrences_with_attendance, good_point_farm.payment_plans, good_point_farm.funding_sources, good_point_farm.lesson_claims, good_point_farm.instructors, good_point_farm.children
- good_point_farm.instructor_break_occurrences — good_point_farm.instructor_weekly_availability, good_point_farm.riding_types, good_point_farm.instructor_break_exceptions
- good_point_farm.lesson_billing_items_with_office_note — חסרה הגדרה מלאה
- good_point_farm.lessons_occurrences — good_point_farm.day_name_to_offset, good_point_farm.lessons, good_point_farm.lesson_occurrence_exceptions, good_point_farm.lesson_occurrence_changes, good_point_farm.instructors, good_point_farm.get_lesson_payment_plan_id, good_point_farm.get_lesson_effective_price_agorot, good_point_farm.farm_days_off
- good_point_farm.lessons_occurrences_with_attendance — good_point_farm.lessons_occurrences, good_point_farm.lesson_attendance
- good_point_farm.lessons_schedule_view — good_point_farm.child_status, good_point_farm.lessons_occurrences, good_point_farm.lessons, good_point_farm.children, good_point_farm.instructors, good_point_farm.riding_types
- good_point_farm.v_parent_charges — good_point_farm.lesson_billing_items, good_point_farm.payments, good_point_farm.parent_credits, good_point_farm.lesson_billing_items_with_office_note, good_point_farm.charges, good_point_farm.parents
- moacha_atarim_app.claims_clalit_occurrences_v — moacha_atarim_app.lessons_occurrences_with_attendance, moacha_atarim_app.payment_plans, moacha_atarim_app.funding_sources, moacha_atarim_app.lesson_claims, moacha_atarim_app.children, moacha_atarim_app.instructors
- moacha_atarim_app.claims_lessons_clalit_v — moacha_atarim_app.lessons_occurrences_with_attendance, moacha_atarim_app.payment_plans, moacha_atarim_app.funding_sources, moacha_atarim_app.lesson_claims, moacha_atarim_app.instructors, moacha_atarim_app.children
- moacha_atarim_app.claims_lessons_maccabi_v — moacha_atarim_app.automation_jobs, moacha_atarim_app.lessons_occurrences_with_attendance, moacha_atarim_app.payment_plans, moacha_atarim_app.funding_sources, moacha_atarim_app.lesson_claims, moacha_atarim_app.instructors, moacha_atarim_app.children
- moacha_atarim_app.claims_lessons_meuhedet_v — moacha_atarim_app.lessons_occurrences_with_attendance, moacha_atarim_app.payment_plans, moacha_atarim_app.funding_sources, moacha_atarim_app.lesson_claims, moacha_atarim_app.instructors, moacha_atarim_app.children
- moacha_atarim_app.instructor_break_occurrences — moacha_atarim_app.instructor_weekly_availability, moacha_atarim_app.riding_types, moacha_atarim_app.instructor_break_exceptions
- moacha_atarim_app.lesson_billing_items_with_office_note — חסרה הגדרה מלאה
- moacha_atarim_app.lessons_occurrences — moacha_atarim_app.day_name_to_offset, moacha_atarim_app.lessons, moacha_atarim_app.lesson_occurrence_exceptions, moacha_atarim_app.lesson_occurrence_changes, moacha_atarim_app.instructors, moacha_atarim_app.get_lesson_payment_plan_id, moacha_atarim_app.get_lesson_effective_price_agorot, moacha_atarim_app.farm_days_off
- moacha_atarim_app.lessons_occurrences_with_attendance — moacha_atarim_app.lessons_occurrences, moacha_atarim_app.lesson_attendance
- moacha_atarim_app.lessons_schedule_view — moacha_atarim_app.child_status, moacha_atarim_app.lessons_occurrences, moacha_atarim_app.lessons, moacha_atarim_app.children, moacha_atarim_app.instructors, moacha_atarim_app.riding_types
- moacha_atarim_app.v_parent_charges — moacha_atarim_app.lesson_billing_items, moacha_atarim_app.payments, moacha_atarim_app.parent_credits, moacha_atarim_app.lesson_billing_items_with_office_note, moacha_atarim_app.charges, moacha_atarim_app.parents
- raanana_farm.claims_clalit_occurrences_v — raanana_farm.lessons_occurrences_with_attendance, raanana_farm.payment_plans, raanana_farm.funding_sources, raanana_farm.lesson_claims, raanana_farm.children, raanana_farm.instructors
- raanana_farm.claims_lessons_clalit_v — raanana_farm.lessons_occurrences_with_attendance, raanana_farm.payment_plans, raanana_farm.funding_sources, raanana_farm.lesson_claims, raanana_farm.instructors, raanana_farm.children
- raanana_farm.claims_lessons_maccabi_v — raanana_farm.automation_jobs, raanana_farm.lessons_occurrences_with_attendance, raanana_farm.payment_plans, raanana_farm.funding_sources, raanana_farm.lesson_claims, raanana_farm.instructors, raanana_farm.children
- raanana_farm.claims_lessons_meuhedet_v — raanana_farm.lessons_occurrences_with_attendance, raanana_farm.payment_plans, raanana_farm.funding_sources, raanana_farm.lesson_claims, raanana_farm.instructors, raanana_farm.children
- raanana_farm.lesson_billing_items_with_office_note — חסרה הגדרה מלאה
- raanana_farm.lessons_occurrences — raanana_farm.day_name_to_offset, raanana_farm.lessons, raanana_farm.lesson_occurrence_exceptions, raanana_farm.lesson_occurrence_changes, raanana_farm.instructors, raanana_farm.get_lesson_payment_plan_id, raanana_farm.get_lesson_effective_price_agorot, raanana_farm.farm_days_off
- raanana_farm.lessons_occurrences_with_attendance — raanana_farm.lessons_occurrences, raanana_farm.lesson_attendance
- raanana_farm.lessons_schedule_view — raanana_farm.child_status, raanana_farm.lessons_occurrences, raanana_farm.lessons, raanana_farm.children, raanana_farm.instructors, raanana_farm.riding_types
- raanana_farm.v_parent_charges — raanana_farm.lesson_billing_items, raanana_farm.payments, raanana_farm.parent_credits, raanana_farm.lesson_billing_items_with_office_note, raanana_farm.charges, raanana_farm.parents
- toranto_farm.lessons_occurrences — toranto_farm.day_name_to_offset, toranto_farm.lessons

## אזכורים בקוד


### children

- `src/app/app.routes.ts#L68,207,209`
- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L1446`
- `src/app/custom-widget/schedule/schedule.ts#L1919`
- `src/app/pages/add-child-wizard/add-child-wizard.component.ts#L592,623`
- `src/app/pages/claims-page/claims-page.component.ts#L787`
- `src/app/pages/instructor-dashboard/dashboard-data.ts#L77`
- `src/app/pages/monthly-summary/control-center.ts#L9,23,29,39,166`
- `src/app/pages/monthly-summary/monthly-summary.ts#L1514`
- `src/app/pages/Notes/note.component.ts#L742,1645`
- `src/app/pages/parent-children/parent-children.ts#L39,42,43,281,624,800`
- `src/app/pages/parent-details/parent-details.ts#L113,124`
- `src/app/pages/parent-intakes/parent-intakes.ts#L165,169,184`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L289,292,890`
- `src/app/pages/schedule/parent-schedule/parent-schedule.ts#L103,199,363,364`
- `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1035`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L2235,2240,2518,2915`
- `src/app/pages/secretary-children/secretary-children.component.ts#L226,240,241,1214,2257,2493,3683,3879`
- `src/app/pages/secretary-offers-management/secretary-offers-management.ts#L665`
- `src/app/pages/secretary-parent-billing/additional-charge-dialog.component.ts#L59,87`
- `src/app/pages/secretary-parent-billing/billing-list.ts#L108`
- `src/app/pages/secretary-parent-billing/collection-preview.ts#L34,64`
- `src/app/pages/secretary-parent-billing/credit-dialog.component.ts#L54,82`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L1127,1855,1874,1926,2116`
- `src/app/pages/secretary-parents/secretary-parents.ts#L484,488,1460,1507,1646`
- `src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.ts#L99`
- `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts#L225,1063`
- `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts#L420,460`
- `src/app/services/matching-booking.service.ts#L466,512,525`
- `src/app/services/request-validation.service.ts#L832`
- `src/app/services/supabase-tenant.service.ts#L262`
- `src/app/services/supabaseClient.service.ts#L709,737`
- `src/app/services/waitlist.service.ts#L139,386,428`
- `src/app/shared/slider/slider.ts#L158,185`
- `src/app/waitlist/waitlist-board.page.ts#L803,906`
- `src/assets/nagishli.js#L115,121,128,134,139,143,144,152,155,168,169,176,194,199,268,269,421,422,423,424,425,426,427,428,429,430,432,438,439,441,442,453,454,457,459,460,461,462,464,465,500,504,505,506,507,508,509,511,512,514,515,516,517,518,519`
- `functions/src/approve-add-child-and-notify.ts#L144,192,249`
- `functions/src/approve-instructor-day-off-and-notify.ts#L227`
- `functions/src/approve-remove-child-and-notify.ts#L157`
- `functions/src/approveCancelOccurrenceAndNotify.ts#L190`
- `functions/src/approveFillInAndNotify.ts#L297`
- `functions/src/approveMakeupLessonAndNotify.ts#L270`
- `functions/src/auto-reject-and-notify.ts#L170`
- `functions/src/automation/clalitjobs.ts#L79,104,266`
- `functions/src/bereshit-payroll.ts#L609,612`
- `functions/src/deactivate-instructor-and-cancel-future-lessons.ts#L168`
- `functions/src/notify-availability-lesson-action.ts#L129`
- `functions/src/notify-single-lesson-approved.ts#L185`
- `functions/src/notify-single-lesson-rejected.ts#L131`
- `functions/src/notifyParentOffer.ts#L229`
- `functions/src/notifySeriesApproved.ts#L139`
- `functions/src/notifySeriesRejected.ts#L142`
- `functions/src/parent-messaging-audience-multitenant.ts#L110`
- `functions/src/parent-messaging-audience.ts#L111`
- `functions/src/payroll-engine.ts#L290,931,947,948`
- `functions/src/preview-instructor-deactivation-impact.ts#L146`
- `functions/src/reject-add-child-and-notify.ts#L144,151`
- `functions/src/rejectCancelOccurrenceAndNotify.ts#L129`
- `functions/src/rejectFillInAndNotify.ts#L155`
- `functions/src/rejectMakeupLessonAndNotify.ts#L138`
- `functions/src/rejectRemoveChildAndNotify.ts#L154,165`
- `functions/src/secretary-cancel-occurrence-and-notify.ts#L159`
- `functions/src/secretary-create-instructor-day-off-and-notify.ts#L315`
- `functions/src/tranzilaInvoices.ts#L1128,1132,1492`
- `sql/bereshit-monthly-billing.preflight.select.sql#L69`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L26`
- `sql/bereshit-preview-check.select.sql#L10`
- `sql/build-intake-install.cjs#L33,42`
- `sql/child-lesson-receipts.sql#L24`
- `sql/control-center-verify.sql#L24,35`
- `sql/control-center.sql#L38,46,117,129,132`
- `sql/fix-moacha-clalit-view.sql#L34`
- `sql/install-intakes-all-farms.sql#L31,40,75,135,177,180,199,235,265,314,383,400,413,489,726,739,846,1104,1217,1231,1248,1319,1389,1652,1696`
- `sql/install-management-dashboard.sql#L181,703,809`
- `sql/instructor-intakes.sql#L38,51,158`
- `sql/parent-intake-drafts.sql#L20,34,51`
- `sql/parent-intakes.sql#L20,80,122,125,144`
- `sql/reopen-intakes.sql#L30,100`
- `sql/secretary-children-page.sql#L10,54,59,78,133,186,200`
- `sql/secretary-edit-intakes.sql#L161,205`
- `sql/secretary-intakes.sql#L41,58,71,147`
- `sql/split-intake-versions.sql#L175`
- `sql/submit-parent-intake.sql#L12,42`
- `sql/view-parent-intake.sql#L16`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.my_completed_intakes()
- SQL • bereshit_farm.my_instructor_intakes()
- SQL • bereshit_farm.secretary_children_page(p_request jsonb)
- SQL • bereshit_farm.claims_clalit_occurrences_v
- SQL • bereshit_farm.claims_lessons_clalit_v
- SQL • bereshit_farm.claims_lessons_maccabi_v
- SQL • bereshit_farm.claims_lessons_meuhedet_v
- SQL • bereshit_farm.lessons_schedule_view
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.my_completed_intakes()
- SQL • good_point_farm.my_instructor_intakes()
- SQL • good_point_farm.secretary_children_page(p_request jsonb)
- SQL • good_point_farm.claims_clalit_occurrences_v
- SQL • good_point_farm.claims_lessons_clalit_v
- SQL • good_point_farm.claims_lessons_maccabi_v
- SQL • good_point_farm.claims_lessons_meuhedet_v
- SQL • good_point_farm.lessons_schedule_view
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.my_completed_intakes()
- SQL • moacha_atarim_app.my_instructor_intakes()
- SQL • moacha_atarim_app.claims_clalit_occurrences_v
- SQL • moacha_atarim_app.claims_lessons_clalit_v
- SQL • moacha_atarim_app.claims_lessons_maccabi_v
- SQL • moacha_atarim_app.claims_lessons_meuhedet_v
- SQL • moacha_atarim_app.lessons_schedule_view
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.my_completed_intakes()
- SQL • raanana_farm.my_instructor_intakes()
- SQL • raanana_farm.secretary_children_page(p_request jsonb)
- SQL • raanana_farm.claims_clalit_occurrences_v
- SQL • raanana_farm.claims_lessons_clalit_v
- SQL • raanana_farm.claims_lessons_maccabi_v
- SQL • raanana_farm.claims_lessons_meuhedet_v
- SQL • raanana_farm.lessons_schedule_view
- SQL • toranto_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.create_child_special_charge_state_on_insert()
- DB • bereshit_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • bereshit_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)
- DB • bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • bereshit_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • bereshit_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • bereshit_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • bereshit_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • bereshit_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • bereshit_farm.get_add_child_request_details(p_request_id uuid)
- DB • bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • bereshit_farm.get_conflicting_parents(p_instructor_id text)
- DB • bereshit_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • bereshit_farm.get_my_children_terms_status()
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_parent_intake_questions(p_intake uuid)
- DB • bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • bereshit_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_submitted_parent_intake_ids()
- DB • bereshit_farm.get_unbilled_lessons_for_month(p_month date)
- DB • bereshit_farm.invoice_transition(p_actor text, p_payment uuid, p_version text, p_op text, p_child uuid, p_data jsonb)
- DB • bereshit_farm.is_my_child(p_child_id uuid)
- DB • bereshit_farm.is_parent_of_child(p_child_id uuid)
- DB • bereshit_farm.my_completed_intakes()
- DB • bereshit_farm.my_instructor_intakes()
- DB • bereshit_farm.my_parent_draft_ids()
- DB • bereshit_farm.my_pending_intake_names()
- DB • bereshit_farm.notify_add_child_approved(p_request_id uuid)
- DB • bereshit_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • bereshit_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • bereshit_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • bereshit_farm.open_parent_intake(p_intake uuid)
- DB • bereshit_farm.payroll_assign_external(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone, p_external uuid, p_items jsonb, p_actor text)
- DB • bereshit_farm.payroll_candidates(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.process_due_child_deletions()
- DB • bereshit_farm.process_scheduled_inactivations()
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.reopen_intake(p_intake uuid, p_section text)
- DB • bereshit_farm.request_parent_intake(p_child uuid)
- DB • bereshit_farm.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)
- DB • bereshit_farm.schedule_child_deletion(p_child_id uuid)
- DB • bereshit_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • bereshit_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • bereshit_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • bereshit_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.secretary_intake_overview()
- DB • bereshit_farm.secretary_response_form(p_intake uuid, p_section text)
- DB • bereshit_farm.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)
- DB • bereshit_farm.submit_parent_intake(p_intake uuid, p_answers jsonb)
- DB • bereshit_farm.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • bereshit_farm.charge_details_with_office_note
- DB • bereshit_farm.claims_clalit_occurrences_v
- DB • bereshit_farm.claims_lessons_clalit_v
- DB • bereshit_farm.claims_lessons_maccabi_v
- DB • bereshit_farm.claims_lessons_meuhedet_v
- DB • bereshit_farm.lesson_billing_items_with_office_note
- DB • bereshit_farm.lessons_schedule_view
- DB • bereshit_farm.lessons_schedule_view_core
- DB • bereshit_farm.lessons_with_children
- DB • bereshit_farm.v_child_approval_balances
- DB • bereshit_farm.v_secretarial_requests
- DB • good_point_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.create_child_special_charge_state_on_insert()
- DB • good_point_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • good_point_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • good_point_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • good_point_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • good_point_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • good_point_farm.get_add_child_request_details(p_request_id uuid)
- DB • good_point_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • good_point_farm.get_conflicting_parents(p_instructor_id text)
- DB • good_point_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • good_point_farm.get_my_children_terms_status()
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_parent_intake_questions(p_intake uuid)
- DB • good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • good_point_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_submitted_parent_intake_ids()
- DB • good_point_farm.get_unbilled_lessons_for_month(p_month date)
- DB • good_point_farm.is_my_child(p_child_id uuid)
- DB • good_point_farm.is_parent_of_child(p_child_id uuid)
- DB • good_point_farm.my_completed_intakes()
- DB • good_point_farm.my_instructor_intakes()
- DB • good_point_farm.my_parent_draft_ids()
- DB • good_point_farm.my_pending_intake_names()
- DB • good_point_farm.notify_add_child_approved(p_request_id uuid)
- DB • good_point_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • good_point_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • good_point_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • good_point_farm.open_parent_intake(p_intake uuid)
- DB • good_point_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.process_due_child_deletions()
- DB • good_point_farm.process_scheduled_inactivations()
- DB • good_point_farm.reopen_intake(p_intake uuid, p_section text)
- DB • good_point_farm.request_parent_intake(p_child uuid)
- DB • good_point_farm.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)
- DB • good_point_farm.schedule_child_deletion(p_child_id uuid)
- DB • good_point_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • good_point_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • good_point_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • good_point_farm.secretary_children_page(p_request jsonb)
- DB • good_point_farm.secretary_intake_overview()
- DB • good_point_farm.secretary_response_form(p_intake uuid, p_section text)
- DB • good_point_farm.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)
- DB • good_point_farm.submit_parent_intake(p_intake uuid, p_answers jsonb)
- DB • good_point_farm.charge_details_with_office_note
- DB • good_point_farm.claims_clalit_occurrences_v
- DB • good_point_farm.claims_lessons_clalit_v
- DB • good_point_farm.claims_lessons_maccabi_v
- DB • good_point_farm.claims_lessons_meuhedet_v
- DB • good_point_farm.lesson_billing_items_with_office_note
- DB • good_point_farm.lessons_schedule_view
- DB • good_point_farm.lessons_schedule_view_core
- DB • good_point_farm.lessons_with_children
- DB • good_point_farm.v_child_approval_balances
- DB • good_point_farm.v_secretarial_requests
- DB • moacha_atarim_app.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.create_child_special_charge_state_on_insert()
- DB • moacha_atarim_app.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • moacha_atarim_app.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • moacha_atarim_app.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • moacha_atarim_app.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • moacha_atarim_app.get_add_child_request_details(p_request_id uuid)
- DB • moacha_atarim_app.get_affected_parents(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)
- DB • moacha_atarim_app.get_conflicting_parents(p_instructor_id text)
- DB • moacha_atarim_app.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_instructor_day_off_impact(p_request_id uuid)
- DB • moacha_atarim_app.get_my_children_terms_status()
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_parent_intake_questions(p_intake uuid)
- DB • moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • moacha_atarim_app.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_submitted_parent_intake_ids()
- DB • moacha_atarim_app.get_unbilled_lessons_for_month(p_month date)
- DB • moacha_atarim_app.is_my_child(p_child_id uuid)
- DB • moacha_atarim_app.is_parent_of_child(p_child_id uuid)
- DB • moacha_atarim_app.matching_find_earlier_request(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text)
- DB • moacha_atarim_app.matching_internal_active_requests()
- DB • moacha_atarim_app.matching_weekly_series_candidates(p_from_date date, p_initial_search_days integer, p_request_id uuid)
- DB • moacha_atarim_app.my_completed_intakes()
- DB • moacha_atarim_app.my_instructor_intakes()
- DB • moacha_atarim_app.my_parent_draft_ids()
- DB • moacha_atarim_app.my_pending_intake_names()
- DB • moacha_atarim_app.notify_add_child_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • moacha_atarim_app.notify_instructor_day_off_approved(p_request_id uuid)
- DB • moacha_atarim_app.open_parent_intake(p_intake uuid)
- DB • moacha_atarim_app.parent_offer_book(p_offer_id uuid, p_payment_plan_id uuid, p_confirmed_earlier_request_ids uuid[], p_payment_docs_url text)
- DB • moacha_atarim_app.parent_offer_book(p_offer_id uuid, p_payment_plan_id uuid, p_confirmed_earlier_request_ids uuid[], p_payment_docs_url text, p_series_start_date date)
- DB • moacha_atarim_app.parent_offer_check_booking(p_offer_id uuid)
- DB • moacha_atarim_app.parent_offer_check_booking(p_offer_id uuid, p_series_start_date date)
- DB • moacha_atarim_app.parent_offer_prepare_booking(p_offer_id uuid)
- DB • moacha_atarim_app.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.process_due_child_deletions()
- DB • moacha_atarim_app.process_scheduled_inactivations()
- DB • moacha_atarim_app.reopen_intake(p_intake uuid, p_section text)
- DB • moacha_atarim_app.request_parent_intake(p_child uuid)
- DB • moacha_atarim_app.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)
- DB • moacha_atarim_app.schedule_child_deletion(p_child_id uuid)
- DB • moacha_atarim_app.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • moacha_atarim_app.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • moacha_atarim_app.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • moacha_atarim_app.secretary_intake_overview()
- DB • moacha_atarim_app.secretary_response_form(p_intake uuid, p_section text)
- DB • moacha_atarim_app.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)
- DB • moacha_atarim_app.submit_parent_intake(p_intake uuid, p_answers jsonb)
- DB • moacha_atarim_app.waitlist_book_matching_series(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text, p_payment_plan_id uuid, p_payment_docs_url text)
- DB • moacha_atarim_app.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • moacha_atarim_app.charge_details_with_office_note
- DB • moacha_atarim_app.claims_clalit_occurrences_v
- DB • moacha_atarim_app.claims_lessons_clalit_v
- DB • moacha_atarim_app.claims_lessons_maccabi_v
- DB • moacha_atarim_app.claims_lessons_meuhedet_v
- DB • moacha_atarim_app.lesson_billing_items_with_office_note
- DB • moacha_atarim_app.lessons_schedule_view
- DB • moacha_atarim_app.lessons_with_children
- DB • moacha_atarim_app.v_child_approval_balances
- DB • moacha_atarim_app.v_secretarial_requests
- DB • public.lessons_with_children
- DB • raanana_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.create_child_special_charge_state_on_insert()
- DB • raanana_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • raanana_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • raanana_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • raanana_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • raanana_farm.get_add_child_request_details(p_request_id uuid)
- DB • raanana_farm.get_affected_parents(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • raanana_farm.get_conflicting_parents(p_instructor_id text)
- DB • raanana_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • raanana_farm.get_my_children_terms_status()
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_parent_intake_questions(p_intake uuid)
- DB • raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • raanana_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_submitted_parent_intake_ids()
- DB • raanana_farm.get_unbilled_lessons_for_month(p_month date)
- DB • raanana_farm.is_my_child(p_child_id uuid)
- DB • raanana_farm.is_parent_of_child(p_child_id uuid)
- DB • raanana_farm.my_completed_intakes()
- DB • raanana_farm.my_instructor_intakes()
- DB • raanana_farm.my_parent_draft_ids()
- DB • raanana_farm.my_pending_intake_names()
- DB • raanana_farm.notify_add_child_approved(p_request_id uuid)
- DB • raanana_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • raanana_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • raanana_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • raanana_farm.open_parent_intake(p_intake uuid)
- DB • raanana_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.process_due_child_deletions()
- DB • raanana_farm.process_scheduled_inactivations()
- DB • raanana_farm.reopen_intake(p_intake uuid, p_section text)
- DB • raanana_farm.request_parent_intake(p_child uuid)
- DB • raanana_farm.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)
- DB • raanana_farm.schedule_child_deletion(p_child_id uuid)
- DB • raanana_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • raanana_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • raanana_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • raanana_farm.secretary_children_page(p_request jsonb)
- DB • raanana_farm.secretary_intake_overview()
- DB • raanana_farm.secretary_response_form(p_intake uuid, p_section text)
- DB • raanana_farm.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)
- DB • raanana_farm.submit_parent_intake(p_intake uuid, p_answers jsonb)
- DB • raanana_farm.charge_details_with_office_note
- DB • raanana_farm.claims_clalit_occurrences_v
- DB • raanana_farm.claims_lessons_clalit_v
- DB • raanana_farm.claims_lessons_maccabi_v
- DB • raanana_farm.claims_lessons_meuhedet_v
- DB • raanana_farm.lesson_billing_items_with_office_note
- DB • raanana_farm.lessons_schedule_view
- DB • raanana_farm.lessons_with_children
- DB • raanana_farm.v_child_approval_balances
- DB • raanana_farm.v_secretarial_requests
- DB • toranto_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids uuid[])
- DB • toranto_farm.secretary_children_page(p_request jsonb)

### claims_clalit_occurrences_v


### claims_lessons_clalit_v

- `src/app/pages/claims-page/claim-backlog.ts#L7`
- `functions/src/automation/clalit-corrections.ts#L75`
- `functions/src/automation/clalit-rejections.server.ts#L211`
- `functions/src/automation/clalitjobs.ts#L264`
- `sql/check-clalit-view.sql#L9`
- `sql/fix-moacha-clalit-view.sql#L4`
- `supabase/migrations/202612140001_clalit_reporting_revision.sql#L11,50`
- DB • bereshit_farm.guard_clalit_stage()
- DB • good_point_farm.guard_clalit_stage()
- DB • moacha_atarim_app.guard_clalit_stage()
- DB • raanana_farm.guard_clalit_stage()

### claims_lessons_maccabi_v

- `src/app/pages/claims-page/claim-backlog.ts#L8`

### claims_lessons_meuhedet_v

- `src/app/pages/claims-page/claim-backlog.ts#L9`

### farm_working_hours

- `src/app/pages/availability-tab/availability-tab.ts#L299`
- `src/app/pages/farm-settings/farm-settings.component.ts#L785,1117`
- `src/app/pages/messages/parent-messages/parent-messages.ts#L153,182`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L3167`
- `src/app/pages/schedule/parent-schedule/parent-schedule.ts#L115`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L5615`
- `src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.ts#L316`
- `src/app/waitlist/waitlist-board.page.ts#L1334`
- `sql/control-center-verify.sql#L39`
- `sql/control-center.sql#L204`
- DB • bereshit_farm.get_farm_hours(p_date date)
- DB • bereshit_farm.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)
- DB • good_point_farm.get_farm_hours(p_date date)
- DB • moacha_atarim_app.get_farm_hours(p_date date)
- DB • moacha_atarim_app.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)
- DB • raanana_farm.get_farm_hours(p_date date)

### instructor_break_occurrences

- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L664`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1306`
- `sql/control-center-verify.sql#L38`
- `sql/control-center.sql#L28,218`
- SQL • bereshit_farm.payroll_month_data(p_month date)
- DB • bereshit_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • bereshit_farm.cancel_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_created_by_uid text, p_created_by_role text)
- DB • bereshit_farm.payroll_month_data(p_month date)
- DB • good_point_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • good_point_farm.cancel_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_created_by_uid text, p_created_by_role text)
- DB • moacha_atarim_app.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)

### instructor_weekly_availability

- `src/app/pages/availability-tab/availability-tab.ts#L248,462,873,878,885,888`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L3277,3328`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1278`
- `src/app/pages/secretary-instructors/secretary-instructors.component.ts#L428,788`
- `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts#L877`
- `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts#L577`
- `src/app/services/request-validation.service.ts#L1177,1318`
- `sql/control-center-verify.sql#L38`
- `sql/control-center.sql#L203`
- SQL • bereshit_farm.instructor_break_occurrences
- SQL • good_point_farm.instructor_break_occurrences
- SQL • moacha_atarim_app.instructor_break_occurrences
- DB • bereshit_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • bereshit_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • bereshit_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • bereshit_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • bereshit_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • bereshit_farm.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • bereshit_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • bereshit_farm.instructor_break_occurrences
- DB • good_point_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • good_point_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • good_point_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • good_point_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • good_point_farm.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • good_point_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • good_point_farm.instructor_break_occurrences
- DB • moacha_atarim_app.bump_matching_data_revision()
- DB • moacha_atarim_app.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • moacha_atarim_app.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • moacha_atarim_app.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • moacha_atarim_app.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • moacha_atarim_app.matching_empty_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_weekly_series_candidates(p_from_date date, p_initial_search_days integer, p_request_id uuid)
- DB • moacha_atarim_app.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • moacha_atarim_app.sync_instructor_availability(p_instructor_id text, p_days jsonb)
- DB • moacha_atarim_app.instructor_break_occurrences
- DB • raanana_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • raanana_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • raanana_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • raanana_farm.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • raanana_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • raanana_farm.sync_instructor_availability(p_instructor_id text, p_days jsonb)

### instructors

- `src/app/app.routes.ts#L171,173`
- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L1163`
- `src/app/custom-widget/schedule/schedule-state.ts#L46`
- `src/app/pages/availability-tab/availability-tab.ts#L426,948`
- `src/app/pages/messages/secretary-messages/secretary-messages.ts#L68`
- `src/app/pages/monthly-summary/monthly-summary.ts#L1928,1940`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L643`
- `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1053`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L2556,2570`
- `src/app/pages/secretary-children/secretary-children.component.ts#L1000,2861`
- `src/app/pages/secretary-instructors/secretary-instructors.component.ts#L104,107,108,134,414,532,581,643,712,830,1143,1202,1476,1553,1578`
- `src/app/pages/secretary-offers-management/secretary-offers-management.ts#L711`
- `src/app/pages/secretary-parent-billing/billing-list.ts#L117`
- `src/app/secretarial-requests-page/request-add-child-details/request-add-child-details.component.ts#L495`
- `src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.ts#L227`
- `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts#L768,796`
- `src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.ts#L252`
- `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts#L495,704`
- `src/app/services/request-validation.service.ts#L673,705`
- `src/app/services/waitlist.service.ts#L150,177,477`
- `src/app/shared/slider/slider.ts#L189`
- `src/app/waitlist/components/matching-results/matching-results.component.ts#L683`
- `src/app/waitlist/waitlist-board.page.ts#L855,922`
- `functions/src/approve-instructor-day-off-and-notify.ts#L203`
- `functions/src/approve-remove-child-and-notify.ts#L198`
- `functions/src/approveCancelOccurrenceAndNotify.ts#L238`
- `functions/src/approveFillInAndNotify.ts#L194,322`
- `functions/src/approveMakeupLessonAndNotify.ts#L169,300,324`
- `functions/src/deactivate-instructor-and-cancel-future-lessons.ts#L112,134`
- `functions/src/notify-availability-lesson-action.ts#L172`
- `functions/src/notify-single-lesson-approved.ts#L210`
- `functions/src/notify-single-lesson-rejected.ts#L156`
- `functions/src/notifyParentOffer.ts#L234`
- `functions/src/notifySeriesApproved.ts#L163`
- `functions/src/notifySeriesRejected.ts#L165`
- `functions/src/notifyUser.ts#L192`
- `functions/src/parent-messaging-audience-multitenant.ts#L91`
- `functions/src/parent-messaging-audience.ts#L92`
- `functions/src/payroll-engine.ts#L302`
- `functions/src/preview-instructor-deactivation-impact.ts#L109`
- `functions/src/reject-instructor-day-off-and-notify.ts#L158`
- `functions/src/rejectCancelOccurrenceAndNotify.ts#L176`
- `functions/src/rejectFillInAndNotify.ts#L179`
- `functions/src/rejectMakeupLessonAndNotify.ts#L168,192`
- `functions/src/rejectRemoveChildAndNotify.ts#L208`
- `functions/src/secretary-cancel-occurrence-and-notify.ts#L192`
- `functions/src/secretary-create-instructor-day-off-and-notify.ts#L290`
- `sql/build-intake-install.cjs#L43`
- `sql/control-center-verify.sql#L35`
- `sql/control-center.sql#L51,53,205,247`
- `sql/fix-moacha-clalit-view.sql#L33`
- `sql/install-intakes-all-farms.sql#L41,387,389,424,451,467,490,715,836,870,1092,1324,1660`
- `sql/instructor-intakes.sql#L27,148,182`
- `sql/reopen-intakes.sql#L35`
- `sql/secretary-children-page.sql#L51,52`
- `sql/secretary-edit-intakes.sql#L169`
- `sql/secretary-intakes.sql#L45,47,82,109,125,148`
- `sql/split-intake-versions.sql#L163`
- SQL • bereshit_farm.payroll_external_lessons(p_external uuid)
- SQL • bereshit_farm.payroll_reference_data()
- SQL • bereshit_farm.secretary_children_page(p_request jsonb)
- SQL • bereshit_farm.claims_clalit_occurrences_v
- SQL • bereshit_farm.claims_lessons_clalit_v
- SQL • bereshit_farm.claims_lessons_maccabi_v
- SQL • bereshit_farm.claims_lessons_meuhedet_v
- SQL • bereshit_farm.lessons_occurrences
- SQL • bereshit_farm.lessons_schedule_view
- SQL • good_point_farm.secretary_children_page(p_request jsonb)
- SQL • good_point_farm.claims_clalit_occurrences_v
- SQL • good_point_farm.claims_lessons_clalit_v
- SQL • good_point_farm.claims_lessons_maccabi_v
- SQL • good_point_farm.claims_lessons_meuhedet_v
- SQL • good_point_farm.lessons_occurrences
- SQL • good_point_farm.lessons_schedule_view
- SQL • moacha_atarim_app.claims_clalit_occurrences_v
- SQL • moacha_atarim_app.claims_lessons_clalit_v
- SQL • moacha_atarim_app.claims_lessons_maccabi_v
- SQL • moacha_atarim_app.claims_lessons_meuhedet_v
- SQL • moacha_atarim_app.lessons_occurrences
- SQL • moacha_atarim_app.lessons_schedule_view
- SQL • raanana_farm.secretary_children_page(p_request jsonb)
- SQL • raanana_farm.claims_clalit_occurrences_v
- SQL • raanana_farm.claims_lessons_clalit_v
- SQL • raanana_farm.claims_lessons_maccabi_v
- SQL • raanana_farm.claims_lessons_meuhedet_v
- SQL • raanana_farm.lessons_occurrences
- SQL • raanana_farm.lessons_schedule_view
- SQL • toranto_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.assign_intake_instructor(p_id uuid, p_uid text)
- DB • bereshit_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • bereshit_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • bereshit_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • bereshit_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • bereshit_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • bereshit_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • bereshit_farm.get_conflicting_parents(p_instructor_id text)
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_quick_makeup_candidates(p_child_id uuid)
- DB • bereshit_farm.get_quick_occupancy_candidates(p_child_id uuid)
- DB • bereshit_farm.instructor_completed_ids()
- DB • bereshit_farm.instructor_intake_details(p_id uuid)
- DB • bereshit_farm.instructor_intake_queue()
- DB • bereshit_farm.intake_instructor_email(p_id uuid, p_uid text)
- DB • bereshit_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • bereshit_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • bereshit_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • bereshit_farm.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • bereshit_farm.payroll_external_lessons(p_external uuid)
- DB • bereshit_farm.payroll_reference_data()
- DB • bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)
- DB • bereshit_farm.reopen_intake(p_intake uuid, p_section text)
- DB • bereshit_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.secretary_intake_overview()
- DB • bereshit_farm.secretary_response_form(p_intake uuid, p_section text)
- DB • bereshit_farm.transfer_intake(p_id uuid, p_previous text, p_uid text)
- DB • bereshit_farm.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • bereshit_farm.waitlist_update_request(p_entry_id uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • bereshit_farm.claims_clalit_occurrences_v
- DB • bereshit_farm.claims_lessons_clalit_v
- DB • bereshit_farm.claims_lessons_maccabi_v
- DB • bereshit_farm.claims_lessons_meuhedet_v
- DB • bereshit_farm.lessons_occurrences
- DB • bereshit_farm.lessons_schedule_view
- DB • bereshit_farm.lessons_schedule_view_core
- DB • bereshit_farm.monthly_lessons_report
- DB • bereshit_farm.v_secretarial_requests
- DB • good_point_farm.assign_intake_instructor(p_id uuid, p_uid text)
- DB • good_point_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • good_point_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • good_point_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • good_point_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • good_point_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • good_point_farm.get_conflicting_parents(p_instructor_id text)
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_quick_makeup_candidates(p_child_id uuid)
- DB • good_point_farm.get_quick_occupancy_candidates(p_child_id uuid)
- DB • good_point_farm.instructor_completed_ids()
- DB • good_point_farm.instructor_intake_details(p_id uuid)
- DB • good_point_farm.instructor_intake_queue()
- DB • good_point_farm.intake_instructor_email(p_id uuid, p_uid text)
- DB • good_point_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • good_point_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • good_point_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • good_point_farm.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • good_point_farm.reopen_intake(p_intake uuid, p_section text)
- DB • good_point_farm.secretary_children_page(p_request jsonb)
- DB • good_point_farm.secretary_intake_overview()
- DB • good_point_farm.secretary_response_form(p_intake uuid, p_section text)
- DB • good_point_farm.transfer_intake(p_id uuid, p_previous text, p_uid text)
- DB • good_point_farm.claims_clalit_occurrences_v
- DB • good_point_farm.claims_lessons_clalit_v
- DB • good_point_farm.claims_lessons_maccabi_v
- DB • good_point_farm.claims_lessons_meuhedet_v
- DB • good_point_farm.lessons_occurrences
- DB • good_point_farm.lessons_schedule_view
- DB • good_point_farm.lessons_schedule_view_core
- DB • good_point_farm.monthly_lessons_report
- DB • good_point_farm.v_secretarial_requests
- DB • moacha_atarim_app.assign_intake_instructor(p_id uuid, p_uid text)
- DB • moacha_atarim_app.bump_matching_data_revision()
- DB • moacha_atarim_app.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • moacha_atarim_app.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • moacha_atarim_app.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • moacha_atarim_app.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)
- DB • moacha_atarim_app.get_conflicting_parents(p_instructor_id text)
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_quick_makeup_candidates(p_child_id uuid)
- DB • moacha_atarim_app.get_quick_occupancy_candidates(p_child_id uuid)
- DB • moacha_atarim_app.instructor_completed_ids()
- DB • moacha_atarim_app.instructor_intake_details(p_id uuid)
- DB • moacha_atarim_app.instructor_intake_queue()
- DB • moacha_atarim_app.intake_instructor_email(p_id uuid, p_uid text)
- DB • moacha_atarim_app.matching_all_active_requests()
- DB • moacha_atarim_app.matching_empty_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_external_open_requests()
- DB • moacha_atarim_app.matching_instructor_eligible_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_internal_active_requests()
- DB • moacha_atarim_app.matching_request_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_weekly_series_candidates(p_from_date date, p_initial_search_days integer, p_request_id uuid)
- DB • moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • moacha_atarim_app.notify_instructor_day_off_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • moacha_atarim_app.reopen_intake(p_intake uuid, p_section text)
- DB • moacha_atarim_app.secretary_intake_overview()
- DB • moacha_atarim_app.secretary_response_form(p_intake uuid, p_section text)
- DB • moacha_atarim_app.transfer_intake(p_id uuid, p_previous text, p_uid text)
- DB • moacha_atarim_app.waitlist_book_matching_series(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text, p_payment_plan_id uuid, p_payment_docs_url text)
- DB • moacha_atarim_app.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • moacha_atarim_app.waitlist_update_request(p_entry_id uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • moacha_atarim_app.claims_clalit_occurrences_v
- DB • moacha_atarim_app.claims_lessons_clalit_v
- DB • moacha_atarim_app.claims_lessons_maccabi_v
- DB • moacha_atarim_app.claims_lessons_meuhedet_v
- DB • moacha_atarim_app.lessons_occurrences
- DB • moacha_atarim_app.lessons_schedule_view
- DB • moacha_atarim_app.monthly_lessons_report
- DB • moacha_atarim_app.v_secretarial_requests
- DB • raanana_farm.assign_intake_instructor(p_id uuid, p_uid text)
- DB • raanana_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • raanana_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • raanana_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • raanana_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • raanana_farm.get_conflicting_parents(p_instructor_id text)
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_quick_makeup_candidates(p_child_id uuid)
- DB • raanana_farm.get_quick_occupancy_candidates(p_child_id uuid)
- DB • raanana_farm.instructor_completed_ids()
- DB • raanana_farm.instructor_intake_details(p_id uuid)
- DB • raanana_farm.instructor_intake_queue()
- DB • raanana_farm.intake_instructor_email(p_id uuid, p_uid text)
- DB • raanana_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • raanana_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • raanana_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • raanana_farm.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • raanana_farm.reopen_intake(p_intake uuid, p_section text)
- DB • raanana_farm.secretary_children_page(p_request jsonb)
- DB • raanana_farm.secretary_intake_overview()
- DB • raanana_farm.secretary_response_form(p_intake uuid, p_section text)
- DB • raanana_farm.transfer_intake(p_id uuid, p_previous text, p_uid text)
- DB • raanana_farm.claims_clalit_occurrences_v
- DB • raanana_farm.claims_lessons_clalit_v
- DB • raanana_farm.claims_lessons_maccabi_v
- DB • raanana_farm.claims_lessons_meuhedet_v
- DB • raanana_farm.lessons_occurrences
- DB • raanana_farm.lessons_schedule_view
- DB • raanana_farm.monthly_lessons_report
- DB • raanana_farm.v_secretarial_requests
- DB • toranto_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids uuid[])
- DB • toranto_farm.secretary_children_page(p_request jsonb)

### lesson_billing_items_with_office_note

- SQL • bereshit_farm.v_parent_charges
- SQL • good_point_farm.v_parent_charges
- SQL • moacha_atarim_app.v_parent_charges
- SQL • raanana_farm.v_parent_charges
- DB • bereshit_farm.charge_details_with_office_note
- DB • bereshit_farm.v_parent_charges
- DB • good_point_farm.charge_details_with_office_note
- DB • good_point_farm.v_parent_charges
- DB • moacha_atarim_app.charge_details_with_office_note
- DB • moacha_atarim_app.v_parent_charges
- DB • raanana_farm.charge_details_with_office_note
- DB • raanana_farm.v_parent_charges

### lesson_claims

- `src/app/pages/claims-page/claim-backlog.ts#L120`
- `src/app/pages/claims-page/claims-page.component.ts#L518`
- `functions/src/automation/clalit-corrections.ts#L21,131,142`
- `functions/src/automation/clalit-rejections.server.ts#L238,251,542,640,790`
- `sql/check-clalit-view.sql#L9`
- `sql/fix-moacha-clalit-view.sql#L32`
- `sql/install-management-dashboard.sql#L263,811`
- `supabase/migrations/202612140001_clalit_reporting_revision.sql#L10,14,30,50,67,68`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.claims_clalit_occurrences_v
- SQL • bereshit_farm.claims_lessons_clalit_v
- SQL • bereshit_farm.claims_lessons_maccabi_v
- SQL • bereshit_farm.claims_lessons_meuhedet_v
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.claims_clalit_occurrences_v
- SQL • good_point_farm.claims_lessons_clalit_v
- SQL • good_point_farm.claims_lessons_maccabi_v
- SQL • good_point_farm.claims_lessons_meuhedet_v
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.claims_clalit_occurrences_v
- SQL • moacha_atarim_app.claims_lessons_clalit_v
- SQL • moacha_atarim_app.claims_lessons_maccabi_v
- SQL • moacha_atarim_app.claims_lessons_meuhedet_v
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.claims_clalit_occurrences_v
- SQL • raanana_farm.claims_lessons_clalit_v
- SQL • raanana_farm.claims_lessons_maccabi_v
- SQL • raanana_farm.claims_lessons_meuhedet_v
- DB • bereshit_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.guard_clalit_stage()
- DB • bereshit_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.claims_clalit_occurrences_v
- DB • bereshit_farm.claims_lessons_clalit_v
- DB • bereshit_farm.claims_lessons_maccabi_v
- DB • bereshit_farm.claims_lessons_meuhedet_v
- DB • good_point_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.guard_clalit_stage()
- DB • good_point_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.claims_clalit_occurrences_v
- DB • good_point_farm.claims_lessons_clalit_v
- DB • good_point_farm.claims_lessons_maccabi_v
- DB • good_point_farm.claims_lessons_meuhedet_v
- DB • moacha_atarim_app.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.guard_clalit_stage()
- DB • moacha_atarim_app.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.claims_clalit_occurrences_v
- DB • moacha_atarim_app.claims_lessons_clalit_v
- DB • moacha_atarim_app.claims_lessons_maccabi_v
- DB • moacha_atarim_app.claims_lessons_meuhedet_v
- DB • raanana_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.guard_clalit_stage()
- DB • raanana_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.claims_clalit_occurrences_v
- DB • raanana_farm.claims_lessons_clalit_v
- DB • raanana_farm.claims_lessons_maccabi_v
- DB • raanana_farm.claims_lessons_meuhedet_v

### lesson_notes_simple

- `src/app/pages/instructor-dashboard/dashboard-data.ts#L70`
- `src/app/pages/monthly-summary/monthly-summary.ts#L795`
- `src/app/pages/Notes/note.component.ts#L1340,1368,1450,1494,1502`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L291,460,466`
- `src/app/pages/secretary-children/secretary-children.component.ts#L918,1305,1315`
- `sql/control-center-verify.sql#L37`
- `sql/control-center.sql#L158`
- DB • bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)
- DB • bereshit_farm.charges_with_office_notes
- DB • bereshit_farm.lesson_billing_items_with_office_note
- DB • bereshit_farm.parent_charges_view
- DB • good_point_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • good_point_farm.charges_with_office_notes
- DB • good_point_farm.lesson_billing_items_with_office_note
- DB • good_point_farm.parent_charges_view
- DB • moacha_atarim_app.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • moacha_atarim_app.charges_with_office_notes
- DB • moacha_atarim_app.lesson_billing_items_with_office_note
- DB • moacha_atarim_app.parent_charges_view
- DB • raanana_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • raanana_farm.charges_with_office_notes
- DB • raanana_farm.lesson_billing_items_with_note
- DB • raanana_farm.lesson_billing_items_with_office_note
- DB • raanana_farm.parent_charges_view

### lessons_occurrences

- `src/app/pages/claims-page/claim-backlog.ts#L105`
- `src/app/pages/claims-page/claims-page.component.ts#L756`
- `src/app/pages/monthly-summary/monthly-summary.ts#L784`
- `src/app/pages/Notes/note.component.ts#L915`
- `src/app/pages/parent-children/parent-children.ts#L358,367,446,455,542,897`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L752,2307`
- `src/app/pages/schedule/parent-schedule/parent-schedule.ts#L234`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L2141,2166,2816,2833,4380,4427`
- `src/app/pages/secretary-children/secretary-children.component.ts#L909`
- `src/app/secretarial-requests-page/request-fill-in-details/request-fill-in-details.component.ts#L235`
- `src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.ts#L208`
- `src/app/secretarial-requests-page/request-remove-child-details/request-remove-child-details.component.ts#L222`
- `src/app/services/occurrence-flags.ts#L122`
- `src/app/services/request-validation.service.ts#L1099`
- `functions/src/approve-remove-child-and-notify.ts#L181`
- `functions/src/approveCancelOccurrenceAndNotify.ts#L138`
- `functions/src/approveFillInAndNotify.ts#L285`
- `functions/src/approveMakeupLessonAndNotify.ts#L313`
- `functions/src/automation/clalitjobs.ts#L267`
- `functions/src/farm-cancellation.ts#L46`
- `functions/src/parent-cancellation.ts#L82`
- `functions/src/parent-messaging-audience-multitenant.ts#L112`
- `functions/src/parent-messaging-audience.ts#L113`
- `functions/src/preview-instructor-deactivation-impact.ts#L121`
- `functions/src/rejectCancelOccurrenceAndNotify.ts#L163`
- `functions/src/rejectFillInAndNotify.ts#L143`
- `functions/src/rejectMakeupLessonAndNotify.ts#L181`
- `functions/src/rejectRemoveChildAndNotify.ts#L191`
- `functions/src/secretary-cancel-occurrence-and-notify.ts#L101`
- `sql/bereshit-preview-check.select.sql#L75`
- `sql/control-center-verify.sql#L36`
- `sql/control-center.sql#L181,224`
- `sql/install-management-dashboard.sql#L87,328,806`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.payroll_month_data(p_month date)
- SQL • bereshit_farm.lessons_occurrences_with_attendance
- SQL • bereshit_farm.lessons_schedule_view
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.lessons_occurrences_with_attendance
- SQL • good_point_farm.lessons_schedule_view
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.lessons_occurrences_with_attendance
- SQL • moacha_atarim_app.lessons_schedule_view
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.lessons_occurrences_with_attendance
- SQL • raanana_farm.lessons_schedule_view
- DB • bereshit_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • bereshit_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.auto_assign_horses_and_arenas(p_date date)
- DB • bereshit_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer)
- DB • bereshit_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • bereshit_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • bereshit_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • bereshit_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • bereshit_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • bereshit_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • bereshit_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • bereshit_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • bereshit_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • bereshit_farm.get_child_makeup_candidates(_child_id uuid)
- DB • bereshit_farm.get_conflicting_parents(p_instructor_id text)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_quick_makeup_candidates(p_child_id uuid)
- DB • bereshit_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • bereshit_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_unbilled_lessons_for_month(p_month date)
- DB • bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • bereshit_farm.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • bereshit_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • bereshit_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • bereshit_farm.payroll_assign_external(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone, p_external uuid, p_items jsonb, p_actor text)
- DB • bereshit_farm.payroll_cancel_for_dayoff(p_instructor text, p_lesson uuid, p_date date, p_note text)
- DB • bereshit_farm.payroll_candidates(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone)
- DB • bereshit_farm.payroll_month_data(p_month date)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)
- DB • bereshit_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • bereshit_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • bereshit_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer)
- DB • bereshit_farm.lessons_occurrences_with_attendance
- DB • bereshit_farm.lessons_occurrences_with_resources
- DB • bereshit_farm.lessons_schedule_view
- DB • bereshit_farm.lessons_schedule_view_core
- DB • bereshit_farm.lessons_with_children
- DB • bereshit_farm.v_child_approval_balances
- DB • good_point_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • good_point_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.auto_assign_horses_and_arenas(p_date date)
- DB • good_point_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer)
- DB • good_point_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • good_point_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • good_point_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.find_makeup_slots(p_child_id uuid, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • good_point_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • good_point_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • good_point_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • good_point_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • good_point_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • good_point_farm.get_child_makeup_candidates(_child_id uuid)
- DB • good_point_farm.get_conflicting_parents(p_instructor_id text)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • good_point_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_unbilled_lessons_for_month(p_month date)
- DB • good_point_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • good_point_farm.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • good_point_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • good_point_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • good_point_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • good_point_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • good_point_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer)
- DB • good_point_farm.lessons_occurrences_with_attendance
- DB • good_point_farm.lessons_occurrences_with_resources
- DB • good_point_farm.lessons_schedule_view
- DB • good_point_farm.lessons_schedule_view_core
- DB • good_point_farm.lessons_with_children
- DB • good_point_farm.v_child_approval_balances
- DB • moacha_atarim_app.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • moacha_atarim_app.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.auto_assign_horses_and_arenas(p_date date)
- DB • moacha_atarim_app.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer)
- DB • moacha_atarim_app.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • moacha_atarim_app.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • moacha_atarim_app.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.find_makeup_slots(p_child_id uuid, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • moacha_atarim_app.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • moacha_atarim_app.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • moacha_atarim_app.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.get_affected_parents(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)
- DB • moacha_atarim_app.get_child_makeup_candidates(_child_id uuid)
- DB • moacha_atarim_app.get_conflicting_parents(p_instructor_id text)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_instructor_day_off_impact(p_request_id uuid)
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_quick_makeup_candidates(p_child_id uuid)
- DB • moacha_atarim_app.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • moacha_atarim_app.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_unbilled_lessons_for_month(p_month date)
- DB • moacha_atarim_app.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • moacha_atarim_app.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.matching_empty_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_existing_group_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_farm_eligible_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_request_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_weekly_series_candidates(p_from_date date, p_initial_search_days integer, p_request_id uuid)
- DB • moacha_atarim_app.notify_instructor_day_off_approved(p_request_id uuid)
- DB • moacha_atarim_app.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • moacha_atarim_app.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • moacha_atarim_app.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • moacha_atarim_app.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • moacha_atarim_app.lessons_occurrences_with_attendance
- DB • moacha_atarim_app.lessons_schedule_view
- DB • moacha_atarim_app.lessons_with_children
- DB • moacha_atarim_app.v_child_approval_balances
- DB • public.lessons_with_children
- DB • raanana_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • raanana_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.auto_assign_horses_and_arenas(p_date date)
- DB • raanana_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer)
- DB • raanana_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • raanana_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • raanana_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.find_makeup_slots(p_child_id uuid, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • raanana_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • raanana_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • raanana_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • raanana_farm.get_affected_parents(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • raanana_farm.get_child_makeup_candidates(_child_id uuid)
- DB • raanana_farm.get_conflicting_parents(p_instructor_id text)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • raanana_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_unbilled_lessons_for_month(p_month date)
- DB • raanana_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • raanana_farm.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • raanana_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • raanana_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • raanana_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone)
- DB • raanana_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • raanana_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • raanana_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer)
- DB • raanana_farm.lessons_occurrences_with_attendance
- DB • raanana_farm.lessons_schedule_view
- DB • raanana_farm.lessons_with_children
- DB • raanana_farm.v_child_approval_balances
- DB • toranto_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids uuid[])

### lessons_occurrences_with_attendance

- `src/app/pages/instructor-dashboard/dashboard-data.ts#L62`
- `src/app/pages/monthly-summary/monthly-summary.ts#L790`
- `sql/control-center-verify.sql#L36`
- `sql/control-center.sql#L116,152,172`
- `sql/fix-moacha-clalit-view.sql#L29`
- `sql/install-management-dashboard.sql#L85,805`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.claims_clalit_occurrences_v
- SQL • bereshit_farm.claims_lessons_clalit_v
- SQL • bereshit_farm.claims_lessons_maccabi_v
- SQL • bereshit_farm.claims_lessons_meuhedet_v
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.claims_clalit_occurrences_v
- SQL • good_point_farm.claims_lessons_clalit_v
- SQL • good_point_farm.claims_lessons_maccabi_v
- SQL • good_point_farm.claims_lessons_meuhedet_v
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.claims_clalit_occurrences_v
- SQL • moacha_atarim_app.claims_lessons_clalit_v
- SQL • moacha_atarim_app.claims_lessons_maccabi_v
- SQL • moacha_atarim_app.claims_lessons_meuhedet_v
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.claims_clalit_occurrences_v
- SQL • raanana_farm.claims_lessons_clalit_v
- SQL • raanana_farm.claims_lessons_maccabi_v
- SQL • raanana_farm.claims_lessons_meuhedet_v
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.claims_clalit_occurrences_v
- DB • bereshit_farm.claims_lessons_clalit_v
- DB • bereshit_farm.claims_lessons_maccabi_v
- DB • bereshit_farm.claims_lessons_meuhedet_v
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.claims_clalit_occurrences_v
- DB • good_point_farm.claims_lessons_clalit_v
- DB • good_point_farm.claims_lessons_maccabi_v
- DB • good_point_farm.claims_lessons_meuhedet_v
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.claims_clalit_occurrences_v
- DB • moacha_atarim_app.claims_lessons_clalit_v
- DB • moacha_atarim_app.claims_lessons_maccabi_v
- DB • moacha_atarim_app.claims_lessons_meuhedet_v
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.claims_clalit_occurrences_v
- DB • raanana_farm.claims_lessons_clalit_v
- DB • raanana_farm.claims_lessons_maccabi_v
- DB • raanana_farm.claims_lessons_meuhedet_v

### lessons_schedule_view

- `src/app/pages/instructor-dashboard/dashboard-data.ts#L83,123`
- `src/app/pages/monthly-summary/monthly-summary.ts#L741,1970`
- `src/app/pages/secretary/secretary-dashboard.ts#L123`
- `sql/control-center-verify.sql#L24`
- SQL • bereshit_farm.payroll_external_lessons(p_external uuid)
- SQL • bereshit_farm.payroll_month_data(p_month date)
- DB • bereshit_farm.payroll_external_lessons(p_external uuid)
- DB • bereshit_farm.payroll_month_data(p_month date)

### parent_credits

- `src/app/pages/secretary-children/child-ledger.ts#L194,201`
- `src/app/pages/secretary-children/lesson-settlements.ts#L89,175`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L1169,2175`
- `src/app/services/payments.service.ts#L237,265`
- `src/app/services/supabaseClient.service.ts#L1175`
- `functions/src/tranzilaInvoices.ts#L1145,1149`
- `sql/bereshit-approved-collection.verify.select.sql#L13`
- `sql/bereshit-monthly-billing.preflight.select.sql#L41,58`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L10`
- `sql/bereshit-preview-check.select.sql#L15`
- `sql/control-center-verify.sql#L24`
- SQL • bereshit_farm.v_parent_charges
- SQL • good_point_farm.v_parent_charges
- SQL • moacha_atarim_app.v_parent_charges
- SQL • raanana_farm.v_parent_charges
- DB • bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.resolve_card_collection(p_attempt uuid, p_charge uuid, p_amount integer, p_revision integer, p_outcome text, p_evidence text, p_provider text, p_confirmed boolean)
- DB • bereshit_farm.parent_charges_view
- DB • bereshit_farm.v_parent_charges
- DB • good_point_farm.parent_charges_view
- DB • good_point_farm.v_parent_charges
- DB • moacha_atarim_app.parent_charges_view
- DB • moacha_atarim_app.v_parent_charges
- DB • raanana_farm.parent_charges_view
- DB • raanana_farm.v_parent_charges

### payment_plans

- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L540`
- `src/app/pages/farm-settings/farm-settings.component.ts#L2122,2136,2413,2443,2471`
- `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1081`
- `src/app/pages/secretary-children/secretary-children.component.ts#L875,2921`
- `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts#L333`
- `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts#L530`
- `functions/src/notify-single-lesson-approved.ts#L224`
- `functions/src/notify-single-lesson-rejected.ts#L170`
- `functions/src/notifySeriesApproved.ts#L178`
- `functions/src/notifySeriesRejected.ts#L180`
- `sql/fix-moacha-clalit-view.sql#L30`
- `sql/install-management-dashboard.sql#L92,333,807`
- `sql/secretary-children-page.sql#L129`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.payroll_month_data(p_month date)
- SQL • bereshit_farm.secretary_children_page(p_request jsonb)
- SQL • bereshit_farm.claims_clalit_occurrences_v
- SQL • bereshit_farm.claims_lessons_clalit_v
- SQL • bereshit_farm.claims_lessons_maccabi_v
- SQL • bereshit_farm.claims_lessons_meuhedet_v
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.secretary_children_page(p_request jsonb)
- SQL • good_point_farm.claims_clalit_occurrences_v
- SQL • good_point_farm.claims_lessons_clalit_v
- SQL • good_point_farm.claims_lessons_maccabi_v
- SQL • good_point_farm.claims_lessons_meuhedet_v
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.claims_clalit_occurrences_v
- SQL • moacha_atarim_app.claims_lessons_clalit_v
- SQL • moacha_atarim_app.claims_lessons_maccabi_v
- SQL • moacha_atarim_app.claims_lessons_meuhedet_v
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.secretary_children_page(p_request jsonb)
- SQL • raanana_farm.claims_clalit_occurrences_v
- SQL • raanana_farm.claims_lessons_clalit_v
- SQL • raanana_farm.claims_lessons_maccabi_v
- SQL • raanana_farm.claims_lessons_meuhedet_v
- SQL • toranto_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • bereshit_farm.create_payment_plan_price_version(p_plan_id uuid, p_valid_from date, p_lesson_price numeric, p_subsidy_amount numeric)
- DB • bereshit_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_lesson_price_agorot(p_plan_id uuid, p_occur_date date)
- DB • bereshit_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.payroll_month_data(p_month date)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.claims_clalit_occurrences_v
- DB • bereshit_farm.claims_lessons_clalit_v
- DB • bereshit_farm.claims_lessons_maccabi_v
- DB • bereshit_farm.claims_lessons_meuhedet_v
- DB • good_point_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • good_point_farm.create_payment_plan_price_version(p_plan_id uuid, p_valid_from date, p_lesson_price numeric, p_subsidy_amount numeric)
- DB • good_point_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_lesson_price_agorot(p_plan_id uuid, p_occur_date date)
- DB • good_point_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.secretary_children_page(p_request jsonb)
- DB • good_point_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.claims_clalit_occurrences_v
- DB • good_point_farm.claims_lessons_clalit_v
- DB • good_point_farm.claims_lessons_maccabi_v
- DB • good_point_farm.claims_lessons_meuhedet_v
- DB • moacha_atarim_app.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • moacha_atarim_app.create_payment_plan_price_version(p_plan_id uuid, p_valid_from date, p_lesson_price numeric, p_subsidy_amount numeric)
- DB • moacha_atarim_app.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_lesson_price_agorot(p_plan_id uuid, p_occur_date date)
- DB • moacha_atarim_app.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.waitlist_book_matching_series(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text, p_payment_plan_id uuid, p_payment_docs_url text)
- DB • moacha_atarim_app.claims_clalit_occurrences_v
- DB • moacha_atarim_app.claims_lessons_clalit_v
- DB • moacha_atarim_app.claims_lessons_maccabi_v
- DB • moacha_atarim_app.claims_lessons_meuhedet_v
- DB • raanana_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • raanana_farm.create_payment_plan_price_version(p_plan_id uuid, p_valid_from date, p_lesson_price numeric, p_subsidy_amount numeric)
- DB • raanana_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_lesson_price_agorot(p_plan_id uuid, p_occur_date date)
- DB • raanana_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.secretary_children_page(p_request jsonb)
- DB • raanana_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.claims_clalit_occurrences_v
- DB • raanana_farm.claims_lessons_clalit_v
- DB • raanana_farm.claims_lessons_maccabi_v
- DB • raanana_farm.claims_lessons_meuhedet_v

### riding_types

- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L3553`
- `src/app/pages/availability-tab/availability-tab.ts#L362`
- `src/app/pages/farm-settings/farm-settings.component.ts#L2181,2250,2283,2335,2364`
- `src/app/pages/parent-activity-summary/parent-activity-summary.ts#L178`
- `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1111`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L513`
- `src/app/pages/secretary-instructors/secretary-instructors.component.ts#L656`
- `src/app/pages/secretary-offers-management/secretary-offers-management.ts#L743`
- `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts#L1010`
- `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts#L722`
- `src/app/services/waitlist.service.ts#L83,471`
- `src/app/waitlist/components/waiting-list-dialog/waiting-list-dialog.ts#L117`
- `functions/src/notify-single-lesson-approved.ts#L236`
- `functions/src/notify-single-lesson-rejected.ts#L182`
- `sql/check-parent-waitlist.sql#L10`
- `sql/control-center-verify.sql#L40`
- `sql/control-center.sql#L206`
- SQL • bereshit_farm.payroll_reference_data()
- SQL • bereshit_farm.instructor_break_occurrences
- SQL • bereshit_farm.lessons_schedule_view
- SQL • good_point_farm.instructor_break_occurrences
- SQL • good_point_farm.lessons_schedule_view
- SQL • moacha_atarim_app.instructor_break_occurrences
- SQL • moacha_atarim_app.lessons_schedule_view
- SQL • raanana_farm.lessons_schedule_view
- DB • bereshit_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • bereshit_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • bereshit_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • bereshit_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • bereshit_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • bereshit_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • bereshit_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • bereshit_farm.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • bereshit_farm.payroll_reference_data()
- DB • bereshit_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • bereshit_farm.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • bereshit_farm.waitlist_import_external_requests(p_source text, p_rows jsonb)
- DB • bereshit_farm.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)
- DB • bereshit_farm.waitlist_update_request(p_entry_id uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • bereshit_farm.instructor_break_occurrences
- DB • bereshit_farm.lessons_schedule_view
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • good_point_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • good_point_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • good_point_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • good_point_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • good_point_farm.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • good_point_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • good_point_farm.instructor_break_occurrences
- DB • good_point_farm.lessons_schedule_view
- DB • moacha_atarim_app.bump_matching_data_revision()
- DB • moacha_atarim_app.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • moacha_atarim_app.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • moacha_atarim_app.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • moacha_atarim_app.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • moacha_atarim_app.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • moacha_atarim_app.matching_all_active_requests()
- DB • moacha_atarim_app.matching_empty_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_existing_group_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_external_open_requests()
- DB • moacha_atarim_app.matching_internal_active_requests()
- DB • moacha_atarim_app.matching_request_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_weekly_series_candidates(p_from_date date, p_initial_search_days integer, p_request_id uuid)
- DB • moacha_atarim_app.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • moacha_atarim_app.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • moacha_atarim_app.waitlist_import_external_requests(p_source text, p_rows jsonb)
- DB • moacha_atarim_app.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)
- DB • moacha_atarim_app.waitlist_update_request(p_entry_id uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)
- DB • moacha_atarim_app.instructor_break_occurrences
- DB • moacha_atarim_app.lessons_schedule_view
- DB • raanana_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • raanana_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • raanana_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • raanana_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_slot_max_participants(p_instructor_id_number text, p_day_of_week integer, p_start_time time without time zone)
- DB • raanana_farm.get_slot_meta_for_instructor(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone)
- DB • raanana_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • raanana_farm.lessons_schedule_view

### secretarial_requests

- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L2135,2464,3043,3728`
- `src/app/pages/add-child-wizard/add-child-wizard.component.ts#L709`
- `src/app/pages/independent-service-request/independent-service-request.component.ts#L320`
- `src/app/pages/instructor-dashboard/dashboard-data.ts#L136`
- `src/app/pages/instructor-dashboard/instructor-dashboard.ts#L160`
- `src/app/pages/parent-children/parent-children.ts#L593,700,815`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L1054,2558,2698,2730,2786`
- `src/app/pages/schedule/parent-schedule/parent-schedule.ts#L282`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1182`
- `src/app/secretarial-requests-page/instructor-message.ts#L56`
- `src/app/secretarial-requests-page/request-makeup-lesson-details/request-makeup-lesson-details.component.ts#L15`
- `src/app/secretarial-requests-page/request-new-series-details/request-new-series-details.component.ts#L575,689`
- `src/app/secretarial-requests-page/request-single-lesson-details/request-single-lesson-details.component.ts#L864,974`
- `src/app/secretarial-requests-page/secretarial-requests-page.component.ts#L838,1658,1812`
- `src/app/services/request-badge.service.ts#L71`
- `src/app/services/request-validation.service.ts#L1117,1260`
- `src/app/shared/slider/slider.ts#L334`
- `functions/src/approve-add-child-and-notify.ts#L104,127,150`
- `functions/src/approve-instructor-day-off-and-notify.ts#L114`
- `functions/src/approve-remove-child-and-notify.ts#L140`
- `functions/src/approveCancelOccurrenceAndNotify.ts#L100,178`
- `functions/src/approveFillInAndNotify.ts#L100,189,274`
- `functions/src/approveMakeupLessonAndNotify.ts#L93,257`
- `functions/src/auto-reject-and-notify.ts#L73,92`
- `functions/src/notify-single-lesson-approved.ts#L159`
- `functions/src/notify-single-lesson-rejected.ts#L103`
- `functions/src/notifySeriesApproved.ts#L110`
- `functions/src/notifySeriesRejected.ts#L110`
- `functions/src/publicSignup.ts#L178,317,500,596,724,749,859,1018,1197,1233`
- `functions/src/register-instructor-absence.ts#L55`
- `functions/src/reject-add-child-and-notify.ts#L105,127`
- `functions/src/reject-instructor-day-off-and-notify.ts#L97,114`
- `functions/src/rejectCancelOccurrenceAndNotify.ts#L90,115`
- `functions/src/rejectFillInAndNotify.ts#L100,132`
- `functions/src/rejectMakeupLessonAndNotify.ts#L89,125`
- `functions/src/rejectRemoveChildAndNotify.ts#L125,144`
- `functions/src/rider-service-request-decision.ts#L120,144`
- `sql/bereshit-monthly-billing.preflight.select.sql#L28`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L32`
- DB • bereshit_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.get_add_child_request_details(p_request_id uuid)
- DB • bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • bereshit_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • bereshit_farm.notify_add_child_approved(p_request_id uuid)
- DB • bereshit_farm.notify_add_child_rejected(p_request_id uuid)
- DB • bereshit_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • bereshit_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • bereshit_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • bereshit_farm.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • bereshit_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • bereshit_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)
- DB • bereshit_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.v_secretarial_requests
- DB • good_point_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.get_add_child_request_details(p_request_id uuid)
- DB • good_point_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • good_point_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • good_point_farm.notify_add_child_approved(p_request_id uuid)
- DB • good_point_farm.notify_add_child_rejected(p_request_id uuid)
- DB • good_point_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • good_point_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • good_point_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • good_point_farm.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • good_point_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • good_point_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • good_point_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.v_secretarial_requests
- DB • moacha_atarim_app.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.get_add_child_request_details(p_request_id uuid)
- DB • moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)
- DB • moacha_atarim_app.get_instructor_day_off_impact(p_request_id uuid)
- DB • moacha_atarim_app.notify_add_child_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_add_child_rejected(p_request_id uuid)
- DB • moacha_atarim_app.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • moacha_atarim_app.notify_instructor_day_off_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • moacha_atarim_app.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • moacha_atarim_app.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • moacha_atarim_app.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.v_secretarial_requests
- DB • raanana_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.get_add_child_request_details(p_request_id uuid)
- DB • raanana_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • raanana_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • raanana_farm.notify_add_child_approved(p_request_id uuid)
- DB • raanana_farm.notify_add_child_rejected(p_request_id uuid)
- DB • raanana_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • raanana_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • raanana_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • raanana_farm.notify_instructor_day_off_rejected(p_request_id uuid)
- DB • raanana_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • raanana_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • raanana_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.v_secretarial_requests

### v_parent_charges

- `src/app/pages/secretary/secretary-dashboard.ts#L95`
- `src/app/pages/secretary/secretary.component.ts#L83`
- `src/app/pages/secretary-children/child-ledger.ts#L211`
- `src/app/services/payments.service.ts#L176`
- `src/app/services/supabaseClient.service.ts#L1130,1195`
- `functions/src/tranzila.ts#L1294,1638`
- `sql/bereshit-preview-check.select.sql#L75`
- `sql/control-center-verify.sql#L24,40`
- `sql/control-center.sql#L93`
- `sql/install-management-dashboard.sql#L474,518,545,815`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)
- DB • bereshit_farm.finish_collection(p_attempt uuid, p_outcome text, p_provider text, p_profile uuid, p_note text, p_invoice boolean)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • bereshit_farm.guard_parent_payment(p_parent_uid text, p_charge_id uuid, p_amount integer, p_request uuid)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.remove_draft_charge_item(p_charge_id uuid, p_item_id uuid, p_row_type text)
- DB • bereshit_farm.resolve_card_collection(p_attempt uuid, p_charge uuid, p_amount integer, p_revision integer, p_outcome text, p_evidence text, p_provider text, p_confirmed boolean)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)

### charge_items

- `src/app/pages/secretary-children/child-ledger.ts#L192`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L1372`
- `functions/src/tranzilaInvoices.ts#L1154,1158`
- `sql/bereshit-approved-collection.verify.select.sql#L13`
- `sql/bereshit-monthly-billing.preflight.select.sql#L41,58`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L6,41`
- `sql/bereshit-preview-check.select.sql#L14`
- DB • bereshit_farm.apply_draft_item_exclusions(p_charge_id uuid)
- DB • bereshit_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • bereshit_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • bereshit_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)
- DB • bereshit_farm.get_unbilled_rider_tasks_for_month(p_month date)
- DB • bereshit_farm.recalc_charge_amount(p_charge_id uuid)
- DB • bereshit_farm.recalc_rider_charge_amount(p_charge_id uuid)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.charge_details_with_office_note
- DB • good_point_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • good_point_farm.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • good_point_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • good_point_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.get_unbilled_rider_tasks_for_month(p_month date)
- DB • good_point_farm.recalc_charge_amount(p_charge_id uuid)
- DB • good_point_farm.recalc_rider_charge_amount(p_charge_id uuid)
- DB • good_point_farm.charge_details_with_office_note
- DB • moacha_atarim_app.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • moacha_atarim_app.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • moacha_atarim_app.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • moacha_atarim_app.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.get_unbilled_rider_tasks_for_month(p_month date)
- DB • moacha_atarim_app.recalc_charge_amount(p_charge_id uuid)
- DB • moacha_atarim_app.recalc_rider_charge_amount(p_charge_id uuid)
- DB • moacha_atarim_app.charge_details_with_office_note
- DB • raanana_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • raanana_farm.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • raanana_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • raanana_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.get_unbilled_rider_tasks_for_month(p_month date)
- DB • raanana_farm.recalc_charge_amount(p_charge_id uuid)
- DB • raanana_farm.recalc_rider_charge_amount(p_charge_id uuid)
- DB • raanana_farm.charge_details_with_office_note

### charge_details_with_office_note

- `src/app/pages/secretary-parent-billing/billing-list.ts#L102`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L1064,1912`

### charges_with_office_notes


### lessons_occurrences_with_resources


### lessons_schedule_view_core


### lessons_with_children

- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L857`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L2963`
- DB • bereshit_farm.monthly_lessons_report
- DB • good_point_farm.monthly_lessons_report
- DB • moacha_atarim_app.monthly_lessons_report
- DB • raanana_farm.monthly_lessons_report

### monthly_lessons_report


### parent_charges_view


### v_child_approval_balances


### v_secretarial_requests

- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L3983`
- `src/app/pages/secretary/secretary-dashboard.ts#L133`
- `src/app/secretarial-requests-page/secretarial-requests-page.component.ts#L539,555`
- `src/app/services/request-badge.service.ts#L44`
- `src/app/shared/slider/slider.ts#L293`

### v_secretary_payments

- `src/app/services/supabaseClient.service.ts#L1051`

### v_secretary_payoaents


### lesson_billing_items_with_note


### booking_instructors_v1

- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L1052,3942`
- `src/app/pages/parent-children/parent-children.ts#L378,464,916`
- `src/app/pages/schedule/parent-schedule/parent-schedule.ts#L269`
- `src/app/parent-offers/parent-offers-dialog/parent-offers-dialog.component.ts#L138`

### get_farms_with_riding_type

- `src/app/services/booking-data.service.ts#L18,21`

### publiccreateparentsignuprequest

- `src/app/parent-signup/parent-signup.component.ts#L74`

### publiccreateindependentsignuprequest

- `src/app/independent-signup/independent-signup.component.ts#L78`
- `functions/src/publicSignup.ts#L63,74,117,209`

### get_farm_billing_summary

- `src/app/pages/monthly-summary/monthly-summary.ts#L2188`
- `sql/control-center.sql#L71`

### get_farm_management_dashboard

- `src/app/pages/monthly-summary/monthly-summary.ts#L2018`
- `sql/check-moacha-dashboard.sql#L11`
- `sql/control-center.sql#L70`
- `sql/install-management-dashboard.sql#L19,797,799,830`

### get_parent_charges_summary

- `src/app/services/payments.service.ts#L282`

### my_completed_intakes

- `src/app/pages/instructor-intakes/instructor-intakes.ts#L62`
- `sql/install-intakes-all-farms.sql#L841,906,908`
- `sql/instructor-intakes.sql#L153,218,220`

### my_instructor_intakes

- `src/app/pages/instructor-intakes/instructor-intakes.ts#L62`
- `sql/install-intakes-all-farms.sql#L730,926,928,1100,1384`
- `sql/instructor-intakes.sql#L42,238,240`
- `sql/reopen-intakes.sql#L95`
- `sql/split-intake-versions.sql#L171`

### payroll_assign_external

- `functions/src/bereshit-payroll.ts#L575`

### payroll_cancel_for_dayoff


### payroll_candidates

- `functions/src/bereshit-payroll.ts#L531`

### payroll_claim_mails


### payroll_external_lessons

- `functions/src/bereshit-payroll.ts#L653`
- `sql/control-center-verify.sql#L31`
- `sql/control-center.sql#L64`

### payroll_month_data

- `functions/src/bereshit-payroll.ts#L625`
- `sql/control-center-verify.sql#L19,31`
- `sql/control-center.sql#L29,61,64`

### payroll_reference_data

- `functions/src/bereshit-payroll.ts#L372`
- `sql/control-center-verify.sql#L20,31`
- `sql/control-center.sql#L30,62,64`
- SQL • bereshit_farm.payroll_month_data(p_month date)

### secretary_children_page

- `src/app/pages/secretary-children/child-directory.ts#L40`
- `sql/secretary-children-page.sql#L18,205,206`

### validate_payroll_type_rule


### get_enabled_features_for_schema

- `src/app/pages/secretary/secretary.component.ts#L115`
- `src/app/shared/slider/slider.ts#L365`
- `sql/control-center-verify.sql#L5`
- `sql/control-center.sql#L11,48`

### tenant_users

- `src/app/pages/secretary-instructors/secretary-instructors.component.ts#L1450,1518,1533`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L1823`
- `src/app/pages/secretary-parents/secretary-parents.ts#L1065,1109,1123`
- `src/app/services/supabase-tenant.service.ts#L91`
- `src/app/services/supabaseClient.service.ts#L287,572`
- `functions/src/bereshit-payroll.ts#L181`
- `functions/src/loginBootstrap.ts#L152,153,156,157`
- `functions/src/notifyParentOffer.ts#L530`
- `functions/src/parent-messaging-multitenant.ts#L59`
- `functions/src/publicSignup.ts#L564,569,964,981`
- `functions/src/syncExternalWaitlist.ts#L288`
- `functions/src/tenant-access.ts#L48`
- `sql/child-lesson-receipts.sql#L18`
- `sql/control-center.sql#L44`
- `sql/secretary-children-page.sql#L41`
- SQL • bereshit_farm.secretary_children_page(p_request jsonb)
- SQL • good_point_farm.secretary_children_page(p_request jsonb)
- SQL • raanana_farm.secretary_children_page(p_request jsonb)
- SQL • toranto_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.claim_collection(p_approval uuid, p_attempt uuid, p_subject text, p_tenant text, p_parent text, p_charge uuid, p_amount integer, p_method text)
- DB • bereshit_farm.contact_role()
- DB • bereshit_farm.current_role()
- DB • bereshit_farm.list_my_parent_announcements()
- DB • bereshit_farm.my_role()
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.secretary_children_page(p_request jsonb)
- DB • good_point_farm.contact_role()
- DB • good_point_farm.current_role()
- DB • good_point_farm.list_my_parent_announcements()
- DB • good_point_farm.my_role()
- DB • good_point_farm.secretary_children_page(p_request jsonb)
- DB • moacha_atarim_app.contact_role()
- DB • moacha_atarim_app.current_role()
- DB • moacha_atarim_app.list_my_parent_announcements()
- DB • moacha_atarim_app.my_role()
- DB • public.can_read_bereshit_automation_jobs()
- DB • public.has_role_in_tenant(p_tenant_id uuid, p_roles tenant_role[])
- DB • public.parent_send_message(p_body text, p_title text, p_to_role text, p_child_id uuid, p_thread_id uuid)
- DB • raanana_farm.contact_role()
- DB • raanana_farm.current_role()
- DB • raanana_farm.list_my_parent_announcements()
- DB • raanana_farm.my_role()
- DB • raanana_farm.secretary_children_page(p_request jsonb)
- DB • toranto_farm.contact_role()
- DB • toranto_farm.list_my_parent_announcements()
- DB • toranto_farm.secretary_children_page(p_request jsonb)

### lesson_attendance

- `src/app/pages/Notes/note.component.ts#L538,790,1159,1194`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L286,438,805`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L2940,4410,4451`
- `src/app/pages/secretary/secretary-dashboard.ts#L126`
- `src/app/pages/secretary-children/secretary-children.component.ts#L915,1245`
- SQL • bereshit_farm.lessons_occurrences_with_attendance
- SQL • good_point_farm.lessons_occurrences_with_attendance
- SQL • moacha_atarim_app.lessons_occurrences_with_attendance
- SQL • raanana_farm.lessons_occurrences_with_attendance
- DB • bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)
- DB • bereshit_farm.lessons_occurrences_with_attendance
- DB • good_point_farm.lessons_occurrences_with_attendance
- DB • moacha_atarim_app.lessons_occurrences_with_attendance
- DB • raanana_farm.lessons_occurrences_with_attendance

### payments

- `src/app/app.routes.ts#L6,74,277,279,368,370`
- `src/app/billing/billing-error.component.ts#L18`
- `src/app/billing/billing-success.component.ts#L18`
- `src/app/pages/independent-rider-payments/independent-rider-payments.ts#L43,46,47,134,347`
- `src/app/pages/monthly-summary/monthly-summary.ts#L772`
- `src/app/pages/parent-payments/parent-payments.component.ts#L8,16,65,68,69,186,373,463`
- `src/app/pages/secretary-children/child-ledger.ts#L213,226`
- `src/app/pages/secretary-children/secretary-children.component.ts#L841`
- `src/app/pages/secretary-independent-riders/secretary-independent-riders.ts#L111,470`
- `src/app/pages/secretary-parent-billing/billing-list.ts#L1,78`
- `src/app/pages/secretary-parent-billing/collect-payments-dialog.component.ts#L10`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L23,28,1540`
- `src/app/pages/secretary-parents/secretary-parents.ts#L26`
- `src/app/pages/secretary-payments/secretary-payments.component.ts#L89,92,93`
- `src/app/services/admin-billing.ts#L15`
- `src/app/services/tranzila.service.ts#L11,12`
- `src/app/shared/slider/slider.ts#L161,206,226`
- `functions/src/automation/clalit-rejections.server.ts#L344`
- `functions/src/automation/clalitjobs.ts#L113,126`
- `functions/src/bereshit-invoices.ts#L76`
- `functions/src/platform-billing-data.ts#L51`
- `functions/src/secretary-child-records.ts#L7`
- `functions/src/tranzila.ts#L927,933,1003,1038,1056,1397,1419,1449,1681,1738,2260,2286`
- `functions/src/tranzilaInvoices.ts#L426,756,856,876,1002,1006,1056,1085,1115,1207,1330,1397,1406,1538`
- `sql/bereshit-approved-collection.verify.select.sql#L13`
- `sql/bereshit-monthly-billing.preflight.select.sql#L22,41,58`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L12`
- `sql/bereshit-preview-check.select.sql#L12`
- `sql/control-center-verify.sql#L13,24,40`
- `sql/control-center.sql#L80,85`
- `sql/install-management-dashboard.sql#L359,366,388,430,706,784,813`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.v_parent_charges
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.v_parent_charges
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.v_parent_charges
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.v_parent_charges
- DB • bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)
- DB • bereshit_farm.finish_collection(p_attempt uuid, p_outcome text, p_provider text, p_profile uuid, p_note text, p_invoice boolean)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.invoice_transition(p_actor text, p_payment uuid, p_version text, p_op text, p_child uuid, p_data jsonb)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.resolve_card_collection(p_attempt uuid, p_charge uuid, p_amount integer, p_revision integer, p_outcome text, p_evidence text, p_provider text, p_confirmed boolean)
- DB • bereshit_farm.parent_charges_view
- DB • bereshit_farm.v_parent_charges
- DB • bereshit_farm.v_secretary_payments
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.parent_charges_view
- DB • good_point_farm.v_parent_charges
- DB • good_point_farm.v_secretary_payments
- DB • good_point_farm.v_secretary_payoaents
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.parent_charges_view
- DB • moacha_atarim_app.v_parent_charges
- DB • moacha_atarim_app.v_secretary_payments
- DB • moacha_atarim_app.v_secretary_payoaents
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.parent_charges_view
- DB • raanana_farm.v_parent_charges
- DB • raanana_farm.v_secretary_payments
- DB • raanana_farm.v_secretary_payoaents

### lessons

- `src/app/appointment-scheduler/appointment-scheduler.component.ts#L4014`
- `src/app/pages/claims-page/claim-backlog.ts#L56`
- `src/app/pages/claims-page/claims-page.component.ts#L1357,1362`
- `src/app/pages/farm-settings/farm-settings.component.ts#L280,333,368`
- `src/app/pages/instructor-dashboard/dashboard-data.ts#L118`
- `src/app/pages/Notes/note.component.ts#L858`
- `src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L807`
- `src/app/pages/schedule/secretary-schedule/quick-appointment/makeup-roster.ts#L70`
- `src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1381`
- `src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L2188`
- `src/app/pages/secretary-children/secretary-children.component.ts#L588,594,1630,1680,2339,2814`
- `src/app/pages/secretary-parent-billing/closing-lessons.component.ts#L18`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L11,2497`
- `functions/src/approveFillInAndNotify.ts#L168,257`
- `functions/src/approveMakeupLessonAndNotify.ts#L110,240`
- `functions/src/automation/clalitjobs.ts#L225,336`
- `functions/src/bereshit-payroll.ts#L626`
- `functions/src/index.ts#L73`
- `functions/src/parent-messaging-audience-multitenant.ts#L115`
- `functions/src/parent-messaging-audience.ts#L116`
- `functions/src/payroll-engine.ts#L849`
- `functions/src/replacement-request.ts#L7`
- `functions/src/secretary-child-records.ts#L35,37`
- `functions/src/tranzilaInvoices.ts#L1123`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L16`
- `sql/bereshit-preview-check.select.sql#L10`
- `sql/control-center-verify.sql#L35`
- `sql/control-center.sql#L120`
- `sql/secretary-children-page.sql#L54,100`
- `supabase/migrations/202612140001_clalit_reporting_revision.sql#L39,45,58`
- SQL • bereshit_farm.payroll_month_data(p_month date)
- SQL • bereshit_farm.secretary_children_page(p_request jsonb)
- SQL • bereshit_farm.claims_lessons_maccabi_v
- SQL • bereshit_farm.lessons_occurrences
- SQL • bereshit_farm.lessons_schedule_view
- SQL • good_point_farm.secretary_children_page(p_request jsonb)
- SQL • good_point_farm.claims_lessons_maccabi_v
- SQL • good_point_farm.lessons_occurrences
- SQL • good_point_farm.lessons_schedule_view
- SQL • moacha_atarim_app.claims_lessons_maccabi_v
- SQL • moacha_atarim_app.lessons_occurrences
- SQL • moacha_atarim_app.lessons_schedule_view
- SQL • raanana_farm.secretary_children_page(p_request jsonb)
- SQL • raanana_farm.claims_lessons_maccabi_v
- SQL • raanana_farm.lessons_occurrences
- SQL • raanana_farm.lessons_schedule_view
- SQL • toranto_farm.secretary_children_page(p_request jsonb)
- SQL • toranto_farm.lessons_occurrences
- DB • bereshit_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • bereshit_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)
- DB • bereshit_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • bereshit_farm.auto_assign_horses_and_arenas(p_date date)
- DB • bereshit_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • bereshit_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • bereshit_farm.book_quick_makeup_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • bereshit_farm.cancel_child_lessons_from_date(p_child_id uuid, p_from_date date)
- DB • bereshit_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • bereshit_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer)
- DB • bereshit_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • bereshit_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • bereshit_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • bereshit_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • bereshit_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • bereshit_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • bereshit_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_health_fund text, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • bereshit_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_health_fund text, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • bereshit_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_approval_number text, p_referral_url text, p_total_lessons integer, p_origin text, p_payment_docs_url text, p_riding_type_id uuid, p_funding_source_id uuid)
- DB • bereshit_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_health_fund text, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • bereshit_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_health_fund text, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • bereshit_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • bereshit_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • bereshit_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • bereshit_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • bereshit_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • bereshit_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • bereshit_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • bereshit_farm.get_child_makeup_candidates(_child_id uuid)
- DB • bereshit_farm.get_child_occupancy_candidates(_child_id uuid)
- DB • bereshit_farm.get_conflicting_parents(p_instructor_id text)
- DB • bereshit_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • bereshit_farm.get_lesson_payment_plan_id(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.get_quick_makeup_candidates(p_child_id uuid)
- DB • bereshit_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • bereshit_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • bereshit_farm.get_unbilled_lessons_for_month(p_month date)
- DB • bereshit_farm.guard_clalit_stage()
- DB • bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • bereshit_farm.insert_occupancy_lesson_and_close_exception(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • bereshit_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date)
- DB • bereshit_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date, p_payment_docs_url text)
- DB • bereshit_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_referral_url text, p_origin text, p_status text)
- DB • bereshit_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_referral_url text, p_origin text, p_status text, p_series_end_date date)
- DB • bereshit_farm.insert_single_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_payment_docs_url text)
- DB • bereshit_farm.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • bereshit_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • bereshit_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • bereshit_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • bereshit_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • bereshit_farm.open_ended_virtual_occurrences(p_from_date date, p_to_date date, p_instructor_id text)
- DB • bereshit_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • bereshit_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • bereshit_farm.payroll_assign_external(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone, p_external uuid, p_items jsonb, p_actor text)
- DB • bereshit_farm.payroll_cancel_for_dayoff(p_instructor text, p_lesson uuid, p_date date, p_note text)
- DB • bereshit_farm.payroll_candidates(p_instructor text, p_date date, p_start time without time zone, p_end time without time zone)
- DB • bereshit_farm.payroll_external_lessons(p_external uuid)
- DB • bereshit_farm.payroll_month_data(p_month date)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • bereshit_farm.process_due_child_deletions()
- DB • bereshit_farm.process_scheduled_inactivations()
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)
- DB • bereshit_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • bereshit_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • bereshit_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • bereshit_farm.secretary_children_page(p_request jsonb)
- DB • bereshit_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • bereshit_farm.validate_farm_settings()
- DB • bereshit_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • bereshit_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • bereshit_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer)
- DB • bereshit_farm.lessons_occurrences
- DB • bereshit_farm.lessons_schedule_view
- DB • bereshit_farm.monthly_lessons_report
- DB • bereshit_farm.v_child_approval_balances
- DB • good_point_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • good_point_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)
- DB • good_point_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • good_point_farm.auto_assign_horses_and_arenas(p_date date)
- DB • good_point_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • good_point_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • good_point_farm.cancel_child_lessons_from_date(p_child_id uuid, p_from_date date)
- DB • good_point_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • good_point_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer)
- DB • good_point_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • good_point_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • good_point_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • good_point_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • good_point_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • good_point_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • good_point_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_health_fund text, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • good_point_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_health_fund text, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • good_point_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_approval_number text, p_referral_url text, p_total_lessons integer, p_origin text, p_payment_docs_url text, p_riding_type_id uuid, p_funding_source_id uuid)
- DB • good_point_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_health_fund text, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • good_point_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_health_fund text, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • good_point_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • good_point_farm.find_makeup_slots(p_child_id uuid, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • good_point_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_makeup_slots_for_lesson_by_id_number(p_instructor_id text, p_from_date date, p_to_date date)
- DB • good_point_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • good_point_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • good_point_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • good_point_farm.find_series_start_slots_horizon_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • good_point_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • good_point_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • good_point_farm.get_child_makeup_candidates(_child_id uuid)
- DB • good_point_farm.get_child_occupancy_candidates(_child_id uuid)
- DB • good_point_farm.get_conflicting_parents(p_instructor_id text)
- DB • good_point_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • good_point_farm.get_lesson_payment_plan_id(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • good_point_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • good_point_farm.get_unbilled_lessons_for_month(p_month date)
- DB • good_point_farm.guard_clalit_stage()
- DB • good_point_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • good_point_farm.insert_occupancy_lesson_and_close_exception(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • good_point_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date)
- DB • good_point_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date, p_payment_docs_url text)
- DB • good_point_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_referral_url text, p_origin text, p_status text)
- DB • good_point_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_referral_url text, p_origin text, p_status text, p_series_end_date date)
- DB • good_point_farm.insert_single_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_payment_docs_url text)
- DB • good_point_farm.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)
- DB • good_point_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • good_point_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • good_point_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • good_point_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • good_point_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • good_point_farm.open_ended_virtual_occurrences(p_from_date date, p_to_date date, p_instructor_id text)
- DB • good_point_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • good_point_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • good_point_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • good_point_farm.process_due_child_deletions()
- DB • good_point_farm.process_scheduled_inactivations()
- DB • good_point_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • good_point_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • good_point_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • good_point_farm.secretary_children_page(p_request jsonb)
- DB • good_point_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • good_point_farm.validate_farm_settings()
- DB • good_point_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • good_point_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • good_point_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer)
- DB • good_point_farm.lessons_occurrences
- DB • good_point_farm.lessons_schedule_view
- DB • good_point_farm.monthly_lessons_report
- DB • good_point_farm.v_child_approval_balances
- DB • moacha_atarim_app.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • moacha_atarim_app.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)
- DB • moacha_atarim_app.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • moacha_atarim_app.auto_assign_horses_and_arenas(p_date date)
- DB • moacha_atarim_app.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • moacha_atarim_app.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • moacha_atarim_app.bump_matching_data_revision()
- DB • moacha_atarim_app.cancel_child_lessons_from_date(p_child_id uuid, p_from_date date)
- DB • moacha_atarim_app.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • moacha_atarim_app.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer)
- DB • moacha_atarim_app.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • moacha_atarim_app.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • moacha_atarim_app.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • moacha_atarim_app.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • moacha_atarim_app.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • moacha_atarim_app.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • moacha_atarim_app.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_approval_number text, p_referral_url text, p_total_lessons integer, p_origin text, p_payment_docs_url text, p_riding_type_id uuid, p_funding_source_id uuid)
- DB • moacha_atarim_app.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • moacha_atarim_app.find_makeup_slots(p_child_id uuid, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text)
- DB • moacha_atarim_app.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • moacha_atarim_app.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • moacha_atarim_app.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.get_affected_parents(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)
- DB • moacha_atarim_app.get_child_makeup_candidates(_child_id uuid)
- DB • moacha_atarim_app.get_child_occupancy_candidates(_child_id uuid)
- DB • moacha_atarim_app.get_conflicting_parents(p_instructor_id text)
- DB • moacha_atarim_app.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_instructor_day_off_impact(p_request_id uuid)
- DB • moacha_atarim_app.get_lesson_payment_plan_id(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.get_quick_makeup_candidates(p_child_id uuid)
- DB • moacha_atarim_app.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • moacha_atarim_app.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • moacha_atarim_app.get_unbilled_lessons_for_month(p_month date)
- DB • moacha_atarim_app.guard_clalit_stage()
- DB • moacha_atarim_app.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • moacha_atarim_app.insert_occupancy_lesson_and_close_exception(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • moacha_atarim_app.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date)
- DB • moacha_atarim_app.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date, p_payment_docs_url text)
- DB • moacha_atarim_app.insert_single_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_payment_docs_url text)
- DB • moacha_atarim_app.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.matching_check_existing_series(p_entry_id uuid, p_series_start_date date)
- DB • moacha_atarim_app.matching_empty_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_existing_group_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_farm_eligible_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_request_slot_candidates(p_from_date date, p_to_date date)
- DB • moacha_atarim_app.matching_weekly_series_candidates(p_from_date date, p_initial_search_days integer, p_request_id uuid)
- DB • moacha_atarim_app.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)
- DB • moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • moacha_atarim_app.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • moacha_atarim_app.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • moacha_atarim_app.notify_instructor_day_off_approved(p_request_id uuid)
- DB • moacha_atarim_app.open_ended_virtual_occurrences(p_from_date date, p_to_date date, p_instructor_id text)
- DB • moacha_atarim_app.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.parent_offer_book(p_offer_id uuid, p_payment_plan_id uuid, p_confirmed_earlier_request_ids uuid[], p_payment_docs_url text, p_series_start_date date)
- DB • moacha_atarim_app.parent_offer_close_open_ended(p_offer_id uuid)
- DB • moacha_atarim_app.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • moacha_atarim_app.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • moacha_atarim_app.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • moacha_atarim_app.process_due_child_deletions()
- DB • moacha_atarim_app.process_scheduled_inactivations()
- DB • moacha_atarim_app.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • moacha_atarim_app.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • moacha_atarim_app.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • moacha_atarim_app.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • moacha_atarim_app.validate_farm_settings()
- DB • moacha_atarim_app.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • moacha_atarim_app.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • moacha_atarim_app.waitlist_book_matching_series(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text, p_payment_plan_id uuid, p_payment_docs_url text)
- DB • moacha_atarim_app.lessons_occurrences
- DB • moacha_atarim_app.lessons_schedule_view
- DB • moacha_atarim_app.monthly_lessons_report
- DB • moacha_atarim_app.v_child_approval_balances
- DB • raanana_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)
- DB • raanana_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)
- DB • raanana_farm.approve_cancel_occurrence_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)
- DB • raanana_farm.auto_assign_horses_and_arenas(p_date date)
- DB • raanana_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • raanana_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • raanana_farm.cancel_child_lessons_from_date(p_child_id uuid, p_from_date date)
- DB • raanana_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)
- DB • raanana_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer)
- DB • raanana_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)
- DB • raanana_farm.create_farm_day_off_and_cancel_lessons(p_start_date date, p_end_date date, p_reason text, p_day_type text, p_start_time time without time zone, p_end_time time without time zone, p_recurrence text, p_calendar_kind text, p_hebrew_day integer, p_hebrew_month integer, p_hebrew_end_day integer, p_hebrew_end_month integer, p_notify_parents_before boolean, p_notify_days_before integer, p_is_special_day boolean)
- DB • raanana_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • raanana_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • raanana_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • raanana_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • raanana_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_health_fund text, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)
- DB • raanana_farm.create_series_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_health_fund text, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer, p_payment_docs_url text)
- DB • raanana_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_approval_number text, p_referral_url text, p_total_lessons integer, p_origin text, p_payment_docs_url text, p_riding_type_id uuid, p_funding_source_id uuid)
- DB • raanana_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_health_fund text, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • raanana_farm.create_single_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_health_fund text, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)
- DB • raanana_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)
- DB • raanana_farm.find_makeup_slots(p_child_id uuid, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_child_id uuid, p_lesson_id uuid, p_occur_date date, p_instructor_id text)
- DB • raanana_farm.find_makeup_slots_for_lesson(p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_makeup_slots_for_lesson_by_id_number(p_child_id uuid, p_instructor_id text, p_from_date date, p_to_date date)
- DB • raanana_farm.find_open_ended_series_slots_with_skips(p_child_id uuid, p_from_date date, p_instructor_id_number text, p_limit_per_instructor integer, p_limit_specific_instructor integer)
- DB • raanana_farm.find_recurring_slots(p_child_id uuid, p_approval_id uuid, p_day_of_week integer, p_start_time time without time zone)
- DB • raanana_farm.find_series_slots_with_skips(p_child_id uuid, p_from_date date, p_to_date date, p_lesson_count integer, p_instructor_id_number text)
- DB • raanana_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)
- DB • raanana_farm.get_affected_parents(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_cancel_occurrence_details(p_request_id uuid)
- DB • raanana_farm.get_child_makeup_candidates(_child_id uuid)
- DB • raanana_farm.get_child_occupancy_candidates(_child_id uuid)
- DB • raanana_farm.get_conflicting_parents(p_instructor_id text)
- DB • raanana_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_instructor_day_off_impact(p_request_id uuid)
- DB • raanana_farm.get_lesson_payment_plan_id(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_public_riding_slots(p_riding_type_id uuid, p_from_date date, p_to_date date)
- DB • raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.get_series_overlap_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_series_start_date date, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_skipped_farm_dates date[], p_skipped_instructor_dates date[])
- DB • raanana_farm.get_single_lesson_overlap_participants(p_instructor_id text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid)
- DB • raanana_farm.get_unbilled_lessons_for_month(p_month date)
- DB • raanana_farm.guard_clalit_stage()
- DB • raanana_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)
- DB • raanana_farm.insert_occupancy_lesson_and_close_exception(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)
- DB • raanana_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date)
- DB • raanana_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_series_end_date date, p_payment_docs_url text)
- DB • raanana_farm.insert_series_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_anchor_week_start date, p_start_time time without time zone, p_end_time time without time zone, p_is_open_ended boolean, p_repeat_weeks integer, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_referral_url text, p_origin text, p_status text, p_series_end_date date)
- DB • raanana_farm.insert_single_lesson_only(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_approval_id uuid, p_riding_type_id uuid, p_payment_plan_id uuid, p_origin text, p_status text, p_payment_docs_url text)
- DB • raanana_farm.lesson_slot_has_conflict(p_exclude_lesson_id uuid, p_child_id uuid, p_instructor_id text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)
- DB • raanana_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • raanana_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)
- DB • raanana_farm.notify_cancel_occurrence_approved(p_request_id uuid)
- DB • raanana_farm.notify_cancel_occurrence_rejected(p_request_id uuid)
- DB • raanana_farm.notify_instructor_day_off_approved(p_request_id uuid)
- DB • raanana_farm.open_ended_virtual_occurrences(p_from_date date, p_to_date date, p_instructor_id text)
- DB • raanana_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • raanana_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)
- DB • raanana_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)
- DB • raanana_farm.process_due_child_deletions()
- DB • raanana_farm.process_scheduled_inactivations()
- DB • raanana_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)
- DB • raanana_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date, p_deletion_note text)
- DB • raanana_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)
- DB • raanana_farm.secretary_children_page(p_request jsonb)
- DB • raanana_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)
- DB • raanana_farm.validate_farm_settings()
- DB • raanana_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone)
- DB • raanana_farm.validate_series_and_collect_skips(p_instructor_id_number text, p_from_date date, p_to_date date, p_start_time time without time zone, p_max_participants integer)
- DB • raanana_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer)
- DB • raanana_farm.validate_single_lesson_and_collect_skips(p_instructor_id_number text, p_lesson_date date, p_start_time time without time zone, p_max_participants integer)
- DB • raanana_farm.lessons_occurrences
- DB • raanana_farm.lessons_schedule_view
- DB • raanana_farm.monthly_lessons_report
- DB • raanana_farm.v_child_approval_balances
- DB • toranto_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids uuid[])
- DB • toranto_farm.secretary_children_page(p_request jsonb)
- DB • toranto_farm.lessons_occurrences

### charges

- `src/app/pages/farm-settings/farm-settings.component.ts#L291`
- `src/app/pages/secretary-children/child-ledger.ts#L191,210,225,226`
- `src/app/pages/secretary-parent-billing/billing-list.ts#L61`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L427,440,1089,1099,1329,1341,1351,1540`
- `src/app/services/payments.service.ts#L153`
- `functions/src/automation/clalit-rejections.server.ts#L309,347`
- `functions/src/parent-billing-run.ts#L250`
- `functions/src/tranzila.ts#L1249,1286,1304,1365,1382,1611,1702,1878`
- `sql/bereshit-approved-collection.verify.select.sql#L13`
- `sql/bereshit-monthly-billing.preflight.select.sql#L12,41,58`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L4,35,38,41`
- `sql/bereshit-preview-check.select.sql#L10`
- `sql/child-lesson-receipts.sql#L42`
- `sql/control-center.sql#L92,100,110`
- `sql/install-management-dashboard.sql#L390,472,516,540,814`
- SQL • bereshit_farm.get_farm_billing_summary(p_year integer)
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.v_parent_charges
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.v_parent_charges
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.v_parent_charges
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.v_parent_charges
- DB • bereshit_farm.apply_draft_item_exclusions(p_charge_id uuid)
- DB • bereshit_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • bereshit_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • bereshit_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • bereshit_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)
- DB • bereshit_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)
- DB • bereshit_farm.finish_collection(p_attempt uuid, p_outcome text, p_provider text, p_profile uuid, p_note text, p_invoice boolean)
- DB • bereshit_farm.get_add_child_request_details(p_request_id uuid)
- DB • bereshit_farm.get_farm_billing_summary(p_year integer)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • bereshit_farm.guard_parent_payment(p_parent_uid text, p_charge_id uuid, p_amount integer, p_request uuid)
- DB • bereshit_farm.invoice_transition(p_actor text, p_payment uuid, p_version text, p_op text, p_child uuid, p_data jsonb)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.recalc_rider_charge_amount(p_charge_id uuid)
- DB • bereshit_farm.recalculate_draft_charge(p_charge_id uuid)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.remove_draft_charge_item(p_charge_id uuid, p_item_id uuid, p_row_type text)
- DB • bereshit_farm.resolve_card_collection(p_attempt uuid, p_charge uuid, p_amount integer, p_revision integer, p_outcome text, p_evidence text, p_provider text, p_confirmed boolean)
- DB • bereshit_farm.charges_with_office_notes
- DB • bereshit_farm.parent_charges_view
- DB • bereshit_farm.v_parent_charges
- DB • good_point_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • good_point_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • good_point_farm.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • good_point_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • good_point_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)
- DB • good_point_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.get_add_child_request_details(p_request_id uuid)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • good_point_farm.recalc_rider_charge_amount(p_charge_id uuid)
- DB • good_point_farm.recalculate_draft_charge(p_charge_id uuid)
- DB • good_point_farm.charges_with_office_notes
- DB • good_point_farm.parent_charges_view
- DB • good_point_farm.v_parent_charges
- DB • moacha_atarim_app.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • moacha_atarim_app.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • moacha_atarim_app.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • moacha_atarim_app.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • moacha_atarim_app.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)
- DB • moacha_atarim_app.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.get_add_child_request_details(p_request_id uuid)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • moacha_atarim_app.recalc_rider_charge_amount(p_charge_id uuid)
- DB • moacha_atarim_app.recalculate_draft_charge(p_charge_id uuid)
- DB • moacha_atarim_app.charges_with_office_notes
- DB • moacha_atarim_app.parent_charges_view
- DB • moacha_atarim_app.v_parent_charges
- DB • raanana_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • raanana_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)
- DB • raanana_farm.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • raanana_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)
- DB • raanana_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)
- DB • raanana_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.get_add_child_request_details(p_request_id uuid)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_parent_charges_summary(p_only_open boolean, p_parent_name text, p_date_from date, p_date_to date)
- DB • raanana_farm.recalc_rider_charge_amount(p_charge_id uuid)
- DB • raanana_farm.recalculate_draft_charge(p_charge_id uuid)
- DB • raanana_farm.charges_with_office_notes
- DB • raanana_farm.parent_charges_view
- DB • raanana_farm.v_parent_charges

### lesson_billing_items

- `src/app/pages/secretary-children/child-ledger.ts#L166`
- `src/app/pages/secretary-children/lesson-settlements.ts#L59,173`
- `src/app/pages/secretary-parent-billing/billing-list.ts#L114`
- `src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts#L185`
- `functions/src/automation/clalit-rejections.server.ts#L286`
- `functions/src/automation/clalitjobs.ts#L78`
- `functions/src/tranzilaInvoices.ts#L1106,1111,1119`
- `sql/bereshit-approved-collection.verify.select.sql#L13`
- `sql/bereshit-monthly-billing.preflight.select.sql#L41,58`
- `sql/bereshit-monthly-billing.snapshot.select.sql#L8,38`
- `sql/bereshit-preview-check.select.sql#L11,12`
- `sql/child-lesson-receipts.sql#L41`
- `sql/install-management-dashboard.sql#L326,812`
- SQL • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • bereshit_farm.v_parent_charges
- SQL • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • good_point_farm.v_parent_charges
- SQL • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • moacha_atarim_app.v_parent_charges
- SQL • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- SQL • raanana_farm.v_parent_charges
- DB • bereshit_farm.apply_draft_item_exclusions(p_charge_id uuid)
- DB • bereshit_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • bereshit_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • bereshit_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • bereshit_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • bereshit_farm.get_unbilled_lessons_for_month(p_month date)
- DB • bereshit_farm.preview_collection(p_rows jsonb)
- DB • bereshit_farm.recalc_charge_amount(p_charge_id uuid)
- DB • bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)
- DB • bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)
- DB • bereshit_farm.charges_with_office_notes
- DB • bereshit_farm.lesson_billing_items_with_office_note
- DB • bereshit_farm.parent_charges_view
- DB • bereshit_farm.v_parent_charges
- DB • good_point_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • good_point_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • good_point_farm.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • good_point_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • good_point_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • good_point_farm.get_unbilled_lessons_for_month(p_month date)
- DB • good_point_farm.recalc_charge_amount(p_charge_id uuid)
- DB • good_point_farm.charges_with_office_notes
- DB • good_point_farm.lesson_billing_items_with_office_note
- DB • good_point_farm.parent_charges_view
- DB • good_point_farm.v_parent_charges
- DB • moacha_atarim_app.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • moacha_atarim_app.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • moacha_atarim_app.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • moacha_atarim_app.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • moacha_atarim_app.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • moacha_atarim_app.get_unbilled_lessons_for_month(p_month date)
- DB • moacha_atarim_app.recalc_charge_amount(p_charge_id uuid)
- DB • moacha_atarim_app.charges_with_office_notes
- DB • moacha_atarim_app.lesson_billing_items_with_office_note
- DB • moacha_atarim_app.parent_charges_view
- DB • moacha_atarim_app.v_parent_charges
- DB • raanana_farm.create_lesson_billing_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)
- DB • raanana_farm.create_missing_lessons_charge_for_parent(p_parent_uid text, p_month date)
- DB • raanana_farm.create_monthly_charge_for_parent(p_parent_uid text, p_billing_date date)
- DB • raanana_farm.get_farm_management_dashboard(p_year integer, p_instructor_id text)
- DB • raanana_farm.get_parent_activity_from_view(p_from date, p_to date, p_child_ids text[])
- DB • raanana_farm.get_unbilled_lessons_for_month(p_month date)
- DB • raanana_farm.recalc_charge_amount(p_charge_id uuid)
- DB • raanana_farm.charges_with_office_notes
- DB • raanana_farm.lesson_billing_items_with_note
- DB • raanana_farm.lesson_billing_items_with_office_note
- DB • raanana_farm.parent_charges_view
- DB • raanana_farm.v_parent_charges

## התאמה להגדרות Data API שנבדקו ב־29.12.2026

תצוגת המערכת דיווחה על 389 מתוך 581 טבלאות ו־219 מתוך 998 פונקציות. הייצוא מוגבל לסכמות הרשומות בחוות ול־public ומכיל גם חתימות וטריגרים. הספירות להלן הן ספירות קטלוג. היכולת להחזיר שורות תלויה גם בהרשאות, במדיניות ובקוד הפונקציה.

|סכמה|חשופה בהגדרות|טבלאות|תצוגות|חתימות|בטיפול|טבלאות מחוץ לתיקון עם SELECT אנונימי ו־RLS כבוי|פונקציות בעלים עם EXECUTE אנונימי|
|---|---|---:|---:|---:|---:|---:|---:|
|bereshit_farm|כן|114|25|257|36|39|61|
|good_point_farm|כן|92|26|218|37|36|67|
|graphql_public|כן|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|
|moacha_atarim_app|כן|114|24|267|35|36|80|
|public|כן|19|3|51|2|3|16|
|raanana_farm|כן|91|24|218|35|35|68|
|toranto_farm|כן|29|1|10|6|7|0|
|bereshit_billing_private|לא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|
|bereshit_schedule_private|לא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|
|billing_reopen_audit|לא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|
|new_farm|לא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|לא בייצוא|

מיקום שמות נוסף לפי הגדרות ה־API הוא public, extensions. הגדרה זו אינה מוסיפה סכמה לרשימת החשיפה. כפתור החשיפה האוטומטית פעיל.
לא נמצאה סתירה מפורשת עם הגדרת בסיס הנתונים. ערך ריק בקטלוג אינו קובע חשיפה.

## מסלול הקמת חווה

|חתימת פונקציה ב־public|בהרשאות בעלים|anon|authenticated|service_role|נתיב מקובע|SQL דינמי|
|---|---|---|---|---|---|---|
|apply_tenant_rls(schema_name text)|0|1|1|1|לא קבוע|1|
|clone_schema_from_template(p_source_schema text, p_target_schema text, p_copy_data boolean)|0|0|0|1|לא קבוע|1|
|create_farm_from_template(p_farm_name text, p_target_schema text, p_copy_data boolean, p_template_schema text)|1|1|1|1|לא קבוע|0|
|create_farm_schema(p_schema text)|0|1|1|1|לא קבוע|1|
|grant_farm_permissions(p_schema text)|1|0|0|1|לא קבוע|1|
|seed_new_farm_system_options(p_schema text)|1|0|0|1|לא קבוע|1|
|setup_new_farm_schema(p_new_schema text, p_template_schema text, p_copy_data boolean)|1|0|0|1|לא קבוע|1|

## הרשאות לפני ואחרי עבור רשימת ההתקנה המלאה

העמודות מציינות מענקי טבלה אפקטיביים בקטלוג והיעד המתוכנן. האותיות S I U D T R G מסמנות SELECT INSERT UPDATE DELETE TRUNCATE REFERENCES TRIGGER. סימן – מציין שאין הרשאה. הגבלות השורות והעמודות מפורטות במטריצה. שירות שומר על מצבו. תא הרשאות אינו מוכיח גישת HTTP.

|יחס|סכמה חשופה|anon לפני ← אחרי|authenticated לפני ← אחרי|service_role|בעלים|RLS לפני ← אחרי|מדיניות קיימת|טריגרים|
|---|---|---|---|---|---|---|---|---|
|bereshit_farm.charge_items|כן|S ← –|S ← S|SIUD|postgres|0 ← 1|–|bereshit_billing_private.protect_collection()|
|bereshit_farm.charges|כן|S ← –|S ← S|SIUD|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|bereshit_billing_private.protect_collection()|
|bereshit_farm.children|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|UPDATE PERMISSIVE, SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE|bereshit_farm.set_children_updated_at()|
|bereshit_farm.farm_working_hours|כן|S ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|bereshit_farm.set_updated_at()|
|bereshit_farm.instructor_weekly_availability|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|ALL PERMISSIVE, SELECT PERMISSIVE|–|
|bereshit_farm.instructors|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|–|
|bereshit_farm.lesson_attendance|כן|S ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|ALL PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|bereshit_farm.lesson_billing_items|כן|S ← –|S ← S|SIUD|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|bereshit_billing_private.protect_collection()|
|bereshit_farm.lesson_claims|כן|S ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|bereshit_farm.guard_clalit_stage(), bereshit_farm.tg_set_updated_at()|
|bereshit_farm.lesson_notes_simple|כן|S ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|bereshit_farm.lessons|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|INSERT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|bereshit_farm.normalize_anchor_week_start()|
|bereshit_farm.parent_credits|כן|S ← –|S ← S|SIUD|postgres|0 ← 1|–|bereshit_billing_private.protect_collection()|
|bereshit_farm.payment_plans|כן|S ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|bereshit_farm.set_timestamp_updated_at()|
|bereshit_farm.payments|כן|S ← –|S ← S|SIUD|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|bereshit_billing_private.protect_collection()|
|bereshit_farm.riding_types|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|bereshit_farm.secretarial_requests|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|handle_delete_child_reject()|
|bereshit_farm.charge_details_with_office_note|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.charges_with_office_notes|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.claims_clalit_occurrences_v|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.claims_lessons_clalit_v|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.claims_lessons_maccabi_v|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.claims_lessons_meuhedet_v|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.instructor_break_occurrences|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lesson_billing_items_with_office_note|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lessons_occurrences|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lessons_occurrences_with_attendance|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lessons_occurrences_with_resources|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lessons_schedule_view|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lessons_schedule_view_core|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.lessons_with_children|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.monthly_lessons_report|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.parent_charges_view|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.v_child_approval_balances|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.v_parent_charges|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.v_secretarial_requests|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|bereshit_farm.v_secretary_payments|כן|S ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|good_point_farm.charge_items|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|–|
|good_point_farm.charges|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|good_point_farm.children|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|UPDATE PERMISSIVE, SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE|good_point_farm.set_children_updated_at()|
|good_point_farm.farm_working_hours|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|good_point_farm.set_updated_at()|
|good_point_farm.instructor_weekly_availability|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|ALL PERMISSIVE, SELECT PERMISSIVE|–|
|good_point_farm.instructors|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|–|
|good_point_farm.lesson_attendance|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|1 ← 1|ALL PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|good_point_farm.lesson_billing_items|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|good_point_farm.lesson_claims|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|good_point_farm.guard_clalit_stage(), good_point_farm.tg_set_updated_at()|
|good_point_farm.lesson_notes_simple|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|–|
|good_point_farm.lessons|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|1 ← 1|INSERT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|good_point_farm.normalize_anchor_week_start()|
|good_point_farm.parent_credits|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|–|
|good_point_farm.payment_plans|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|good_point_farm.set_timestamp_updated_at()|
|good_point_farm.payments|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|good_point_farm.riding_types|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|–|
|good_point_farm.secretarial_requests|כן|SIUD ← –|SIUD ← SIUD|SIUDTRG|postgres|0 ← 1|–|handle_delete_child_reject()|
|good_point_farm.charge_details_with_office_note|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.charges_with_office_notes|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.claims_clalit_occurrences_v|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.claims_lessons_clalit_v|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.claims_lessons_maccabi_v|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.claims_lessons_meuhedet_v|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.instructor_break_occurrences|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lesson_billing_items_with_office_note|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lessons_occurrences|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lessons_occurrences_with_attendance|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lessons_occurrences_with_resources|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lessons_schedule_view|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lessons_schedule_view_core|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.lessons_with_children|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.monthly_lessons_report|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.parent_charges_view|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.v_child_approval_balances|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.v_parent_charges|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.v_secretarial_requests|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.v_secretary_payments|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|good_point_farm.v_secretary_payoaents|כן|SIUD ← –|SIUD ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.charge_items|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|moacha_atarim_app.charges|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|moacha_atarim_app.children|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|UPDATE PERMISSIVE, SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE|moacha_atarim_app.set_children_updated_at(), moacha_atarim_app.delete_waitlist_entries_on_child_deleted(), moacha_atarim_app.bump_matching_data_revision()|
|moacha_atarim_app.farm_working_hours|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|moacha_atarim_app.set_updated_at()|
|moacha_atarim_app.instructor_weekly_availability|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|ALL PERMISSIVE, SELECT PERMISSIVE|moacha_atarim_app.bump_matching_data_revision()|
|moacha_atarim_app.instructors|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|moacha_atarim_app.bump_matching_data_revision()|
|moacha_atarim_app.lesson_attendance|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|ALL PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|moacha_atarim_app.lesson_billing_items|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|moacha_atarim_app.lesson_claims|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|moacha_atarim_app.guard_clalit_stage(), moacha_atarim_app.tg_set_updated_at()|
|moacha_atarim_app.lesson_notes_simple|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|moacha_atarim_app.lessons|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|moacha_atarim_app.bump_matching_data_revision(), moacha_atarim_app.normalize_anchor_week_start()|
|moacha_atarim_app.parent_credits|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|moacha_atarim_app.payment_plans|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|moacha_atarim_app.set_timestamp_updated_at()|
|moacha_atarim_app.payments|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|moacha_atarim_app.riding_types|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|moacha_atarim_app.bump_matching_data_revision()|
|moacha_atarim_app.secretarial_requests|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|handle_delete_child_reject()|
|moacha_atarim_app.charge_details_with_office_note|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.charges_with_office_notes|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.claims_clalit_occurrences_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.claims_lessons_clalit_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.claims_lessons_maccabi_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.claims_lessons_meuhedet_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.instructor_break_occurrences|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.lesson_billing_items_with_office_note|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.lessons_occurrences|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.lessons_occurrences_with_attendance|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.lessons_schedule_view|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.lessons_with_children|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.monthly_lessons_report|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.parent_charges_view|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.v_child_approval_balances|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.v_parent_charges|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.v_secretarial_requests|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.v_secretary_payments|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|moacha_atarim_app.v_secretary_payoaents|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|public.tenant_users|כן|SIUDTRG ← –|SIUDTRG ← SIUD|SIUDTRG|postgres|1 ← 1|INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|touch_updated_at()|
|public.lessons_with_children|כן|SIUDTRG ← –|SIUDTRG ← S|SIUDTRG|postgres|מחסום וסינון|–|–|
|raanana_farm.charge_items|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|raanana_farm.charges|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|raanana_farm.children|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|UPDATE PERMISSIVE, SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE|raanana_farm.set_children_updated_at()|
|raanana_farm.farm_working_hours|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|raanana_farm.set_updated_at()|
|raanana_farm.instructor_weekly_availability|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|ALL PERMISSIVE, SELECT PERMISSIVE|–|
|raanana_farm.instructors|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|–|
|raanana_farm.lesson_attendance|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|ALL PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|raanana_farm.lesson_billing_items|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|raanana_farm.lesson_claims|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|raanana_farm.guard_clalit_stage(), raanana_farm.tg_set_updated_at()|
|raanana_farm.lesson_notes_simple|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|raanana_farm.lessons|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|raanana_farm.normalize_anchor_week_start()|
|raanana_farm.parent_credits|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|raanana_farm.payment_plans|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|raanana_farm.set_timestamp_updated_at()|
|raanana_farm.payments|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|raanana_farm.riding_types|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|–|
|raanana_farm.secretarial_requests|כן|SIUD ← –|SIUD ← SIUD|SIUD|postgres|0 ← 1|–|handle_delete_child_reject()|
|raanana_farm.charge_details_with_office_note|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.charges_with_office_notes|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.claims_clalit_occurrences_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.claims_lessons_clalit_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.claims_lessons_maccabi_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.claims_lessons_meuhedet_v|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.lesson_billing_items_with_note|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.lesson_billing_items_with_office_note|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.lessons_occurrences|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.lessons_occurrences_with_attendance|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.lessons_schedule_view|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.lessons_with_children|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.monthly_lessons_report|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.parent_charges_view|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.v_child_approval_balances|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.v_parent_charges|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.v_secretarial_requests|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.v_secretary_payments|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|raanana_farm.v_secretary_payoaents|כן|SIUD ← –|SIUD ← S|SIUD|postgres|מחסום וסינון|–|–|
|toranto_farm.children|כן|S ← –|SIUD ← SIUD|–|postgres|1 ← 1|SELECT PERMISSIVE, SELECT PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE, SELECT PERMISSIVE, SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|–|
|toranto_farm.instructors|כן|S ← –|SIUD ← SIUD|–|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|–|
|toranto_farm.lessons|כן|S ← –|SIUD ← SIUD|–|postgres|1 ← 1|SELECT PERMISSIVE, DELETE PERMISSIVE, INSERT PERMISSIVE, UPDATE PERMISSIVE|–|
|toranto_farm.payments|כן|S ← –|SIUD ← SIUD|–|postgres|1 ← 1|DELETE PERMISSIVE, INSERT PERMISSIVE, SELECT PERMISSIVE, UPDATE PERMISSIVE|–|
|toranto_farm.riding_types|כן|S ← –|SIUD ← SIUD|–|postgres|0 ← 1|–|–|
|toranto_farm.lessons_occurrences|כן|S ← –|SIUD ← S|–|postgres|מחסום וסינון|–|–|

## תלויות תצוגות לפי pg_depend

- bereshit_farm.charge_details_with_office_note — table bereshit_farm.charge_items, table bereshit_farm.children, view bereshit_farm.lesson_billing_items_with_office_note
- bereshit_farm.charges_with_office_notes — constraint charges_pkey on table bereshit_farm.charges, table bereshit_farm.charges, table bereshit_farm.lesson_billing_items, table bereshit_farm.lesson_notes_simple
- bereshit_farm.claims_clalit_occurrences_v — table bereshit_farm.children, table bereshit_farm.funding_sources, table bereshit_farm.instructors, table bereshit_farm.lesson_claims, table bereshit_farm.payment_plans, view bereshit_farm.lessons_occurrences_with_attendance
- bereshit_farm.claims_lessons_clalit_v — table bereshit_farm.children, table bereshit_farm.funding_sources, table bereshit_farm.instructors, table bereshit_farm.lesson_claims, table bereshit_farm.payment_plans, view bereshit_farm.lessons_occurrences_with_attendance
- bereshit_farm.claims_lessons_maccabi_v — table bereshit_farm.automation_jobs, table bereshit_farm.children, table bereshit_farm.funding_sources, table bereshit_farm.instructors, table bereshit_farm.lesson_claims, table bereshit_farm.payment_plans, view bereshit_farm.lessons_occurrences_with_attendance
- bereshit_farm.claims_lessons_meuhedet_v — table bereshit_farm.children, table bereshit_farm.funding_sources, table bereshit_farm.instructors, table bereshit_farm.lesson_claims, table bereshit_farm.payment_plans, view bereshit_farm.lessons_occurrences_with_attendance
- bereshit_farm.instructor_break_occurrences — table bereshit_farm.instructor_break_exceptions, table bereshit_farm.instructor_weekly_availability, table bereshit_farm.riding_types
- bereshit_farm.lesson_billing_items_with_office_note — table bereshit_farm.children, table bereshit_farm.lesson_billing_items, table bereshit_farm.lesson_notes_simple
- bereshit_farm.lessons_occurrences — function bereshit_farm.day_name_to_offset(text), function bereshit_farm.get_lesson_effective_price_agorot(uuid,date), function bereshit_farm.get_lesson_payment_plan_id(uuid,date), table bereshit_farm.farm_days_off, table bereshit_farm.instructors, table bereshit_farm.lesson_occurrence_changes, table bereshit_farm.lesson_occurrence_exceptions, table bereshit_farm.lessons, type tenant_role
- bereshit_farm.lessons_occurrences_with_attendance — table bereshit_farm.lesson_attendance, view bereshit_farm.lessons_occurrences
- bereshit_farm.lessons_occurrences_with_resources — table bereshit_farm.arenas, table bereshit_farm.horses, table bereshit_farm.lesson_resources, view bereshit_farm.lessons_occurrences
- bereshit_farm.lessons_schedule_view — table bereshit_farm.children, table bereshit_farm.instructors, table bereshit_farm.lessons, table bereshit_farm.riding_types, type bereshit_farm.child_status, view bereshit_farm.lessons_occurrences
- bereshit_farm.lessons_schedule_view_core — table bereshit_farm.children, table bereshit_farm.instructors, view bereshit_farm.lessons_occurrences
- bereshit_farm.lessons_with_children — table bereshit_farm.arenas, table bereshit_farm.children, table bereshit_farm.horses, table bereshit_farm.lesson_resources, view bereshit_farm.lessons_occurrences
- bereshit_farm.monthly_lessons_report — table bereshit_farm.instructors, table bereshit_farm.lessons, view bereshit_farm.lessons_with_children
- bereshit_farm.parent_charges_view — table bereshit_farm.charges, table bereshit_farm.lesson_billing_items, table bereshit_farm.lesson_notes_simple, table bereshit_farm.parent_credits, table bereshit_farm.payments
- bereshit_farm.v_child_approval_balances — table bereshit_farm.children, table bereshit_farm.health_approvals, table bereshit_farm.lessons, view bereshit_farm.lessons_occurrences
- bereshit_farm.v_parent_charges — table bereshit_farm.charges, table bereshit_farm.lesson_billing_items, table bereshit_farm.parent_credits, table bereshit_farm.parents, table bereshit_farm.payments, view bereshit_farm.lesson_billing_items_with_office_note
- bereshit_farm.v_secretarial_requests — table bereshit_farm.children, table bereshit_farm.independent_riders, table bereshit_farm.instructors, table bereshit_farm.parents, table bereshit_farm.secretarial_requests, type tenant_role
- bereshit_farm.v_secretary_payments — table bereshit_farm.parents, table bereshit_farm.payment_profiles, table bereshit_farm.payments
- good_point_farm.charge_details_with_office_note — table good_point_farm.charge_items, table good_point_farm.children, view good_point_farm.lesson_billing_items_with_office_note
- good_point_farm.charges_with_office_notes — constraint charges_pkey on table good_point_farm.charges, table good_point_farm.charges, table good_point_farm.lesson_billing_items, table good_point_farm.lesson_notes_simple
- good_point_farm.claims_clalit_occurrences_v — table good_point_farm.children, table good_point_farm.funding_sources, table good_point_farm.instructors, table good_point_farm.lesson_claims, table good_point_farm.payment_plans, view good_point_farm.lessons_occurrences_with_attendance
- good_point_farm.claims_lessons_clalit_v — table good_point_farm.children, table good_point_farm.funding_sources, table good_point_farm.instructors, table good_point_farm.lesson_claims, table good_point_farm.payment_plans, view good_point_farm.lessons_occurrences_with_attendance
- good_point_farm.claims_lessons_maccabi_v — table good_point_farm.automation_jobs, table good_point_farm.children, table good_point_farm.funding_sources, table good_point_farm.instructors, table good_point_farm.lesson_claims, table good_point_farm.payment_plans, view good_point_farm.lessons_occurrences_with_attendance
- good_point_farm.claims_lessons_meuhedet_v — table good_point_farm.children, table good_point_farm.funding_sources, table good_point_farm.instructors, table good_point_farm.lesson_claims, table good_point_farm.payment_plans, view good_point_farm.lessons_occurrences_with_attendance
- good_point_farm.instructor_break_occurrences — table good_point_farm.instructor_break_exceptions, table good_point_farm.instructor_weekly_availability, table good_point_farm.riding_types
- good_point_farm.lesson_billing_items_with_office_note — table good_point_farm.children, table good_point_farm.lesson_billing_items, table good_point_farm.lesson_notes_simple
- good_point_farm.lessons_occurrences — function good_point_farm.day_name_to_offset(text), function good_point_farm.get_lesson_effective_price_agorot(uuid,date), function good_point_farm.get_lesson_payment_plan_id(uuid,date), table good_point_farm.farm_days_off, table good_point_farm.instructors, table good_point_farm.lesson_occurrence_changes, table good_point_farm.lesson_occurrence_exceptions, table good_point_farm.lessons, type tenant_role
- good_point_farm.lessons_occurrences_with_attendance — table good_point_farm.lesson_attendance, view good_point_farm.lessons_occurrences
- good_point_farm.lessons_occurrences_with_resources — table good_point_farm.arenas, table good_point_farm.horses, table good_point_farm.lesson_resources, view good_point_farm.lessons_occurrences
- good_point_farm.lessons_schedule_view — table good_point_farm.children, table good_point_farm.instructors, table good_point_farm.lessons, table good_point_farm.riding_types, type good_point_farm.child_status, view good_point_farm.lessons_occurrences
- good_point_farm.lessons_schedule_view_core — table good_point_farm.children, table good_point_farm.instructors, view good_point_farm.lessons_occurrences
- good_point_farm.lessons_with_children — table good_point_farm.arenas, table good_point_farm.children, table good_point_farm.horses, table good_point_farm.lesson_resources, view good_point_farm.lessons_occurrences
- good_point_farm.monthly_lessons_report — table good_point_farm.instructors, table good_point_farm.lessons, view good_point_farm.lessons_with_children
- good_point_farm.parent_charges_view — table good_point_farm.charges, table good_point_farm.lesson_billing_items, table good_point_farm.lesson_notes_simple, table good_point_farm.parent_credits, table good_point_farm.payments
- good_point_farm.v_child_approval_balances — table good_point_farm.children, table good_point_farm.health_approvals, table good_point_farm.lessons, view good_point_farm.lessons_occurrences
- good_point_farm.v_parent_charges — table good_point_farm.charges, table good_point_farm.lesson_billing_items, table good_point_farm.parent_credits, table good_point_farm.parents, table good_point_farm.payments, view good_point_farm.lesson_billing_items_with_office_note
- good_point_farm.v_secretarial_requests — table good_point_farm.children, table good_point_farm.independent_riders, table good_point_farm.instructors, table good_point_farm.parents, table good_point_farm.secretarial_requests, type tenant_role
- good_point_farm.v_secretary_payments — table good_point_farm.parents, table good_point_farm.payments
- good_point_farm.v_secretary_payoaents — table good_point_farm.parents, table good_point_farm.payment_profiles, table good_point_farm.payments
- moacha_atarim_app.charge_details_with_office_note — table moacha_atarim_app.charge_items, table moacha_atarim_app.children, view moacha_atarim_app.lesson_billing_items_with_office_note
- moacha_atarim_app.charges_with_office_notes — constraint charges_pkey on table moacha_atarim_app.charges, table moacha_atarim_app.charges, table moacha_atarim_app.lesson_billing_items, table moacha_atarim_app.lesson_notes_simple
- moacha_atarim_app.claims_clalit_occurrences_v — table moacha_atarim_app.children, table moacha_atarim_app.funding_sources, table moacha_atarim_app.instructors, table moacha_atarim_app.lesson_claims, table moacha_atarim_app.payment_plans, view moacha_atarim_app.lessons_occurrences_with_attendance
- moacha_atarim_app.claims_lessons_clalit_v — table moacha_atarim_app.children, table moacha_atarim_app.funding_sources, table moacha_atarim_app.instructors, table moacha_atarim_app.lesson_claims, table moacha_atarim_app.payment_plans, view moacha_atarim_app.lessons_occurrences_with_attendance
- moacha_atarim_app.claims_lessons_maccabi_v — table moacha_atarim_app.automation_jobs, table moacha_atarim_app.children, table moacha_atarim_app.funding_sources, table moacha_atarim_app.instructors, table moacha_atarim_app.lesson_claims, table moacha_atarim_app.payment_plans, view moacha_atarim_app.lessons_occurrences_with_attendance
- moacha_atarim_app.claims_lessons_meuhedet_v — table moacha_atarim_app.children, table moacha_atarim_app.funding_sources, table moacha_atarim_app.instructors, table moacha_atarim_app.lesson_claims, table moacha_atarim_app.payment_plans, view moacha_atarim_app.lessons_occurrences_with_attendance
- moacha_atarim_app.instructor_break_occurrences — table moacha_atarim_app.instructor_break_exceptions, table moacha_atarim_app.instructor_weekly_availability, table moacha_atarim_app.riding_types
- moacha_atarim_app.lesson_billing_items_with_office_note — table moacha_atarim_app.children, table moacha_atarim_app.lesson_billing_items, table moacha_atarim_app.lesson_notes_simple
- moacha_atarim_app.lessons_occurrences — function moacha_atarim_app.day_name_to_offset(text), function moacha_atarim_app.get_lesson_effective_price_agorot(uuid,date), function moacha_atarim_app.get_lesson_payment_plan_id(uuid,date), table moacha_atarim_app.farm_days_off, table moacha_atarim_app.instructors, table moacha_atarim_app.lesson_occurrence_changes, table moacha_atarim_app.lesson_occurrence_exceptions, table moacha_atarim_app.lessons, type tenant_role
- moacha_atarim_app.lessons_occurrences_with_attendance — table moacha_atarim_app.lesson_attendance, view moacha_atarim_app.lessons_occurrences
- moacha_atarim_app.lessons_schedule_view — table moacha_atarim_app.children, table moacha_atarim_app.instructors, table moacha_atarim_app.lessons, table moacha_atarim_app.riding_types, type moacha_atarim_app.child_status, view moacha_atarim_app.lessons_occurrences
- moacha_atarim_app.lessons_with_children — table moacha_atarim_app.arenas, table moacha_atarim_app.children, table moacha_atarim_app.horses, table moacha_atarim_app.lesson_resources, view moacha_atarim_app.lessons_occurrences
- moacha_atarim_app.monthly_lessons_report — table moacha_atarim_app.instructors, table moacha_atarim_app.lessons, view moacha_atarim_app.lessons_with_children
- moacha_atarim_app.parent_charges_view — table moacha_atarim_app.charges, table moacha_atarim_app.lesson_billing_items, table moacha_atarim_app.lesson_notes_simple, table moacha_atarim_app.parent_credits, table moacha_atarim_app.payments
- moacha_atarim_app.v_child_approval_balances — table moacha_atarim_app.children, table moacha_atarim_app.health_approvals, table moacha_atarim_app.lessons, view moacha_atarim_app.lessons_occurrences
- moacha_atarim_app.v_parent_charges — table moacha_atarim_app.charges, table moacha_atarim_app.lesson_billing_items, table moacha_atarim_app.parent_credits, table moacha_atarim_app.parents, table moacha_atarim_app.payments, view moacha_atarim_app.lesson_billing_items_with_office_note
- moacha_atarim_app.v_secretarial_requests — table moacha_atarim_app.children, table moacha_atarim_app.independent_riders, table moacha_atarim_app.instructors, table moacha_atarim_app.parents, table moacha_atarim_app.secretarial_requests, type tenant_role
- moacha_atarim_app.v_secretary_payments — table moacha_atarim_app.parents, table moacha_atarim_app.payments
- moacha_atarim_app.v_secretary_payoaents — table moacha_atarim_app.parents, table moacha_atarim_app.payment_profiles, table moacha_atarim_app.payments
- public.lessons_with_children — table bereshit_farm.arenas, table bereshit_farm.children, table bereshit_farm.horses, table bereshit_farm.lesson_occurrence_exceptions, table bereshit_farm.lesson_resources, view bereshit_farm.lessons_occurrences
- raanana_farm.charge_details_with_office_note — table raanana_farm.charge_items, table raanana_farm.children, view raanana_farm.lesson_billing_items_with_office_note
- raanana_farm.charges_with_office_notes — constraint charges_pkey on table raanana_farm.charges, table raanana_farm.charges, table raanana_farm.lesson_billing_items, table raanana_farm.lesson_notes_simple
- raanana_farm.claims_clalit_occurrences_v — table raanana_farm.children, table raanana_farm.funding_sources, table raanana_farm.instructors, table raanana_farm.lesson_claims, table raanana_farm.payment_plans, view raanana_farm.lessons_occurrences_with_attendance
- raanana_farm.claims_lessons_clalit_v — table raanana_farm.children, table raanana_farm.funding_sources, table raanana_farm.instructors, table raanana_farm.lesson_claims, table raanana_farm.payment_plans, view raanana_farm.lessons_occurrences_with_attendance
- raanana_farm.claims_lessons_maccabi_v — table raanana_farm.automation_jobs, table raanana_farm.children, table raanana_farm.funding_sources, table raanana_farm.instructors, table raanana_farm.lesson_claims, table raanana_farm.payment_plans, view raanana_farm.lessons_occurrences_with_attendance
- raanana_farm.claims_lessons_meuhedet_v — table raanana_farm.children, table raanana_farm.funding_sources, table raanana_farm.instructors, table raanana_farm.lesson_claims, table raanana_farm.payment_plans, view raanana_farm.lessons_occurrences_with_attendance
- raanana_farm.lesson_billing_items_with_note — table raanana_farm.lesson_billing_items, table raanana_farm.lesson_notes_simple
- raanana_farm.lesson_billing_items_with_office_note — table raanana_farm.children, table raanana_farm.lesson_billing_items, table raanana_farm.lesson_notes_simple
- raanana_farm.lessons_occurrences — function raanana_farm.day_name_to_offset(text), function raanana_farm.get_lesson_effective_price_agorot(uuid,date), function raanana_farm.get_lesson_payment_plan_id(uuid,date), table raanana_farm.farm_days_off, table raanana_farm.instructors, table raanana_farm.lesson_occurrence_changes, table raanana_farm.lesson_occurrence_exceptions, table raanana_farm.lessons, type tenant_role
- raanana_farm.lessons_occurrences_with_attendance — table raanana_farm.lesson_attendance, view raanana_farm.lessons_occurrences
- raanana_farm.lessons_schedule_view — table raanana_farm.children, table raanana_farm.instructors, table raanana_farm.lessons, table raanana_farm.riding_types, type raanana_farm.child_status, view raanana_farm.lessons_occurrences
- raanana_farm.lessons_with_children — table raanana_farm.arenas, table raanana_farm.children, table raanana_farm.horses, table raanana_farm.lesson_resources, view raanana_farm.lessons_occurrences
- raanana_farm.monthly_lessons_report — table raanana_farm.instructors, table raanana_farm.lessons, view raanana_farm.lessons_with_children
- raanana_farm.parent_charges_view — table raanana_farm.charges, table raanana_farm.lesson_billing_items, table raanana_farm.lesson_notes_simple, table raanana_farm.parent_credits, table raanana_farm.payments
- raanana_farm.v_child_approval_balances — table raanana_farm.children, table raanana_farm.health_approvals, table raanana_farm.lessons, view raanana_farm.lessons_occurrences
- raanana_farm.v_parent_charges — table raanana_farm.charges, table raanana_farm.lesson_billing_items, table raanana_farm.parent_credits, table raanana_farm.parents, table raanana_farm.payments, view raanana_farm.lesson_billing_items_with_office_note
- raanana_farm.v_secretarial_requests — table raanana_farm.children, table raanana_farm.independent_riders, table raanana_farm.instructors, table raanana_farm.parents, table raanana_farm.secretarial_requests, type tenant_role
- raanana_farm.v_secretary_payments — table raanana_farm.parents, table raanana_farm.payments
- raanana_farm.v_secretary_payoaents — table raanana_farm.parents, table raanana_farm.payment_profiles, table raanana_farm.payments
- toranto_farm.lessons_occurrences — function toranto_farm.day_name_to_offset(text), table toranto_farm.lessons

## פונקציות בעלים עם הרשאת הרצה אנונימית ואזכור אפשרי של אובייקט בטיפול

הבדיקה מבוססת על התאמת שמות בגוף הפונקציה. אין להסיק ממנה שהפונקציה מאפשרת פעולה אנונימית. ייתכנו פונקציות טריגר, בדיקות פנימיות או תלות עקיפה. הרשאות אלה לא שונו באופן גורף.

|חתימה|נתיב חיפוש|SQL דינמי|אזכור תפקיד|
|---|---|---|---|
|bereshit_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|לא קבוע|0|0|
|bereshit_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|bereshit_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|bereshit_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer)|לא קבוע|0|0|
|bereshit_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.create_child_special_charge_state_on_insert()|search_path=bereshit_farm, public|0|0|
|bereshit_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|לא קבוע|0|0|
|bereshit_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|לא קבוע|0|0|
|bereshit_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|לא קבוע|0|0|
|bereshit_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|לא קבוע|0|0|
|bereshit_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|לא קבוע|0|0|
|bereshit_farm.current_role()|search_path=public|0|1|
|bereshit_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|bereshit_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|search_path=pg_catalog, pg_temp|0|0|
|bereshit_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_add_child_request_details(p_request_id uuid)|לא קבוע|0|0|
|bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_conflicting_parents(p_instructor_id text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|bereshit_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|bereshit_farm.get_instructor_day_off_impact(p_request_id uuid)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_my_children_terms_status()|לא קבוע|0|0|
|bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|bereshit_farm.get_quick_makeup_candidates(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_quick_occupancy_candidates(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.get_unbilled_rider_tasks_for_month(p_month date)|לא קבוע|0|0|
|bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|search_path=pg_catalog, pg_temp|0|0|
|bereshit_farm.is_my_child(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.my_role()|search_path=public|0|1|
|bereshit_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|bereshit_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.recalc_rider_charge_amount(p_charge_id uuid)|לא קבוע|0|0|
|bereshit_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|search_path=bereshit_farm, public|0|0|
|bereshit_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|good_point_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|לא קבוע|0|0|
|good_point_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|good_point_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|good_point_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=bereshit_farm, public|0|0|
|good_point_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=bereshit_farm, public|0|0|
|good_point_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|search_path=good_point_farm, public|0|0|
|good_point_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer)|לא קבוע|0|0|
|good_point_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|search_path=good_point_farm, public|0|0|
|good_point_farm.create_child_special_charge_state_on_insert()|search_path=bereshit_farm, public|0|0|
|good_point_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|לא קבוע|0|0|
|good_point_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|לא קבוע|0|0|
|good_point_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|לא קבוע|0|0|
|good_point_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|לא קבוע|0|0|
|good_point_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|לא קבוע|0|0|
|good_point_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|search_path=bereshit_farm, public|0|0|
|good_point_farm.current_role()|search_path=public|0|1|
|good_point_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|good_point_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|לא קבוע|0|0|
|good_point_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_add_child_request_details(p_request_id uuid)|לא קבוע|0|0|
|good_point_farm.get_cancel_occurrence_details(p_request_id uuid)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_conflicting_parents(p_instructor_id text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|good_point_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|good_point_farm.get_instructor_day_off_impact(p_request_id uuid)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_my_children_terms_status()|לא קבוע|0|0|
|good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|good_point_farm.get_quick_makeup_candidates(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_quick_occupancy_candidates(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|good_point_farm.get_unbilled_rider_tasks_for_month(p_month date)|לא קבוע|0|0|
|good_point_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|search_path=good_point_farm, public|0|0|
|good_point_farm.is_my_child(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|good_point_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|search_path=good_point_farm, public, pg_temp|0|0|
|good_point_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|search_path=good_point_farm, public|0|0|
|good_point_farm.my_role()|search_path=public|0|1|
|good_point_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|good_point_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|search_path=good_point_farm, public|0|0|
|good_point_farm.recalc_rider_charge_amount(p_charge_id uuid)|לא קבוע|0|0|
|good_point_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|good_point_farm.schedule_child_deletion(p_child_id uuid)|search_path=bereshit_farm, public|0|1|
|good_point_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|search_path=bereshit_farm, public|0|0|
|good_point_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|search_path=bereshit_farm, public|0|0|
|good_point_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|moacha_atarim_app.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|לא קבוע|0|0|
|moacha_atarim_app.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|moacha_atarim_app.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|moacha_atarim_app.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.bump_matching_data_revision()|search_path=pg_catalog|1|0|
|moacha_atarim_app.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer)|לא קבוע|0|0|
|moacha_atarim_app.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.create_child_special_charge_state_on_insert()|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|לא קבוע|0|0|
|moacha_atarim_app.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|לא קבוע|0|0|
|moacha_atarim_app.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|לא קבוע|0|0|
|moacha_atarim_app.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|לא קבוע|0|0|
|moacha_atarim_app.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|לא קבוע|0|0|
|moacha_atarim_app.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.current_role()|search_path=public|0|1|
|moacha_atarim_app.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|moacha_atarim_app.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|moacha_atarim_app.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|לא קבוע|0|0|
|moacha_atarim_app.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.get_add_child_request_details(p_request_id uuid)|לא קבוע|0|0|
|moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.get_conflicting_parents(p_instructor_id text)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|moacha_atarim_app.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|moacha_atarim_app.get_instructor_day_off_impact(p_request_id uuid)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.get_my_children_terms_status()|לא קבוע|0|0|
|moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|moacha_atarim_app.get_quick_makeup_candidates(p_child_id uuid)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.get_quick_occupancy_candidates(p_child_id uuid)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.get_unbilled_rider_tasks_for_month(p_month date)|לא קבוע|0|0|
|moacha_atarim_app.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.is_my_child(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|search_path=moacha_atarim_app, public, pg_temp|0|0|
|moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|לא קבוע|0|0|
|moacha_atarim_app.my_role()|search_path=public|0|1|
|moacha_atarim_app.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|moacha_atarim_app.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.recalc_rider_charge_amount(p_charge_id uuid)|לא קבוע|0|0|
|moacha_atarim_app.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|moacha_atarim_app.schedule_child_deletion(p_child_id uuid)|search_path=moacha_atarim_app, public|0|1|
|moacha_atarim_app.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|search_path=moacha_atarim_app, public|0|0|
|moacha_atarim_app.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|moacha_atarim_app.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)|search_path=""|0|0|
|public.can_read_bereshit_automation_jobs()|search_path=""|0|1|
|public.has_role_in_tenant(p_tenant_id uuid, p_roles tenant_role[])|לא קבוע|0|1|
|public.parent_send_message(p_body text, p_title text, p_to_role text, p_child_id uuid, p_thread_id uuid)|search_path=bereshit_farm, public|0|0|
|raanana_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|לא קבוע|0|0|
|raanana_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|raanana_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=raanana_farm, public|0|0|
|raanana_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|לא קבוע|0|0|
|raanana_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|raanana_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=moacha_atarim_app, public|0|0|
|raanana_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|search_path=moacha_atarim_app, public|0|0|
|raanana_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|search_path=raanana_farm, public|0|0|
|raanana_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer)|לא קבוע|0|0|
|raanana_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|search_path=raanana_farm, public|0|0|
|raanana_farm.create_child_special_charge_state_on_insert()|search_path=raanana_farm, public|0|0|
|raanana_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|לא קבוע|0|0|
|raanana_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|לא קבוע|0|0|
|raanana_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|לא קבוע|0|0|
|raanana_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|לא קבוע|0|0|
|raanana_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|לא קבוע|0|0|
|raanana_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|search_path=raanana_farm, public|0|0|
|raanana_farm.current_role()|search_path=public|0|1|
|raanana_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|raanana_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|raanana_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|לא קבוע|0|0|
|raanana_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|search_path=bereshit_farm, public|0|0|
|raanana_farm.get_add_child_request_details(p_request_id uuid)|לא קבוע|0|0|
|raanana_farm.get_cancel_occurrence_details(p_request_id uuid)|search_path=moacha_atarim_app, public|0|0|
|raanana_farm.get_conflicting_parents(p_instructor_id text)|search_path=bereshit_farm, public|0|0|
|raanana_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|search_path=moacha_atarim_app, public|0|0|
|raanana_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|raanana_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|raanana_farm.get_instructor_day_off_impact(p_request_id uuid)|search_path=moacha_atarim_app, public|0|0|
|raanana_farm.get_my_children_terms_status()|לא קבוע|0|0|
|raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|לא קבוע|0|0|
|raanana_farm.get_quick_makeup_candidates(p_child_id uuid)|search_path=raanana_farm, public|0|0|
|raanana_farm.get_quick_occupancy_candidates(p_child_id uuid)|search_path=raanana_farm, public|0|0|
|raanana_farm.get_unbilled_rider_tasks_for_month(p_month date)|לא קבוע|0|0|
|raanana_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|search_path=raanana_farm, public|0|0|
|raanana_farm.is_my_child(p_child_id uuid)|search_path=bereshit_farm, public|0|0|
|raanana_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|search_path=raanana_farm, public, pg_temp|0|0|
|raanana_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|search_path=raanana_farm, public|0|0|
|raanana_farm.my_role()|search_path=public|0|1|
|raanana_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
|raanana_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|raanana_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|search_path=bereshit_farm, public|0|0|
|raanana_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|search_path=raanana_farm, public|0|0|
|raanana_farm.recalc_rider_charge_amount(p_charge_id uuid)|לא קבוע|0|0|
|raanana_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=moacha_atarim_app, public|0|0|
|raanana_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|search_path=bereshit_farm, public|0|0|
|raanana_farm.schedule_child_deletion(p_child_id uuid)|search_path=moacha_atarim_app, public|0|1|
|raanana_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|search_path=raanana_farm, public|0|0|
|raanana_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|search_path=raanana_farm, public|0|0|
|raanana_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|לא קבוע|0|0|
