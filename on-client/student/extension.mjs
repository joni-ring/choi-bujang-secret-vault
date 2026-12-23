// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
export function createStudentView() {
  return {
    renderIdentity({ me, devices, sessions }) {
      const root = document.createElement('div');
      const modes = new Map([
        ['demo', '예제 자료'], ['disconnected', '연결 없음'], ['unknown', '확인 불가'],
      ]);
      const deviceStates = new Map([
        ['compliant', '보안 기준 충족'], ['noncompliant', '보안 기준 미충족'], ['unknown', '확인 불가'],
      ]);
      const sessionStates = new Map([
        ['active', '활성'], ['expired', '만료'], ['revoked', '철회됨'], ['unknown', '확인 불가'],
      ]);

      function line(parent, tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        parent.appendChild(node);
      }

      function section(title, resource, show) {
        const group = document.createElement('section');
        root.appendChild(group);
        const mode = modes.get(resource?.mode);
        line(group, 'h3', mode ? `${title} · ${mode}` : title);
        if (resource?.status === 'loading') {
          line(group, 'p', '불러오는 중');
        } else if (resource?.status === 'error') {
          const message = resource.error?.message;
          line(group, 'p', message ? `연결 실패: ${message}` : '연결 실패');
        } else if (resource?.status === 'ok' && resource.data != null) {
          show(group, resource.data);
        } else {
          line(group, 'p', '확인 불가');
        }
      }

      const name = item => [item?.label, item?.id].filter(Boolean).join(' · ') || '확인 불가';
      const deviceText = item => `${name(item)} · ${deviceStates.get(item?.status) ?? '확인 불가'}`;
      const sessionText = item => `${item?.id || '확인 불가'} · ${sessionStates.get(item?.status) ?? '확인 불가'}`;

      section('현재 로그인', me, (group, { user, device, session }) => {
        line(group, 'p', `사용자 · ${name(user)}`);
        line(group, 'p', `현재 기기 · ${deviceText(device)}`);
        line(group, 'p', `현재 세션 · ${sessionText(session)}`);
      });
      function list(group, items, format) {
        if (!Array.isArray(items)) return line(group, 'p', '확인 불가');
        if (!items.length) return line(group, 'p', '표시할 항목 없음');
        const ul = document.createElement('ul');
        for (const item of items) line(ul, 'li', format(item));
        group.appendChild(ul);
      }
      section('기기 목록', devices, (group, items) => list(group, items, deviceText));
      section('세션 목록', sessions, (group, items) => list(group, items, sessionText));
      return root;
    },
    renderDecision() { return '학생 구현 대기: 서버의 판정과 이유를 연결하세요.'; },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
