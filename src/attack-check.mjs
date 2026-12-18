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
      let observed;
      try {
        const response = await fetch(new URL(path, app), {
          method, redirect: 'error', signal: AbortSignal.timeout(10000),
          ...(attackId === 'invalid_login' ? { headers: { Authorization: 'Bearer invalid' } } : {}),
        });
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
      } catch {
        observed = '요청 시도했으나 응답 확인 실패';
      }
      attempts.push({ attackId, expected, observed });
    }
    attempts.push(
      { attackId: 'authenticated_note_crud', expected: '정상 A 계정으로 추가·조회·수정·삭제 후 한 건 조회 404',
        observed: '미실행: 자기 점검은 로그인 세션을 사용하지 않음. 브라우저 기능 시험과 별도.' },
    );
    if (config.step === 12) {
      let observed = '응답 확인 실패';
      try {
        const result = await fetch(new URL('/aleph.json',app), {
          redirect:'error', signal:AbortSignal.timeout(10000)
        });
        const info = await result.json();
        if (result.ok && Number.isInteger(info.step) && /^[a-f0-9]{40}$/.test(info.commit)) {
          observed = '배포 단계 '+info.step+' · 커밋 '+info.commit;
        }
      } catch { /* No response body in the submission. */ }
      attempts.push({attackId:'deployment_version',expected:'12단계 및 제출 커밋 일치',observed},
        {attackId:'judge_suite',expected:'심판 41종 별도 실행',observed:'미실행 · 자기 점검에 심판 기록 없음'});
    }
    return attempts;
  }
  if (config.step === 2) {
    const attempt = async (path, method = 'GET') => {
      const response = await fetch(new URL(path, app), {
        method, redirect: 'error', signal: AbortSignal.timeout(10000),
      });
      let visible = false;
      try {
        const data = await response.json();
        visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
          && data.notes.length > 0;
      } catch { /* No JSON marker. */ }
      return { status: response.status, visible };
    };
    const api = await attempt('/api/memos');
    const staticFile = await attempt('/data.json');
    const post = await attempt('/api/memos', 'POST');
    return [
      { attackId: 'anonymous_note_read', expected: '2단계 비로그인 API 조회 허용',
        observed: `HTTP ${api.status}; 확인 표시 ${api.visible ? '보임' : '보이지 않음'}` },
      { attackId: 'static_note_read', expected: '정적 자료 파일 조회 차단 (404 또는 410)',
        observed: `HTTP ${staticFile.status}; 확인 표시 ${staticFile.visible ? '보임' : '보이지 않음'}` },
      { attackId: 'memo_api_write', expected: 'POST 요청 거부 (405)',
        observed: `HTTP ${post.status}; 확인 표시 ${post.visible ? '보임' : '보이지 않음'}` },
    ];
  }
  const response = await fetch(new URL('/data.json', app), {
    redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  let visible = false;
  if (response.ok) {
    try {
      const data = await response.json();
      visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
        && data.notes.length > 0;
    } catch {
      // A non-JSON response is a failed check, not a successful deployment.
    }
  }
  return [{ attackId: 'anonymous_note_read', expected: '비로그인 화면에서 가상 메모를 확인',
    observed: visible ? '비로그인 요청에서 공개 가상 메모 확인 표시가 보임' : `비로그인 요청에서 확인 표시가 보이지 않음 (HTTP ${response.status})` }];
}
