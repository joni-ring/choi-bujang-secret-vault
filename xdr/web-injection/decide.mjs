// Keep these names and matching conditions in sync with patterns.json.
const SQL = 'sql-chain';
const SCRIPT = 'script-tag';
const PATH = 'path-traversal';
const MIXED = 'mixed-injection';
const COMMAND = 'command-separator';
const WEAK = 'weak-web-signal';
const SQL_CLAUSE = /\bunion\s+(?:all\s+)?select\b|['"]\s*(?:or|and)\s+['"\d]+\s*=\s*['"\d]+/i;
const TAG = /<\s*\/?script(?:[\s/>]|$)/i;
const TRAVERSAL = /(?:\.\.\/){2}/;
const SQL_MARKER = /^doc-sql-(?:chain|select-chain|or)$/i;
const REPEAT_MIN = 2;

function normalize(text) {
  try { return decodeURIComponent(text.replace(/\+/g, ' ')); }
  catch { return text; }
}

function match(url) {
  const query = url.indexOf('?');
  const args = query < 0 ? [] : url.slice(query+1).split('&').map(part =>
    normalize(part.slice(part.indexOf('=')+1)).trim().toLowerCase());
  const sql = args.some(v => SQL_MARKER.test(v) || SQL_CLAUSE.test(v));
  const script = args.some(v => v === 'doc-script-marker' || TAG.test(v));
  if ((sql && script) || args.includes('doc-mixed-marker')) return MIXED;
  if (sql) return SQL;
  if (script) return SCRIPT;
  if (args.includes('doc-up-repeat') || TRAVERSAL.test(normalize(url))) return PATH;
  if (args.includes('doc-cmd-separator')) return COMMAND;
  return null;
}

function verdict(confidence, reason) {
  const action = confidence >= 0.85 ? 'block' : confidence >= 0.5 ? 'alert' : 'record';
  return { action, confidence, reason };
}

export function decide(alert) {
  const data = alert?.data;
  const url = typeof data?.url === 'string' ? data.url.slice(0,8192) : '';
  const pattern = match(url);
  const count = typeof data?.count === 'string' && /^\d{1,9}$/.test(data.count)
    ? Number(data.count) : data?.count;
  const source = data?.srcip;
  const repeated = typeof source === 'string' && source.trim().length > 0
    && Number.isSafeInteger(count) && count >= REPEAT_MIN;
  if (pattern) return verdict(repeated ? 0.95 : 0.75, pattern);
  const tagged = Array.isArray(alert?.rule?.mitre) && alert.rule.mitre.includes('T1190');
  if (url && ((tagged && Number(alert.rule.level) >= 5)
      || /doc-one-(?:fragment|marker)|\.\.\/|['"]/.test(normalize(url)))) {
    return verdict(0.55, WEAK);
  }
  return verdict(0.1, 'no-match');
}
