import operations from '../../src/operations-handler.mjs';
import { authenticate } from '../../src/resource-auth.mjs';
import { deviceState } from '../../src/device-check.mjs';
export default async function handler(request,response) {
  if (request.url === '/api/device/status?view=operations') return operations(request,response);
  response.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(request.method)) return response.status(405).json({error:'METHOD_NOT_ALLOWED'});
  const auth = request.headers?.authorization;
  if (!auth) return response.status(401).json({error:'UNAUTHORIZED'});
  let stage = 'AUTH_UNAVAILABLE';
  try {
    const context = await authenticate(auth);
    if (!context.identity) return response.status(401).json({error:'UNAUTHORIZED'});
    stage = 'DEVICE_DB';
    const state = await deviceState(context,request,request.method === 'POST');
    return response.status(200).json({state});
  } catch (error) {
    const code = error?.name === 'TimeoutError' ? 'DEVICE_TIMEOUT'
      : ['DEVICE_RPC','DEVICE_DB_AUTH'].includes(error?.code) ? error.code : stage;
    return response.status(503).json({error:code});
  }
}
