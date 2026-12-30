-- Bereshit, December 2026. One SELECT with private read access, before or after 18.
-- One row per finding. Never add rows or repeated balances. Amounts are ILS.
-- The plan is a preview only. No reconciliation RPC, payment, document or transfer calls.
WITH version AS MATERIALIZED (
 SELECT CASE WHEN NOT EXISTS (
   SELECT FROM (VALUES
    ('bereshit_billing_private.closing_lines(text)','6434b1458efc54db8c498b95578f551519bb950fa03db0169078bc664a22ea06'),
    ('bereshit_billing_private.closing_preview(text,jsonb)','f895940b5ae809796eb2ab34f5fd0bb5e63a024e3b80513d98ae728665c74c73'),
    ('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)','1aa22386563f672f0cd9c66561d69622e60fbe51297b04dde9a9fe75627a4474')
   ) v(sig,h) WHERE encode(sha256(convert_to(replace(pg_get_functiondef(to_regprocedure(v.sig)),chr(13),''),'UTF8')),'hex')
      IS DISTINCT FROM v.h
 ) THEN CASE encode(sha256(convert_to(replace(pg_get_functiondef(
   'bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure),chr(13),''),'UTF8')),'hex')
   WHEN '441325ac8929e605af0a8d6c6bd20bedaaf6131f4cad84a1498e77c07cceabcc' THEN 17
   WHEN 'f7b8c126674bcc5c09943119b7c6774f2b1515ad81dbb8667639cd10c4a944d7' THEN 18 END END AS release,
   (SELECT count(*)=1 AND bool_and(billing_mode::text='month_ahead') FROM bereshit_farm.farm_settings) AS settings_ok,
   (SELECT count(*) FROM bereshit_billing_private.payment_in_progress) AS reservations,
   (SELECT count(*) FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain')) AS holds
), dec AS MATERIALIZED (
 SELECT c.id,c.parent_uid uid,c.status::text state,c.charge_kind::text kind,c.currency,c.amount_agorot gross,
   v.remaining_agorot balance,v.paid_agorot paid,v.credits_agorot credits,
   count(*) FILTER (WHERE c.charge_kind='monthly') OVER (PARTITION BY c.parent_uid) months,
   (EXISTS(SELECT FROM bereshit_billing_private.collection_attempt a
       WHERE a.charge_id=c.id AND a.state IN ('processing','uncertain'))
     OR EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress p WHERE p.charge_id=c.id)
     OR c.status::text IN ('pending','processing','uncertain')
     OR (nullif(btrim(c.provider_id::text),'') IS NOT NULL AND c.status::text NOT IN ('paid','succeeded'))) uncertain,
   (v.parent_uid=c.parent_uid AND v.charge_amount_agorot=c.amount_agorot AND c.currency='ILS'
    AND v.remaining_agorot=c.amount_agorot-v.credits_agorot-v.paid_agorot
    AND c.amount_agorot=bereshit_farm.recalc_charge_amount(c.id)
    AND NOT EXISTS(SELECT FROM bereshit_farm.parent_credits pc WHERE pc.related_charge_id=c.id
      AND (pc.parent_uid IS DISTINCT FROM c.parent_uid OR pc.amount_agorot IS NULL OR pc.amount_agorot<=0))) consistent
 FROM bereshit_farm.charges c LEFT JOIN bereshit_farm.v_parent_charges v ON v.id=c.id
 WHERE c.billing_month=DATE '2026-12-01'
), review AS MATERIALIZED (
 SELECT d.*,CASE WHEN d.months=1 AND d.consistent AND d.paid=0 AND d.balance>=0 AND NOT d.uncertain
    AND v.release IS NOT NULL AND v.settings_ok AND EXISTS(SELECT FROM bereshit_farm.parents p WHERE p.uid=d.uid)
    AND NOT EXISTS(SELECT FROM bereshit_farm.payments p WHERE p.charge_id=d.id)
    AND NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices i WHERE i.charge_id=d.id)
    AND NOT EXISTS(SELECT FROM dec x WHERE x.uid=d.uid AND x.uncertain)
   THEN bereshit_billing_private.plan(d.uid,DATE '2026-12-30',false,true)->'report' END r
 FROM dec d CROSS JOIN version v WHERE d.kind='monthly' AND d.state='draft'
), preview AS MATERIALIZED (
 SELECT r.*,CASE WHEN r.r->>'blockedCancellation' IS NULL AND (r.r->>'protected')::boolean IS FALSE
    THEN bereshit_billing_private.closing_preview(r.uid,r.r) END pr
 FROM review r
), past AS MATERIALIZED (
 SELECT DISTINCT c.parent_uid uid FROM bereshit_farm.charges c
 JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
 JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
 WHERE c.billing_month<DATE '2026-12-01' AND c.charge_kind='monthly' AND c.status IN ('paid','succeeded')
   AND b.occur_date<DATE '2026-12-01' AND b.amount_agorot>0 AND e.status::text='בוטל' AND e.is_billable IS FALSE
), sources AS MATERIALIZED (
 SELECT uid,id,j FROM preview CROSS JOIN LATERAL jsonb_array_elements(pr->'closing') a(j)
 UNION ALL
 SELECT f.uid,NULL::uuid,j FROM past f CROSS JOIN LATERAL bereshit_billing_private.closing_lines(f.uid) x(j)
 WHERE (SELECT release FROM version) IS NOT NULL AND NOT EXISTS (SELECT FROM preview p WHERE p.uid=f.uid AND p.pr IS NOT NULL)
), hist AS MATERIALIZED (
 SELECT uid,id,(j->>'source')::uuid item,(j->>'day')::date AS day,(j->>'child')::uuid child,
   (j->>'original')::int original,(j->>'prior')::int prior,(j->>'bankAmount')::int bank,
   (j->>'pending')::boolean pending,j->>'reason' reason,coalesce((j->>'amount')::int,0) proposed,
   EXISTS(SELECT FROM dec d WHERE d.uid=s.uid AND (d.state IN ('draft','partial','open') AND d.balance>0
     OR d.uncertain OR d.consistent IS NOT TRUE OR d.state='failed' AND d.balance>0 OR EXISTS(SELECT FROM preview t WHERE t.uid=s.uid AND t.pr IS NULL))) unresolved
 FROM sources s
), billed AS MATERIALIZED (
 SELECT d.uid,d.id,b.id item,b.child_id child,b.occur_date AS day,b.amount_agorot amount,d.state,
   x.farm,x.free,x.ambiguous,d.paid>0 OR d.state IN ('paid','succeeded') settled,
   EXISTS(SELECT FROM preview p CROSS JOIN LATERAL jsonb_array_elements(p.pr->'changes') j
     WHERE p.id=d.id AND j->>'kind'='reprice' AND j->>'source'=b.id::text AND j->>'newPrice'='0') planned,
   (EXISTS (SELECT FROM bereshit_farm.charge_items i WHERE i.amount_agorot<0 AND
      (i.source_id=b.id OR i.metadata->>'billing_item_id'=b.id::text
        OR (i.related_lesson_id=b.lesson_id AND i.item_date=b.occur_date)))
    OR EXISTS(SELECT FROM bereshit_farm.parent_credits pc WHERE pc.parent_uid=d.uid AND
      (position(b.id::text IN pc.reason)>0 OR ((pc.child_id IS NULL OR pc.child_id=b.child_id)
       AND (pc.related_charge_id=d.id OR pc.related_charge_id IS NULL
        OR pc.reason ~ ('(^|[^0-9])0?'||extract(day FROM b.occur_date)::int||'[./]12([^0-9]|$)')))))
    OR EXISTS(SELECT FROM bereshit_farm.lesson_billing_items y WHERE y.id<>b.id
        AND y.lesson_id=b.lesson_id AND y.occur_date=b.occur_date AND y.amount_agorot>0)) suspect
 FROM dec d JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=d.id
 CROSS JOIN LATERAL (
   SELECT bool_or(e.status::text='בוטל' AND (e.canceller_role::text IN ('instructor','farm')
     OR e.canceller_role::text='secretary' AND (e.note IN ('בוטל עקב היעדרות מדריך','בוטל עקב חופש מדריך',
      'בוטל עקב הפיכת מדריך ללא פעיל') OR e.note LIKE 'בוטל עקב יום השבתה בחווה:%'
      OR e.note LIKE 'בוטל עקב יום מיוחד בחווה:%'))) farm,
     bool_or(e.is_billable IS FALSE) free,count(*)>1 ambiguous
   FROM bereshit_farm.lesson_occurrence_exceptions e WHERE e.lesson_id=b.lesson_id AND
     (e.occur_date=b.occur_date OR EXISTS(SELECT FROM bereshit_farm.lesson_occurrence_changes m
       WHERE m.lesson_id=b.lesson_id AND m.change_type='MOVE' AND
        (m.occur_date=e.occur_date AND (m.new_start_datetime AT TIME ZONE 'Asia/Jerusalem')::date=b.occur_date
        OR m.occur_date=b.occur_date AND (m.new_start_datetime AT TIME ZONE 'Asia/Jerusalem')::date=e.occur_date)))
 ) x
 WHERE b.amount_agorot>0 AND d.state NOT IN ('void','cancelled','canceled')
), docs AS MATERIALIZED (
 SELECT d.uid,d.id,p.id payment,p.date::date AS day,round(p.amount*100) amt,p.invoice_status::text status,
   p.parent_uid IS DISTINCT FROM d.uid wrong_parent,
   coalesce(sum(i.amount_agorot) FILTER (WHERE i.charge_id=d.id AND i.parent_uid=d.uid AND i.status::text='ready'),0) issued,
   count(i.id) n,count(i.id) FILTER (WHERE i.charge_id IS DISTINCT FROM d.id OR i.parent_uid IS DISTINCT FROM d.uid
     OR i.status::text IS DISTINCT FROM 'ready' OR i.amount_agorot IS NULL OR i.amount_agorot<=0) bad,
   EXISTS(SELECT FROM bereshit_billing_private.invoice_slot s WHERE s.payment_id=p.id
     AND s.state IN ('sending','issued','mismatch','planned')) waiting
 FROM dec d JOIN bereshit_farm.payments p ON p.charge_id=d.id
 LEFT JOIN bereshit_farm.payment_invoices i ON i.payment_id=p.id
 GROUP BY d.uid,d.id,p.id,p.date,p.amount,p.parent_uid,p.invoice_status
), credits AS MATERIALIZED (
 SELECT pc.*,c.status::text state,c.parent_uid owner_uid,
   count(*) OVER (PARTITION BY pc.parent_uid,pc.child_id,pc.amount_agorot,btrim(pc.reason)) copies
 FROM bereshit_farm.parent_credits pc LEFT JOIN bereshit_farm.charges c ON c.id=pc.related_charge_id
 WHERE pc.created_at IS NULL OR pc.created_at<TIMESTAMPTZ '2027-01-01 00:00+02'
), findings(uid,id,ref,child,day,code,amount,proposed,manual,action) AS (
 SELECT NULL::text,NULL::uuid,NULL::uuid,NULL::uuid,NULL::date,'STOP',NULL::numeric,NULL::numeric,NULL::numeric,
   'גרסת הפונקציות או הגדרות החיוב אינן תואמות. הדוח חלקי ויש לעצור'
 FROM version WHERE release IS NULL OR settings_ok IS NOT TRUE
 UNION ALL
 SELECT uid,id,item,child,day,
    concat_ws('+',CASE WHEN farm THEN 'FARM_CANCEL' END,CASE WHEN free THEN 'NON_BILLABLE' END,
      CASE WHEN settled THEN 'PAID_REVIEW' END,CASE WHEN suspect OR ambiguous THEN 'DUPLICATE_CHECK' END),
    amount::numeric,NULL::numeric,NULL::numeric,
    CASE WHEN suspect OR ambiguous THEN 'להצליב זיכוי, שורת מקור ותשלום לפני כל פיצוי'
      WHEN settled AND free AND NOT EXISTS(SELECT FROM dec x WHERE x.uid=billed.uid AND x.state='draft' AND x.balance>0)
        THEN 'אין לפתוח חיוב ששולם. לבדוק החזר ידני אחרי אימות הזכאות ושלילת פיצוי קודם'
      WHEN settled THEN 'לא לפתוח חיוב ששולם. לאמת זכאות ופיצוי קודם ולבדוק החזר ידני בהיעדר טיוטה פתוחה'
      WHEN planned THEN 'לאמת את הביטול ולאשר את איפוס השורה בתצוגת דצמבר בלבד'
      ELSE 'לעצור גבייה ולברר החלטת חיוב ושיוך שיעור לפני כל תיקון' END
 FROM billed WHERE farm OR free OR ambiguous OR suspect AND EXISTS (
   SELECT FROM bereshit_farm.lesson_occurrence_exceptions e JOIN bereshit_farm.lesson_billing_items l
    ON l.lesson_id=e.lesson_id AND l.occur_date=e.occur_date WHERE l.id=billed.item AND e.status::text='בוטל')
 UNION ALL
 SELECT uid,id,id,NULL,NULL,'BLOCKED',gross,NULL,CASE WHEN (r->>'creditToPreserve')::numeric>0 THEN (r->>'creditToPreserve')::numeric END,
   CASE WHEN r->>'blockedCancellation' IS NOT NULL THEN r->>'blockedCancellation'||'. אין לבצע גבייה'
     WHEN r IS NULL THEN 'להתאים סכום טיוטה לפירוט, לתשלום ולמסמכים. לבדוק כפל טיוטות ומצב סליקה'
     ELSE 'חסום. לבדוק טיוטות כפולות, מחיר, שיבוץ, יתרה ותנועות לפני חישוב חוזר' END
 FROM preview WHERE pr IS NULL
 UNION ALL
 SELECT uid,id,id,NULL,NULL,'REVIEW_PLAN',(r->>'after')::numeric-gross,NULL,NULL,
   CASE WHEN jsonb_array_length(r->'history')>0 THEN 'מוצע שינוי היסטורי. לעצור ולא לשמור את החישוב'
    ELSE 'לבדוק שינוי בשורות הטיוטה גם כשההפרש הכולל אפס' END
 FROM preview WHERE pr IS NOT NULL AND (jsonb_array_length(r->'history')>0 OR EXISTS(
   SELECT FROM jsonb_array_elements(r->'changes') j WHERE NOT EXISTS(
     SELECT FROM billed b WHERE b.item::text=j->>'source' AND b.planned AND (b.free OR b.farm))))
 UNION ALL
 SELECT uid,id,item,child,day,
   CASE WHEN prior+bank>original OR pending AND prior>0 THEN 'DUPLICATE_CHECK'
        WHEN pending THEN 'VERIFY_BANK'
        WHEN reason IS NOT NULL AND reason ~ 'זיכוי|פיצוי|קיזוז או החרגה' THEN 'DUPLICATE_CHECK'
        WHEN reason IS NOT NULL OR bank>0 THEN 'PAID_REVIEW'
        WHEN proposed>0 THEN 'APPROVE_OFFSET'
        WHEN id IS NULL AND unresolved THEN 'HOLD_OFFSET' ELSE 'MANUAL_REFUND' END,
   CASE WHEN prior+bank>original THEN prior+bank-original WHEN pending OR prior=original THEN original
        ELSE greatest(original-prior-bank,0) END,
   CASE WHEN proposed>0 AND reason IS NULL AND NOT pending AND bank=0 THEN proposed END,
   CASE WHEN reason IS NULL AND NOT pending AND bank=0 AND (id IS NOT NULL OR NOT unresolved)
      AND original>prior+proposed THEN original-prior-proposed END,
   CASE WHEN prior+bank>original OR pending AND prior>0 THEN 'לעצור ולבדוק חפיפה בין העברה לקיזוז'
        WHEN pending THEN 'לאמת בבנק מול אסמכתה. אין להחזיר או לקזז שוב'
        WHEN reason IS NOT NULL THEN reason||'. אין לבצע פיצוי נוסף לפני בירור'
        WHEN bank>0 THEN 'להתאים את סכום ההעברה בפועל לשורת המקור'
        WHEN proposed>0 THEN 'לאמת מקור ולאשר קיזוז בטיוטת דצמבר בלבד'||
          CASE WHEN original>prior+proposed THEN '. יתרה לבדיקת החזר ידני' ELSE '' END
        WHEN id IS NULL AND unresolved THEN 'לברר את חסימת דצמבר לפני החלטה על קיזוז או החזר'
        ELSE 'לבדוק החזר ידני של היתרה לאחר אימות. אין להעביר לינואר' END
 FROM hist WHERE original<>prior+bank OR pending OR (prior>0 AND bank>0) OR prior>0 AND reason IS NOT NULL AND reason ~ 'קיזוז או החרגה|זיכוי לאותו|פיצוי או החזר'
 UNION ALL
 -- Holds must stay visible even if a cancelled lesson no longer enters closing_lines.
 SELECT c.parent_uid,NULL,b.id,b.child_id,b.occur_date,'VERIFY_BANK',b.amount_agorot,NULL,NULL,
   'דיווח העברה ללא מקור זמין לסגירה. לאמת מול הבנק ולמנוע פיצוי נוסף'
 FROM bereshit_billing_private.reported_transfer t
 LEFT JOIN bereshit_farm.lesson_billing_items b ON encode(sha256(convert_to(b.id::text,'UTF8')),'hex')=t.line_key
 LEFT JOIN bereshit_farm.charges c ON c.id=b.charge_id
 WHERE NOT EXISTS(SELECT FROM hist h WHERE h.item=b.id)
   AND NOT EXISTS(SELECT FROM bereshit_billing_private.closing_transfer v WHERE v.item=b.id)
 UNION ALL
 SELECT p.uid,p.id,p.id,NULL,NULL,'UNUSED_CREDIT',-p.balance,NULL,-p.balance,
   'יתרת זכות. לאמת זיכוי מול התשלום ולבדוק החזר ידני ללא העברה לינואר'
 FROM dec p WHERE p.credits>0 AND p.balance<0
 UNION ALL
 SELECT c.parent_uid,NULL,i.source_id,i.child_id,i.item_date,'DUPLICATE_CHECK',-sum(i.amount_agorot),NULL,NULL,
   'נמצאו כמה קיזוזים לאותה שורת מקור. להשוות לטיוטת דצמבר לפני אישור'
 FROM bereshit_farm.charge_items i JOIN bereshit_farm.charges c ON c.id=i.charge_id
 WHERE i.item_code='prior_month_lesson_credit' AND i.source_id IS NOT NULL AND i.amount_agorot<0
   AND c.billing_month<=DATE '2026-12-01' AND c.status NOT IN ('void','cancelled','canceled')
 GROUP BY c.parent_uid,i.source_id,i.child_id,i.item_date
 HAVING count(*)>1 AND bool_or(c.billing_month=DATE '2026-12-01')
 UNION ALL
 SELECT parent_uid,NULL,id,child_id,(created_at AT TIME ZONE 'Asia/Jerusalem')::date,
   CASE WHEN copies>1 THEN 'DUPLICATE_CHECK' ELSE 'UNUSED_CREDIT' END,amount_agorot,NULL,NULL,
   CASE WHEN copies>1 THEN 'להצליב זיכויים דומים ולמנוע כפל'
    WHEN EXISTS(SELECT FROM preview p WHERE p.uid=c.parent_uid AND (p.pr->>'remaining')::int>0)
    THEN 'לאמת מקור ושימוש קודם. לבחון קיזוז מאושר בדצמבר בלבד'
    ELSE 'לאמת מקור ושימוש קודם. אם אין טיוטה ביתרה פתוחה לבדוק החזר ידני' END
 FROM credits c WHERE related_charge_id IS NULL OR state IS NULL OR owner_uid IS DISTINCT FROM parent_uid
    OR state IN ('void','cancelled','canceled') OR copies>1

 UNION ALL
 SELECT d.uid,d.id,coalesce(a.attempt_id,d.id),NULL,NULL,'UNCERTAIN_PAYMENT',coalesce(a.expected,d.balance),NULL,NULL,
   'לעצור גבייה. לבדוק עסקה קיימת מול הסולק והתשלומים בלי לנסות שוב'
 FROM dec d LEFT JOIN bereshit_billing_private.collection_attempt a ON a.charge_id=d.id
   AND a.state IN ('processing','uncertain') WHERE d.uncertain
 UNION ALL
 SELECT uid,id,payment,NULL,day,'INVOICE_GAP',amt-issued,NULL,NULL,
   CASE WHEN amt=issued THEN 'הסכום תואם. לבדוק שיוך ומצב מסמך קיים לפני פעולה'
    ELSE 'להשוות תשלום למסמכים תקינים ולבדוק מסמך קיים לפני כל הפקה' END
 FROM docs WHERE amt IS DISTINCT FROM issued OR n=0 OR wrong_parent OR bad>0 OR waiting
   OR status IS DISTINCT FROM 'ready'
 UNION ALL
 SELECT d.uid,d.id,i.id,i.child_id,NULL,'ORPHAN_INVOICE',i.amount_agorot,NULL,NULL,
   'לאתר תשלום תואם למסמך. אין להפיק מסמך נוסף'
 FROM dec d JOIN bereshit_farm.payment_invoices i ON i.charge_id=d.id
 WHERE NOT EXISTS (SELECT FROM bereshit_farm.payments p WHERE p.id=i.payment_id AND p.charge_id=d.id)
 UNION ALL
 SELECT p.parent_uid,NULL,p.id,NULL,p.date::date,'UNLINKED_PAYMENT',round(p.amount*100),NULL,NULL,
   'לזהות לאיזה חיוב שייך התשלום לפני גבייה או החזר'
 FROM bereshit_farm.payments p WHERE p.date>=DATE '2026-12-01' AND p.date<DATE '2027-01-01'
   AND NOT EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.id=p.charge_id)
 UNION ALL
 SELECT uid,id,id,NULL,NULL,CASE WHEN state IN ('paid','succeeded') OR paid>0 THEN 'PAID_REVIEW' ELSE 'BALANCE_CHECK' END,
   balance,NULL,NULL,'להתאים פירוט, תשלומים וזיכויים. אין לפתוח חיוב ששולם או לבצע גבייה חוזרת'
 FROM dec WHERE (state IN ('paid','succeeded') AND balance IS DISTINCT FROM 0)
   OR consistent IS NOT TRUE OR balance<0 OR (paid>0 AND state NOT IN ('paid','succeeded') AND balance<=0)
 UNION ALL
 SELECT uid,id,id,NULL,NULL,'OPEN_BALANCE',balance,NULL,NULL,
   'לבדוק את היתרה לאחר הטיפול בכל הממצאים. אין לבצע סליקה אוטומטית'
 FROM dec WHERE balance>0 AND state IN ('draft','open','failed','partial') AND NOT uncertain AND consistent
   AND NOT EXISTS(SELECT FROM preview p WHERE p.id=dec.id AND p.pr IS NULL)
), lines AS (
 SELECT f.*,coalesce(f.id,(SELECT d.id FROM dec d WHERE d.uid=f.uid AND d.kind='monthly' AND d.months=1)) charge
 FROM findings f
)
SELECT count(*) OVER () report_rows,(SELECT count(*) FROM dec) december_charges,
 (SELECT count(DISTINCT uid) FROM dec) december_families,v.release,v.holds,v.reservations,
 statement_timestamp() AT TIME ZONE 'Asia/Jerusalem' checked_at,
 f.uid parent_uid,trim(concat_ws(' ',p.first_name,p.last_name)) family,
 trim(concat_ws(' ',k.first_name,k.last_name)) child_name,f.day::text source_day,
 f.code finding,round(doc.amt/100,2) payment_ils,round(doc.issued/100,2) invoiced_ils,
 round(f.amount/100,2) amount_ils,round(f.proposed/100,2) offset_for_approval_ils,
 round(f.manual/100,2) manual_review_ils,d.state charge_state,round(d.paid::numeric/100,2) paid_ils,round(d.credits::numeric/100,2) assigned_credits_ils,
 round(d.gross::numeric/100,2) charge_ils,
 round(d.balance::numeric/100,2) balance_ils,
 CASE WHEN t.pr IS NOT NULL THEN round((t.r->>'after')::numeric/100,2) END repriced_ils,
 round((t.pr->>'remaining')::numeric/100,2) preview_balance_ils,
 CASE WHEN v.release IS NULL OR v.settings_ok IS NOT TRUE THEN 'עצירה עד לאימות גרסת החיוב'
   WHEN EXISTS(SELECT FROM dec x WHERE x.uid=f.uid AND x.uncertain) THEN 'לעצור פעולות כספיות עד לאימות מצב התשלום מול הסולק'
   WHEN f.code='APPROVE_OFFSET' AND jsonb_array_length(t.r->'history')>0
     THEN 'אין לאשר יחד עם שינוי היסטורי. לבדוק עם האחראי'
   ELSE f.action END action_he,f.charge charge_id,f.ref source_id
FROM lines f CROSS JOIN version v LEFT JOIN dec d ON d.id=f.charge
LEFT JOIN docs doc ON f.code='INVOICE_GAP' AND doc.payment=f.ref
LEFT JOIN preview t ON t.id=f.charge LEFT JOIN bereshit_farm.parents p ON p.uid=f.uid
LEFT JOIN bereshit_farm.children k ON k.child_uuid=f.child AND k.parent_uid=f.uid
ORDER BY family,f.uid,f.charge,f.day,f.code,f.ref;
