-- Read-only review before and after. Run locally in a trusted SQL editor.
select n.nspname,c.relname,c.relkind,c.relrowsecurity,c.reloptions, r.rolname,
  has_any_column_privilege(r.oid,c.oid,'SELECT') as reads,
  has_any_column_privilege(r.oid,c.oid,'INSERT,UPDATE') as writes,
  has_table_privilege(r.oid,c.oid,'DELETE') as deletes,
  case when c.relkind in ('v','m') then pg_get_viewdef(c.oid,true) end as definition
from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join pg_roles r
where c.relkind in ('v','m','r','p') and r.rolname in ('anon','authenticated','service_role')
and (c.relname ~ '^(v_)?(platform_admin|farm_billing_)'
     or (case when c.relkind in ('v','m') then pg_get_viewdef(c.oid,true) end)
        ~* 'farm_billing_|platform_admin|farm-billing-receipts')
order by 1,2,6;

-- Inspect each match, especially definer rights, dynamic SQL and other exposed schemas.
select p.oid::regprocedure as routine,p.prosecdef,
  has_function_privilege('anon',p.oid,'EXECUTE') as anon_exec,
  has_function_privilege('authenticated',p.oid,'EXECUTE') as user_exec,
  pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where p.prokind in ('f','p') and n.nspname not in ('information_schema','pg_catalog')
and (p.prosrc ~* 'platform_admin|farm_billing_|farm-billing-receipts'
  or p.proname ~* 'farm_billing|platform_admin'
  or (p.prosecdef and n.nspname='public' and p.prosrc ~* 'execute'));

select * from pg_policies where tablename ~ '^(platform_admin|farm_billing_)'
  or (schemaname='storage' and tablename in ('objects','buckets'));
select id,public from storage.buckets where id='farm-billing-receipts';
select pubname,schemaname,tablename from pg_publication_tables
 where tablename ~ '^(platform_admin|farm_billing_)';
select count(*) filter(where receipt_url like 'http%') as legacy_links,
       count(*) filter(where receipt_url like '%/object/public/farm-billing-receipts/%') as former_public_links
from public.farm_billing_payments;
