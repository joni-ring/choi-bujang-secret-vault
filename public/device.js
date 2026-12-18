// The private key lives only in this page's memory.
const bytes = value => new TextEncoder().encode(value);
const encode = data => btoa(String.fromCharCode(...new Uint8Array(data)));
export async function newDevice() {
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign','verify']);
  const pub = await crypto.subtle.exportKey('spki', keys.publicKey);
  const digest = await crypto.subtle.digest('SHA-256', pub);
  const fingerprint = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join('');
  return { fingerprint, async sign(user, method, path, body) {
    const time = String(Date.now());
    const nonce = crypto.randomUUID();
    const input = JSON.stringify([user, method, path, body ?? null, time, nonce]);
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, bytes(input));
    return { 'x-app-time':time, 'x-app-nonce':nonce, 'x-app-public':encode(pub), 'x-app-proof':encode(sig) };
  }};
}
