import { readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 수업 경보의 문장과 가상 계정만 허용한다. 의심스러운 필드는 통째로 생략한다.
function description(text) {
  if (typeof text !== 'string' || text.length > 240) return null;
  const rest = text.replace(/\buser\d{2}\b/g, '').replace(/\d{1,3}(?=건)/g, '');
  return /^[가-힣 .]+$/u.test(rest) && !/비밀|비번|암호|토큰|인증|열쇠|키|연락처/.test(rest)
    ? text : null;
}

export function project({ timestamp, data, rule }) {
  const time = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
  const ip = data?.srcip;
  const user = data?.srcuser;
  return {
    timestamp: Number.isFinite(time) ? new Date(time).toISOString() : null,
    sourceIp: typeof ip === 'string' && !ip.includes('%') && isIP(ip) ? ip : null,
    account: typeof user === 'string' && /^(?:user\d{2}|svc-lab)$/.test(user) ? user : null,
    level: Number.isInteger(rule?.level) && rule.level >= 0 && rule.level <= 16 ? rule.level : null,
    description: description(rule?.description),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../fixtures/persistence.json', import.meta.url);
  const { alerts } = JSON.parse(await readFile(file, 'utf8'));
  for (const alert of alerts) console.log(JSON.stringify(project(alert)));
}
