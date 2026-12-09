import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { decide } from './decide.mjs';

const fixturePath = new URL('../fixtures/brute-force.json', import.meta.url);
const rulesPath = new URL('./block-candidates.json', import.meta.url);
const logPath = new URL('../alerts.log', import.meta.url);
const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
const candidates = [];
const logLines = [];

for (const alert of fixture.alerts) {
  const { action, confidence, reason } = decide(alert);
  if (action === 'record') continue;

  const alertId = alert.id;
  if (typeof alertId !== 'string' || !/^[a-z0-9._-]{1,80}$/i.test(alertId)) continue;

  logLines.push(JSON.stringify({ alertId, action, confidence, reason }));

  const sourceIp = alert.data?.srcip;
  if (action === 'block' && confidence >= 0.85
      && typeof sourceIp === 'string' && isIP(sourceIp)) {
    candidates.push({ action: 'deny', sourceIp, expiresAt, alertId });
  }
}

await writeFile(rulesPath, JSON.stringify(candidates, null, 2) + '\n', 'utf8');
if (logLines.length) await appendFile(logPath, logLines.join('\n') + '\n', 'utf8');

console.log(`차단 후보 ${candidates.length}건, 로그 추가 ${logLines.length}줄`);