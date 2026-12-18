import { readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only known classroom words may pass through the free-text field.
const words = /\b(?:CVE-2021-44228|jndi)\b/gi;
function safeDescription(value) {
  if (typeof value !== 'string' || value.length > 240) return null;
  if (value === '세션 유지를 확인했습니다.') return value;
  const rest = value.replace(words, '');
  return /^[가-힣 .]{1,240}$/u.test(rest.replace(/\d{1,3}(?=번|건)/g, ''))
    && !/비밀|키|인증|비번|암호|토큰|세션|연락처|비밀번호/.test(value) ? value : null;
}

export function project({ timestamp, data, rule }) {
  const time = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
  return {
    timestamp: Number.isFinite(time) ? new Date(time).toISOString() : null,
    sourceIp: typeof data?.srcip === 'string' && isIP(data.srcip) ? data.srcip : null,
    account: typeof data?.srcuser === 'string' && /^user\d{1,4}$/.test(data.srcuser) ? data.srcuser : null,
    level: Number.isInteger(rule?.level) ? rule.level : null,
    description: safeDescription(rule?.description),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const path = new URL('../fixtures/known-cve.json',import.meta.url);
  const { alerts } = JSON.parse(await readFile(path,'utf8'));
  for (const alert of alerts) console.log(JSON.stringify(project(alert)));
}
