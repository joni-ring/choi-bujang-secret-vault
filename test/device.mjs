import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { newDevice } from '../public/device.js';
import { deviceState } from '../src/device-check.mjs';

test('approval is independent of login and scoped to the current key', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const userId = randomUUID();
  await db.exec('create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);');
  await db.query('insert into auth.users values($1)',[userId]);
  await db.exec(readFileSync(new URL('../docs/stage11.sql',import.meta.url),'utf8'));
  t.mock.method(globalThis,'fetch',async (_,opts) => {
    const p = JSON.parse(opts.body);
    const result = await db.query('select public.aleph_device_check($1,$2,$3,$4) as status',
      [p.p_owner,p.p_fingerprint,p.p_nonce,p.p_request]);
    return Response.json(result.rows[0].status);
  });
  const context = {identity:{kind:'student',userId},url:'https://example.invalid'};
  const key = await newDevice();
  const req = async (device=key,method='GET',url='/api/memos') => ({
    method,url,headers:await device.sign(userId,method,url)
  });
  const submit = () => req(key,'POST','/api/device/status');
  assert.equal(await deviceState(context,{headers:{}}),'denied');
  assert.equal(await deviceState(context,await req()),'unregistered');
  assert.equal(await deviceState(context,await submit(),true),'pending');
  assert.equal(await deviceState(context,await req()),'pending');
  await db.query("update aleph_devices.requests set state='approved' where fingerprint=$1",[key.fingerprint]);
  const signed = await req();
  assert.equal(await deviceState(context,signed),'approved');
  assert.equal(await deviceState(context,{...signed,method:'DELETE'}),'denied');
  await assert.rejects(deviceState(context,signed));
  assert.equal(await deviceState(context,await req(await newDevice())),'unregistered');
  await db.exec("update aleph_devices.requests set state='denied'");
  assert.equal(await deviceState(context,await submit(),true),'denied');
  await db.exec("update aleph_devices.requests set state='approved', expires_at=now()");
  assert.equal(await deviceState(context,await req()),'expired');
});
