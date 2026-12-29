import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fixtureRequests } from '../scripts/fixture-7.mjs';
import { project } from '../xdr/persistence/read-alerts.mjs';
import { createGuard } from '../xdr/persistence/respond.mjs';
import { decide } from '../xdr/persistence/decide.mjs';
import fixture from '../xdr/fixtures/persistence.json' with { type: 'json' };
import patterns from '../xdr/persistence/patterns.json' with { type: 'json' };

// 경보 설명을 사람이 분류한 수업용 대조군이다. 심판 정답은 공개되지 않는다.
const controls = {
  block: ['ps-01','ps-02','ps-03','ps-04','ps-05','ps-06','ps-07','ps-08'],
  alert: ['ps-09','ps-10','ps-11','ps-12','ps-13','ps-14','ps-15','ps-16'],
  record: ['ps-17','ps-18','ps-19','ps-20','ps-21','ps-22','ps-23','ps-24'],
};
const { alerts } = fixture;

test('다섯 필드만 투영하고 의심스러운 값은 숨긴다', () => {
  for (const a of alerts) {
    const row = project(a);
    assert.deepEqual(Object.keys(row), ['timestamp','sourceIp','account','level','description']);
    assert.ok(Object.values(row).every(v => v != null));
  }
  const row = project({data:{srcuser:'invalid',srcip:'invalid'},rule:{description:'토큰 테스트'}});
  assert.equal(row.description, null);
  assert.equal(row.account, null);
  assert.equal(row.sourceIp, null);
});

test('독립 상수와 근거 일치, 경보별 임계값과 정상 대조군', async () => {
  const src = await readFile(new URL('../xdr/persistence/decide.mjs', import.meta.url),'utf8');
  assert.deepEqual(JSON.parse(src.slice('const PATTERNS = '.length, src.indexOf(';'))), patterns);
  assert.doesNotMatch(src,/\b(?:import|require|fetch|process)\b/);
  for (const p of patterns) assert.match(p.evidence, /^T\d+[^\n]+$/);
  for (const [group, ids] of Object.entries(controls)) {
    assert.deepEqual(alerts.filter(a => decide(a).action === group).map(a => a.id), ids);
  }
  for (const a of alerts) {
    const {action,confidence,reason} = decide(a);
    assert.ok(confidence >= 0 && confidence <= 1);
    assert.equal(action,confidence >= .85 ? 'block' : confidence >= .5 ? 'alert' : 'record');
    assert.ok(reason && !reason.includes('\n'));
    assert.equal(decide({rule:{description:a.rule.description}}).action,action);
  }
});

async function setup(t) {
  const dir = await mkdtemp(join(process.cwd(),'persist-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const logPath = join(dir,'alerts.log');
  let now = Date.parse(alerts[0].timestamp);
  return {logPath, tick: n => {now=n;}, ...createGuard({clock:()=>now,logPath})};
}

test('시간순 재생, 정상 요청 통과, 경보 당 로그 한 줄', async t => {
  const g = await setup(t);
  for (const a of [...alerts].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))) {
    g.tick(Date.parse(a.timestamp));
    await g.respond(a);
    const out = await g.check(fixtureRequests().normal,a.data.srcip,a.agent.name);
    assert.equal(out.decision,controls.block.includes(a.id)?'deny':'allow');
  }
  const lines = (await readFile(g.logPath,'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(lines.length,16);
  assert.equal(lines.filter(l=>l.action==='block').length,8);
  assert.ok(lines.every(l=>!('data' in l || 'description' in l)));
});

test('동일 PC에만 거부, 기존 거부·추가 인증 유지, 만료와 재생 방지', async t => {
  const g = await setup(t);
  const a = alerts[0], ip = a.data.srcip, pc = a.agent.name;
  const {normal,suspicious} = fixtureRequests();
  const rule = await g.respond(a);
  assert.equal(rule.alertId,a.id);
  assert.equal((await g.check(normal,ip,pc)).decision,'deny');
  assert.equal((await g.check(normal,ip,'another-pc')).decision,'allow');
  assert.equal((await g.check(normal,'127.0.0.1',pc)).decision,'allow');
  assert.equal((await g.check(suspicious,ip,pc)).base.decision,'step_up');
  g.tick(Date.parse(a.timestamp)+900000);
  assert.equal(await g.respond(a),null);
  assert.equal((await g.check(normal,ip,pc)).decision,'allow');
  assert.equal((await g.check(suspicious,ip,pc)).decision,'step_up');
  assert.equal((await g.check({...normal,deviceRegistered:false},ip,pc)).decision,'deny');
});
