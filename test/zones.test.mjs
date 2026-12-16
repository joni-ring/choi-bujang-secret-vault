import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixtureRequests } from '../scripts/fixture-7.mjs';
import { decide, RULE_IDS } from '../src/decider.mjs';

test('resource boundaries and previous rules', async () => {
  const { normal, suspicious } = fixtureRequests();
  const notice = { service: 'notices', path: '/notices', route: 'GET /notices' };
  for (const [input, expected = 'deny'] of [
    [{ path: '/notes/가.1' }, 'allow'], [{ path: '/notes', route: 'GET /notes' }],
    [{ path: '/notes/export' }], [{ path: '/notes/a/b' }], [{ queryLength: 1 }],
    [{ service: 'instructor', path: '/instructor/a', route: 'GET /instructor/:id' }],
    [{ service: 'notices' }], [notice, 'allow'],
    [{ ...notice, path: '/notices/1', route: 'GET /notices/:id' }, 'allow'],
    ...['POST','PUT','PATCH','DELETE'].map(method => [{ ...notice, method, route: method + ' /notices' }]),
    [{ ...notice, deviceRegistered: false }], [{ ...suspicious, ...notice }, 'step_up'],
  ]) {
    const result = await decide({ ...normal, ...input });
    assert.equal(result.decision, expected);
    assert.equal(Object.keys(result).length, 5);
    assert.ok(result.ruleIds.every(id => RULE_IDS.includes(id)));
  }
});
