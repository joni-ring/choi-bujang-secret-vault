import { deviceState } from "./device-check.mjs";
import config from '../aleph.config.json' with { type: 'json' };
import { createLoginVerifier } from '../src/verify-login.mjs';

let verifyLogin;
export async function authenticate(authorization, request) {
  const url = new URL(process.env.SUPABASE_URL || '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (url.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/u.test(url.hostname)
      || url.port || url.username || url.password || url.pathname !== '/' || url.search || url.hash
      || !key || !key.startsWith('sb_secret_')) throw new Error('Invalid server configuration');
  if (config.identityProvider.issuer !== new URL('/auth/v1', url).href) {
    throw new Error('Login and database configuration do not match');
  }
  verifyLogin ??= createLoginVerifier({ config, supabaseSecretKey: key });
  const identity = await verifyLogin(authorization);
  const context = { identity, url, key };
  if (request && identity?.kind === "student" && await deviceState(context, request) !== "approved") {
    return { blocked: true };
  }
  return context;
}
