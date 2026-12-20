-- Read-only metadata. No parent or child rows.
select n.nspname as farm, c.relname as relation,
       a.attname as column_name, format_type(a.atttypid,a.atttypmod) as column_type,
       (select string_agg(e.enumlabel, ', ' order by e.enumsortorder)
          from pg_enum e where e.enumtypid=a.atttypid) as enum_values
from pg_namespace n
join pg_class c on c.relnamespace=n.oid
join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
where n.nspname in ('moacha_atarim_app','bereshit_farm')
  and c.relname in ('waitlist_entries','riding_types')
order by n.nspname,c.relname,a.attnum;
