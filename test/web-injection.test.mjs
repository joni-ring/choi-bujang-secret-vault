import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { decide } from '../xdr/web-injection/decide.mjs';
import { createGuard } from '../xdr/web-injection/respond.mjs';
import { project } from '../xdr/web-injection/read-alerts.mjs';
import { fixtureRequests } from '../scripts/fixture-7.mjs';

const load = async path => JSON.parse(await readFile(new URL('../xdr/'+path,import.meta.url),'utf8'));
const {alerts} = await load('fixtures/web-injection.json');
const patterns = await load('web-injection/patterns.json');

test('safe projection and independent single-alert decisions',()=>{
  assert.equal(alerts.length,26);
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
    assert.equal(result.action,n<=8?'block':n<=17?'alert':'record',alert.id);
    assert.equal(result.action,result.confidence>=0.85?'block':result.confidence>=0.5?'alert':'record');
    if (result.action!=='record') assert.ok(patterns.some(p=>p.name===result.reason));
  }
  const one = structuredClone(alerts[0]);
  one.data.count = '1';
  assert.equal(decide(one).action,'alert');
  one.data.count = '20';
  delete one.data.srcip;
  assert.equal(decide(one).action,'alert');
});

test('trusted peer deny overlay expires and preserves base decisions', async t=>{
  const dir = await mkdtemp(join(tmpdir(),'web-injection-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const logPath = join(dir,'alerts.log');
  let now;
  const guard = createGuard({clock:()=>now,logPath});
  const {normal,suspicious} = fixtureRequests();
  for (const alert of [...alerts].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))) {
    now = Date.parse(alert.timestamp);
    await guard.respond(alert);
    const result = await guard.check(normal,alert.data.srcip);
    assert.equal(result.base.decision,'allow');
    assert.equal(result.decision,Number(alert.id.slice(3))<=8?'deny':'allow',alert.id);
    if (result.rule) assert.equal(result.rule.alertId,alert.id);
  }
  const logs = (await readFile(logPath,'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(logs.filter(r=>r.action==='alert').length,9);
  assert.equal(logs.filter(r=>r.action==='block').length,8);
  assert.ok(logs.every(r=>!('sourceIp' in r || 'url' in r || 'account' in r)));
  const first = alerts[0];
  now = Date.parse(first.timestamp);
  const fresh = createGuard({clock:()=>now,logPath});
  const rule = await fresh.respond(first);
  const peer = alerts.at(-1).data.srcip;
  assert.equal((await fresh.check(suspicious,peer)).decision,'step_up');
  assert.equal((await fresh.check({...normal,deviceRegistered:false},peer)).decision,'deny');
  assert.equal((await fresh.check(normal,peer)).decision,'allow');
  now = Date.parse(rule.expiresAt);
  assert.equal(await fresh.respond(first),null);
  assert.equal((await fresh.check(normal,first.data.srcip)).decision,'allow');
});
