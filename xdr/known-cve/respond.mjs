import { appendFile, readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide as ztna } from '../../src/decider.mjs';
import { fixtureRequests } from '../../scripts/fixture-7.mjs';
import { decide } from './decide.mjs';

const TTL = 15 * 60 * 1000;
const log = new URL('../alerts.log', import.meta.url);

function address(value) {
  if (typeof value !== 'string') return null;
  if (isIP(value) === 4) return value;
  if (isIP(value) === 6 && !value.includes('%')) return new URL('http://['+value+']/').hostname;
  return null;
}

// The gateway provides the peer address separately. Never read client headers.
export function createGuard({ clock = Date.now, logPath = log } = {}) {
  const rules = new Map();
  function prune(now) {
    for (const [id, rule] of rules) {
      if (Date.parse(rule.expiresAt) <= now) rules.delete(id);
    }
  }

  async function respond(alert) {
    const result = decide(alert);
    const alertId = alert?.id;
    if (result.action === 'record' || typeof alertId !== 'string'
        || !/^(?:kc-\d{1,12}|\d{1,16}(?:\.\d{1,16})?)$/.test(alertId)) return null;
    const source = address(alert.data?.srcip);
    const now = clock();
    const at = typeof alert.timestamp === 'string' ? Date.parse(alert.timestamp) : NaN;
    const eligible = result.action === 'block' && result.confidence >= 0.85 && source
      && at <= now && now < at + TTL;
    const rule = eligible ? Object.freeze({action:'deny',sourceIp:source,alertId,
      expiresAt:new Date(at+TTL).toISOString(),reason:result.reason}) : null;
    await appendFile(logPath,JSON.stringify({module:'known-cve',alertId,
      at:new Date(now).toISOString(),action:rule?'block':'alert',
      reason:result.reason,confidence:result.confidence})+'\n',{mode:0o600});
    prune(clock());
    if (!rule || Date.parse(rule.expiresAt) <= clock()) return null;
    if (!rules.has(alertId)) rules.set(alertId,rule);
    return rules.get(alertId);
  }

  // Both correlation fields must come from the trusted gateway.
  async function check(request, trustedPeer, trustedAlertId) {
    const base = await ztna(request);
    prune(clock());
    const candidate = rules.get(trustedAlertId);
    const rule = candidate && candidate.sourceIp === address(trustedPeer) ? candidate : null;
    // Keep the engine's five-field decision and its registered rule IDs intact.
    return {decision:rule?'deny':base.decision,base,rule:rule??null};
  }
  return {respond,check};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../fixtures/known-cve.json',import.meta.url);
  const {alerts} = JSON.parse(await readFile(file,'utf8'));
  let time;
  const guard = createGuard({clock:()=>time});
  let blocked = 0;
  for (const alert of [...alerts].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))) {
    time = Date.parse(alert.timestamp);
    await guard.respond(alert);
    const result = await guard.check(fixtureRequests().normal,alert.data.srcip,alert.id);
    if (result.rule) blocked++;
  }
  console.log('격리 재생 · 추가 거부 '+blocked+'건 / 전체 '+alerts.length+'건');
}
