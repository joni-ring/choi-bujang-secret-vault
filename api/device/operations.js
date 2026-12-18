import { authenticate } from '../../src/resource-auth.mjs';
import { traceRead } from '../../src/audit.mjs';
import { report } from '../../src/operations.mjs';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  traceRead(req,res);
  if (req.method !== 'GET') return res.status(405).json({error:'METHOD_NOT_ALLOWED'});
  if (!req.headers.authorization) return res.status(401).json({error:'UNAUTHORIZED'});
  try {
    const context = await authenticate(req.headers.authorization,req);
    if (context.blocked) return res.status(403).json({error:'DEVICE_REQUIRED'});
    if (!context.identity) return res.status(401).json({error:'UNAUTHORIZED'});
    if (context.identity.kind !== 'student') return res.status(403).json({error:'STUDENT_ONLY'});
    const data = await report();
    return res.status(200).json(data);
  } catch {
    return res.status(503).json({error:'OPERATIONS_UNAVAILABLE'});
  }
}
