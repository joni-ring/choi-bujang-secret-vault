import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { decide } from '../xdr/known-cve/decide.mjs';
import { createGuard } from '../xdr/known-cve/respond.mjs';
import { project } from '../xdr/known-cve/read-alerts.mjs';
import { fixtureRequests } from '../scripts/fixture-7.mjs';

const load = async path => JSON.parse(await readFile(new URL('../xdr/'+path,import.meta.url),'utf8'));
const {alerts} = await load('fixtures/known-cve.json');
const patterns = await load('known-cve/patterns.json');

test('safe projection and independent single-alert decisions',async ()=>{
  assert.equal(alerts.length,24);
  for (const row of alerts.map(project)) {
    assert.deepEqual(Object.keys(row),['timestamp','sourceIp','account','level','description']);
    assert.ok(row.description);
    assert.ok(row.account === null || /^user[0-9]{1,4}$/.test(row.account));
  }
  assert.equal(project({rule:{description:'token=redact'}}).description,null);
  for (const pattern of patterns) assert.ok(pattern.basis && !pattern.basis.includes('\n'));
  for (const alert of alerts) {
    const result = decide(alert);
    const n = Number(alert.id.slice(3));
    // Manual controls from the classroom descriptions, not official judge labels.
    assert.equal(result.action,n<=8?'block':n<=16?'alert':'record',alert.id);
    assert.equal(result.action,result.confidence>=0.85?'block':result.confidence>=0.5?'alert':'record');
    if (result.action!=='record') assert.ok(patterns.some(p=>p.name===result.reason));
  }
  const code = await readFile(new URL('../xdr/known-cve/decide.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(code,/\bimport\b/);
  assert.equal(decide({}).action,'record');
});

test('trusted peer deny overlay expires and preserves base decisions', async t=>{
  const dir = await mkdtemp(join(tmpdir(),'known-cve-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const logPath = join(dir,'alerts.log');
  let now;
  const guard = createGuard({clock:()=>now,logPath});
  const {normal,suspicious} = fixtureRequests();
  for (const alert of [...alerts].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))) {
    now = Date.parse(alert.timestamp);
    await guard.respond(alert);
    const result = await guard.check(normal,alert.data.srcip,alert.id);
    assert.equal(result.base.decision,'allow');
    assert.equal(result.decision,Number(alert.id.slice(3))<=8?'deny':'allow',alert.id);
    if (result.rule) assert.equal(result.rule.alertId,alert.id);
  }
  const logs = (await readFile(logPath,'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(logs.filter(r=>r.action==='alert').length,8);
  assert.equal(logs.filter(r=>r.action==='block').length,8);
  assert.ok(logs.every(r=>!('sourceIp' in r || 'url' in r || 'account' in r)));
  const first = alerts[0];
  now = Date.parse(first.timestamp);
  const fresh = createGuard({clock:()=>now,logPath});
  const rule = await fresh.respond(first);
  const peer = first.data.srcip;
  assert.equal((await fresh.check(normal,peer,first.id)).decision,'deny');
  assert.equal((await fresh.check(normal,peer,'kc-99')).decision,'allow');
  assert.equal((await fresh.check(normal,null,first.id)).decision,'allow');
  assert.equal((await fresh.check(suspicious,peer)).decision,'step_up');
  assert.equal((await fresh.check({...normal,deviceRegistered:false},peer)).decision,'deny');
  assert.equal((await fresh.check(normal,peer)).decision,'allow');
  now = Date.parse(rule.expiresAt);
  assert.equal(await fresh.respond(first),null);
  assert.equal((await fresh.check(normal,first.data.srcip,first.id)).decision,'allow');
});
