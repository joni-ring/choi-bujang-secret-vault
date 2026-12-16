-- One-time learning DB migration. No grants or policy changes on existing tables.
begin;
create schema aleph_recovery;
revoke all on schema aleph_recovery from public, anon, authenticated, service_role;
create table aleph_recovery.copies (
  run_id uuid primary key, owner_id uuid not null, memo_id uuid not null,
  title text not null, content text not null, digest bytea not null
);
revoke all on aleph_recovery.copies from public, anon, authenticated, service_role;
create function public.aleph_trial_recovery(p_run uuid, p_owner uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
  target constant uuid := '99ed3617-cf39-480c-bca5-1b0926f19a54';
  live public.memos%rowtype;
  saved aleph_recovery.copies%rowtype;
  restored public.memos%rowtype;
  matches boolean;
begin
  if p_action is null or p_action not in ('backup','preview','restore') then
    raise exception 'invalid_action';
  end if;
  select * into strict live from public.memos
    where memo_id=target and owner_id=p_owner for update;
  if p_action='backup' then
    insert into aleph_recovery.copies values
      (p_run,p_owner,target,live.title,live.content,
       sha256(convert_to(jsonb_build_array(p_run,p_owner,target,live.title,live.content)::text,'UTF8')));
  end if;
  select * into strict saved from aleph_recovery.copies
    where run_id=p_run and owner_id=p_owner and memo_id=target;
  if saved.digest is distinct from sha256(convert_to(jsonb_build_array(
      p_run,p_owner,target,saved.title,saved.content)::text,'UTF8')) then
    raise exception 'invalid_backup';
  end if;
  matches := saved.digest = sha256(convert_to(jsonb_build_array(
    p_run,live.owner_id,live.memo_id,live.title,live.content)::text,'UTF8'));
  if p_action='backup' and not matches then raise exception 'backup_mismatch'; end if;
  if p_action='restore' and not matches then
    update public.memos set title=saved.title, content=saved.content
      where memo_id=target and owner_id=p_owner returning * into strict restored;
    if saved.digest is distinct from sha256(convert_to(jsonb_build_array(
        p_run,restored.owner_id,restored.memo_id,restored.title,restored.content)::text,'UTF8')) then
      raise exception 'restore_mismatch';
    end if;
    matches := true;
  end if;
  return jsonb_build_object('id',target,'verified',true,'matches',matches);
end $$;
revoke all on function public.aleph_trial_recovery(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.aleph_trial_recovery(uuid,uuid,text) to service_role;
commit;
