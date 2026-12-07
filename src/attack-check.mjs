// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
export async function runAttackChecks(config) {
  if (![1, 2].includes(config.step)) throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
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
