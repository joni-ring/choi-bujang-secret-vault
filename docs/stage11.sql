-- Run once on the learning DB. Approval is a separate administrator action.
begin;
create schema aleph_devices;
revoke all on schema aleph_devices from public, anon, authenticated, service_role;
create table aleph_devices.requests (
  owner_id uuid references auth.users(id) on delete cascade,
  fingerprint text check (fingerprint ~ '^[0-9a-f]{64}$'),
  state text not null default 'pending' check (state in ('pending','approved','denied')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 hour',
  primary key(owner_id,fingerprint)
);
create table aleph_devices.used (
  nonce uuid primary key, used_at timestamptz not null default now()
);
revoke all on all tables in schema aleph_devices from public, anon, authenticated, service_role;
create function public.aleph_device_check(p_owner uuid,p_fingerprint text,p_nonce uuid,p_request boolean)
returns text language plpgsql security definer set search_path = pg_catalog as $$
declare result text;
begin
  delete from aleph_devices.used where used_at < now() - interval '3 minutes';
  insert into aleph_devices.used(nonce) values(p_nonce);
  if p_request then
    insert into aleph_devices.requests(owner_id,fingerprint) values(p_owner,p_fingerprint)
      on conflict do nothing;
  end if;
  select case when expires_at <= now() then 'expired' else state end into result
    from aleph_devices.requests where owner_id=p_owner and fingerprint=p_fingerprint;
  return coalesce(result,'unregistered');
end $$;
revoke all on function public.aleph_device_check(uuid,text,uuid,boolean) from public, anon, authenticated;
grant execute on function public.aleph_device_check(uuid,text,uuid,boolean) to service_role;
commit;
