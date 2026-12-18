import { authenticate } from './resource-auth.mjs';

export function noticeHandler(admin) {
  return async function handler(request, response) {
    response.setHeader('Cache-Control', 'no-store');
    const reject = (code, error) => response.status(code).json({ error });
    const { method, url: path } = request;
    const base = admin ? '/api/admin/notices' : '/api/notices';
    const id = path?.startsWith(base + '/') ? path.slice(base.length + 1) : null;
    if (path !== base && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(id ?? '')) {
      return reject(404, 'UNKNOWN_RESOURCE');
    }
    if (method !== (admin ? (id ? 'PUT' : 'POST') : 'GET')) return reject(405, 'METHOD_NOT_ALLOWED');
    const auth = request.headers?.authorization;
    if (!auth) return reject(401, 'UNAUTHORIZED');
    try {
      const { identity, key, url, blocked } = await authenticate(auth, request);
      if (blocked) return reject(403, 'DEVICE_REQUIRED');
      if (!identity?.userId) return reject(401, 'UNAUTHORIZED');
      if (identity.kind !== 'student') return reject(403, 'NO_MEMBERSHIP');
      async function rows(table, params, payload) {
        const endpoint = new URL('/rest/v1/' + table, url);
        endpoint.search = new URLSearchParams(params);
        const result = await fetch(endpoint, {
          method: payload ? (id ? 'PATCH' : 'POST') : 'GET',
          headers: { apikey: key, ...(payload && { 'Content-Type': 'application/json', Prefer: 'return=representation' }) },
          body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(8000),
        });
        if (!result.ok) throw new Error('Database unavailable');
        const data = await result.json();
        if (!Array.isArray(data)) throw new Error('Invalid response');
        return data;
      }
      const members = await rows('aleph_members', {
        select: 'user_id,class_id,instructor', user_id: 'eq.' + identity.userId,
      });
      const member = members[0];
      if (members.length !== 1 || member.user_id !== identity.userId || !member.class_id) {
        return reject(403, 'NO_MEMBERSHIP');
      }
      if (admin && member.instructor !== true) return reject(403, 'INSTRUCTOR_REQUIRED');
      let payload;
      if (admin) {
        const { title, body } = request.body ?? {};
        if (typeof title !== 'string' || !title.trim() || title.length > 200
            || typeof body !== 'string' || body.length > 10000) return reject(400, 'INVALID_NOTICE');
        payload = { title, body };
        if (!id) payload.class_id = member.class_id;
      }
      const params = { select: 'id,class_id,title,body' };
      if (method !== 'POST') params.class_id = 'eq.' + member.class_id;
      if (id) params.id = 'eq.' + id;
      const data = await rows('aleph_notices', params, payload);
      if (data.some(row => row.class_id !== member.class_id || (id && row.id !== id.toLowerCase()))
          || ((admin || id) && data.length !== 1)) return reject(404, 'NOTICE_NOT_FOUND');
      const items = data.map(row => ({ resourceId: 'notice:' + row.id, id: row.id, title: row.title, body: row.body }));
      return response.status(method === 'POST' ? 201 : 200).json(admin || id ? items[0] : items);
    } catch {
      return reject(503, 'NOTICES_UNAVAILABLE');
    }
  };
}
