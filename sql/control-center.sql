-- Control center. Install as one transaction after catalog verification. Existing grants and business rules remain untouched.
begin;
do $install$
declare farm record;
begin
for farm in select id,schema_name from public.farms where schema_name ~ '^[a-z_][a-z0-9_]*$'
  and schema_name not in ('public','auth','storage','information_schema') and schema_name !~ '^pg_'
loop
 if to_regnamespace(quote_ident(farm.schema_name)) is null then continue; end if;
 -- Skip inactive tenants. Do not enable a module or grant schema USAGE as part of installation.
 if not exists(select from public.get_enabled_features_for_schema(farm.schema_name) as f
               where f.feature_key in ('therapeutic_core','farm_operations_advanced')) then continue; end if;
 if not has_schema_privilege('service_role',quote_ident(farm.schema_name),'usage') then
   raise exception 'Missing service access to active farm: %',farm.schema_name;
 end if;
 if (select count(*) from public.farms where schema_name=farm.schema_name)<>1 then
   raise exception 'Ambiguous farm schema: %',farm.schema_name;
 end if;
 execute format($ddl$
 create or replace function %1$I.control_center_activity(p_uid text,p_role text,p_tenant uuid,p_month date,p_section text)
 returns jsonb language plpgsql stable security invoker
 set search_path=pg_catalog set timezone='Asia/Jerusalem' as $body$
 declare
   personal boolean := p_role='instructor';
   teacher text;
   features text[];
   notes_required boolean;
   has_breaks boolean := to_regclass('%1$I.instructor_break_occurrences') is not null;
   has_payroll boolean := to_regprocedure('%1$I.payroll_month_data(date)') is not null
                        and to_regprocedure('%1$I.payroll_reference_data()') is not null;
   result jsonb := '{}'::jsonb;
   piece jsonb;
   stop_day date := (p_month+interval '1 month')::date;
   today date := current_date;
   cutoff timestamp := date_trunc('minute', localtimestamp);
   row_offset integer := 0;
 begin
   if p_section ~ '^(openings|children|billing):[0-9]{1,8}$' then
     row_offset:=split_part(p_section,':',2)::integer;
     p_section:=split_part(p_section,':',1);
   end if;
   if p_section is null or p_tenant is distinct from %2$L::uuid
      or not exists(select from public.farms where id=p_tenant and schema_name=%3$L) or p_role not in ('admin','secretary','instructor')
      or not exists(select from public.tenant_users where tenant_id=p_tenant and uid::text=p_uid
                     and role_in_tenant::text=p_role and is_active)
      or p_month is null or extract(day from p_month)<>1 or p_section not in ('payAccess','main','capacity','trend','activity','billing','children','openings')
      then raise insufficient_privilege; end if;
   select array_agg(feature_key::text) into features from public.get_enabled_features_for_schema(%3$L);
   if personal then
     if not coalesce('therapeutic_core'=any(features),false) then raise insufficient_privilege; end if;
     select id_number::text into strict teacher from %1$I.instructors where uid::text=p_uid and id_number is not null;
     if nullif(btrim(teacher),'') is null or
        (select count(*) from %1$I.instructors where id_number::text=teacher)<>1 then raise insufficient_privilege; end if;
   elsif not coalesce('farm_operations_advanced'=any(features),false) then raise insufficient_privilege;
   end if;
   if p_section='payAccess' then
     if not coalesce('therapeutic_core'=any(features),false) or not has_payroll then
       return jsonb_build_object('allowed',false,'unavailable',true);
     end if;
     -- Never broaden grants or use an exposed payroll source as a fallback.
     if not has_function_privilege('service_role','%1$I.payroll_month_data(date)','execute')
       or not has_function_privilege('service_role','%1$I.payroll_reference_data()','execute')
       or exists(select from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                 where n.nspname=%3$L and p.proname in ('payroll_month_data','payroll_reference_data','payroll_external_lessons')
                  and (has_function_privilege('authenticated',p.oid,'EXECUTE') or has_function_privilege('anon',p.oid,'EXECUTE')))
       then raise insufficient_privilege; end if;
     return jsonb_build_object('allowed',true,'teacher',teacher);
   end if;
   if not personal and features @> array['billing','claims','therapeutic_core','invoices']
      and to_regprocedure('%1$I.get_farm_management_dashboard(integer,text)') is not null
      and to_regprocedure('%1$I.get_farm_billing_summary(integer)') is not null then
     result:=result||jsonb_build_object('legacy',true);
   end if;
   if not personal and ('billing'=any(features) or 'invoices'=any(features)) and p_section in ('main','trend','billing') then
     if 'invoices'=any(features) and p_section<>'billing' then
     begin
       if p_section='trend' then
         select jsonb_build_object('trend',jsonb_agg(t order by t.month)) into piece from (
           select date_trunc('month',p.date)::date as month,sum(round(p.amount*100)) receipts
           from %1$I.payments p where p.date>=p_month-interval '5 months' and p.date<least(stop_day,today+1)
           group by 1 having count(*)=count(amount)
         ) t;
       else
         select jsonb_build_object('receipts',case when count(*)=count(amount) and p_month<=today then coalesce(sum(round(amount*100)),0) end,
            'payments',count(*)) into piece from %1$I.payments where date>=p_month and date<least(stop_day,today+1);
       end if;
       result:=result||piece;
     exception when undefined_table or undefined_column or undefined_function then null; end;
     end if;
     if p_section in ('main','billing') and 'billing'=any(features) then
       begin
         with charges as materialized (
           select id,period_start,parent_name,remaining_agorot,charge_amount_agorot,paid_agorot,credits_agorot from %1$I.v_parent_charges where period_start>=p_month and period_start<stop_day
             and status::text not in ('draft','cancelled','canceled','void')
         )
         select case when p_section='billing' then
           case when count(*)=count(remaining_agorot) then jsonb_build_object(
             'total',count(*) filter(where remaining_agorot>0),
             'balances',(select jsonb_agg(t order by period_start desc,id) from (
               select id,period_start,remaining_agorot,parent_name from charges where remaining_agorot>0
               order by period_start desc,id limit 50 offset row_offset
             ) t)
           ) end
         else jsonb_build_object('balance',case when count(*)=count(remaining_agorot) and count(*)=count(distinct id) then
            coalesce(sum(greatest(remaining_agorot,0)),0) end,
            'debts',case when count(*)=count(remaining_agorot) then count(*) filter(where remaining_agorot>0) end,
            'billed',case when count(*)=count(charge_amount_agorot) then sum(charge_amount_agorot) end,
            'applied',case when count(*)=count(paid_agorot) then sum(paid_agorot) end,
            'credits',case when count(*)=count(credits_agorot) then sum(credits_agorot) end) end into piece
         from charges having count(*)=count(distinct id);
         if piece is null then piece:='{}'::jsonb; end if;
         result:=result||piece;
       exception when undefined_table or undefined_column then null; end;
     end if;
   end if;
   if 'therapeutic_core'=any(features) and to_regclass('%1$I.lessons_occurrences_with_attendance') is not null then
     if p_section='main' or (p_section='children' and personal) then
       begin
         with series as (
           select l.child_id,l.instructor_id from %1$I.lessons l
           where upper(btrim(l.lesson_type::text)) in ('סידרה','סדרה','SERIES')
            and lower(btrim(l.status::text)) in ('active','approved','אושר','מאושר')
            and (l.anchor_week_start is null or l.anchor_week_start::date +
              coalesce(array_position(array['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'],l.day_of_week::text)-1,0)<=today)
            and (l.series_end_date is null or l.series_end_date::date>=today)
         ), active_children as (
           select c.child_uuid,c.first_name,c.last_name,
             not exists(select from series s where s.child_id=c.child_uuid) as no_series
           from %1$I.children c where lower(c.status::text)='active'
             and (not personal or exists(select from series s where s.child_id=c.child_uuid and s.instructor_id::text=teacher))
         )
         select case when p_section='children' then jsonb_build_object('total',count(*),'children',
           (select jsonb_agg(jsonb_build_object('name',concat_ws(' ',t.first_name,t.last_name)) order by t.last_name,t.first_name,t.child_uuid)
            from (select * from active_children order by last_name,first_name,child_uuid limit 50 offset row_offset) t))
         else jsonb_build_object('active',count(*),'noSeries',case when not personal then count(*) filter(where no_series) end)
         end into piece from active_children;
         result:=result||piece;
       exception when undefined_table or undefined_column then null; end;
     end if;
     if p_section in ('main','activity') then
       begin
         -- Same default as instructorNoteRequired when the optional setting is absent.
         notes_required:=true;
         if exists(select from pg_attribute where attrelid=to_regclass('%1$I.farm_settings')
             and attname='require_instructor_note_on_presence' and attnum>0 and not attisdropped) then
           select require_instructor_note_on_presence into notes_required from %1$I.farm_settings
             where id='00000000-0000-0000-0000-000000000001';
           notes_required:=coalesce(notes_required,true);
         end if;
         if notes_required then
           with attended as (
             select distinct lesson_id,child_id,occur_date from %1$I.lessons_occurrences_with_attendance
             where occur_date>=p_month and occur_date<least(stop_day,today+1) and (not personal or instructor_id::text=teacher)
               and not is_cancellation and status::text in ('אושר','הושלם','approved','completed')
               and lower(btrim(attendance_status::text)) in ('present','הגיע') and occur_date+start_time<=cutoff
           ), pending as (
             select a.occur_date as day,count(*) as total from attended a where not exists(
               select from %1$I.lesson_notes_simple n where n.lesson_id=a.lesson_id and n.child_id=a.child_id
                and n.occur_date=a.occur_date and n.category='general' and n.note<>''
             ) group by 1
           )
           select case when p_section='main' then jsonb_build_object('reports',coalesce(sum(total),0))
             else jsonb_build_object('reportDays',jsonb_agg(pending order by day)) end into piece from pending;
           result:=result||piece;
         elsif notes_required=false then result:=result||jsonb_build_object('reports',0);
         end if;
       exception when undefined_table or undefined_column or undefined_function then null; end;
       begin
         with a as (
           select lesson_id,child_id,occur_date,instructor_id,
              case when count(*)=1 then lower(btrim(max(attendance_status::text))) end mark
           from %1$I.lessons_occurrences_with_attendance
           where occur_date>=p_month and occur_date<stop_day and (not personal or instructor_id::text=teacher)
           group by 1,2,3,4
         ), events as (
           select o.lesson_id,o.child_id,o.instructor_id,o.occur_date,o.start_time,o.end_time,a.mark,
             o.is_cancellation or o.status::text='בוטל' cancelled,
             o.status::text in ('אושר','הושלם','approved','completed') and not o.is_cancellation
               and o.occur_date+o.end_time<=cutoff ended,
             count(*) over(partition by o.lesson_id,o.child_id,coalesce(o.original_occur_date,o.occur_date)) copies
           from %1$I.lessons_occurrences o left join a using(lesson_id,child_id,occur_date,instructor_id)
           where o.occur_date>=p_month and o.occur_date<stop_day and (not personal or o.instructor_id::text=teacher)
         ), days as (
           select occur_date as day,count(distinct (instructor_id,start_time,end_time))
             filter(where ended and mark in ('present','הגיע') and copies=1) done,
             count(*) filter(where cancelled and copies=1) cancelled,
             count(*) filter(where ended and coalesce(mark,'') not in ('present','הגיע','absent','לא הגיע') and copies=1) missing,
             count(*) filter(where copies>1) conflicts from events group by 1
         )
         select case when p_section='main' then jsonb_build_object('done',coalesce(sum(done),0),
            'missing',coalesce(sum(missing),0),'cancelled',coalesce(sum(cancelled),0),'conflicts',coalesce(sum(conflicts),0))
            else jsonb_build_object('days',jsonb_agg(days order by day)) end into piece from days;
         result:=result||piece;
       exception when undefined_table or undefined_column or undefined_function then null; end;
     end if;
     -- The installed weekly break view only generates occurrences through today + 3 months.
     if p_section in ('capacity','openings') and has_breaks and stop_day-1 <= (today+interval '3 months')::date then
       begin
         with days as (select p_month+i d from generate_series(0,stop_day-p_month-1) i),
         shifts as (
           select d,w.instructor_id_number::text id,
             range_agg(tsrange(d+greatest(w.start_time,f.farm_start),d+least(w.end_time,f.farm_end),'[)')) hours
           from days join %1$I.instructor_weekly_availability w on w.day_of_week=extract(dow from d)
           join %1$I.farm_working_hours f on f.day_of_week=w.day_of_week and f.is_open
           join %1$I.instructors i on i.id_number::text=w.instructor_id_number::text
           left join %1$I.riding_types rt on rt.id=w.lesson_ridding_type
           where (not personal or w.instructor_id_number::text=teacher) and (d<today or lower(i.status::text)='active')
             and lower(btrim(coalesce(rt.code,'')))<>'break' and btrim(coalesce(rt.name,''))<>'הפסקה'
             and (w.valid_from is null or w.valid_from<=d) and (w.valid_until is null or w.valid_until>=d)
             and w.start_time is not null and w.end_time is not null and f.farm_start is not null and f.farm_end is not null
             and greatest(w.start_time,f.farm_start)<least(w.end_time,f.farm_end)
           group by 1,2
         ), unavailable as (
           select d,null::text id,case when day_type::text='FULL_DAY' then tsrange(d,d+1,'[)')
             else tsrange(d+start_time,d+end_time,'[)') end span
           from days join %1$I.farm_days_off on d between start_date and end_date and is_active
           union all select d,instructor_id_number::text,tsrange(d+start_time,d+end_time,'[)')
             from days join %1$I.instructor_break_occurrences on d=break_date
           union all select d,instructor_id_number::text,
             case when all_day then tsrange(d,d+1,'[)') else tsrange(from_ts::timestamp,to_ts::timestamp,'[)') end
             from days join %1$I.instructor_unavailability on from_ts::timestamp<d+1 and to_ts::timestamp>d
         ), booked as (
           select occur_date d,instructor_id::text id,range_agg(tsrange(occur_date+start_time,occur_date+end_time,'[)')) spans
             from %1$I.lessons_occurrences where occur_date>=p_month and occur_date<stop_day
             and (not personal or instructor_id::text=teacher) and not is_cancellation
             and status::text in ('אושר','הושלם','approved','completed') group by 1,2
         ), capacity as (
           select s.d,s.id,s.hours-coalesce(range_agg(u.span),'{}'::tsmultirange) available
           from shifts s left join unavailable u on s.d=u.d and (u.id is null or u.id=s.id) group by 1,2,s.hours
         ), windows as (
           select c.d,c.id,available,available-coalesce(b.spans,'{}'::tsmultirange) free
           from capacity c left join booked b using(d,id)
         ), totals as (
           select d,id,(select sum(extract(epoch from upper(x)-lower(x))/60) from unnest(available) x) minutes,
             coalesce((select sum(extract(epoch from upper(x)-lower(x))/60) from unnest(free) x),0) vacant
             from windows
         ), future as (
           select d,id,greatest(lower(r),cutoff) as starts,upper(r) as ends
           from windows cross join lateral unnest(free) r where upper(r)>cutoff
         )
         select case when p_section='capacity' then jsonb_build_object('capacity',sum(minutes),
           'free',case when sum(minutes)>0 then coalesce((select sum(extract(epoch from ends-starts)/60) from future),0) end,
           'vacant',sum(vacant),'occupancy',round(100*(1-sum(vacant)/nullif(sum(minutes),0)),1))
         else jsonb_build_object('total',(select count(*) from future),
           'openings',(select jsonb_agg(t order by t.starts,t.instructor_name,t.ends) from (
             select d,case when not personal then concat_ws(' ',i.first_name,i.last_name) end as instructor_name,
               starts,ends from future join %1$I.instructors i on i.id_number::text=future.id
             order by starts,future.id,ends limit 50 offset row_offset
           ) t)) end into piece from totals;
         result:=result||piece;
       exception when undefined_table or undefined_column or undefined_function or data_exception then null; end;
     end if;
   end if;
   return result||jsonb_build_object('updated',current_timestamp);
 end $body$;
 revoke all on function %1$I.control_center_activity(text,text,uuid,date,text) from public,anon,authenticated;
 grant execute on function %1$I.control_center_activity(text,text,uuid,date,text) to service_role;
 $ddl$,farm.schema_name,farm.id,farm.schema_name);
end loop;
end $install$;
commit;
