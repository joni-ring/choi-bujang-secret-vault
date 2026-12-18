import { createHash, createPublicKey, verify } from 'node:crypto';
import { registered } from './decider.mjs';

export async function deviceState({identity, url, key}, request, submit = false) {
  if (identity?.kind !== 'student') return 'denied';
  const { 'x-app-time':time, 'x-app-nonce':nonce, 'x-app-public':pub, 'x-app-proof':sig } = request.headers;
  if (!/^\d{13}$/u.test(time) || Math.abs(Date.now()-Number(time)) > 60000
      || !/^[0-9a-f-]{36}$/u.test(nonce) || typeof pub !== 'string' || pub.length > 160
      || typeof sig !== 'string' || sig.length !== 88) return 'denied';
  let fingerprint;
  try {
    const publicKey = createPublicKey({key:Buffer.from(pub,'base64'),format:'der',type:'spki'});
    if (publicKey.asymmetricKeyDetails?.namedCurve !== 'prime256v1') return 'denied';
    const path = request.signedPath ?? request.url;
    const body = request.method === 'GET' ? null : request.body ?? null;
    const input = JSON.stringify([identity.userId,request.method,path,body,time,nonce]);
    if (!verify('sha256',Buffer.from(input),{key:publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(sig,'base64'))) return 'denied';
    fingerprint = createHash('sha256').update(publicKey.export({format:'der',type:'spki'})).digest('hex');
  } catch { return 'denied'; }
  const result = await fetch(new URL('/rest/v1/rpc/aleph_device_check',url), {
    method:'POST', headers:{apikey:key,'Content-Type':'application/json'},
    body:JSON.stringify({p_owner:identity.userId,p_fingerprint:fingerprint,p_nonce:nonce,p_request:submit}),
    cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000),
  });
  if (!result.ok) {
    const code = result.status === 404 ? 'DEVICE_RPC'
      : [401,403].includes(result.status) ? 'DEVICE_DB_AUTH' : 'DEVICE_DB';
    throw Object.assign(new Error('Device check unavailable'), {code});
  }
  const state = await result.json();
  if (registered(state === 'approved')) return 'approved';
  return ['unregistered','pending','expired'].includes(state) ? state : 'denied';
}
