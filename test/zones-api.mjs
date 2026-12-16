import { test } from 'node:test';
import assert from 'node:assert/strict';

test('handlers restrict returned rows and ignore client roles', async t => {
  const id = '12345678-1234-4234-8234-123456789abc';
  let instructor = false;
  let owner = 'A';
  let group = 'one';
  t.mock.module('../src/resource-auth.mjs', { [Number(process.versions.node.split('.')[0]) >= 26 ? 'exports' : 'namedExports']: {
    authenticate: async () => ({ identity: { kind: 'student', userId: 'A' }, url: 'https://example.invalid' }),
  } });
  const { default: note } = await import('../api/notes/[id].js');
  const { default: notices } = await import('../api/notices/index.js');
  const { default: admin } = await import('../api/admin/notices.js');
  t.mock.method(globalThis, 'fetch', async url => {
    const row = url.pathname.endsWith('/memos') ? { owner_id: owner, memo_id: id, title: '', content: '' }
      : url.pathname.endsWith('/aleph_members') ? { user_id: 'A', instructor, class_id: 'one' }
      : { id, class_id: group, title: '', body: '' };
    return Response.json([row]);
  });
  async function call(handler, url, method = 'GET') {
    const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
    await handler({ url, method, headers: { authorization: 'fixture' }, body: { role: 'teacher', title: 'test', body: '' } }, res);
    if (res.code >= 400) assert.deepEqual(Object.keys(res.data), ['error']);
    return res;
  }
  const path = '/api/notes/' + id;
  assert.equal((await call(note, path)).data.resourceId, 'note:' + id);
  owner = 'B';
  assert.equal((await call(note, path)).code, 404);
  assert.equal((await call(notices, '/api/notices')).data[0].resourceId, 'notice:' + id);
  assert.equal((await call(notices, '/api/notices', 'POST')).code, 405);
  assert.equal((await call(admin, '/api/admin/notices', 'POST')).code, 403);
  instructor = true;
  assert.equal((await call(admin, '/api/admin/notices', 'POST')).code, 201);
  group = 'two';
  assert.equal((await call(notices, '/api/notices/' + id)).code, 404);
});
