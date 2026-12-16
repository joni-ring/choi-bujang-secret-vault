-- Optional, run once on the learning database. No changes to memos.
begin;
create table public.aleph_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  class_id uuid not null,
  instructor boolean not null default false
);
create table public.aleph_notices (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null,
  title text not null,
  body text not null
);
alter table public.aleph_members enable row level security;
alter table public.aleph_notices enable row level security;
revoke all on public.aleph_members, public.aleph_notices from public, anon, authenticated, service_role;
grant select on public.aleph_members, public.aleph_notices to service_role;
grant insert (class_id, title, body), update (title, body) on public.aleph_notices to service_role;
commit;
