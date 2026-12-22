  -- Run the entire script in the SQL editor as postgres.
  -- false tests each farm and rolls back. true keeps successful installations.
  begin;
  set local lock_timeout = '3s';
  set local search_path = pg_catalog;
  do $install$
  declare
    apply_changes boolean := false;
    farm text;
    tenant text;
    missing text;
    admin_check text;
    note text;
    payload jsonb;
    signature text;
    report jsonb := '[]';
    test_year integer := extract(year from now() at time zone 'Asia/Jerusalem');
    definition constant text := $dashboard$
  CREATE FUNCTION __farm__.get_farm_management_dashboard(p_year integer, p_instructor_id text DEFAULT NULL::text)
  RETURNS jsonb
  LANGUAGE plpgsql
  STABLE SECURITY INVOKER
  SET search_path TO 'pg_catalog', '__farm__', 'public'
  AS $function$
  DECLARE
    v_today date :=
      (now() AT TIME ZONE 'Asia/Jerusalem')::date;

    v_uid text := auth.jwt()->>'sub';

    v_result jsonb;
  BEGIN
    IF p_year IS NULL OR p_year NOT BETWEEN 2000 AND 2100 THEN
      RAISE EXCEPTION 'Invalid year';
    END IF;

    -- בדיקת הרשאת ניהול לפי UID מאומת.
    IF current_user NOT IN ('postgres', 'service_role')
      AND (
        auth.jwt()->>'tenant_id' IS DISTINCT FROM __tenant__
        OR nullif(v_uid, '') IS NULL
        OR NOT (
          __admin_check__
          OR EXISTS (
            SELECT 1
            FROM __farm__.secretaries s
            WHERE s.uid = v_uid
          )
        )
      )
    THEN
      RAISE EXCEPTION 'Management dashboard access denied'
        USING ERRCODE = '42501';
    END IF;

    WITH months AS (
      SELECT
        m,
        make_date(p_year, m, 1) AS month_start,
        (
          make_date(p_year, m, 1) + interval '1 month'
        )::date AS month_end
      FROM generate_series(1, 12) m
    ),

    occurrences AS (
      SELECT DISTINCT ON (
        o.lesson_id,
        o.occur_date,
        o.child_id
      )
        o.lesson_id,
        o.occur_date,
        o.child_id,
        o.instructor_id,
        o.status,
        o.is_cancellation,
        x.is_billable,
        o.lesson_price_agorot,
        o.payment_plan_id,
        o.attendance_status,
        o.start_time,
        pp.funding_source_id,
        coalesce(fs.name, 'ללא שיוך') AS fund
      FROM __farm__.lessons_occurrences_with_attendance o

      LEFT JOIN __farm__.lessons_occurrences x
        ON x.lesson_id = o.lesson_id
      AND x.occur_date = o.occur_date
      AND x.child_id = o.child_id

      LEFT JOIN __farm__.payment_plans pp
        ON pp.id = o.payment_plan_id

      LEFT JOIN __farm__.funding_sources fs
        ON fs.id = pp.funding_source_id

      WHERE o.occur_date >= make_date(p_year, 1, 1)
        AND o.occur_date < make_date(p_year + 1, 1, 1)

      ORDER BY
        o.lesson_id,
        o.occur_date,
        o.child_id
    ),

    activity AS (
      SELECT
        extract(month FROM occur_date)::int AS m,
        fund,

        count(DISTINCT child_id) FILTER (
          WHERE status <> 'בוטל'
            AND NOT coalesce(is_cancellation, false)
        ) AS scheduled_children,

        count(*) FILTER (
          WHERE attendance_status = 'present'
            AND status <> 'בוטל'
            AND NOT coalesce(is_cancellation, false)
        ) AS present,

        count(*) FILTER (
          WHERE attendance_status = 'absent'
            AND status <> 'בוטל'
            AND NOT coalesce(is_cancellation, false)
        ) AS absent,

        count(*) FILTER (
          WHERE attendance_status = 'unknown'
            AND status <> 'בוטל'
            AND NOT coalesce(is_cancellation, false)
            AND (
              occur_date < v_today
              OR (
                occur_date = v_today
                AND start_time <=
                  (now() AT TIME ZONE 'Asia/Jerusalem')::time
              )
            )
        ) AS unknown,

        count(*) FILTER (
          WHERE status = 'בוטל'
            OR coalesce(is_cancellation, false)
        ) AS canceled,

        CASE
          WHEN count(*) FILTER (
            WHERE is_billable IS TRUE
              AND lesson_price_agorot IS NULL
          ) > 0
          THEN NULL
          ELSE sum(lesson_price_agorot) FILTER (
            WHERE is_billable IS TRUE
          )
        END AS planned_value

      FROM occurrences

      WHERE p_instructor_id IS NULL
        OR instructor_id = p_instructor_id

      GROUP BY 1, 2
    ),

    current_children AS (
      SELECT
        coalesce(
          fs.name,
          nullif(trim(c.health_fund), ''),
          'ללא שיוך'
        ) AS fund,

        count(*) AS active_children,

        count(*) FILTER (
          WHERE c.kupah_remaining_lessons BETWEEN 0 AND 3
        ) AS low_balance

      FROM __farm__.children c

      LEFT JOIN __farm__.funding_sources fs
        ON fs.id = c.funding_source_id

      WHERE c.status::text = 'Active'
        AND (
          p_instructor_id IS NULL
          OR c.instructor_id = p_instructor_id
        )

      GROUP BY 1
    ),

    automation_results AS (
      -- הצלחה ברמת שיעור בלבד.
      -- סטטוס done של משימה שלמה אינו מספיק.
      SELECT
        coalesce(
          r.value->>'lessonId',
          r.value->>'lesson_id'
        ) AS lesson_key,

        coalesce(
          r.value->>'occurDate',
          r.value->>'occur_date',
          r.value->>'date'
        ) AS date_key,

        bool_or(
          r.value->>'status' IN (
            'success',
            'reported',
            'already_reported'
          )
        ) AS reported

      FROM __farm__.automation_jobs aj

      CROSS JOIN LATERAL jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(
            aj.result->'lessonResults'
          ) = 'array'
          THEN aj.result->'lessonResults'
          ELSE '[]'::jsonb
        END
      ) r(value)

      WHERE aj.provider = 'MACCABI'

      GROUP BY 1, 2
    ),

    claims_unique AS (
      SELECT
        o.lesson_id,
        o.occur_date,
        o.child_id,
        o.fund,

        bool_or(
          coalesce(lc.claim_submitted, false)
          OR lc.submitted_at IS NOT NULL
          OR (
            o.fund = 'מכבי'
            AND coalesce(ar.reported, false)
          )
        ) AS reported,

        bool_or(
          lc.status::text = 'APPROVED'
          OR lc.claim_status = 'APPROVED'
        ) AS accepted,

        bool_or(
          lc.status::text = 'REJECTED'
          OR lc.claim_status = 'REJECTED'
        ) AS rejected

      FROM occurrences o

      LEFT JOIN __farm__.lesson_claims lc
        ON lc.lesson_id = o.lesson_id
      AND lc.occur_date = o.occur_date
      AND lc.funding_source_id = o.funding_source_id

      LEFT JOIN automation_results ar
        ON ar.lesson_key = o.lesson_id::text
      AND ar.date_key = o.occur_date::text

      WHERE o.occur_date <= v_today
        AND (
          o.fund IN ('מכבי', 'כללית', 'מאוחדת')
          OR lc.id IS NOT NULL
        )
        AND (
          p_instructor_id IS NULL
          OR o.instructor_id = p_instructor_id
        )

      GROUP BY
        o.lesson_id,
        o.occur_date,
        o.child_id,
        o.fund
    ),

    claims_summary AS (
      SELECT
        extract(month FROM occur_date)::int AS m,
        fund,

        count(*) FILTER (
          WHERE reported
        ) AS reported,

        count(*) FILTER (
          WHERE accepted
            AND NOT rejected
        ) AS accepted,

        count(*) FILTER (
          WHERE rejected
            AND NOT accepted
        ) AS rejected,

        count(*) FILTER (
          WHERE accepted
            AND rejected
        ) AS conflicts

      FROM claims_unique

      GROUP BY 1, 2
    ),

    item_funding AS (
      SELECT DISTINCT ON (li.id)
        li.id,
        li.charge_id,
        li.amount_agorot,
        li.instructor_id,
        coalesce(fs.name, 'ללא שיוך') AS fund

      FROM __farm__.lesson_billing_items li

      LEFT JOIN __farm__.lessons_occurrences o
        ON o.lesson_id = li.lesson_id
      AND o.occur_date = li.occur_date
      AND o.child_id = li.child_id

      LEFT JOIN __farm__.payment_plans pp
        ON pp.id = o.payment_plan_id

      LEFT JOIN __farm__.funding_sources fs
        ON fs.id = pp.funding_source_id

      ORDER BY
        li.id,
        o.payment_plan_id
    ),

    item_totals AS (
      SELECT
        charge_id,
        sum(amount_agorot) AS total,

        bool_and(
          amount_agorot IS NOT NULL
          AND amount_agorot >= 0
        ) AS valid

      FROM item_funding

      GROUP BY charge_id
    ),

    payments AS (
      SELECT
        p.id,
        p.charge_id,
        p.date,
        round(p.amount * 100)::bigint AS amount_agorot

      FROM __farm__.payments p

      WHERE p.date >= make_date(p_year, 1, 1)
        AND p.date < make_date(p_year + 1, 1, 1)
        AND p.date <= v_today
        AND p.amount IS NOT NULL
    ),

    allocated AS (
      -- הקצאת תשלום לפי חלקם היחסי של פריטי השיעורים בחיוב.
      SELECT
        p.id,
        p.date,
        i.fund,
        i.instructor_id,

        round(
          p.amount_agorot::numeric
          * sum(i.amount_agorot)
          / ch.amount_agorot
        )::bigint AS amount_agorot

      FROM payments p

      JOIN __farm__.charges ch
        ON ch.id = p.charge_id
      AND ch.amount_agorot > 0

      JOIN item_totals it
        ON it.charge_id = ch.id
      AND it.valid
      AND it.total <= ch.amount_agorot

      JOIN item_funding i
        ON i.charge_id = ch.id

      GROUP BY
        p.id,
        p.date,
        i.fund,
        i.instructor_id,
        p.amount_agorot,
        ch.amount_agorot
    ),

    payment_parts AS (
      SELECT
        id,
        date,
        fund,
        instructor_id,
        amount_agorot
      FROM allocated

      UNION ALL

      -- יתרת ההקצאה נשמרת, כולל הפרשי עיגול.
      SELECT
        p.id,
        p.date,
        'ללא שיוך',
        NULL::text,
        p.amount_agorot - coalesce(a.amount_agorot, 0)

      FROM payments p

      LEFT JOIN (
        SELECT
          id,
          sum(amount_agorot) AS amount_agorot
        FROM allocated
        GROUP BY id
      ) a ON a.id = p.id
    ),

    receipts AS (
      SELECT
        extract(month FROM date)::int AS m,
        fund,
        sum(amount_agorot) AS received

      FROM payment_parts

      WHERE p_instructor_id IS NULL
        OR instructor_id = p_instructor_id

      GROUP BY 1, 2
    ),

    balances AS (
      -- יתרה פתוחה כיום לחיובים של השנה הנבחרת.
      -- אין כאן שחזור יתרה היסטורית.
      SELECT
        extract(month FROM ch.billing_month)::int AS m,
        i.fund,

        sum(
          round(
            greatest(v.remaining_agorot, 0)::numeric
            * i.amount_agorot
            / ch.amount_agorot
          )
        ) AS balance,

        sum(i.amount_agorot) AS due

      FROM __farm__.charges ch

      JOIN __farm__.v_parent_charges v
        ON v.id = ch.id

      JOIN item_totals it
        ON it.charge_id = ch.id
      AND it.valid
      AND it.total <= ch.amount_agorot

      JOIN item_funding i
        ON i.charge_id = ch.id

      WHERE ch.amount_agorot > 0
        AND ch.billing_month >= make_date(p_year, 1, 1)
        AND ch.billing_month < make_date(p_year + 1, 1, 1)
        AND ch.status NOT IN (
          'canceled',
          'cancelled',
          'refunded'
        )
        AND (
          p_instructor_id IS NULL
          OR i.instructor_id = p_instructor_id
        )

      GROUP BY 1, 2
    ),

    unallocated_balances AS (
      SELECT
        extract(month FROM ch.billing_month)::int AS m,
        'ללא שיוך'::text AS fund,

        sum(
          greatest(v.remaining_agorot, 0)
          - coalesce(a.balance, 0)
        ) AS balance,

        sum(
          ch.amount_agorot
          - coalesce(a.due, 0)
        ) AS due

      FROM __farm__.charges ch

      JOIN __farm__.v_parent_charges v
        ON v.id = ch.id

      LEFT JOIN (
        SELECT
          i.charge_id,
          sum(i.amount_agorot) AS due,

          sum(
            round(
              greatest(v.remaining_agorot, 0)::numeric
              * i.amount_agorot
              / ch.amount_agorot
            )
          ) AS balance

        FROM item_funding i

        JOIN item_totals it
          ON it.charge_id = i.charge_id
        AND it.valid

        JOIN __farm__.charges ch
          ON ch.id = i.charge_id
        AND ch.amount_agorot > 0
        AND it.total <= ch.amount_agorot

        JOIN __farm__.v_parent_charges v
          ON v.id = ch.id

        GROUP BY i.charge_id
      ) a ON a.charge_id = ch.id

      WHERE p_instructor_id IS NULL
        AND ch.billing_month >= make_date(p_year, 1, 1)
        AND ch.billing_month < make_date(p_year + 1, 1, 1)
        AND ch.status NOT IN (
          'canceled',
          'cancelled',
          'refunded'
        )

      GROUP BY 1, 2
    ),

    balance_summary AS (
      SELECT
        m,
        fund,
        sum(balance) AS balance,
        sum(due) AS due

      FROM (
        SELECT * FROM balances

        UNION ALL

        SELECT * FROM unallocated_balances
      ) b

      GROUP BY 1, 2
    ),

    funds AS (
      SELECT fund FROM activity
      UNION
      SELECT fund FROM receipts
      UNION
      SELECT fund FROM claims_summary
      UNION
      SELECT fund FROM current_children
      UNION
      SELECT fund FROM balance_summary
    ),

    grid AS (
      SELECT
        months.*,
        f.fund,
        coalesce(r.received, 0) AS received,

        CASE
          WHEN p_year = extract(year FROM v_today)::int
          AND months.m = extract(month FROM v_today)::int
          THEN coalesce(cc.active_children, 0)
        END AS active_children,

        coalesce(a.scheduled_children, 0) AS scheduled_children,
        coalesce(a.present, 0) AS present,
        coalesce(a.absent, 0) AS absent,
        coalesce(a.unknown, 0) AS unknown,
        coalesce(a.canceled, 0) AS canceled,
        a.planned_value,

        coalesce(c.reported, 0) AS reported,
        coalesce(c.accepted, 0) AS accepted,
        coalesce(c.rejected, 0) AS rejected,
        coalesce(c.conflicts, 0) AS conflicts,

        coalesce(b.balance, 0) AS balance,
        coalesce(b.due, 0) AS due

      FROM months

      CROSS JOIN funds f

      LEFT JOIN receipts r
        ON r.m = months.m
      AND r.fund = f.fund

      LEFT JOIN activity a
        ON a.m = months.m
      AND a.fund = f.fund

      LEFT JOIN claims_summary c
        ON c.m = months.m
      AND c.fund = f.fund

      LEFT JOIN current_children cc
        ON cc.fund = f.fund

      LEFT JOIN balance_summary b
        ON b.m = months.m
      AND b.fund = f.fund
    ),

    baseline AS (
      SELECT
        fund,
        avg(received) AS average_receipts

      FROM grid

      WHERE month_end <= v_today
        AND month_end > (
          date_trunc('month', v_today)
          - interval '3 months'
        )::date

      GROUP BY fund

      HAVING count(*) = 3
    ),

    result_rows AS (
      SELECT
        g.*,

        CASE
          WHEN g.month_end <= v_today
          THEN g.received

          WHEN p_year = extract(year FROM v_today)::int
          AND b.average_receipts IS NOT NULL
          THEN round(
            CASE
              WHEN g.month_start <= v_today
              THEN g.received
                + b.average_receipts
                * (g.month_end - v_today - 1)::numeric
                / (g.month_end - g.month_start)

              ELSE b.average_receipts
            END
          )::bigint

          ELSE NULL
        END AS forecast

      FROM grid g

      LEFT JOIN baseline b
        ON b.fund = g.fund
    )

    SELECT jsonb_build_object(
      'version', 1,
      'year', p_year,
      'asOf', now(),
      'instructorId', p_instructor_id,

      'forecastBasis',
      'תחזית מגמת תקבולי הורים לפי ממוצע של 3 חודשים מלאים אחרונים, כולל חודשים עם אפס. טווח התכנון הוא סטייה של 20% ברכיב העתידי, ולא רווח סמך סטטיסטי. אין הנחת צמיחה, עונתיות או גבייה מהקופות.',

      'activeBasis',
      'Active כיום בלבד. אין היסטוריית סטטוס ילד. שיוך המדריך הנוכחי לפי children.instructor_id.',

      'receiptBasis',
      'תקבולים הרשומים ב-payments, בהנחה ש-amount נקוב בשקלים. שיוך למדריך ולגורם מממן הוא הקצאה יחסית לפריטי השיעורים בחיוב. יתרה ללא שיוך נשמרת. תקבולי קופות ישירים וכלל ההחזרים אינם מאומתים במקור זה.',

      'months',
      coalesce(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'month', m,
              'fund', fund,
              'activeChildren', active_children,
              'scheduledChildren', scheduled_children,
              'present', present,
              'absent', absent,
              'unknownAttendance', unknown,
              'canceled', canceled,
              'plannedValueAgorot', planned_value,
              'dueAgorot', due,

              'receivedAgorot',
              CASE
                WHEN month_start <= v_today
                THEN received
              END,

              'overdueAgorot', NULL,
              'openBalanceAgorot', balance,
              'eligible', NULL,
              'reported', reported,
              'accepted', accepted,
              'rejected', rejected,
              'conflictingClaims', conflicts,
              'forecastAgorot', forecast,

              'forecastLowAgorot',
              CASE
                WHEN forecast IS NOT NULL
                THEN round(
                  forecast
                  - abs(forecast - received) * 0.20
                )::bigint
              END,

              'forecastHighAgorot',
              CASE
                WHEN forecast IS NOT NULL
                THEN round(
                  forecast
                  + abs(forecast - received) * 0.20
                )::bigint
              END
            )
            ORDER BY m, fund
          )
          FROM result_rows
        ),
        '[]'::jsonb
      ),

      'lowBalanceChildren',
      coalesce(
        (
          SELECT sum(low_balance)
          FROM current_children
        ),
        0
      ),

      'unallocatedAgorot',
      coalesce(
        (
          SELECT sum(amount_agorot)
          FROM payment_parts
          WHERE instructor_id IS NULL
        ),
        0
      ),

      'scope',
      'Parent payments only; rider receipts excluded'
    )
    INTO v_result;

    RETURN v_result;
  END;
  $function$;
  $dashboard$;
  begin
    foreach farm in array array['moacha_atarim_app','good_point_farm','raanana_farm'] loop
      begin
        select id::text into strict tenant from public.farms where schema_name=farm;
        if tenant is null then raise exception 'Missing farm id'; end if;
        signature := format('%I.get_farm_management_dashboard(integer,text)',farm);
        if exists(select from pg_proc where pronamespace=to_regnamespace(farm)
                  and proname='get_farm_management_dashboard') then
          report := report || jsonb_build_object('farm',farm,'result','SKIPPED','details','Function already exists');
          continue;
        end if;
        select string_agg(rel, ', ') into missing from unnest(array[
          'secretaries',
          'lessons_occurrences_with_attendance',
          'lessons_occurrences',
          'payment_plans',
          'funding_sources',
          'children',
          'automation_jobs',
          'lesson_claims',
          'lesson_billing_items',
          'payments',
          'charges',
          'v_parent_charges'
        ]) rel where to_regclass(format('%I.%I',farm,rel)) is null;
        if missing is not null then raise exception 'Missing relations: %',missing; end if;
        -- With no local admin table, only local secretaries qualify as app users.
        note := null;
        if to_regclass(format('%I.admin',farm)) is null then
          admin_check := 'false';
          note := 'No admin table: secretary access only for app users';
        else
          admin_check := format('exists (select 1 from %I.admin a where a.uid = v_uid)',farm);
        end if;
        execute format('select uid from %I.secretaries limit 0',farm);
        execute replace(replace(replace(definition,'__admin_check__',admin_check),'__farm__',farm),'__tenant__',quote_literal(tenant));
        execute format('revoke all on function %s from public, anon',signature);
        execute format('grant execute on function %s to authenticated, service_role',signature);
        execute format('select %I.get_farm_management_dashboard($1,null::text)',farm)
          into payload using test_year;
        if payload->>'version' is distinct from '1' or payload->>'year' is distinct from test_year::text
          or jsonb_typeof(payload->'months') is distinct from 'array'
          or payload->>'asOf' is null or payload->>'forecastBasis' is null then
          raise exception 'Unexpected dashboard response';
        end if;
        if not apply_changes then raise exception using errcode='P9999',message='preview complete'; end if;
        report := report || jsonb_build_object('farm',farm,'result','INSTALLED','details',note);
      exception when sqlstate 'P9999' then
        if apply_changes or sqlerrm <> 'preview complete' then raise; end if;
        report := report || jsonb_build_object('farm',farm,'result','READY','details',note);
      when others then
        report := report || jsonb_build_object('farm',farm,'result','ERROR','details',sqlstate || ' / ' || sqlerrm);
      end;
    end loop;
    if apply_changes then perform pg_notify('pgrst','reload schema'); end if;
    perform set_config('dashboard.install_report',report::text,true);
  end $install$;
  select * from jsonb_to_recordset(current_setting('dashboard.install_report')::jsonb)
    as report(farm text,result text,details text);
  commit;
