import { randomUUID } from 'node:crypto';

// Only fixed case labels and bounded outputs enter the audit records.
export function traceRead(req, res) {
  if (req.method !== 'GET' || !['/api/memos','/api/device/status?view=operations'].includes(req.url)) return;
  const requestId = randomUUID();
  const at = new Date().toISOString();
  const api = 'GET '+req.url;
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Request-At', at);
  res.once?.('finish', () => {
    console.info(JSON.stringify({requestId, at, api, status: res.statusCode}));
  });
}
