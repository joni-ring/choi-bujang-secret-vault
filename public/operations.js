// No persistent storage. Discard memo bodies without parsing them.
window.room = {
  async read(headers) {
    async function check(label,expected,auth,path='/api/memos') {
      const base = {label,expected:'HTTP '+expected,source:'GET '+path};
      try {
        const response = await fetch(path,{headers:auth,cache:'no-store',
          credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});
        const {status} = response;
        const id = response.headers.get('X-Request-Id');
        void response.body?.cancel().catch(()=>{});
        return {...base,actual:'HTTP '+status,status,at:response.headers.get('X-Request-At')??new Date().toISOString(),
          requestId:/^[a-f0-9-]{36}$/.test(id)?id:null};
      } catch { return {...base,actual:'응답 확인 실패',at:new Date().toISOString()}; }
    }
    return Promise.all([check('3–5 · 본인 목록',200,headers),check('2–5 · 비로그인',401,{}),
      check('1 · 정적 자료 차단','404 또는 410',{},'/data.json')]);
  },
  render(root,data,reads) {
    const add = (parent,tag,text) => {
      const el = document.createElement(tag);
      if (text != null) el.textContent = text;
      parent.append(el);
      return el;
    };
    const pending = (label,expected,source='운영') => ({label,expected,source,actual:'미실행'});
    const rows = [
      ...reads, pending('4 · 다른 사용자 자료','404'),pending('5 · DB 직접 조회','거부'),
      ...data.rows, {...pending('9 · 실제 회수','회수 확인'),actual:data.revocation??'미실행'},
      {...pending('10 · B 한 건 복원','해시 일치'),actual:data.restore??'미실행'}
    ];
    const events = data.rows.filter(row=>row.source==='탐지 연습');
    const proposals = events.filter(row=>row.actual==='propose_revocation');
    const version = data.rows.find(row=>row.version)?.version;
    const cards = add(root,'div');
    cards.className = 'metrics';
    for (const [label,value,detail] of [
      ['판정 규칙',data.rules.length+'개',data.rules.join(' · ')],
      ['탐지 연습',events.length+'묶음',events.map(e=>e.count+'건 '+e.actual).join(' / ')],
      ['권한 회수','제안 '+proposals.length+'건','실제 회수 '+(data.revocation??'미실행')],
      ['복구 기준',version?.slice(0,12)??'검증 실패','실제 복원 '+(data.restore??'미실행')]
    ]) {
      const card = add(cards,'div');
      add(card,'small',label);
      add(card,'strong',value);
      add(card,'small',detail);
    }
    const {total,executed} = data.judge;
    add(root,'p','심판 '+total+'종 · 이번 점검에서 실행 '+executed+'건 / 미실행 '+(total-executed)+'건');
    add(root,'small','학생 코드의 연습 결과와 ALEPH SDP 엔진의 판정은 별개예요. 오른쪽으로 스크롤해 요청 ID를 확인하세요.');
    const scroll = add(root,'div');
    scroll.className = 'records';
    scroll.tabIndex = 0;
    const table = add(scroll,'table');
    add(table,'caption','단계별 요청 기록 · 시각은 UTC 기준');
    const head = add(add(table,'thead'),'tr');
    for(const title of ['요청','기대','실제 결과','출처','확인 시각','요청 ID']) add(head,'th',title);
    const body = add(table,'tbody');
    for(const row of rows) {
      const tr = add(body,'tr');
      const detail = row.rules?.join(', ') || row.reasonCode || row.version;
      for(const value of [row.label,row.expected,row.actual,row.source,row.at,row.requestId]) {
        const cell = add(tr,'td',value??'—');
        if (tr.children.length===3) {
          if (detail) add(cell,'small',detail);
          cell.className = row.actual==='미실행'?'idle':(row.actual===row.expected || (row.source==='GET /data.json' && [404,410].includes(row.status)))?'match':'different';
        }
      }
    }
  }
};
