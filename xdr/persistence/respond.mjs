import { appendFile, readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide as ztna } from '../../src/decider.mjs';
import { fixtureRequests } from '../../scripts/fixture-7.mjs';
import { decide } from './decide.mjs';

const TTL = 15 * 60_000;
const log = new URL('../alerts.log', import.meta.url);

function peerKey(ip, agent) {
  if (typeof ip !== 'string' || !isIP(ip) || ip.includes('%')
    || typeof agent !== 'string' || !/^[a-zA-Z0-9_.-]{1,128}$/.test(agent)) return null;
  const addr = isIP(ip) === 6 ? new URL('http://[' + ip + ']/').hostname : ip;
  return addr + '/' + agent;
}

export function createGuard({ clock = Date.now, logPath = log } = {}) {
  const rules = new Map();
  function prune(now) {
    for (const [key, rule] of rules) {
      if (Date.parse(rule.expiresAt) <= now) rules.delete(key);
    }
  }

  // 신뢰된 수집기의 경보만 입력한다. 경보 원문과 사용자 정보는 기록하지 않는다.
  async function respond(alert) {
    const result = decide(alert);
    if (result.action === 'record') return null;
    const alertId = typeof alert.id === 'string' && /^(?:ps-\d{1,12}|\d{1,16}(?:\.\d{1,16})?)$/.test(alert.id)
      ? alert.id : null;
    const key = peerKey(alert.data?.srcip, alert.agent?.name);
    const at = typeof alert.timestamp === 'string' ? Date.parse(alert.timestamp) : NaN;
    const now = clock();
    prune(now);
    const eligible = result.action === 'block' && alertId && key && at <= now && now < at + TTL;
    const rule = eligible ? Object.freeze({
      action: 'deny', alertId, expiresAt: new Date(at + TTL).toISOString(), reason: result.reason,
    }) : null;
    await appendFile(logPath, JSON.stringify({
      module: 'persistence', at: new Date(now).toISOString(), alertId,
      action: rule ? 'block' : 'alert', confidence: result.confidence,
      reason: result.reason, expiresAt: rule?.expiresAt ?? null,
    }) + '\n', { mode: 0o600 });
    if (!rule || Date.parse(rule.expiresAt) <= clock()) return null;
    const current = rules.get(key);
    if (!current || current.expiresAt < rule.expiresAt) rules.set(key, rule);
    return rules.get(key);
  }

  // 주소와 에이전트 이름은 게이트웨이가 검증한 값을 사용한다.
  async function check(request, trustedPeer, trustedAgent) {
    const base = await ztna(request);
    prune(clock());
    const rule = rules.get(peerKey(trustedPeer, trustedAgent)) ?? null;
    return { decision: rule ? 'deny' : base.decision, base, rule };
  }
  return { respond, check };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../fixtures/persistence.json', import.meta.url);
  const { alerts } = JSON.parse(await readFile(file, 'utf8'));
  let time;
  const guard = createGuard({ clock: () => time });
  let denied = 0;
  for (const a of alerts.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))) {
    time = Date.parse(a.timestamp);
    await guard.respond(a);
    const result = await guard.check(fixtureRequests().normal, a.data.srcip, a.agent.name);
    if (result.rule) denied++;
  }
  console.log('로컬 격리 재생 · 추가 거부 ' + denied + '건 / 전체 ' + alerts.length + '건');
}
