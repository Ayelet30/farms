-- Read-only. Returns schema metadata only.
select c.relname as object_name,
       string_agg(a.attname || ' ' || format_type(a.atttypid,a.atttypmod), ', ' order by a.attnum) as columns,
       case when c.relkind in ('v','m') then pg_get_viewdef(c.oid,true) end as view_definition
from pg_class c
join pg_namespace n on n.oid=c.relnamespace
join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
where n.nspname='moacha_atarim_app'
  and c.relname in ('claims_lessons_clalit_v','lesson_claims')
group by c.oid,c.relname,c.relkind;
