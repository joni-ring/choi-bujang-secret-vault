import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('local HTTP · masked records match the room; login and database are fixtures', async t => {
  const logs = [];
  t.mock.method(console,'info',line=>logs.push(JSON.parse(line)));
  const http = globalThis.fetch;
  const authenticate = async value => value==='approved-fixture'
    ? {identity:{kind:'student',userId:'local'},url:'https://example.invalid'}
    : {blocked:true};
  t.mock.module('../src/resource-auth.mjs',{
    [Number(process.versions.node.split('.')[0])>=26?'exports':'namedExports']:{authenticate}
  });
  const {default:memos} = await import('../api/memos.js');
  const {default:room} = await import('../api/device/status.js');
  t.mock.method(globalThis,'fetch',async()=>Response.json([{owner_id:'local',
    memo_id:'00000000-0000-4000-8000-000000000001',title:'private-title',content:'private-content'}]));
  const server=createServer((req,res)=>{
    res.status=code=>{res.statusCode=code;return res;};
    res.json=data=>res.end(JSON.stringify(data));
    if (req.url==='/data.json') return res.status(404).end();
    return (req.url==='/api/memos'?memos:room)(req,res);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const fetch=(path,options)=>http('http://127.0.0.1:'+server.address().port+path,options);
  const headers={authorization:'approved-fixture'};
  assert.equal((await fetch('/api/device/status?view=operations')).status,401);
  assert.equal((await fetch('/api/device/status?view=operations',{headers:{authorization:'pending-fixture'}})).status,403);
  const response=await fetch('/api/device/status?view=operations',{headers});
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.judge.executed,0);
  assert.equal(data.revocation,null);
  assert.equal(data.restore,null);
  for (const row of data.rows) {
    assert.equal(row.actual,row.expected);
    assert.deepEqual(logs.find(x=>x.requestId===row.requestId),row);
    assert.ok(row.rules?.every(r=>data.rules.includes(r))??true);
  }
  const window={};
  const createElement=()=>({children:[],append(item){this.children.push(item);}});
  runInNewContext(readFileSync(new URL('../public/operations.js',import.meta.url),'utf8'),
    {window,document:{createElement},fetch,AbortSignal});
  const reads=await window.room.read(headers);
  assert.equal(reads[0].status,200);
  assert.equal(reads[1].status,401);
  assert.equal(reads[2].status,404);
  const root=createElement();
  window.room.render(root,data,reads);
  const rendered=JSON.stringify(root);
  for (const row of reads.slice(0,2)) {
    assert.equal(logs.find(x=>x.requestId===row.requestId).status,row.status);
    assert.equal(logs.find(x=>x.requestId===row.requestId).at,row.at);
    assert.ok(rendered.includes(row.requestId) && rendered.includes(row.actual));
    t.diagnostic([row.label,row.expected,row.actual,row.requestId,row.at].join(' | '));
  }
  assert.match(rendered,/미실행 41건/);
  assert.doesNotMatch(JSON.stringify({logs,data,root}),/private-title|private-content|approved-fixture|owner_id/);
});
