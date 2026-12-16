import { authenticate } from './resource-auth.mjs';

const target = '99ed3617-cf39-480c-bca5-1b0926f19a54';
export function recoveryHandler(action) {
  return async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    const reject = (status, error) => response.status(status).json({ error });
    if (request.method !== 'POST') return reject(405, 'POST_REQUIRED');
    if (!request.headers?.authorization) return reject(401, 'UNAUTHORIZED');
    try {
      const { identity, url, key } = await authenticate(request.headers.authorization);
      if (!identity) return reject(401, 'UNAUTHORIZED');
      if (identity.kind !== 'judge' || identity.identity !== 'b' || !identity.runId || !identity.userId) {
        return reject(403, 'TEST_B_ONLY');
      }
      if (request.body?.id !== target || Object.keys(request.body).length !== 1) {
        return reject(400, 'INVALID_TARGET');
      }
      const result = await fetch(new URL('/rest/v1/rpc/aleph_trial_recovery', url), {
        method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_run: identity.runId, p_owner: identity.userId, p_action: action }),
        signal: AbortSignal.timeout(8000), redirect: 'error',
      });
      if (!result.ok) return reject(409, 'RECOVERY_STOPPED');
      const data = await result.json();
      if (data?.id !== target || data.verified !== true || typeof data.matches !== 'boolean'
          || (action !== 'preview' && !data.matches)) return reject(409, 'VERIFICATION_FAILED');
      return response.status(200).json({ id: target, verified: true, matches: data.matches });
    } catch {
      return reject(503, 'RECOVERY_UNAVAILABLE');
    }
  };
}
