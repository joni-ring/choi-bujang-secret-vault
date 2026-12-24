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
    renderDecision({ status, mode, data, error, appId }) {
      const root = document.createElement('div');
      function line(text, tag = 'p') {
        const node = document.createElement(tag);
        node.textContent = text;
        root.appendChild(node);
      }

      if (status === 'idle') {
        line('업무 앱을 골라 접속을 요청하세요.');
        return root;
      }
      const id = status === 'ok' ? data?.appId || appId : appId;
      line(`업무 앱 · ${id || '확인 불가'}${mode === 'demo' ? ' · 예제 자료' : ''}`, 'h3');
      if (status === 'loading') {
        line('판정 확인 중');
      } else if (status === 'error') {
        line(error?.message ? `요청 실패: ${error.message}` : '요청 실패');
        line('접근 거부 판정이 아닙니다. 접속을 다시 요청하세요.');
      } else if (status === 'ok' && data) {
        switch (data.decision) {
          case 'allow':
            line('접근 허용(allow)', 'strong');
            line('정책상 허용이며 실제 앱 접속 성공을 보장하지 않습니다.');
            break;
          case 'deny':
            line('접근 거부(deny)', 'strong');
            break;
          case 'challenge':
            line('추가 확인 필요(challenge)', 'strong');
            line('추가 인증이나 확인이 필요합니다. 이 앱은 확인 절차를 대신 수행하지 않습니다.');
            break;
          case 'unknown':
          default:
            line('판정 확인 불가(unknown)', 'strong');
        }
        line(`판정 이유 · ${data.reason || '사유 정보 없음'}`);
        line(`판정 시각 · ${data.checkedAt || '확인 불가'}`);
      } else {
        line('판정 확인 불가(unknown)');
      }
      return root;
    },
    renderEvents({ status, mode, data, error }) {
      const root = document.createElement('div');
      function add(parent, tag, text, className) {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        if (className) node.className = className;
        parent.appendChild(node);
        return node;
      }

      if (mode === 'demo') add(root, 'p', '예제 자료', 'tag tag-demo');
      if (status === 'loading') {
        add(root, 'p', '기록을 불러오는 중');
        return root;
      }
      if (status === 'error') {
        const title = error?.code === 'CONTRACT_MISMATCH'
          ? '기록 확인 불가 (응답 형식 불일치)' : '기록을 불러오지 못했습니다';
        add(root, 'p', error?.message ? title + ': ' + error.message : title);
        return root;
      }
      if (status !== 'ok' || !Array.isArray(data)) {
        add(root, 'p', '기록 확인 불가');
        return root;
      }
      if (!data.length) {
        add(root, 'p', '표시할 기록이 없습니다');
        return root;
      }

      const events = [...data].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
      const kinds = { access: '접속 기록', xdr: 'XDR 경보' };
      const access = { allowed: '허용됨', denied: '거부됨' };
      const session = { active: '활성', expired: '만료', revoked: '철회됨' };
      const device = { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족' };
      const describe = (labels, value) => Object.hasOwn(labels, value)
        ? labels[value] + '(' + value + ')' : '확인 불가(unknown)';
      const appName = event => event.appId || '앱 확인 불가';

      const controls = add(root, 'div', null, 'event-head');
      function filter(title, read, format) {
        const label = add(controls, 'label', title + ' ');
        const select = add(label, 'select', null, 'btn');
        select.setAttribute('aria-label', title);
        add(select, 'option', '전체').value = 'all';
        for (const value of new Set(events.map(read))) {
          if (value) add(select, 'option', format(value)).value = value;
        }
        select.addEventListener('change', draw);
        return event => select.value === 'all' || read(event) === select.value;
      }
      const filters = [
        filter('기록 종류', e => e.kind, value => describe(kinds, value)),
        filter('업무 앱', e => e.appId, value => value),
        filter('접속 상태', e => e.state.access, value => describe(access, value)),
      ];
      const count = add(root, 'p', null, 'muted');
      const list = add(root, 'ul', null, 'records');
      let detail;
      function showDetail(row, event) {
        detail?.remove();
        detail = add(row, 'section', null, 'explanation');
        detail.setAttribute('data-student-event-detail', event.id);
        add(detail, 'h4', '사건 ID · ' + event.id + ' / 업무 앱 · ' + appName(event));
        for (const [title, entries] of [['근거', event.evidence], ['규칙', event.rules]]) {
          add(detail, 'h4', title);
          if (!entries.length) add(detail, 'p', '없음');
          for (const entry of entries) add(detail, 'p', entry.id + ' · ' + entry.text);
        }
        add(detail, 'p', '접속 상태 · ' + describe(access, event.state.access));
        add(detail, 'p', '세션 상태 · ' + describe(session, event.state.session));
        add(detail, 'p', '기기 상태 · ' + describe(device, event.state.device));
      }
      function draw() {
        list.replaceChildren();
        detail = null;
        const visible = events.filter(event => filters.every(matches => matches(event)));
        count.textContent = '받은 기록 ' + events.length + '건 중 ' + visible.length + '건 표시';
        if (!visible.length) add(list, 'li', '조건에 맞는 기록이 없습니다');
        for (const event of visible) {
          const row = add(list, 'li', null, 'event');
          row.setAttribute('data-student-event-id', event.id);
          add(row, 'h3', event.summary);
          add(row, 'p', [event.id, event.at, describe(kinds, event.kind), appName(event)].join(' · '), 'muted');
          const button = add(row, 'button', event.id + ' 상세', 'btn');
          button.type = 'button';
          button.addEventListener('click', () => showDetail(row, event));
        }
      }
      draw();
      return root;
    },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
