import { readFile } from 'node:fs/promises';
import { isIP } from 'node:net';

const path = new URL('../fixtures/brute-force.json', import.meta.url);
const { alerts } = JSON.parse(await readFile(path, 'utf8'));
const sensitive = /password\s*[:=]|passwd\s*[:=]|authorization|bearer\s|token|secret|api[_ -]?key|ghp_|sb_secret_/i;

for (const alert of alerts) {
  const { timestamp, data, rule } = alert;
  const account = data?.srcuser;
  const description = rule?.description;

  console.log(JSON.stringify({
    timestamp: typeof timestamp === 'string' && Number.isFinite(Date.parse(timestamp))
      ? new Date(timestamp).toISOString() : null,
    sourceIp: typeof data?.srcip === 'string' && isIP(data.srcip) ? data.srcip : null,
    account: typeof account === 'string' && /^user\d{1,4}$/i.test(account)
      ? account : null,
    level: Number.isInteger(rule?.level) ? rule.level : null,
    description: typeof description === 'string' && !sensitive.test(description)
      ? description : null,
  }));
}