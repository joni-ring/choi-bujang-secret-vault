import { authenticate } from '../../src/resource-auth.mjs';
import { deviceState } from '../../src/device-check.mjs';
export default async function handler(request,response) {
  response.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(request.method)) return response.status(405).json({error:'METHOD_NOT_ALLOWED'});
  const auth = request.headers?.authorization;
  if (!auth) return response.status(401).json({error:'UNAUTHORIZED'});
  try {
    const context = await authenticate(auth);
    if (!context.identity) return response.status(401).json({error:'UNAUTHORIZED'});
    const state = await deviceState(context,request,request.method === 'POST');
    return response.status(200).json({state});
  } catch { return response.status(503).json({error:'DEVICE_UNAVAILABLE'}); }
}
