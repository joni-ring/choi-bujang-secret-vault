// Single-event classroom classifier. Inspect strings only; never evaluate them.
const REMOTE = 'remote-lookup';
const SCANNER = 'scanner-trace';
const FRAGMENT = 'lookup-fragment';
const complete = /\$\{jndi:(?:ldaps?|rmi|dns):\/\/[^\s/?#{}]+(?:[/?#][^\s{}]*)?\}/i;
const scanner = /\b(?:log4j|log4shell|cve-2021-44228)[ _-]?(?:scanner|check|probe)\b/i;
const fragment = /\b(?:cve-2021-44228|jndi|log4j|log4shell|lookup-fragment)\b/i;
const weakContext = /취약점 목록|중괄호|라이브러리 이름|조회 형태가 잘린/;

function verdict(confidence, reason) {
  const action = confidence >= 0.85 ? 'block' : confidence >= 0.5 ? 'alert' : 'record';
  return { action, confidence, reason };
}

export function decide(alert) {
  const data = alert?.data ?? {};
  const headers = data.headers && typeof data.headers === 'object'
    ? Object.values(data.headers) : [];
  const url = typeof data.url === 'string' ? data.url : '';
  const query = url.indexOf('?');
  const args = query < 0 ? [] : url.slice(query+1).split('&').map(pair =>
    pair.includes('=') ? pair.slice(pair.indexOf('=')+1) : '');
  const inputs = [data.useragent, data.user_agent, ...headers, ...args]
    .filter(v => typeof v === 'string');
  if (inputs.some(v => complete.test(v))) return verdict(0.97, REMOTE);

  const tagged = Array.isArray(alert?.rule?.mitre) && alert.rule.mitre.includes('T1190');
  const description = tagged && typeof alert.rule.description === 'string'
    ? alert.rule.description : '';
  if (inputs.some(v => scanner.test(v)) || /점검 도구/.test(description)) {
    return verdict(0.65, SCANNER);
  }
  if (inputs.some(v => fragment.test(v)) || fragment.test(url)
      || weakContext.test(description) || fragment.test(description)) {
    return verdict(0.55, FRAGMENT);
  }
  return verdict(0.1, 'no-match');
}
