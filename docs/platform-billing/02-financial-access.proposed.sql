-- Proposal only. Review 00 first. One transactional migration as DB owner.
-- Apply together with the guarded callables. No edits to amounts or past payments.
begin;
do $$
declare
  obj record;
  cols text;
begin
  -- Include downstream views, including materialized views. Fail if a known object is absent.
  for obj in
    with recursive protected(oid) as (
      select unnest(array['public.farm_billing_customers'::regclass::oid,
                          'public.farm_billing_payments'::regclass::oid,
                          'public.farm_billing_documents'::regclass::oid,
                          'public.farm_billing_subscriptions'::regclass::oid,
                          'public.v_farm_billing_dashboard'::regclass::oid])
      union
      select r.ev_class from protected p
      join pg_depend d on d.refobjid=p.oid and d.refclassid='pg_class'::regclass
                         and d.classid='pg_rewrite'::regclass
      join pg_rewrite r on r.oid=d.objid and r.rulename='_RETURN'
    )
    select c.oid, c.relkind, c.oid::regclass as rel from protected p join pg_class c on c.oid=p.oid
  loop
    execute format('revoke all privileges on table %s from public, anon, authenticated',obj.rel);
    -- Column privileges survive table-level revocation.
    select string_agg(quote_ident(attname),',') into cols from pg_attribute
      where attrelid=obj.oid and attnum>0 and not attisdropped;
    if cols is not null and obj.relkind in ('r','p','v') then
      execute format('revoke all privileges (%s) on table %s from public, anon, authenticated',cols,obj.rel);
    end if;
    if obj.relkind in ('r','p') then
      execute format('alter table %s enable row level security',obj.rel);
      execute format('create policy platform_billing_private on %s as restrictive for all
        to anon,authenticated using (false) with check (false)',obj.rel);
      execute format('grant select,insert,update on table %s to service_role',obj.rel);
    elsif obj.oid='public.v_farm_billing_dashboard'::regclass then
      execute format('grant select on table %s to service_role',obj.rel);
    end if;
    if exists (select 1 from pg_roles r where r.rolname in ('anon','authenticated') and
        (has_any_column_privilege(r.oid,obj.oid,'SELECT,INSERT,UPDATE,REFERENCES')
         or has_table_privilege(r.oid,obj.oid,'DELETE,TRUNCATE,TRIGGER'))) then
      raise exception 'Inherited client access remains on %',obj.rel;
    end if;
  end loop;
end $$;

-- A definer routine could bypass the table grants. Do not silently grant or
-- break one. Stop for review of any directly identifiable client-callable wrapper.
do $
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where p.prokind in ('f','p') and p.prosecdef and n.nspname not in ('pg_catalog','information_schema')
      and p.prosrc ~* '(platform_admins|platform_admin_sessions|farm_billing_(customers|payments|subscriptions|documents|dashboard)|farm-billing-receipts)'
      and exists (select 1 from pg_roles r where r.rolname in ('anon','authenticated')
        and has_schema_privilege(r.oid,n.oid,'USAGE') and has_function_privilege(r.oid,p.oid,'EXECUTE'))
  ) then
    raise exception 'Review executable SECURITY DEFINER wrappers before enabling platform billing';
  end if;
end $;

-- Provision this bucket privately via the Storage dashboard if it does not exist.
-- Do not edit storage metadata by SQL. Public download bypasses object RLS.
do $$
begin
  if not exists (select 1 from storage.buckets where id='farm-billing-receipts' and public is false)
     or not exists (select 1 from pg_class where oid='storage.objects'::regclass and relrowsecurity)
     or not exists (select 1 from pg_class where oid='storage.buckets'::regclass and relrowsecurity) then
    raise exception 'Private receipts bucket and Storage RLS required before rollout';
  end if;
end $$;
create policy platform_receipts_private on storage.objects as restrictive for all
  to public using (bucket_id <> 'farm-billing-receipts') with check (bucket_id <> 'farm-billing-receipts');
create policy platform_receipt_bucket_private on storage.buckets as restrictive for all
  to public using (id <> 'farm-billing-receipts') with check (id <> 'farm-billing-receipts');
commit;
