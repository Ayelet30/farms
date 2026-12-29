-- One read-only catalog query. No business records, tokens or routine bodies.
with ns as (
 select oid,nspname from pg_namespace n where nspname='public'
 or exists(select from public.farms f where f.schema_name=n.nspname)
), roles as (
 select oid,rolname,rolsuper or rolbypassrls bypass from pg_roles where rolname in ('anon','authenticated','service_role')
), settings as (
 select coalesce((select substr(v,length('pgrst.db_schemas=')+1)
 from pg_db_role_setting s cross join lateral unnest(s.setconfig) v
 where setrole in (0,(select oid from pg_roles where rolname='authenticator'))
 and setdatabase in (0,(select oid from pg_database where datname=current_database()))
 and v like 'pgrst.db_schemas=%' order by (setrole<>0) desc,(setdatabase<>0) desc limit 1),
 nullif(current_setting('pgrst.db_schemas',true),'')) as db_schemas
), objects as (
 select c.relnamespace ns,c.relname::text object_name,c.relkind::text kind,
 jsonb_build_object('owner',pg_get_userbyid(c.relowner),'owner_bypass',o.rolbypassrls or o.rolsuper,
 'rls',c.relrowsecurity,'force',c.relforcerowsecurity,'options',c.reloptions,
 'columns',(select jsonb_object_agg(attname,format_type(atttypid,atttypmod)) from pg_attribute where attrelid=c.oid and attnum>0 and not attisdropped),
 'column_acl',(select jsonb_object_agg(attname,attacl) from pg_attribute where attrelid=c.oid and attnum>0 and not attisdropped and attacl is not null),
 'acl',c.relacl,'roles',(select jsonb_object_agg(rolname,jsonb_build_object('bypass',bypass,'usage',has_schema_privilege(r.oid,c.relnamespace,'usage'),
 'grants',array(select p from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p where has_table_privilege(r.oid,c.oid,p)))) from roles r),
 'policies',(select jsonb_agg(to_jsonb(p)-'schemaname'-'tablename') from pg_policies p where p.schemaname=n.nspname and p.tablename=c.relname),
 'dependencies',array(select distinct pg_describe_object(d.refclassid,d.refobjid,0) from pg_rewrite w join pg_depend d on d.classid='pg_rewrite'::regclass and d.objid=w.oid where w.ev_class=c.oid and d.refobjid<>c.oid),
 'triggers',array(select t.tgfoid::regprocedure::text from pg_trigger t where t.tgrelid=c.oid and not t.tgisinternal)) info
 from pg_class c join ns n on n.oid=c.relnamespace join pg_roles o on o.oid=c.relowner where relkind in ('r','p','v','m','f')
 union all
 select p.pronamespace,p.proname||'('||pg_get_function_identity_arguments(p.oid)||')','routine',
 jsonb_build_object('owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,
 'search_path',array(select x from unnest(p.proconfig) x where x like 'search_path=%'),
 'roles',(select jsonb_object_agg(rolname,jsonb_build_object('execute',has_function_privilege(r.oid,p.oid,'execute'),'usage',has_schema_privilege(r.oid,p.pronamespace,'usage'))) from roles r),
 'ref_names',array(select distinct c.relname from pg_class c where c.relnamespace in (p.pronamespace,'public'::regnamespace) and c.relkind in ('r','p','v','m') and position(lower(c.relname::text) in lower(p.prosrc))>0),
 'dynamic',p.prosrc ~* '\mexecute\M','role_reference',p.prosrc ilike '%role_in_tenant%')
 from pg_proc p join ns n on n.oid=p.pronamespace where p.prokind='f' and not exists(select from pg_depend d where d.classid='pg_proc'::regclass and d.objid=p.oid and d.deptype='e')
)
select n.nspname as schema_name,o.object_name,o.kind,s.db_schemas,o.info
from objects o join ns n on n.oid=o.ns cross join settings s order by 1,3,2;
