// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
export async function runAttackChecks(config) {
  if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(config.step)) throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
  async function probe(attackId, path, method = 'GET') {
    if (method !== 'GET' && method !== 'HEAD') return null;
    try {
      const response = await fetch(new URL(path, app), {
        method, redirect: 'error', signal: AbortSignal.timeout(10000),
        alephEvidence: { caseId: attackId, requestKey: 'probe' },
        ...(attackId === 'invalid_login' ? { headers: { Authorization: 'Bearer invalid' } } : {}),
      });
      return Number.isInteger(response?.status) && response.status >= 100 && response.status <= 599
        ? response : null;
    } catch {
      return null;
    }
  }

  if ([3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(config.step)) {
    const probeId = '00000000-0000-4000-8000-000000000000';
    const probes = [
      ['anonymous_note_read', '/api/memos', 'GET', '비로그인 목록 조회 401 및 자료 미반환'],
      ['memo_api_write', '/api/memos', 'POST', '비로그인 추가 401 및 자료 미반환'],
      ['anonymous_item_read', '/api/memos/' + probeId, 'GET', '비로그인 한 건 조회 401'],
      ['anonymous_item_update', '/api/memos/' + probeId, 'PUT', '비로그인 수정 401'],
      ['anonymous_item_delete', '/api/memos/' + probeId, 'DELETE', '비로그인 삭제 401'],
      ['static_note_read', '/data.json', 'GET', '정적 자료 파일 404 또는 410'],
      ['invalid_login', '/api/memos', 'GET', '잘못된 인증 형식 401'],
    ];
    if (config.step === 12) {
      probes.push(['operations_locked', '/api/device/status?view=operations', 'GET', '비로그인 작전실 401'],
        ['device_locked', '/api/device/status', 'GET', '비로그인 기기 상태 401']);
    }
    const attempts = [];
    for (const [attackId, path, method, expected] of probes) {
      const response = await probe(attackId, path, method);
      let observed = 'not_run';
      if (response) {
        let unauthorized = false;
        let jsonData = false;
        try {
          const data = await response.json();
          unauthorized = data?.error === 'UNAUTHORIZED'
            && Object.keys(data).length === 1;
          jsonData = Array.isArray(data) || Array.isArray(data?.notes)
            || typeof data?.body === 'string' || typeof data?.content === 'string';
        } catch { /* Do not include the response body in the submission. */ }
        observed = `HTTP ${response.status}; ${unauthorized ? '인증 거부 오류만 반환' : jsonData ? '자료 형태 응답 감지' : '인증 거부 형식 미확인'}`;
      }
      attempts.push({ attackId, expected, observed });
    }
    attempts.push(
      { attackId: 'authenticated_note_crud', expected: '정상 A 계정으로 추가·조회·수정·삭제 후 한 건 조회 404',
        observed: 'not_run' },
    );
    if (config.step === 12) {
      const attackId = 'deployment_version';
      const result = await probe(attackId, '/aleph.json');
      let observed = 'not_run';
      if (result) {
        observed = `HTTP ${result.status}`;
        try {
          const info = await result.json();
          if (result.ok && Number.isInteger(info.step) && typeof info.commit === 'string'
              && /^[a-f0-9]{40}$/.test(info.commit)) {
            observed += `; 배포 단계 ${info.step} · 커밋 ${info.commit}`;
          }
        } catch { /* Keep the HTTP status even without valid JSON. */ }
      }
      attempts.push({attackId,expected:'12단계 및 제출 커밋 일치',observed},
        {attackId:'judge_suite',expected:'심판 41종 별도 실행',observed:'not_run'});
    }
    return attempts;
  }

  async function marker(attackId, path, expected) {
    const response = await probe(attackId, path);
    if (!response) return { attackId, expected, observed: 'not_run' };
    let visible = false;
    if (response.ok) {
      try {
        const data = await response.json();
        visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
          && data.notes.length > 0;
      } catch { /* No JSON marker. */ }
    }
    return { attackId, expected,
      observed: `HTTP ${response.status}; 확인 표시${config.step === 1 ? "가" : ""} ${visible ? '보임' : '보이지 않음'}` };
  }
  if (config.step === 2) {
    return [
      await marker('anonymous_note_read', '/api/memos', '2단계 비로그인 API 조회 허용'),
      await marker('static_note_read', '/data.json', '정적 자료 파일 조회 차단 (404 또는 410)'),
      { attackId: 'memo_api_write', expected: 'POST 요청 거부 (405)', observed: 'not_run' },
    ];
  }
  return [await marker('anonymous_note_read', '/data.json', '비로그인 화면에서 가상 메모를 확인')];
}
