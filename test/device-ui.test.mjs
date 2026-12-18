import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newDevice } from '../public/device.js';

test('login and pending status fetch no memos; approval opens and offline clears', async t => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url),'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0]
    .replace("import { newDevice } from './device.js';",'');
  const elements = new Map();
  const select = key => {
    if (!elements.has(key)) elements.set(key, {
      hidden:true, dataset:{}, children:[], value:'',
      querySelectorAll(){return [];}, reset(){}, addEventListener(){},
      replaceChildren(...items){this.children=items;}, append(){},
    });
    return elements.get(key);
  };
  const document = {querySelector:select,createElement:()=>select(Symbol()),addEventListener(){}};
  const events = {};
  let login;
  const window = {addEventListener(name,fn){events[name]=fn;},
    supabase:{createClient(_url,_key,options){
      assert.equal(options.auth.persistSession,false);
      return {auth:{onAuthStateChange(fn){login=fn;}}};
    }}};
  let status='unregistered';
  let reads=0;
  const fetch = async (path,opts) => {
    if (path === '/api/device/status') {
      if (status==='error') return Response.json({error:'DEVICE_RPC'},{status:503});
      if (opts.method === 'POST') status='pending';
      return Response.json({state:status});
    }
    if (path==='/api/device/status?view=operations') return Response.json({rows:[]});
    reads++;
    return Response.json([]);
  };
  const execute = new Function('window','document','navigator','newDevice','fetch',code);
  execute(window,document,{onLine:true},newDevice,fetch);
  t.after(()=>events.offline());
  login('',{user:{id:'fixture'},access_token:'fixture'});
  for (let i=0;i<100 && select('#request-device').disabled;i++) await new Promise(r=>setTimeout(r,5));
  await select('#request-device').onclick();
  assert.equal(select('#device-state').textContent,'승인 대기');
  assert.equal(select('#memo-panel').hidden,true);
  assert.equal(reads,0);
  assert.equal(select('#ops').hidden,true);
  status='error';
  await select('#check-device').onclick();
  assert.match(select('#device-help').textContent,/DEVICE_RPC/);
  assert.equal(reads,0);
  status='approved';
  await select('#check-device').onclick();
  for (let i=0;i<100 && reads===0;i++) await new Promise(r=>setTimeout(r,5));
  assert.equal(reads,1);
  assert.equal(select('#memo-panel').hidden,false);
  assert.equal(select('#ops').hidden,false);
  window.room = {
    read:async()=>[{status:200}],
    render:(root,data)=>root.replaceChildren(data.rows[0].actual)
  };
  await select('#inspect').onclick();
  assert.equal(select('#memo-panel').hidden,true);
  assert.equal(select('#notes').hidden,true);
  assert.deepEqual(select('#evidence').children,['HTTP 200']);
  select('#back-to-notes').onclick();
  assert.equal(select('#memo-panel').hidden,false);
  await select('#inspect').onclick();
  events.offline();
  assert.equal(select('#ops').hidden,true);
  assert.equal(select('#evidence').children.length,0);
  assert.equal(select('#memo-panel').hidden,true);
  assert.equal(select('#notes').children.length,0);
});
