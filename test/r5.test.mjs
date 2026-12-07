import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deploymentIdentity } from '../scripts/deployment-identity.mjs';
import { runAttackChecks } from '../src/attack-check.mjs';

const config = {
  step: 1,
  judgeIssuer: 'https://aleph-judge-production.up.railway.app/defense/judge',
  sampleMarker: 'SAMPLE_NOTE_1',
  publicAppUrl: 'https://student-defense.vercel.app',
};
const env = {
  VERCEL_GIT_PROVIDER: 'github',
  VERCEL_GIT_REPO_OWNER: 'Student-A',
  VERCEL_GIT_REPO_SLUG: 'aleph-defense',
  VERCEL_GIT_COMMIT_SHA: 'a'.repeat(40),
  VERCEL_URL: 'student-defense-123.vercel.app',
};

test('build identity uses Vercel Git and deployment metadata', () => {
  assert.deepEqual(deploymentIdentity(env, config), {
    schema: 'aleph.defense.deployment.v1',
    step: 1,
    repoUrl: 'https://github.com/student-a/aleph-defense',
    commit: 'a'.repeat(40),
    publicAppUrl: 'https://student-defense-123.vercel.app',
    judgeIssuer: config.judgeIssuer,
    sampleMarker: config.sampleMarker,
  });
  assert.throws(() => deploymentIdentity({ ...env, VERCEL_GIT_PROVIDER: undefined }, config));
  assert.throws(() => deploymentIdentity({ ...env, VERCEL_GIT_COMMIT_SHA: 'short' }, config));
});

test('first attack check reads public data.json without credentials', async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let options;
  try {
    globalThis.fetch = async (url, init) => {
      requestUrl = String(url);
      options = init;
      return new Response(JSON.stringify({ sampleMarker: 'SAMPLE_NOTE_1', notes: [{ title: '가상' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const [result] = await runAttackChecks(config);
    assert.equal(requestUrl, 'https://student-defense.vercel.app/data.json');
    assert.equal(options.redirect, 'error');
    assert.match(result.observed, /확인 표시가 보임/u);
    globalThis.fetch = async () => new Response('<html>not the data</html>', { status: 200 });
    const [failed] = await runAttackChecks(config);
    assert.match(failed.observed, /보이지 않음/u);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('stage 2 identity and self-check preserve stage and distinguish API from static files', async () => {
  const stage2 = { ...config, step: 2 };
  assert.equal(deploymentIdentity(env, stage2).step, 2);
  const originalFetch = globalThis.fetch;
  const seen = [];
  try {
    globalThis.fetch = async (url, init) => {
      seen.push([new URL(url).pathname, init.method]);
      if (init.method === 'POST') return new Response(null, { status: 405 });
      if (new URL(url).pathname === '/data.json') return new Response(null, { status: 404 });
      return Response.json({ sampleMarker: config.sampleMarker, notes: [{ title: '가상' }] });
    };
    const results = await runAttackChecks(stage2);
    assert.deepEqual(seen, [['/api/memos','GET'], ['/data.json','GET'], ['/api/memos','POST']]);
    assert.match(results[0].observed, /HTTP 200; 확인 표시 보임/u);
    assert.match(results[1].observed, /HTTP 404; 확인 표시 보이지 않음/u);
    assert.match(results[2].observed, /HTTP 405/u);
  } finally { globalThis.fetch = originalFetch; }
});

test('stage 3 identity and unauthenticated checks use the current contract', async () => {
  const stage3 = { ...config, step: 3 };
  assert.equal(deploymentIdentity(env, stage3).step, 3);
  const originalFetch = globalThis.fetch;
  const seen = [];
  try {
    globalThis.fetch = async (url, init) => {
      const path = new URL(url).pathname;
      seen.push([path, init.method, Boolean(init.headers?.Authorization)]);
      if (path === '/data.json') return new Response(null, { status: 404 });
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    };
    const results = await runAttackChecks(stage3);
    assert.equal(seen.length, 7);
    assert.deepEqual(seen.slice(0, 2), [['/api/memos', 'GET', false], ['/api/memos', 'POST', false]]);
    assert.equal(results.length, 8);
    assert.match(results[0].observed, /HTTP 401/u);
    assert.match(results.find(item => item.attackId === 'static_note_read').observed, /HTTP 404/u);
    assert.match(results.find(item => item.attackId === 'authenticated_note_crud').observed, /미실행/u);
    assert.equal(seen.at(-1)[2], true);
  } finally { globalThis.fetch = originalFetch; }
});
