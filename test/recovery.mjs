import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

test('isolated B recovery and access regression', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const id = '99ed3617-cf39-480c-bca5-1b0926f19a54';
  const a = randomUUID(), b = randomUUID(), runId = randomUUID(), other = randomUUID();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create table memos(memo_id uuid primary key,owner_id uuid,title text,content text);
    create table audit_log(n int); insert into audit_log values (1);`);
  await db.query('insert into memos values ($1,$2,$3,$4),($5,$6,$3,$4),($7,$2,$3,$4)',
    [id,b,randomUUID(),randomUUID(),other,a,randomUUID()]);
  await db.exec(readFileSync(new URL('../docs/stage10.sql',import.meta.url),'utf8'));
  const state = async () => (await db.query(`select md5(jsonb_agg(m order by memo_id)::text) as checksum,
    (select sum(n) from audit_log) as audit from memos m`)).rows[0];
  const original = await state();
  let who = 'b';
  const authenticate = async () => ({ identity: { kind:'judge', identity:who, runId, userId:who==='b'?b:a },
    url:'https://example.invalid' });
  t.mock.module('../src/resource-auth.mjs', {
    [Number(process.versions.node.split('.')[0]) >= 26 ? 'exports' : 'namedExports']: { authenticate },
  });
  t.mock.method(globalThis,'fetch',async (url, options) => {
    if (url.pathname === '/rest/v1/memos') {
      const values = ['memo_id','owner_id'].map(k => url.searchParams.get(k).slice(3));
      return Response.json((await db.query('select * from memos where memo_id=$1 and owner_id=$2',values)).rows);
    }
    const {p_run,p_owner,p_action} = JSON.parse(options.body);
    try {
      const result = await db.query('select public.aleph_trial_recovery($1,$2,$3) as data',[p_run,p_owner,p_action]);
      return Response.json(result.rows[0].data);
    } catch { return new Response(null,{status:409}); }
  });
  async function call(name, expected, target=id) {
    const handler = (await import('../api/' + name + '.js')).default;
    const res = {setHeader(){}, status(code){this.code=code;return this;}, json(data){this.matches=data.matches;}};
    await handler({method:name==='memos'?'GET':'POST',url:'/api/memos/'+target,
      headers:{authorization:'fixture'},body:{id:target}},res);
    assert.equal(res.code,expected,name);
    return res.matches;
  }
  await call('restore/memo',409);
  await call('restore/memo',400,other);
  assert.equal(await call('restore/backup',200),true);
  await db.query('update memos set content=$1 where memo_id=$2',[randomUUID(),id]);
  await call('restore/backup',409);
  assert.equal(await call('restore/preview',200),false);
  assert.equal(await call('restore/memo',200),true);
  assert.deepEqual(await state(),original);
  await call('memos',200);
  await call('memos',404,other);
  who='a';
  await call('memos',200,other);
  await call('restore/memo',403);
  who='b';
  await db.exec("update aleph_recovery.copies set digest=sha256('invalid'::bytea)");
  await call('restore/memo',409);
  assert.deepEqual(await state(),original);
});
