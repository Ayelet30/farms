-- Metadata only. No farm setup is called, no user rows or function bodies returned.
-- Change the reviewed list here only when the Dashboard settings change.
with reviewed(schema_name,exposed) as (
 values ('bereshit_farm',true),('good_point_farm',true),('graphql_public',true),
 ('moacha_atarim_app',true),('public',true),('raanana_farm',true),('toranto_farm',true),
 ('bereshit_billing_private',false),('bereshit_schedule_private',false),
 ('billing_reopen_audit',false),('new_farm',false),('extensions',null),('farm_guard_v1',null)
), spaces as (
 select r.*,n.oid,n.nspowner from reviewed r left join pg_namespace n on n.nspname=r.schema_name
 union all
 select n.nspname,null,n.oid,n.nspowner from pg_namespace n
 where exists(select from public.farms f where f.schema_name=n.nspname)
 and not exists(select from reviewed where schema_name=n.nspname)
), principals as (
 select oid,rolname from pg_roles where rolname in ('anon','authenticated','service_role','authenticator','teammate')
), routines as (
 select p.* from pg_proc p where p.pronamespace='public'::regnamespace and p.prokind='f'
 and p.proname in ('create_farm_from_template','create_farm_schema','apply_tenant_rls',
 'setup_new_farm_schema','clone_schema_from_template','grant_farm_permissions','seed_new_farm_system_options')
), creators as (
 select oid from pg_roles where rolname in ('postgres','supabase_admin')
 union select proowner from routines
 union select nspowner from spaces where oid is not null
 union select defaclrole from pg_default_acl where defaclnamespace=0 or defaclnamespace in (select oid from spaces)
 union select relowner from pg_class where relnamespace in (select oid from spaces) and relkind in ('r','p','v')
), report as (
 select 'schema' as category,s.schema_name as subject,
 jsonb_build_object('exists',s.oid is not null,'dashboard',s.exposed,
 'owner',pg_get_userbyid(s.nspowner),'roles',(select jsonb_object_agg(p.rolname,jsonb_build_object(
 'usage',has_schema_privilege(p.oid,s.oid,'usage'),'create',has_schema_privilege(p.oid,s.oid,'create'),
 'authenticator_member',pg_has_role('authenticator',p.oid,'member'))) from principals p),
 'relations',(select count(*) from pg_class where relnamespace=s.oid and relkind in ('r','p','v','m')),
 'routines',(select count(*) from pg_proc where pronamespace=s.oid and prokind='f')) as details
 from spaces s
 union all
 select 'routine',p.oid::regprocedure::text,
 jsonb_build_object('owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,
 'path',array(select x from unnest(p.proconfig) x where x like 'search_path=%'),
 'explicit_acl',p.proacl is not null,'acl',coalesce(p.proacl,acldefault('f',p.proowner)),
 'effective',(select jsonb_object_agg(r.rolname,has_function_privilege(r.oid,p.oid,'execute')) from principals r),
 'routine_mentions',array(select distinct q.proname from routines q where q.oid<>p.oid and position(q.proname in lower(p.prosrc))>0),
 'mentions_grant',p.prosrc ~* '\mgrant\M','mentions_defaults',p.prosrc ~* 'default\s+privileges',
 'mentions_set_role',p.prosrc ~* 'set\s+(local\s+)?role','mentions_rls',p.prosrc ~* 'row\s+level\s+security',
 'other_callers',array(select distinct n.nspname||'.'||q.proname from pg_proc q join pg_namespace n on q.pronamespace=n.oid
 where q.oid<>p.oid and q.prokind='f' and n.oid in (select oid from spaces) and position(p.proname in lower(q.prosrc))>0))
 from routines p
 union all
 select 'defaults',pg_get_userbyid(c.oid)||' / '||coalesce(s.nspname,'*')||' / '||k.label,
 jsonb_build_object('level',case when a.ns=0 then 'global' else 'additional' end,
 'configured',d.oid is not null,'grants',coalesce(d.defaclacl,acldefault(case when k.kind='S' then 's'::"char" else k.kind end,c.oid)))
 from creators c cross join (values ('r'::"char",'tables'),('S'::"char",'sequences'),('f'::"char",'routines')) k(kind,label)
 cross join (select 0::oid as ns union all select oid from spaces where oid is not null) a
 left join pg_namespace s on s.oid=a.ns
 left join pg_default_acl d on d.defaclrole=c.oid and d.defaclnamespace=a.ns and d.defaclobjtype=k.kind
 where a.ns=0 or d.oid is not null
)
select category,subject,details from report order by 1,2;
