import { randomUUID, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RULE_IDS, decide } from './decider.mjs';
import { fixtureRequests } from '../scripts/fixture-7.mjs';
import { detect } from './detect.mjs';

function record(fields) {
  const row = { requestId: randomUUID(), ...fields, at: new Date().toISOString() };
  console.info(JSON.stringify(row));
  return row;
}

function version() {
  try {
    const text = readFileSync(new URL('../docs/policy-v9.json', import.meta.url),'utf8').replaceAll('\r\n','\n');
    if (createHash('sha256').update(text).digest('hex') ===
        '5a5b26fc6a4785f843a321d12baa536b620310484311d1f389bebb293a66b23c') {
      return JSON.parse(text).version;
    }
  } catch { /* Never return file paths. */ }
  return null;
}

export async function report() {
  const rows = [];
  const {normal:trial,suspicious:risk} = fixtureRequests();
  async function decision(label, expected, change) {
    const requestId = randomUUID();
    const result = await decide({...trial, ...change, requestId});
    rows.push(record({label, source:'판정 연습', expected, actual:result.decision,
      rules:result.ruleIds, requestId:result.requestId}));
  }
  await decision('6 · 등록 기기','allow',{});
  await decision('6 · 미등록 기기','deny',{deviceRegistered:false});
  await decision('7 · 복합 이상','step_up',risk);
  await decision('7 · 재확인 후','allow',{...risk,stepUp:{verified:true,authAgeSeconds:30}});
  await decision('8 · 공지 읽기','allow',{service:'notices',path:'/notices',route:'GET /notices'});
  await decision('8 · 공지 쓰기','deny',{service:'notices',method:'POST',path:'/notices',route:'POST /notices'});
  for (const count of [120,121]) {
    const now = Date.now();
    const events = Array.from({length:count},(_,i)=>({
      at:new Date(now-i*1000).toISOString(),method:'GET',identity:{sub:'fixture'}
    }));
    const {action,reasonCode} = detect(events);
    rows.push(record({label:'9 · GET '+count+'건', source:'탐지 연습', count,
      expected:count===120?'observe':'propose_revocation', actual:action, reasonCode}));
  }
  const backup = version();
  rows.push(record({label:'10 · 정책 사본', source:'서버 SHA-256',expected:'해시 일치',
    actual:backup?'해시 일치':'검증 실패',version:backup}));
  const commit = process.env.VERCEL_GIT_COMMIT_SHA;
  return {rules:RULE_IDS,rows,commit:/^[a-f0-9]{40}$/.test(commit)?commit:null,
    revocation:null,restore:null,judge:{total:41,executed:0}};
}
