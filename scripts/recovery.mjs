import { readFileSync, writeFileSync, mkdirSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
const root = new URL('../', import.meta.url);
const backup = new URL('docs/policy-v9.json', root);
const folder = new URL('artifacts/', root);
const target = new URL('trial-policy.json', folder);
const expected = '5a5b26fc6a4785f843a321d12baa536b620310484311d1f389bebb293a66b23c';
const rule = '  if (request.deviceRegistered !== true) return response;';
const changed = '  if (request.deviceRegistered === false) return response;';
const fail = message => { throw new Error(message); };
function verified() {
  const text = readFileSync(backup, 'utf8').replaceAll('\r\n', '\n');
  if (createHash('sha256').update(text).digest('hex') !== expected) fail('사본 해시 불일치');
  return JSON.parse(text);
}
function save(policy, flag) {
  writeFileSync(target, JSON.stringify(policy, null, 2) + '\n', { flag, mode: 0o600 });
}
function run() {
  const clean = verified();
  const command = process.argv[2];
  if (!['simulate','preview','restore'].includes(command)) fail('simulate | preview | restore --confirm');
  mkdirSync(folder, { recursive: true });
  if (lstatSync(folder).isSymbolicLink()) fail('시험 폴더 확인 필요');
  const trial = structuredClone(clean);
  trial.decider = clean.decider.replace(rule, changed);
  if (command === 'simulate') save(trial, 'wx');
  const stat = lstatSync(target);
  if (!stat.isFile() || stat.nlink !== 1) fail('시험 파일 확인 필요');
  const current = JSON.parse(readFileSync(target, 'utf8'));
  console.log('복원 버전', clean.version, 'SHA-256', expected);
  if (isDeepStrictEqual(current, clean)) return console.log('차이 없음');
  if (!isDeepStrictEqual(current, trial)) fail('예상하지 않은 변경이 있어 복원 중단');
  console.log('artifacts/trial-policy.json · decider 1줄\n- ' + changed + '\n+ ' + rule);
  if (command !== 'restore') return;
  if (process.argv[3] !== '--confirm') fail('미리보기 후 --confirm 필요');
  current.decider = clean.decider;
  save(current, 'w');
  if (!isDeepStrictEqual(JSON.parse(readFileSync(target, 'utf8')), verified())) fail('복원 검증 실패');
  console.log('시험 정책 복원 및 재검증 완료');
}
try { run(); } catch (error) { console.error(error.code || error.message); process.exitCode = 1; }
