-- Proposal only. Apply as the database owner, once. No initial grants to people.
begin;

-- Each grant gets an immutable identity. Regrant by inserting a NEW row.
create table public.platform_admins (
  id uuid primary key default gen_random_uuid(),
  uid text not null check (char_length(uid) between 1 and 128 and btrim(uid) <> ''),
  is_active boolean not null default true,
  granted_at timestamptz not null default clock_timestamp(),
  granted_by text not null default session_user check (btrim(granted_by) <> ''),
  grant_reason text not null check (btrim(grant_reason) <> ''),
  revoked_at timestamptz,
  revoked_by text,
  revoke_reason text,
  constraint platform_admin_lifecycle check (
    (is_active and revoked_at is null and revoked_by is null and revoke_reason is null)
    or (not is_active and revoked_at is not null and revoked_at >= granted_at
        and nullif(btrim(revoked_by),'') is not null and nullif(btrim(revoke_reason),'') is not null)
  )
);
create unique index platform_admins_one_active_uid on public.platform_admins(uid) where is_active;

create table public.platform_admin_sessions (
  session_hash text primary key check (session_hash ~ '^[0-9a-f]{64}$'),
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  grant_id uuid not null references public.platform_admins(id),
  phase text not null check (phase in ('challenge','active')),
  after_auth_time bigint not null,
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  check (expires_at > created_at and expires_at <= created_at + interval '18 minutes')
);
create index platform_sessions_grant on public.platform_admin_sessions(grant_id,expires_at);

alter table public.platform_admins enable row level security;
alter table public.platform_admin_sessions enable row level security;
revoke all on public.platform_admins,public.platform_admin_sessions from public,anon,authenticated,service_role;
grant select (id,uid,is_active,revoked_at) on public.platform_admins to service_role;
grant select,insert,update,delete on public.platform_admin_sessions to service_role;
-- No client policies. Refuse access also if an unrelated permissive policy is added.
create policy platform_grants_private on public.platform_admins as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy platform_sessions_private on public.platform_admin_sessions as restrictive for all
  to anon, authenticated using (false) with check (false);

create function public.platform_admin_record_revocation() returns trigger
language plpgsql security invoker set search_path = pg_catalog as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Retain revoked grants for audit';
  end if;
  if not old.is_active or new.is_active or
    (new.id,new.uid,new.granted_at,new.granted_by,new.grant_reason)
    is distinct from (old.id,old.uid,old.granted_at,old.granted_by,old.grant_reason) then
    raise exception 'Grants may only be revoked';
  end if;
  new.revoked_at := clock_timestamp();
  new.revoked_by := session_user;
  delete from public.platform_admin_sessions where grant_id=old.id;
  return new;
end;
$$;
revoke all on function public.platform_admin_record_revocation() from public,anon,authenticated,service_role;
create trigger platform_admin_revocation before update or delete on public.platform_admins
  for each row execute function public.platform_admin_record_revocation();

commit;
