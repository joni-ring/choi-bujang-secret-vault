import { randomUUID } from 'node:crypto';
import config from '../aleph.config.json' with { type: 'json' };
import { createLoginVerifier } from '../src/verify-login.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
let verifyLogin;
function unauthorized(response) {
  response.setHeader('WWW-Authenticate', 'Bearer');
  return response.status(401).json({ error: 'UNAUTHORIZED' });
}
function errorResponse(response, status, error) {
  return response.status(status).json({ error });
}
function memo(row) {
  if (!UUID.test(row?.memo_id ?? '') || typeof row.title !== 'string' || typeof row.content !== 'string') {
    throw new Error('Unexpected database response');
  }
  return { id: row.memo_id, title: row.title, body: row.content };
}
function requestBody(request) {
  let body = request.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)
      || typeof body.title !== 'string' || typeof body.body !== 'string'
      || !body.title.trim() || body.title.length > 200 || body.body.length > 10000) return null;
  return body;
}
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const authorization = request.headers?.authorization;
  if (typeof authorization !== 'string' || !authorization) return unauthorized(response);
  try {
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
    if (!identity?.userId) return unauthorized(response);

    // The Vercel rewrite supplies memoId for the /api/memos/:id route.
    const requestUrl = new URL(request.url || '/api/memos', 'https://local.invalid');
    const queryId = request.query?.memoId ?? requestUrl.searchParams.get('memoId');
    const pathMatch = /^\/api\/memos\/([^/]+)\/?$/u.exec(requestUrl.pathname);
    const id = pathMatch?.[1] ?? queryId ?? null;
    if (id !== null && (typeof id !== 'string' || !UUID.test(id))) {
      return errorResponse(response, 400, 'INVALID_MEMO_ID');
    }
    const method = request.method;
    const allowed = id === null ? ['GET', 'POST'] : ['GET', 'PUT', 'DELETE'];
    if (!allowed.includes(method)) {
      response.setHeader('Allow', allowed.join(', '));
      return errorResponse(response, 405, 'METHOD_NOT_ALLOWED');
    }

    const endpoint = new URL('/rest/v1/memos', url);
    endpoint.searchParams.set('select', 'memo_id,title,content');
    // Stage 3: list only the verified user's notes. Item-level owner checks
    // are deliberately deferred to stage 4 in this fictional training app.
    if (id !== null) endpoint.searchParams.set('memo_id', 'eq.' + id);
    else if (method === 'GET') {
      endpoint.searchParams.set('owner_id', 'eq.' + identity.userId);
      endpoint.searchParams.set('order', 'id.asc');
    }
    let payload;
    if (method === 'POST' || method === 'PUT') {
      const body = requestBody(request);
      if (!body) return errorResponse(response, 400, 'INVALID_MEMO');
      payload = { title: body.title, content: body.body };
      if (method === 'POST') {
        const createdId = body.id === undefined ? randomUUID() : body.id;
        if (typeof createdId !== 'string' || !UUID.test(createdId)) {
          return errorResponse(response, 400, 'INVALID_MEMO_ID');
        }
        payload.memo_id = createdId;
        payload.owner_id = identity.userId;
      }
    }
    const headers = { apikey: key, Accept: 'application/json' };
    if (method !== 'GET') headers.Prefer = 'return=representation';
    if (payload) headers['Content-Type'] = 'application/json';
    const result = await fetch(endpoint, {
      method: method === 'PUT' ? 'PATCH' : method, headers,
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (result.status === 409 && method === 'POST') return errorResponse(response, 409, 'MEMO_CONFLICT');
    if (!result.ok) throw new Error('Database request failed');
    const rows = await result.json();
    if (!Array.isArray(rows)) throw new Error('Unexpected database response');
    if (method === 'GET' && id === null) return response.status(200).json(rows.map(memo));
    if (method === 'POST') {
      if (rows.length !== 1) throw new Error('Unexpected database response');
      return response.status(201).json({ id: memo(rows[0]).id });
    }
    if (rows.length === 0) return errorResponse(response, 404, 'MEMO_NOT_FOUND');
    if (rows.length !== 1) throw new Error('Unexpected database response');
    if (method === 'DELETE') return response.status(204).end();
    return response.status(200).json(memo(rows[0]));
  } catch {
    return errorResponse(response, 503, 'MEMOS_UNAVAILABLE');
  }
}
