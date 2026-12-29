# פונקציות בעלים, הרשמה ושיבוץ

הנתונים מבוססים על שני ייצואי SQL, ללא הפעלת פונקציות בייצור. ספירת EXECUTE מותנית גם ב־USAGE. טריגר מזוהה לפי הפניה בקטלוג. הרשאה כזו אינה מוכיחה אפשרות להפעיל את הפונקציה דרך HTTP או להשלים פעולה.

|סכמה|חתימות בעלים|anon|authenticated|service_role|ללא search_path מקובע|גוף זמין|מוזכר כטריגר|
|---|---:|---:|---:|---:|---:|---:|---:|
|public|20|16|16|20|14|1|0|
|bereshit_farm|144|61|127|70|33|2|5|
|good_point_farm|107|67|98|67|33|2|5|
|moacha_atarim_app|149|80|133|148|36|2|8|
|raanana_farm|108|68|99|68|34|2|5|
|toranto_farm|4|0|3|0|0|0|0|
|סך הכול|532|292|476|373|150|9|23|

## התאמת קריאות הלקוח לסכמות

לצד שם הקריאה מצוין מספר הפרמטרים שנשלח. הקריאות המותנות מפוצלות לפי חלופות הקוד. בכל תא נבדקו שמות הפרמטרים מהקוד מול החתימות בקטלוג. סימן שוויון מציין התאמה מלאה בשמות, תת מציין התאמה חלקית שדורשת בדיקת פרמטרי ברירת מחדל, ? מציין אובייקט ארגומנטים שלא פוענח. בעלים או קורא מציינים את מצב ההרצה. המספר בסוגריים מציין כמה חלופות נשארו. קריאות ההזמנה הציבורית נבדקו עבור anon, יתר הקריאות עבור authenticated. הכיסוי אינו מוכיח התאמה לטיפוסים, עסקאות, תלות פנימית או הפעלת מודול בחווה.

|קריאה|קובץ ושורה|public|bereshit_farm|good_point_farm|moacha_atarim_app|raanana_farm|toranto_farm|
|---|---|---|---|---|---|---|---|
|get_farms_with_riding_type (1)|src/app/services/booking-data.service.ts#L17|= בעלים|·|·|·|·|·|
|find_makeup_slots_for_lesson_by_id_number (4)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L623|·|= קורא|= קורא|= קורא|= קורא|חסר|
|get_child_makeup_candidates (1)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L1359|·|= קורא|= קורא|= קורא|= קורא|חסר|
|get_child_occupancy_candidates (1)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L1390|·|= קורא|= קורא|= קורא|= קורא|חסר|
|find_open_ended_series_slots_with_skips (3)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L1528|·|תת קורא|תת קורא|= קורא|תת קורא|חסר|
|find_series_slots_with_skips (5)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L1559|·|= קורא|= קורא|= קורא|= קורא|חסר|
|create_series_with_validation (19)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L1898|·|= קורא|= קורא|= קורא|= קורא|חסר|
|book_makeup_lesson_with_validation (13)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L2021|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|create_single_lesson_with_validation (17)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L2347|·|= קורא|= קורא|= קורא|= קורא|חסר|
|find_makeup_slots_week_to_week (3)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L2912|·|= קורא|= קורא|= קורא|= קורא|חסר|
|book_occupancy_lesson_with_validation (14)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L3168|·|תת קורא|תת קורא|תת קורא|תת קורא|חסר|
|request_occupancy_lesson (5)|src/app/appointment-scheduler/appointment-scheduler.component.ts#L3225|·|חסר|חסר|חסר|חסר|חסר|
|matching_weekly_series_candidates (3)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L282|·|חסר|חסר|= קורא|חסר|חסר|
|matching_validate_booking_start_date (8)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L487|·|חסר|חסר|= בעלים|חסר|חסר|
|get_quick_booking_slot_info (4)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1137|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|create_quick_series_with_override (19)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1274|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|create_quick_single_lesson_with_override (17)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1322|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|get_quick_occupancy_candidates (1)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1448|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|parent_offer_book (4)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1565|·|חסר|חסר|= בעלים (2)|חסר|חסר|
|parent_offer_book (5)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1565|·|חסר|חסר|= בעלים|חסר|חסר|
|waitlist_book_matching_series (9)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1582|·|חסר|חסר|= בעלים|חסר|חסר|
|book_quick_makeup_lesson_with_override (13)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1701|·|= קורא|חסר|= בעלים|חסר|חסר|
|book_quick_occupancy_lesson_with_override (16)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1749|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|parent_offer_prepare_booking (1)|src/app/pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component.ts#L1804|·|חסר|חסר|= בעלים|חסר|חסר|
|parent_offer_prepare_booking (1)|src/app/services/matching-booking.service.ts#L124|·|חסר|חסר|= בעלים|חסר|חסר|
|parent_offer_close_open_ended (1)|src/app/services/matching-booking.service.ts#L173|·|חסר|חסר|= בעלים|חסר|חסר|
|matching_check_existing_series (2)|src/app/services/matching-booking.service.ts#L394|·|חסר|חסר|= בעלים|חסר|חסר|
|matching_find_earlier_request (7)|src/app/services/matching-booking.service.ts#L558|·|חסר|חסר|= בעלים|חסר|חסר|
|parent_offer_check_booking (2)|src/app/services/matching-booking.service.ts#L640|·|חסר|חסר|= בעלים|חסר|חסר|
|end_lesson_series (3)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L844|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|add_one_time_instructor_break (6)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1791|·|= בעלים|= קורא|= קורא|= קורא|חסר|
|shorten_weekly_break_occurrence (6)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1800|·|= בעלים|= קורא|= קורא|= קורא|חסר|
|cancel_break_exception (4)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1809|·|= בעלים|= קורא|= קורא|= קורא|חסר|
|cancel_weekly_break_occurrence (4)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L1816|·|= בעלים|= קורא|חסר|= קורא|חסר|
|find_series_slots_with_skips (5)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L3583|·|= קורא|= קורא|= קורא|= קורא|חסר|
|auto_assign_horses_and_arenas (1)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L4509|·|= קורא|= קורא|= קורא|= קורא|חסר|
|find_makeup_slots_week_to_week (3)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L4638|·|= קורא|= קורא|= קורא|= קורא|חסר|
|move_lesson_occurrence (8)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L5032|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|move_lesson_occurrence_reviewed (10)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L5032|·|= בעלים|·|·|·|·|
|move_lesson_series (7)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L5065|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|delete_lesson_or_series (2)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L5451|·|= בעלים|חסר|= בעלים|= בעלים|חסר|
|count_remaining_series_lessons_for_move (2)|src/app/pages/schedule/secretary-schedule/secretary-schedule.ts#L5528|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|parent_request_cancel_lesson (4)|src/app/pages/schedule/parent-schedule/parent-schedule.ts#L630|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|my_pending_intake_names (0)|src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L649|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|add_one_time_instructor_break (6)|src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L1984|·|= בעלים|= קורא|= קורא|= קורא|חסר|
|shorten_weekly_break_occurrence (6)|src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L1993|·|= בעלים|= קורא|= קורא|= קורא|חסר|
|cancel_break_exception (4)|src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L2002|·|= בעלים|= קורא|= קורא|= קורא|חסר|
|cancel_weekly_break_occurrence (4)|src/app/pages/schedule/instructor-schedule/instructor-schedule.ts#L2009|·|= בעלים|= קורא|חסר|= קורא|חסר|
|approve_new_series_request (3)|src/app/services/series-requests.service.ts#L34|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|
|reject_new_series_request (3)|src/app/services/series-requests.service.ts#L44|·|= בעלים|= בעלים|= בעלים|= בעלים|חסר|

## תלויות הדורשות בדיקת שקילות לאחר שינוי RLS

נכללו רק פונקציות קורא מהמסלולים שנסרקו שבהן הקטלוג מזהה אזכורים אפשריים של מקורות שסוננו. התאמת טקסט לבדה אינה קובעת אם הפונקציה קוראת, כותבת או נעזרת בפונקציית בעלים נוספת. התלויות בתוצאה ובזמינות דורשות בדיקה בעותק תואם.

|סכמה|פונקציה|אזכורי מקורות רלוונטיים|
|---|---|---|
|bereshit_farm|auto_assign_horses_and_arenas|lessons, lessons_occurrences|
|bereshit_farm|book_quick_makeup_lesson_with_override|lessons|
|bereshit_farm|create_series_with_validation|lessons|
|bereshit_farm|create_single_lesson_with_validation|lessons|
|bereshit_farm|find_makeup_slots_for_lesson_by_id_number|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|bereshit_farm|find_open_ended_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|bereshit_farm|find_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|bereshit_farm|get_child_makeup_candidates|lessons, lessons_occurrences|
|bereshit_farm|get_child_occupancy_candidates|lessons|
|bereshit_farm|move_lesson_series|instructors, lessons|
|good_point_farm|add_one_time_instructor_break|lessons, lessons_occurrences|
|good_point_farm|auto_assign_horses_and_arenas|lessons, lessons_occurrences|
|good_point_farm|create_series_with_validation|lessons|
|good_point_farm|create_single_lesson_with_validation|lessons|
|good_point_farm|find_makeup_slots_for_lesson_by_id_number|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|good_point_farm|find_open_ended_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|good_point_farm|find_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|good_point_farm|get_child_makeup_candidates|lessons, lessons_occurrences|
|good_point_farm|get_child_occupancy_candidates|lessons|
|good_point_farm|move_lesson_series|instructors, lessons|
|good_point_farm|shorten_weekly_break_occurrence|instructor_weekly_availability|
|moacha_atarim_app|add_one_time_instructor_break|lessons, lessons_occurrences|
|moacha_atarim_app|auto_assign_horses_and_arenas|lessons, lessons_occurrences|
|moacha_atarim_app|create_series_with_validation|lessons|
|moacha_atarim_app|create_single_lesson_with_validation|lessons|
|moacha_atarim_app|find_makeup_slots_for_lesson_by_id_number|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|moacha_atarim_app|find_open_ended_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|moacha_atarim_app|find_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|moacha_atarim_app|get_child_makeup_candidates|lessons, lessons_occurrences|
|moacha_atarim_app|get_child_occupancy_candidates|lessons|
|moacha_atarim_app|matching_weekly_series_candidates|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|moacha_atarim_app|shorten_weekly_break_occurrence|instructor_weekly_availability|
|raanana_farm|add_one_time_instructor_break|lessons, lessons_occurrences|
|raanana_farm|auto_assign_horses_and_arenas|lessons, lessons_occurrences|
|raanana_farm|create_series_with_validation|lessons|
|raanana_farm|create_single_lesson_with_validation|lessons|
|raanana_farm|find_makeup_slots_for_lesson_by_id_number|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|raanana_farm|find_open_ended_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|raanana_farm|find_series_slots_with_skips|children, instructor_weekly_availability, instructors, lessons, lessons_occurrences|
|raanana_farm|get_child_makeup_candidates|lessons, lessons_occurrences|
|raanana_farm|get_child_occupancy_candidates|lessons|
|raanana_farm|move_lesson_series|instructors, lessons|
|raanana_farm|shorten_weekly_break_occurrence|instructor_weekly_availability|

## בקרה לפי חתימה

המספרים בעמודת הפעלה מתייחסים לפי הסדר ל־anon, authenticated, service_role. אזכור תפקיד ו־SQL דינמי נגזרו מהקטלוג. שדה תפקיד אינו הוכחת אימות. נדרש לעיין בגוף ולבדוק את מקורות ההרשאה גם אם הנתיב קבוע.

|חתימה|כתובת סכמה ב־API|הפעלה|search_path|SQL דינמי|אזכור תפקיד|טריגר מזוהה|גוף זמין|
|---|---|---|---|---|---|---|---|
|bereshit_farm.add_one_time_instructor_break(p_instructor_id_number text, p_break_date date, p_start_time time without time zone, p_end_time time without time zone, p_created_by_uid text, p_created_by_role text)|1|0/1/0|search_path=pg_catalog, public, bereshit_farm|0|0|0|0|
|bereshit_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.approve_collection(p_rows jsonb)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.assign_intake_instructor(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.attach_signed_terms_pdf(p_child_id uuid, p_document_id uuid, p_bucket text, p_path text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.authorize_collection_override(p_row jsonb, p_fingerprint text, p_reason text, p_confirmed boolean)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.book_quick_occupancy_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_base_lesson_date date, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.can_review_collections()|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.cancel_break_exception(p_exception_id uuid, p_canceled_by_uid text, p_canceled_by_role text, p_cancel_reason text)|1|0/1/0|search_path=pg_catalog, public, bereshit_farm|0|0|0|0|
|bereshit_farm.cancel_services_when_horse_inactive()|1|1/1/1|search_path=bereshit_farm, public|0|0|1|0|
|bereshit_farm.cancel_tasks_when_service_cancelled()|1|1/1/1|search_path=bereshit_farm, public|0|0|1|0|
|bereshit_farm.cancel_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_created_by_uid text, p_created_by_role text)|1|0/1/0|search_path=pg_catalog, public, bereshit_farm|0|0|0|0|
|bereshit_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|1|0/1/0|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type bereshit_farm.lesson_type, p_new_repeat_weeks integer)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.claim_collection(p_approval uuid, p_attempt uuid, p_subject text, p_tenant text, p_parent text, p_charge uuid, p_amount integer, p_method text)|1|0/0/1|search_path=pg_catalog, pg_temp|0|1|0|0|
|bereshit_farm.closing_receipts(p_parent_uid text, p_charge_id uuid)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.collection_review_queue()|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.contact_role()|1|0/1/0|search_path=""|0|1|0|0|
|bereshit_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.create_child_special_charge_state_on_insert()|1|1/1/1|search_path=bereshit_farm, public|0|0|1|0|
|bereshit_farm.create_child_terms_requirement(p_child_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|1|0/0/0|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.current_role()|1|1/1/1|search_path=public|0|1|0|0|
|bereshit_farm.current_tenant_id()|1|1/1/1|search_path=public|0|0|0|0|
|bereshit_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.edit_parent_billing(p_action text, p_parent_uid text, p_charge_id uuid, p_child_id uuid, p_amount integer, p_reason text, p_credit_id uuid)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|1|1/1/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.finish_collection(p_attempt uuid, p_outcome text, p_provider text, p_profile uuid, p_note text, p_invoice boolean)|1|0/0/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.get_add_child_request_details(p_request_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.get_cancel_occurrence_details(p_request_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.get_conflicting_parents(p_instructor_id text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.get_instructor_day_off_impact(p_request_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.get_integration_secrets(p_provider text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.get_my_children_terms_status()|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.get_parent_intake_questions(p_intake uuid)|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|bereshit_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.get_quick_makeup_candidates(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.get_quick_occupancy_candidates(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.get_submitted_parent_intake(p_intake uuid)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.get_submitted_parent_intake_ids()|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|bereshit_farm.get_unbilled_rider_tasks_for_month(p_month date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.guard_parent_payment(p_parent_uid text, p_charge_id uuid, p_amount integer, p_request uuid)|1|0/0/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.hold_card_collection(p_attempt uuid, p_profile uuid, p_stage text, p_code text, p_provider text)|1|0/0/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|1|1/1/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.instructor_completed_ids()|1|0/0/0|search_path=bereshit_farm, pg_temp|0|1|0|0|
|bereshit_farm.instructor_intake_details(p_id uuid)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.instructor_intake_queue()|1|0/0/0|search_path=bereshit_farm, pg_temp|0|1|0|0|
|bereshit_farm.intake_check_response()|1|0/0/0|search_path=bereshit_farm, pg_temp|0|1|1|0|
|bereshit_farm.intake_instructor_email(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.intake_pin_version()|1|0/0/0|search_path=bereshit_farm, pg_temp|0|0|1|0|
|bereshit_farm.intake_require_secretary()|1|0/0/0|search_path=pg_catalog|0|1|0|0|
|bereshit_farm.intake_saved_goal_ids(p_intake uuid)|1|0/0/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.invoice_context(p_actor text, p_ids uuid[])|1|0/0/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.invoice_transition(p_actor text, p_payment uuid, p_version text, p_op text, p_child uuid, p_data jsonb)|1|0/0/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.is_instructor()|1|1/1/1|search_path=public|0|1|0|0|
|bereshit_farm.is_my_child(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.is_parent()|1|1/1/1|search_path=public|0|1|0|0|
|bereshit_farm.list_my_parent_announcements()|1|0/1/0|search_path=""|0|1|0|0|
|bereshit_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|1|1/1/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.move_lesson_occurrence_reviewed(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text, p_override_approved boolean, p_override_reason text)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.my_completed_intakes()|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|1|
|bereshit_farm.my_instructor_intakes()|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|1|
|bereshit_farm.my_parent_draft_ids()|1|0/1/0|search_path=bereshit_farm, pg_temp|0|1|0|0|
|bereshit_farm.my_pending_intake_names()|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.my_role()|1|1/1/1|search_path=public|0|1|0|0|
|bereshit_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.open_parent_intake(p_intake uuid)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|1|0|0|
|bereshit_farm.parent_intake_form(p_intake uuid)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.preview_collection(p_rows jsonb)|1|0/1/0|search_path=pg_catalog, pg_temp|0|1|0|0|
|bereshit_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.previous_intake_email(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.publish_parent_message(p_job_id text, p_subject text, p_body text, p_parent_uids text[])|1|0/0/1|search_path=""|0|0|0|0|
|bereshit_farm.recalc_rider_charge_amount(p_charge_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.recalculate_draft_charge(p_charge_id uuid)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text, p_expected text, p_approve_history boolean)|1|0/1/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.record_closing_transfer(p_parent_uid text, p_charge_id uuid, p_item uuid, p_amount integer, p_reference text, p_date date)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.record_instructor_absence(p_absence jsonb, p_request jsonb, p_decided_by text, p_decision_note text, p_cancel_note text)|1|0/0/1|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.reject_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.remove_draft_charge_item(p_charge_id uuid, p_item_id uuid, p_row_type text)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.reopen_intake(p_intake uuid, p_section text)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.request_parent_intake(p_child uuid)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.resolve_card_collection(p_attempt uuid, p_charge uuid, p_amount integer, p_revision integer, p_outcome text, p_evidence text, p_provider text, p_confirmed boolean)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.restore_draft_charge_item(p_charge_id uuid, p_item_id uuid, p_row_type text)|1|0/1/0|search_path=pg_catalog, pg_temp|0|0|0|0|
|bereshit_farm.revise_parent_intake(p_id uuid, p_revision text, p_answers jsonb)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.run_daily_independent_riders_billing()|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.run_independent_riders_billing(p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.save_instructor_submission(p_intake uuid, p_answers jsonb, p_goals text[], p_token uuid, p_goal_ids uuid[])|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.save_intake_form(p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/0/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.save_intake_section(p_section text, p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|1|0|0|
|bereshit_farm.schedule_child_deletion(p_child_id uuid)|1|0/1/0|search_path=bereshit_farm, public|0|1|0|0|
|bereshit_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|bereshit_farm.secretary_intake_answers(p_id uuid)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.secretary_intake_forms()|1|0/0/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.secretary_intake_overview()|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.secretary_response_form(p_intake uuid, p_section text)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.secretary_section_forms(p_section text)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.send_parent_contact(p_request_id uuid, p_conversation_id uuid, p_subject text, p_body text)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.shorten_weekly_break_occurrence(p_weekly_availability_id uuid, p_break_date date, p_new_start_time time without time zone, p_new_end_time time without time zone, p_created_by_uid text, p_created_by_role text)|1|0/1/0|search_path=pg_catalog, public, bereshit_farm|0|0|0|0|
|bereshit_farm.sign_child_terms(p_child_id uuid, p_signed_name text, p_signature_svg text, p_signature_text text, p_user_agent text, p_ip text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.start_instructor_intake(p_intake uuid)|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.submit_instructor_intake(p_intake uuid, p_answers jsonb, p_goals text[])|1|0/1/0|search_path=bereshit_farm, pg_temp|0|0|0|0|
|bereshit_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.submit_parent_intake(p_intake uuid, p_answers jsonb)|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|bereshit_farm.transfer_intake(p_id uuid, p_previous text, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|bereshit_farm.upsert_integration_secret(p_provider text, p_key_name text, p_enc_iv bytea, p_enc_tag bytea, p_enc_data bytea, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|bereshit_farm.waitlist_add_entry(p_parent_uid text, p_child_uuid uuid, p_riding_type_id uuid, p_requested_day date, p_time_window_start time without time zone, p_time_window_end time without time zone, p_preferred_instructor_uid text, p_preferred_arena_id uuid, p_preferred_horse_id uuid, p_notes text)|1|0/1/0|לא קבוע|0|0|0|0|
|bereshit_farm.waitlist_change_priority(p_entry_id uuid, p_new_priority integer)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_change_status(p_entry_id uuid, p_new_status bereshit_farm.waitlist_request_status)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_close_external_request(p_request_id uuid, p_closure_reason text, p_closure_note text)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_delete_request(p_entry_id uuid)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_import_external_requests(p_source text, p_rows jsonb)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_move_entry(p_entry_id uuid, p_before_id uuid, p_after_id uuid)|1|0/1/0|לא קבוע|0|0|0|0|
|bereshit_farm.waitlist_normalize_positions(p_riding_type_id uuid)|1|0/1/0|לא קבוע|0|0|0|0|
|bereshit_farm.waitlist_register_external_decline(p_request_id uuid)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_reorder_external_request(p_request_id uuid, p_target_position integer)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_reorder_within_priority(p_entry_id uuid, p_target_position integer)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_set_priority(p_entry_id uuid, p_priority integer)|1|0/1/0|לא קבוע|0|0|0|0|
|bereshit_farm.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)|1|0/1/0|search_path=""|0|0|0|0|
|bereshit_farm.waitlist_update_request(p_entry_id uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)|1|0/1/0|search_path=""|0|0|0|0|
|good_point_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.assign_intake_instructor(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.attach_signed_terms_pdf(p_child_id uuid, p_document_id uuid, p_bucket text, p_path text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.book_quick_occupancy_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_base_lesson_date date, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.cancel_services_when_horse_inactive()|1|1/1/1|search_path=good_point_farm, public|0|0|1|0|
|good_point_farm.cancel_tasks_when_service_cancelled()|1|1/1/1|search_path=good_point_farm, public|0|0|1|0|
|good_point_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|1|1/1/0|search_path=good_point_farm, public|0|0|0|0|
|good_point_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type good_point_farm.lesson_type, p_new_repeat_weeks integer)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.contact_role()|1|0/1/0|search_path=""|0|1|0|0|
|good_point_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|1|1/1/1|search_path=good_point_farm, public|0|0|0|0|
|good_point_farm.create_child_special_charge_state_on_insert()|1|1/1/1|search_path=bereshit_farm, public|0|0|1|0|
|good_point_farm.create_child_terms_requirement(p_child_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.current_role()|1|1/1/1|search_path=public|0|1|0|0|
|good_point_farm.current_tenant_id()|1|1/1/1|search_path=public|0|0|0|0|
|good_point_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_add_child_request_details(p_request_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.get_cancel_occurrence_details(p_request_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_conflicting_parents(p_instructor_id text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.get_instructor_day_off_impact(p_request_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_integration_secrets(p_provider text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.get_my_children_terms_status()|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.get_parent_intake_questions(p_intake uuid)|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|good_point_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.get_quick_makeup_candidates(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_quick_occupancy_candidates(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.get_submitted_parent_intake(p_intake uuid)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.get_submitted_parent_intake_ids()|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|good_point_farm.get_unbilled_rider_tasks_for_month(p_month date)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|1|1/1/1|search_path=good_point_farm, public|0|0|0|0|
|good_point_farm.instructor_completed_ids()|1|0/0/0|search_path=good_point_farm, pg_temp|0|1|0|0|
|good_point_farm.instructor_intake_details(p_id uuid)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.instructor_intake_queue()|1|0/0/0|search_path=good_point_farm, pg_temp|0|1|0|0|
|good_point_farm.intake_check_response()|1|0/0/0|search_path=good_point_farm, pg_temp|0|1|1|0|
|good_point_farm.intake_instructor_email(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.intake_pin_version()|1|0/0/0|search_path=good_point_farm, pg_temp|0|0|1|0|
|good_point_farm.intake_require_secretary()|1|0/0/0|search_path=pg_catalog|0|1|0|0|
|good_point_farm.intake_saved_goal_ids(p_intake uuid)|1|0/0/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.is_instructor()|1|1/1/1|search_path=public|0|1|0|0|
|good_point_farm.is_my_child(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.is_parent()|1|1/1/1|search_path=public|0|1|0|0|
|good_point_farm.list_my_parent_announcements()|1|0/1/0|search_path=""|0|1|0|0|
|good_point_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|1|1/1/1|search_path=good_point_farm, public, pg_temp|0|0|0|0|
|good_point_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|1|1/1/1|search_path=good_point_farm, public|0|0|0|0|
|good_point_farm.my_completed_intakes()|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|1|
|good_point_farm.my_instructor_intakes()|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|1|
|good_point_farm.my_parent_draft_ids()|1|0/1/0|search_path=good_point_farm, pg_temp|0|1|0|0|
|good_point_farm.my_pending_intake_names()|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.my_role()|1|1/1/1|search_path=public|0|1|0|0|
|good_point_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.open_parent_intake(p_intake uuid)|1|0/1/0|search_path=good_point_farm, pg_temp|0|1|0|0|
|good_point_farm.parent_intake_form(p_intake uuid)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|search_path=good_point_farm, public|0|0|0|0|
|good_point_farm.previous_intake_email(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.publish_parent_message(p_job_id text, p_subject text, p_body text, p_parent_uids text[])|1|0/0/1|search_path=""|0|0|0|0|
|good_point_farm.recalc_rider_charge_amount(p_charge_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.reject_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.reopen_intake(p_intake uuid, p_section text)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.request_parent_intake(p_child uuid)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.revise_parent_intake(p_id uuid, p_revision text, p_answers jsonb)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.run_daily_independent_riders_billing()|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.run_independent_riders_billing(p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.save_instructor_submission(p_intake uuid, p_answers jsonb, p_goals text[], p_token uuid, p_goal_ids uuid[])|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.save_intake_form(p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/0/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.save_intake_section(p_section text, p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)|1|0/1/0|search_path=good_point_farm, pg_temp|0|1|0|0|
|good_point_farm.schedule_child_deletion(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|1|0|0|
|good_point_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|good_point_farm.secretary_intake_answers(p_id uuid)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.secretary_intake_forms()|1|0/0/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.secretary_intake_overview()|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.secretary_response_form(p_intake uuid, p_section text)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.secretary_section_forms(p_section text)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.send_parent_contact(p_request_id uuid, p_conversation_id uuid, p_subject text, p_body text)|1|0/1/0|search_path=""|0|0|0|0|
|good_point_farm.sign_child_terms(p_child_id uuid, p_signed_name text, p_signature_svg text, p_signature_text text, p_user_agent text, p_ip text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.start_instructor_intake(p_intake uuid)|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.submit_instructor_intake(p_intake uuid, p_answers jsonb, p_goals text[])|1|0/1/0|search_path=good_point_farm, pg_temp|0|0|0|0|
|good_point_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.submit_parent_intake(p_intake uuid, p_answers jsonb)|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|good_point_farm.transfer_intake(p_id uuid, p_previous text, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|good_point_farm.upsert_integration_secret(p_provider text, p_key_name text, p_enc_iv bytea, p_enc_tag bytea, p_enc_data bytea, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.waitlist_add_entry(p_parent_uid text, p_child_uuid uuid, p_riding_type_id uuid, p_requested_day date, p_time_window_start time without time zone, p_time_window_end time without time zone, p_preferred_instructor_uid text, p_preferred_arena_id uuid, p_preferred_horse_id uuid, p_notes text)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.waitlist_move_entry(p_entry_id uuid, p_before_id uuid, p_after_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.waitlist_normalize_positions(p_riding_type_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|good_point_farm.waitlist_set_priority(p_entry_id uuid, p_priority integer)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.assign_intake_instructor(p_id uuid, p_uid text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.attach_signed_terms_pdf(p_child_id uuid, p_document_id uuid, p_bucket text, p_path text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.book_quick_makeup_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.book_quick_occupancy_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_base_lesson_date date, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.bump_matching_data_revision()|1|1/1/1|search_path=pg_catalog|1|0|1|0|
|moacha_atarim_app.cancel_services_when_horse_inactive()|1|1/1/1|search_path=moacha_atarim_app, public|0|0|1|0|
|moacha_atarim_app.cancel_tasks_when_service_cancelled()|1|1/1/1|search_path=moacha_atarim_app, public|0|0|1|0|
|moacha_atarim_app.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type moacha_atarim_app.lesson_type, p_new_repeat_weeks integer)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.clear_matches_on_waitlist_pause()|1|0/0/1|search_path=pg_catalog|0|0|1|0|
|moacha_atarim_app.contact_role()|1|0/1/1|search_path=""|0|1|0|0|
|moacha_atarim_app.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.create_child_special_charge_state_on_insert()|1|1/1/1|search_path=moacha_atarim_app, public|0|0|1|0|
|moacha_atarim_app.create_child_terms_requirement(p_child_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.current_role()|1|1/1/1|search_path=public|0|1|0|0|
|moacha_atarim_app.current_tenant_id()|1|1/1/1|search_path=public|0|0|0|0|
|moacha_atarim_app.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.delete_waitlist_entries_on_child_deleted()|1|0/0/1|search_path=pg_catalog|0|0|1|0|
|moacha_atarim_app.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.get_add_child_request_details(p_request_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.get_cancel_occurrence_details(p_request_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.get_conflicting_parents(p_instructor_id text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.get_instructor_day_off_impact(p_request_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.get_integration_secrets(p_provider text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.get_my_children_terms_status()|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.get_parent_intake_questions(p_intake uuid)|1|0/1/1|search_path=pg_catalog|0|1|0|0|
|moacha_atarim_app.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.get_quick_makeup_candidates(p_child_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.get_quick_occupancy_candidates(p_child_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.get_submitted_parent_intake(p_intake uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.get_submitted_parent_intake_ids()|1|0/1/1|search_path=pg_catalog|0|1|0|0|
|moacha_atarim_app.get_unbilled_rider_tasks_for_month(p_month date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.instructor_completed_ids()|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|1|0|0|
|moacha_atarim_app.instructor_intake_details(p_id uuid)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.instructor_intake_queue()|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|1|0|0|
|moacha_atarim_app.intake_check_response()|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|1|1|0|
|moacha_atarim_app.intake_instructor_email(p_id uuid, p_uid text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.intake_pin_version()|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|0|1|0|
|moacha_atarim_app.intake_require_secretary()|1|0/0/1|search_path=pg_catalog|0|1|0|0|
|moacha_atarim_app.intake_saved_goal_ids(p_intake uuid)|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.is_instructor()|1|1/1/1|search_path=public|0|1|0|0|
|moacha_atarim_app.is_my_child(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.is_parent()|1|1/1/1|search_path=public|0|1|0|0|
|moacha_atarim_app.list_my_parent_announcements()|1|0/1/1|search_path=""|0|1|0|0|
|moacha_atarim_app.matching_check_existing_series(p_entry_id uuid, p_series_start_date date)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_find_earlier_request(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_get_run_freshness(p_run_id uuid)|1|1/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_load_latest_request_run(p_request_id uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_load_latest_run()|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_run_automatic_if_due()|1|0/0/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_search_and_save_request_run(p_request_id uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_search_and_save_run()|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.matching_validate_booking_start_date(p_entry_id uuid, p_original_start_date date, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|1|1/1/1|search_path=moacha_atarim_app, public, pg_temp|0|0|0|0|
|moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.my_completed_intakes()|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|1|
|moacha_atarim_app.my_instructor_intakes()|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|1|
|moacha_atarim_app.my_parent_draft_ids()|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|1|0|0|
|moacha_atarim_app.my_pending_intake_names()|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.my_role()|1|1/1/1|search_path=public|0|1|0|0|
|moacha_atarim_app.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.open_parent_intake(p_intake uuid)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|1|0|0|
|moacha_atarim_app.parent_intake_form(p_intake uuid)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.parent_offer_book(p_offer_id uuid, p_payment_plan_id uuid, p_confirmed_earlier_request_ids uuid[], p_payment_docs_url text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_book(p_offer_id uuid, p_payment_plan_id uuid, p_confirmed_earlier_request_ids uuid[], p_payment_docs_url text, p_series_start_date date)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_check_booking(p_offer_id uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_check_booking(p_offer_id uuid, p_series_start_date date)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_close_open_ended(p_offer_id uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_close_processing(p_offer_id uuid, p_processing_status text)|1|0/0/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_close_processing(p_offer_id uuid, p_processing_status text, p_closure_note text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_create(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_is_current_for_email(p_offer_id uuid)|1|0/0/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_prepare_booking(p_offer_id uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_replace_pending(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_replace_start_date(p_offer_id uuid, p_series_start_date date)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offer_respond(p_offer_id uuid, p_response text)|1|0/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.parent_offers_create_automatic(p_run_id uuid)|1|0/0/0|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_offers_process_latest_automatic_run()|1|0/0/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.previous_intake_email(p_id uuid, p_uid text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.publish_parent_message(p_job_id text, p_subject text, p_body text, p_parent_uids text[])|1|0/0/1|search_path=""|0|0|0|0|
|moacha_atarim_app.recalc_rider_charge_amount(p_charge_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.reject_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|moacha_atarim_app.reopen_intake(p_intake uuid, p_section text)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.request_parent_intake(p_child uuid)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.revise_parent_intake(p_id uuid, p_revision text, p_answers jsonb)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.run_daily_independent_riders_billing()|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.run_independent_riders_billing(p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.save_instructor_submission(p_intake uuid, p_answers jsonb, p_goals text[], p_token uuid, p_goal_ids uuid[])|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.save_intake_form(p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.save_intake_section(p_section text, p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|1|0|0|
|moacha_atarim_app.schedule_child_deletion(p_child_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|1|0|0|
|moacha_atarim_app.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|moacha_atarim_app.secretary_intake_answers(p_id uuid)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.secretary_intake_forms()|1|0/0/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.secretary_intake_overview()|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.secretary_response_form(p_intake uuid, p_section text)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.secretary_section_forms(p_section text)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.send_parent_contact(p_request_id uuid, p_conversation_id uuid, p_subject text, p_body text)|1|0/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.sign_child_terms(p_child_id uuid, p_signed_name text, p_signature_svg text, p_signature_text text, p_user_agent text, p_ip text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.start_instructor_intake(p_intake uuid)|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.submit_instructor_intake(p_intake uuid, p_answers jsonb, p_goals text[])|1|0/1/1|search_path=moacha_atarim_app, pg_temp|0|0|0|0|
|moacha_atarim_app.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.submit_parent_intake(p_intake uuid, p_answers jsonb)|1|0/1/1|search_path=pg_catalog|0|1|0|0|
|moacha_atarim_app.transfer_intake(p_id uuid, p_previous text, p_uid text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.upsert_integration_secret(p_provider text, p_key_name text, p_enc_iv bytea, p_enc_tag bytea, p_enc_data bytea, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.waitlist_add_entry(p_parent_uid text, p_child_uuid uuid, p_riding_type_id uuid, p_requested_day date, p_time_window_start time without time zone, p_time_window_end time without time zone, p_preferred_instructor_uid text, p_preferred_arena_id uuid, p_preferred_horse_id uuid, p_notes text)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.waitlist_book_matching_series(p_entry_id uuid, p_series_start_date date, p_instructor_id text, p_start_time time without time zone, p_end_time time without time zone, p_riding_type_id uuid, p_slot_kind text, p_payment_plan_id uuid, p_payment_docs_url text)|1|0/1/1|search_path=pg_catalog|0|0|0|0|
|moacha_atarim_app.waitlist_change_priority(p_entry_id uuid, p_new_priority integer)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_change_status(p_entry_id uuid, p_new_status moacha_atarim_app.waitlist_request_status)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_close_external_request(p_request_id uuid, p_closure_reason text, p_closure_note text)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_create_request(p_parent_uid text, p_child_uuid uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)|1|0/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_delete_request(p_entry_id uuid)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_import_external_requests(p_source text, p_rows jsonb)|1|0/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_move_entry(p_entry_id uuid, p_before_id uuid, p_after_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.waitlist_normalize_positions(p_riding_type_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.waitlist_register_external_decline(p_request_id uuid)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_reorder_external_request(p_request_id uuid, p_target_position integer)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_reorder_within_priority(p_entry_id uuid, p_target_position integer)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_set_priority(p_entry_id uuid, p_priority integer)|1|1/1/1|לא קבוע|0|0|0|0|
|moacha_atarim_app.waitlist_update_external_request(p_request_id uuid, p_parent_name text, p_phone text, p_additional_phone text, p_email text, p_health_fund text, p_health_fund_other text, p_previous_riding text, p_previous_riding_details text, p_referral_reason_text text, p_riding_type_ids uuid[], p_availability jsonb)|1|1/1/1|search_path=""|0|0|0|0|
|moacha_atarim_app.waitlist_update_request(p_entry_id uuid, p_priority integer, p_all_riding_types boolean, p_riding_type_ids uuid[], p_all_instructors boolean, p_instructor_ids text[], p_all_times boolean, p_availability jsonb, p_notes text)|1|0/1/1|search_path=""|0|0|0|0|
|public.admin_add_version(tenant_schema text, p_agreement_code text, p_severity text, p_body_md text, p_storage_path text, p_effective_from timestamp with time zone, p_publish_now boolean)|1|1/1/1|לא קבוע|1|0|0|0|
|public.admin_archive_agreement(tenant_schema text, p_agreement_code text)|1|1/1/1|לא קבוע|1|0|0|0|
|public.admin_create_agreement(tenant_schema text, p_code text, p_title text, p_scope text, p_language text, p_requires_resign_on_major boolean, p_renewal_iso8601 text, p_renewal_notify_days integer)|1|1/1/1|לא קבוע|1|0|0|0|
|public.admin_publish_version(tenant_schema text, p_agreement_code text, p_version integer)|1|1/1/1|לא קבוע|1|0|0|0|
|public.admin_set_target(tenant_schema text, p_agreement_code text, p_activity_tag text, p_min_child_age integer, p_max_child_age integer, p_required boolean)|1|1/1/1|לא קבוע|1|0|0|0|
|public.can_read_bereshit_automation_jobs()|1|1/1/1|search_path=""|0|1|0|0|
|public.create_farm_from_template(p_farm_name text, p_target_schema text, p_copy_data boolean, p_template_schema text)|1|1/1/1|לא קבוע|0|0|0|0|
|public.current_tenant_id_from_schema()|1|1/1/1|search_path=public|0|0|0|0|
|public.get_enabled_features_for_schema(p_schema_name text)|1|1/1/1|search_path=public|0|0|0|1|
|public.get_farms_with_riding_type(p_code text)|1|1/1/1|search_path=public|1|0|0|0|
|public.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|public.get_required_agreements(tenant_schema text, child uuid, parent uuid, activity_tag text)|1|1/1/1|לא קבוע|1|0|0|0|
|public.grant_farm_permissions(p_schema text)|1|0/0/1|לא קבוע|1|0|0|0|
|public.has_role_in_tenant(p_tenant_id uuid, p_roles tenant_role[])|1|1/1/1|לא קבוע|0|1|0|0|
|public.parent_send_message(p_body text, p_title text, p_to_role text, p_child_id uuid, p_thread_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|public.parent_send_message(p_thread_id uuid, p_child_id uuid, p_body text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|public.process_due_child_deletions_all_schemas()|1|0/0/1|לא קבוע|1|0|0|0|
|public.seed_new_farm_system_options(p_schema text)|1|0/0/1|לא קבוע|1|0|0|0|
|public.setup_new_farm_schema(p_new_schema text, p_template_schema text, p_copy_data boolean)|1|0/0/1|לא קבוע|1|0|0|0|
|public.try_acquire_billing_lock(p_lock_key text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.apply_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer, p_makeup_base_exception_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.approve_add_child_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.approve_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.approve_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.approve_secretarial_cancel_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.assign_intake_instructor(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.attach_signed_terms_pdf(p_child_id uuid, p_document_id uuid, p_bucket text, p_path text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.book_makeup_lesson(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|raanana_farm.book_makeup_lesson_with_validation(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|raanana_farm.book_quick_occupancy_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_occur_date date, p_start_time time without time zone, p_end_time time without time zone, p_base_lesson_uid uuid, p_base_lesson_date date, p_status text, p_origin text, p_payment_source text, p_approval_id uuid, p_payment_plan_id uuid, p_riding_type_id uuid, p_capacity integer, p_current_booked integer)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.cancel_services_when_horse_inactive()|1|1/1/1|search_path=raanana_farm, public|0|0|1|0|
|raanana_farm.cancel_tasks_when_service_cancelled()|1|1/1/1|search_path=raanana_farm, public|0|0|1|0|
|raanana_farm.change_series_payment_plan(p_lesson_id uuid, p_payment_plan_id uuid, p_effective_from date, p_created_by_uid text, p_note text)|1|1/1/0|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.check_lesson_type_change(p_lesson_id uuid, p_effective_occur_date date, p_new_lesson_type raanana_farm.lesson_type, p_new_repeat_weeks integer)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.contact_role()|1|0/1/0|search_path=""|0|1|0|0|
|raanana_farm.count_remaining_series_lessons_for_move(p_lesson_id uuid, p_from_date date)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.create_child_special_charge_state_on_insert()|1|1/1/1|search_path=raanana_farm, public|0|0|1|0|
|raanana_farm.create_child_terms_requirement(p_child_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.create_monthly_charge_for_independent_rider(p_rider_uid text, p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.create_quick_series_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_series_start_date date, p_start_time time without time zone, p_riding_type_id uuid, p_payment_plan_id uuid, p_payment_source text, p_is_open_ended boolean, p_repeat_weeks integer, p_series_search_horizon_days integer, p_existing_approval_id uuid, p_referral_url text, p_payment_docs_url text, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_origin text, p_max_participants integer)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.create_quick_single_lesson_with_override(p_child_id uuid, p_instructor_id_number text, p_instructor_uid text, p_lesson_date date, p_start_time time without time zone, p_end_time time without time zone, p_max_participants integer, p_payment_source text, p_existing_approval_id uuid, p_payment_plan_id uuid, p_funding_source_id uuid, p_approval_number text, p_total_lessons integer, p_referral_url text, p_payment_docs_url text, p_riding_type_id uuid, p_origin text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.create_rider_additional_charge_item(p_charge_id uuid, p_amount_agorot integer, p_description text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.create_rider_credit(p_charge_id uuid, p_amount_agorot integer, p_reason text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.create_special_charge_items_for_parent(p_parent_uid text, p_charge_id uuid, p_billing_date date)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.current_role()|1|1/1/1|search_path=public|0|1|0|0|
|raanana_farm.current_tenant_id()|1|1/1/1|search_path=public|0|0|0|0|
|raanana_farm.delete_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.delete_lesson_or_series(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.end_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.find_series_starts(p_child_id uuid, p_lesson_count integer, p_instructor_id_number text, p_from_date date, p_to_date date)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.get_add_child_request_details(p_request_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.get_cancel_occurrence_details(p_request_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|raanana_farm.get_conflicting_parents(p_instructor_id text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.get_existing_lesson_participants(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_riding_type_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|raanana_farm.get_impacted_lessons_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.get_impacted_parents_by_availability(p_instructor_id text, p_day_of_week text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.get_instructor_day_off_impact(p_request_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|raanana_farm.get_integration_secrets(p_provider text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.get_my_children_terms_status()|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.get_parent_intake_questions(p_intake uuid)|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|raanana_farm.get_quick_booking_slot_info(p_instructor_id_number text, p_date date, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.get_quick_makeup_candidates(p_child_id uuid)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.get_quick_occupancy_candidates(p_child_id uuid)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.get_submitted_parent_intake(p_intake uuid)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.get_submitted_parent_intake_ids()|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|raanana_farm.get_unbilled_rider_tasks_for_month(p_month date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.inactivate_child_lessons_from_date(p_child_uuid uuid, p_from_date date)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.instructor_completed_ids()|1|0/0/0|search_path=raanana_farm, pg_temp|0|1|0|0|
|raanana_farm.instructor_intake_details(p_id uuid)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.instructor_intake_queue()|1|0/0/0|search_path=raanana_farm, pg_temp|0|1|0|0|
|raanana_farm.intake_check_response()|1|0/0/0|search_path=raanana_farm, pg_temp|0|1|1|0|
|raanana_farm.intake_instructor_email(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.intake_pin_version()|1|0/0/0|search_path=raanana_farm, pg_temp|0|0|1|0|
|raanana_farm.intake_require_secretary()|1|0/0/0|search_path=pg_catalog|0|1|0|0|
|raanana_farm.intake_saved_goal_ids(p_intake uuid)|1|0/0/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.is_instructor()|1|1/1/1|search_path=public|0|1|0|0|
|raanana_farm.is_my_child(p_child_id uuid)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.is_parent()|1|1/1/1|search_path=public|0|1|0|0|
|raanana_farm.list_my_parent_announcements()|1|0/1/0|search_path=""|0|1|0|0|
|raanana_farm.move_lesson_occurrence(p_lesson_id uuid, p_occur_date date, p_new_instructor_id text, p_new_start_datetime timestamp without time zone, p_new_end_datetime timestamp without time zone, p_note text, p_created_by_role tenant_role, p_created_by_uid text)|1|1/1/1|search_path=raanana_farm, public, pg_temp|0|0|0|0|
|raanana_farm.move_lesson_series(p_lesson_id uuid, p_effective_occur_date date, p_new_first_occur_date date, p_new_instructor_id text, p_new_day_of_week text, p_new_start_time time without time zone, p_new_end_time time without time zone)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.my_completed_intakes()|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|1|
|raanana_farm.my_instructor_intakes()|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|1|
|raanana_farm.my_parent_draft_ids()|1|0/1/0|search_path=raanana_farm, pg_temp|0|1|0|0|
|raanana_farm.my_pending_intake_names()|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.my_role()|1|1/1/1|search_path=public|0|1|0|0|
|raanana_farm.open_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.open_parent_intake(p_intake uuid)|1|0/1/0|search_path=raanana_farm, pg_temp|0|1|0|0|
|raanana_farm.parent_intake_form(p_intake uuid)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.parent_request_cancel_lesson(p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.parent_request_cancel_lesson(p_requested_by_uid text, p_lesson_id uuid, p_occur_date date, p_reason text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.preview_farm_day_off_impact(p_start_date date, p_end_date date, p_day_type text, p_start_time time without time zone, p_end_time time without time zone)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.previous_intake_email(p_id uuid, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.publish_parent_message(p_job_id text, p_subject text, p_body text, p_parent_uids text[])|1|0/0/1|search_path=""|0|0|0|0|
|raanana_farm.recalc_rider_charge_amount(p_charge_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.reject_instructor_day_off_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=moacha_atarim_app, public|0|0|0|0|
|raanana_farm.reject_new_series_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.reject_secretarial_request(p_request_id uuid, p_decided_by_uid text, p_decision_note text)|1|1/1/1|search_path=bereshit_farm, public|0|0|0|0|
|raanana_farm.reopen_intake(p_intake uuid, p_section text)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.request_parent_intake(p_child uuid)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.revise_parent_intake(p_id uuid, p_revision text, p_answers jsonb)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.run_daily_independent_riders_billing()|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.run_independent_riders_billing(p_billing_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.save_instructor_submission(p_intake uuid, p_answers jsonb, p_goals text[], p_token uuid, p_goal_ids uuid[])|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.save_intake_form(p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/0/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.save_intake_section(p_section text, p_revision uuid, p_questions jsonb, p_publish boolean)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.save_parent_intake(p_intake uuid, p_answers jsonb, p_token uuid, p_submit boolean)|1|0/1/0|search_path=raanana_farm, pg_temp|0|1|0|0|
|raanana_farm.schedule_child_deletion(p_child_id uuid)|1|1/1/1|search_path=moacha_atarim_app, public|0|1|0|0|
|raanana_farm.schedule_child_inactivation(p_child_uuid uuid, p_inactive_date date)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.schedule_parent_inactivation(p_parent_uid text, p_inactive_date date)|1|1/1/1|search_path=raanana_farm, public|0|0|0|0|
|raanana_farm.secretary_intake_answers(p_id uuid)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.secretary_intake_forms()|1|0/0/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.secretary_intake_overview()|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.secretary_response_form(p_intake uuid, p_section text)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.secretary_save_response(p_intake uuid, p_section text, p_token text, p_answers jsonb, p_goals jsonb)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.secretary_section_forms(p_section text)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.send_parent_contact(p_request_id uuid, p_conversation_id uuid, p_subject text, p_body text)|1|0/1/0|search_path=""|0|0|0|0|
|raanana_farm.sign_child_terms(p_child_id uuid, p_signed_name text, p_signature_svg text, p_signature_text text, p_user_agent text, p_ip text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.start_instructor_intake(p_intake uuid)|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.submit_instructor_intake(p_intake uuid, p_answers jsonb, p_goals text[])|1|0/1/0|search_path=raanana_farm, pg_temp|0|0|0|0|
|raanana_farm.submit_lesson_claim_clalit(p_lesson_id uuid, p_occur_date date)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.submit_parent_intake(p_intake uuid, p_answers jsonb)|1|0/1/0|search_path=pg_catalog|0|1|0|0|
|raanana_farm.transfer_intake(p_id uuid, p_previous text, p_uid text)|1|0/1/0|search_path=pg_catalog|0|0|0|0|
|raanana_farm.upsert_integration_secret(p_provider text, p_key_name text, p_enc_iv bytea, p_enc_tag bytea, p_enc_data bytea, p_note text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.waitlist_add_entry(p_parent_uid text, p_child_uuid uuid, p_riding_type_id uuid, p_requested_day date, p_time_window_start time without time zone, p_time_window_end time without time zone, p_preferred_instructor_uid text, p_preferred_arena_id uuid, p_preferred_horse_id uuid, p_notes text)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.waitlist_move_entry(p_entry_id uuid, p_before_id uuid, p_after_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.waitlist_normalize_positions(p_riding_type_id uuid)|1|1/1/1|לא קבוע|0|0|0|0|
|raanana_farm.waitlist_set_priority(p_entry_id uuid, p_priority integer)|1|1/1/1|לא קבוע|0|0|0|0|
|toranto_farm.contact_role()|1|0/1/0|search_path=""|0|1|0|0|
|toranto_farm.list_my_parent_announcements()|1|0/1/0|search_path=""|0|1|0|0|
|toranto_farm.publish_parent_message(p_job_id text, p_subject text, p_body text, p_parent_uids text[])|1|0/0/0|search_path=""|0|0|0|0|
|toranto_farm.send_parent_contact(p_request_id uuid, p_conversation_id uuid, p_subject text, p_body text)|1|0/1/0|search_path=""|0|0|0|0|
