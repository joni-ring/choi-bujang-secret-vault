-- Read-only. Keep the exported result outside Git.
with snapshot as (
  select jsonb_agg(jsonb_build_object('table', c.relname, 'rls', c.relrowsecurity,
    'force_rls', c.relforcerowsecurity, 'acl', c.relacl,
    'columns', (select jsonb_object_agg(attname, attacl) from pg_attribute
      where attrelid=c.oid and attnum>0 and not attisdropped),
    'policies', (select jsonb_agg(to_jsonb(p) order by policyname) from pg_policies p
      where schemaname='public' and tablename=c.relname)) order by c.relname) as policy
  from pg_class c where c.relnamespace='public'::regnamespace
    and c.relname in ('memos','aleph_members','aleph_notices') having count(*)=3
)
select policy, encode(sha256(convert_to(policy::text,'UTF8')),'hex') as sha256 from snapshot;
