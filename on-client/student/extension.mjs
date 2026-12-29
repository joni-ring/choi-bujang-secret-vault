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
        if (event.supportedActions?.length) {
          add(detail, 'p', '아직 지원하지 않는 조치입니다. 조치 실행 연결은 준비 중입니다.');
          for (const action of event.supportedActions) {
            const button = add(detail, 'button', action + ' 미지원', 'btn');
            button.type = 'button';
            button.disabled = true;
          }
        }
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
    renderStatus({ devices, sessions, notifications, diagnostics, mode }) {
      const root = document.createElement('div');
      function add(parent, tag, text, className) {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        if (className) node.className = className;
        parent.appendChild(node);
        return node;
      }
      if (mode === 'demo') add(root, 'p', '예제 자료', 'tag tag-demo');

      function ready(group, resource, name, retry) {
        if (resource?.status === 'ok') return true;
        if (resource?.status === 'loading') {
          add(group, 'p', name + ' 불러오는 중');
        } else {
          const error = resource?.error;
          const reason = /(^|_)TIMEOUT$/.test(error?.code) ? '시간 초과 · '
            : error?.code === 'CONTRACT_MISMATCH' ? '확인 불가 (응답 형식 불일치) · ' : '';
          add(group, 'p', reason + name + '를 불러오지 못했습니다' +
            (error?.message ? ': ' + error.message : ''));
          add(group, 'p', retry);
        }
        return false;
      }

      const retry = '다시 시도하려면 위쪽 ‘다시 불러오기’ 버튼을 직접 누르세요.';
      const groups = add(root, 'div', null, 'grid-2');
      function list(title, resource, empty, identify, labels) {
        const section = add(groups, 'section', null, 'event');
        add(section, 'h3', title);
        if (!ready(section, resource, title + ' 정보', retry)) return;
        if (!Array.isArray(resource.data)) {
          add(section, 'p', '확인 불가. ' + retry);
        } else if (!resource.data.length) {
          add(section, 'p', empty);
        } else {
          const ul = add(section, 'ul');
          for (const item of resource.data) {
            const status = Object.hasOwn(labels, item.status)
              ? labels[item.status] + '(' + item.status + ')' : '확인 불가(unknown)';
            add(ul, 'li', identify(item) + ' · ' + status);
          }
        }
      }
      list('등록 기기', devices, '등록된 기기가 없습니다.', item => item.label || item.id,
        { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족' });
      list('세션', sessions, '현재 연결이 없습니다.', item => item.id,
        { active: '활성', expired: '만료', revoked: '철회됨' });
      add(groups.lastElementChild, 'p', '세션은 현재 검증된 연결 한 개만 조회합니다.', 'muted');

      add(root, 'h3', '알림');
      if (!notifications.length) {
        add(root, 'p', '주의할 알림이 없습니다.');
      } else {
        const alerts = add(root, 'ul');
        for (const { resource, code, message } of notifications) {
          add(alerts, 'li', [resource, code, message].join(' · '));
        }
      }

      const help = add(root, 'section', null, 'event');
      add(help, 'h3', '도움정보');
      const loadHelp = '아래 ‘도움정보 불러오기’ 버튼을 직접 누르세요.';
      let copyText = '';
      if (!diagnostics || diagnostics.status === 'idle') {
        add(help, 'p', loadHelp);
      } else if (ready(help, diagnostics, '도움정보', '다시 시도하려면 ' + loadHelp)) {
        const info = diagnostics.data;
        // 표시와 복사에 같은 여섯 필드만 사용한다. 중첩 객체는 변환하지 않는다.
        const fields = [
          ['requestId', info?.requestId], ['component', info?.component],
          ['version', info?.version], ['checkedAt', info?.checkedAt],
          ['engine.mode', info?.engine?.mode], ['engine.code', info?.engine?.code],
        ];
        const values = add(help, 'dl', null, 'kv');
        const lines = [];
        for (const [key, value] of fields) {
          const valid = typeof value === 'string' && /^[a-zA-Z0-9._:+-]{1,128}$/.test(value)
            && !/^(?:sk-|github_pat_|ghp_|sb_secret_|eyJ.*\.)/i.test(value);
          add(values, 'dt', key);
          add(values, 'dd', valid ? value : '확인 불가');
          if (valid) lines.push(key + ': ' + value);
        }
        copyText = lines.join('\n');
      }
      add(help, 'p', '도움 요청에 사용할 진단 정보만 복사합니다.');
      const copy = add(help, 'button', '도움정보 복사', 'btn');
      copy.type = 'button';
      copy.disabled = !copyText;
      const feedback = add(help, 'p');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(copyText);
          feedback.textContent = '도움정보를 복사했습니다.';
        } catch {
          feedback.textContent = '복사하지 못했습니다. 위 진단 정보를 직접 선택해 복사하세요.';
        }
      });
      return root;
    },
    renderVulnerabilities({ status, mode, data, error }) {
      // 제공 화면이 요청과 취소를 관리하고 반환된 요소로 이전 표시를 교체한다.
      const root = document.createElement('div');
      function add(parent, tag, text) {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        parent.append(node);
        return node;
      }
      if (status === 'idle') {
        add(root, 'p', '설치 패키지 조회 전 · 위의 ‘설치 패키지 조회’를 누르세요.');
        return root;
      }
      if (status === 'loading') {
        add(root, 'p', '설치 패키지와 OSV 취약점 정보 조회 중');
        return root;
      }
      if (status !== 'ok' || !data) {
        const cancelled = error?.code === 'CANCELLED' || error?.code === 'REQUEST_CANCELLED';
        add(root, 'p', cancelled ? '설치 패키지 조회 취소' : '설치 패키지 조회 실패');
        if (error?.message) add(root, 'p', error.message);
        add(root, 'p', '다시 조회하려면 ‘설치 패키지 조회’를 누르세요.');
        return root;
      }
      const scanLabels = {
        complete: '조회 대상 모두 조회',
        partial: '일부 조회 실패',
        not_checked: '아직 조회 안 함 · 승인된 공개 패키지 중 조회할 대상이 없습니다',
        not_configured: '조회 준비 미완료 · 담당자가 조회 대상 프로젝트를 설정해야 합니다',
        unverifiable: '잠금 파일(package-lock.json) 확인 불가',
      };
      add(root, 'h3', scanLabels[data.status] + ' (' + data.status + ')');
      root.className = 'vulnerabilities-result';
      if (data.lockfileVersion != null) add(root, 'p', '잠금 파일 버전(lockfileVersion) · ' + data.lockfileVersion);
      if (data.lockfileHash) add(root, 'p', '잠금 파일 해시(lockfileHash) · ' + data.lockfileHash);
      if (data.checkedAt) add(root, 'p', '전체 확인 시각(checkedAt) · ' + data.checkedAt);
      if (!data.packages?.length) return root;

      const table = add(root, 'table');
      const header = add(add(table, 'thead'), 'tr');
      for (const title of ['패키지', '설치 버전', '조회 상태', '출처', '확인 시각', '취약점 ID · 수정 시각']) {
        add(header, 'th', title).scope = 'col';
      }
      const body = add(table, 'tbody');
      const packageLabels = {
        known_vulnerabilities: '알려진 취약점 있음',
        none_found: '이번 OSV 조회 범위에서 알려진 취약점이 발견되지 않았습니다',
        unverifiable: '조회 확인 불가',
      };
      for (const pkg of data.packages) {
        // 제공 화면이 검증한 설치 버전을 행과 화면에 동일하게 사용한다.
        const row = add(body, 'tr');
        row.setAttribute('data-student-package-name', pkg.name);
        row.setAttribute('data-student-package-version', pkg.version);
        add(row, 'th', pkg.name).scope = 'row';
        add(row, 'td', pkg.version);
        const findings = pkg.vulnerabilities ?? [];
        const label = pkg.status === 'unverifiable' && findings.length
          ? '일부 확인 · 전체 조회 확인 불가' : packageLabels[pkg.status];
        add(row, 'td', label + ' (' + pkg.status + ')');
        add(row, 'td', pkg.source);
        add(row, 'td', pkg.checkedAt);
        const cell = add(row, 'td');
        for (const finding of findings) {
          add(cell, 'p', finding.id + ' · ' + finding.modified);
        }
      }
      if (data.packages.some(pkg => pkg.status === 'none_found')) {
        add(root, 'p', '조회된 항목이 없어도 패키지나 앱 전체의 안전을 보장할 수 없습니다.');
      }
      return root;
    },
    renderAiConnection({ status, mode, data, error, checkedAt, explanationAccepted }) {
      const root = document.createElement('div');
      function line(text, tag = 'p') {
        const node = document.createElement(tag);
        node.textContent = text;
        root.appendChild(node);
      }
      if (status === 'idle') {
        line('AI 연결 점검 전');
      } else if (status === 'loading') {
        line('AI 연결 점검 중');
      } else if (status === 'error') {
        line(aiFailureText(error));
        const code = error?.code || '';
        if (code === 'ON_AI_LOGIN_REQUIRED') {
          line('보호 현황에서 ‘계정 연결 시작’을 누르고 포털 계정 연결을 완료하세요.');
        } else if (code === 'ON_AI_PROVISIONING_PENDING') {
          line('앱 권한 준비 중입니다. 이미 승인했다면 ‘상태 다시 확인’을 누르세요. 계속 대기 중이면 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.');
        } else if (code === 'NATIVE_HOST_DISABLED') {
          line('앱을 종료한 뒤 start-alekov.ps1 실행 도구로 다시 켜세요.');
        } else if (/CANCELLED$/.test(code)) {
          line('점검이 취소됐습니다. 이전 결과는 현재 결과가 아닙니다.');
        } else if (/TIMEOUT$/.test(code)) {
          line('시간 초과입니다. 잠시 후 다시 점검하세요.');
        } else if (/NETWORK_ERROR|LOGIN_UNAVAILABLE/.test(code)) {
          line('네트워크 연결을 확인하고 잠시 후 다시 점검하세요.');
        } else if (code === 'WB_CLCO_RATE_LIMITED') {
          line('요청 제한이 풀릴 때까지 기다린 뒤 다시 점검하세요.');
        } else if (/LOGIN_EXPIRED|LOGIN_REJECTED|AUTH_REQUIRED/.test(code)) {
          line('인증 실패입니다. 포털 계정을 다시 연결하고 문제가 계속되면 담당자에게 문의하세요.');
        } else if (code === 'WB_CLCO_ACCESS_BLOCKED') {
          line('접근 제한입니다. 담당자에게 앱 이용 권한을 확인하세요.');
        } else if (/BUDGET_EXHAUSTED|LIMIT_REACHED/.test(code)) {
          line('담당자에게 반 사용량과 이용 한도를 확인하세요.');
        } else if (code === 'WB_CLCO_SESSION_CLOSED') {
          line('이용 시간 밖입니다. 수업용 AI 이용 시간을 확인하세요.');
        } else if (/MODEL_LIST_EMPTY|MODEL_NOT_CONFIGURED/.test(code)) {
          line('사용 가능한 모델이 없습니다. 담당자에게 모델 허용 설정을 확인하세요.');
        } else {
          line('연결 확인 불가입니다. 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.');
        }
        line('자동 재시도하지 않습니다. 다시 점검하려면 ‘AI 연결 점검’ 버튼을 직접 누르세요.');
      } else if (status === 'ok' && data?.transportChecked === true
          && ['test', 'verified'].includes(data.audienceAuthorization)
          && Number.isInteger(data.modelCount) && data.modelCount >= 0 && checkedAt) {
        if (mode === 'demo') line('예제 자료');
        line(data.audienceAuthorization === 'test'
          ? '시험 연결 점검(test)' : '앱 권한 확인 후 점검(verified)', 'h3');
        line('응답 모델 수 · ' + data.modelCount + '개');
        line('점검 시각 · ' + checkedAt);
        if (data.modelCount === 0) line('사용 가능한 모델이 없습니다. 담당자에게 모델 허용 설정을 확인하세요.');
        line('이 점검에서는 연결만 확인했습니다. 사건 설명은 아직 실행하지 않았습니다.');
        line('사건 설명은 보안 기록에서 해당 사건을 선택해 별도로 요청하세요.');
      } else {
        line('AI 연결 확인 불가. ‘AI 연결 점검’ 버튼을 직접 눌러 다시 확인하세요.');
      }
      return root;
    },
    renderExplanation({ event, explanation, checkedAt }) {
      const root = document.createElement('div');
      function line(text, tag = 'p') {
        const node = document.createElement(tag);
        node.textContent = text;
        root.appendChild(node);
      }
      function fail(reason) {
        line('AI 설명 실패', 'h3');
        if (explanation?.error) line(aiFailureText(explanation.error));
        line(reason);
        line('보안 기록은 그대로입니다. 설명 실패는 과제 실패를 뜻하지 않습니다.');
        return root;
      }

      // 근거가 부족하면 제공 화면이 event 없이 오류만 전달할 수 있다.
      if (explanation?.status === 'error') {
        switch (explanation.error?.code) {
          case 'ON_AI_INVALID_INPUT':
            return fail('사건 근거 또는 규칙이 부족하거나 유효하지 않아 설명할 수 없습니다.');
          case 'ON_AI_INVALID_OUTPUT':
            return fail('근거 ID나 응답 형식을 확인할 수 없습니다. 조치를 이미 실행했다고 답한 설명도 사용할 수 없습니다.');
          default:
            return fail('이번 요청의 AI 설명을 확인할 수 없습니다.');
        }
      }
      if (!event) {
        line('보안 기록에서 기록을 먼저 고르세요.');
        return root;
      }
      if (explanation?.status === 'loading') {
        line('사건 ' + event.id + ' · AI 설명 요청 중입니다.');
        return root;
      }
      if (!explanation || explanation.status === 'idle') {
        line('선택한 기록의 AI 설명을 아직 요청하지 않았습니다.');
        return root;
      }
      const data = explanation.data;
      const hasText = value => typeof value === 'string' && value.trim().length > 0;
      if (explanation.status !== 'ok' || !hasText(event.id) || !hasText(data?.summary)) {
        return fail('사건 ID 또는 AI 요약을 확인할 수 없습니다.');
      }
      if (data.executed === true) {
        return fail('AI가 조치를 이미 실행했다고 답한 설명은 사용할 수 없습니다.');
      }
      const validRows = rows => Array.isArray(rows) && rows.length > 0
        && rows.every(row => hasText(row?.id) && hasText(row.text))
        && new Set(rows.map(row => row.id)).size === rows.length;
      if (!validRows(event.evidence) || !validRows(event.rules)) {
        return fail('이 기록의 근거 또는 규칙이 부족하거나 중복되어 설명을 사용할 수 없습니다.');
      }
      const evidence = new Map(event.evidence.map(row => [row.id, row.text]));
      const references = ids => Array.isArray(ids) && ids.length > 0
        && new Set(ids).size === ids.length && ids.every(id => evidence.has(id));
      if (!references(data.evidenceIds) || data.evidenceIds.length !== evidence.size) {
        return fail('인용한 근거 ID가 선택한 기록의 근거와 일치하지 않아 설명을 사용할 수 없습니다.');
      }
      if (data.executed !== false || data.requiresHumanConfirmation !== true
          || !Array.isArray(event.supportedActions) || !Array.isArray(data.proposals)
          || !data.proposals.every(p => hasText(p?.action) && event.supportedActions.includes(p.action)
            && hasText(p.reason) && references(p.evidenceIds))) {
        return fail('제안의 근거, 지원 조치 또는 사람의 확인 조건이 맞지 않아 설명을 사용할 수 없습니다.');
      }

      root.setAttribute('data-student-explanation-event', event.id);
      line('AI 설명(참고용)', 'h3');
      line('사건 ID · ' + event.id);
      line(data.summary);
      line('사실관계는 아래 기록의 근거와 연동 시스템이 제공한 상태를 기준으로 확인하세요.');
      line('인용한 근거', 'h4');
      for (const id of data.evidenceIds) line(id + ' — ' + evidence.get(id));
      line('규칙', 'h4');
      for (const rule of event.rules) line(rule.id + ' — ' + rule.text);
      line('확인 불가 상태', 'h4');
      const states = [['access', '접속'], ['session', '세션'], ['device', '기기']];
      const unknown = states.filter(([key]) => event.state?.[key] === 'unknown');
      if (!unknown.length) line('없음');
      for (const [, label] of unknown) line(label + ': 확인 불가(unknown)');
      line('조치 제안', 'h4');
      if (!data.proposals.length) {
        line(event.supportedActions.length === 0
          ? '연동 시스템이 지원하는 조치가 없어 제안이 없습니다.'
          : 'AI가 제안한 조치가 없습니다.');
      }
      for (const proposal of data.proposals) {
        line(proposal.action + ' — ' + proposal.reason);
        line('근거 ID · ' + proposal.evidenceIds.join(', '));
        line('사람의 확인이 필요하며 아직 실행되지 않았습니다.');
      }
      return root;
    },
    renderAction({ status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error }) {
      const root = document.createElement('div');
      function line(text) {
        const p = document.createElement('p');
        p.textContent = text;
        root.append(p);
      }
      function field(label, value) {
        if (value != null && value !== '') line(label + ' · ' + value);
      }
      function detail(value) {
        if (typeof value === 'string' && value.trim() && value.length <= 300
          && !/[\r\n]|https?:|bearer|password|token|api[_ -]?key|secret|비밀번호|토큰/i.test(value)) line(value);
      }

      const mismatched = (receipt?.eventId != null && receipt.eventId !== event?.id)
        || (receipt?.actionId != null && receipt.actionId !== actionId);
      const currentReceipt = mismatched ? null : receipt;
      const confirmed = status === 'succeeded' && observation?.effectApplied === true && !mismatched;
      switch (status) {
        case 'succeeded':
        case 'unknown':
          if (confirmed) {
            line('효과 확인(succeeded)');
            field('관측 시각', observation.observedAt);
            line('effectApplied: true');
          } else {
            line('결과 불명(unknown) · 조치 성공 여부와 실제 효과 유무를 판단할 수 없습니다.');
            line('조치를 다시 전송하지 말고 제공 화면에서 ‘원천 결과만 재조회’를 누르세요.');
          }
          break;
        case 'idle':
          line('아직 미실행(idle) · AI 제안만으로 조치가 실행되지 않습니다.');
          if (!event || event.supportedActions?.length === 0) {
            line('연동 시스템이 지원하는 조치가 없으면 ‘조치 준비’ 버튼이 표시되지 않는 것이 정상입니다.');
          }
          break;
        case 'loading':
          line(receipt?.requestId ? '조치 결과 조회 중(loading)' : '조치 준비 중(loading)');
          break;
        case 'prepared':
          line('조치 준비됨 · 미실행(prepared)');
          line('서버에 전달하려면 제공 화면에서 사용자가 실제 대상과 조치를 직접 확인해야 합니다.');
          field('사용자 확인 기한', confirmationExpiresAt);
          break;
        case 'executing':
          line('사용자 확인 후 서버에 전달 중(executing) · 처리 결과는 아직 확인되지 않았습니다.');
          break;
        case 'pending':
          line('서버 접수·처리 중(pending) · 접수 응답(ACK)은 요청을 받았다는 뜻입니다. 실제 효과는 아직 확인되지 않았습니다.');
          break;
        case 'denied':
          line('연동 시스템이 조치를 거절했습니다(denied).');
          detail(message);
          break;
        case 'failed':
          line('조치 처리 실패(failed)');
          detail(message);
          break;
        case 'expired':
          line('확인 기한 만료(expired) · 제공 화면에서 조치를 다시 준비하세요.');
          break;
        case 'error':
          line('요청이 처리되지 않았습니다(error).');
          if (/^[A-Z][A-Z0-9_]{1,63}$/.test(error?.code)) field('오류 코드', error.code);
          detail(error?.message);
          break;
      }
      if (event?.id) root.setAttribute('data-student-action-event', event.id);
      if (currentReceipt?.requestId) root.setAttribute('data-student-action-request', currentReceipt.requestId);
      field('사건 ID', event?.id);
      for (const item of event?.evidence ?? []) field('근거 ID', item.id);
      field('조치 ID', actionId);
      field('실제 대상 ID', target?.id);
      field('대상 세대(generation)', target?.generation);
      field('요청 ID(requestId)', currentReceipt?.requestId);
      field('접수 ID(receiptId)', currentReceipt?.receiptId);
      field('접수 내역 버전(version)', currentReceipt?.version);
      if (currentReceipt?.replayed === true) line('기존 요청의 접수 내역입니다. 같은 조치를 다시 전송하지 마세요.');
      line('‘조치 화면 취소’로 이미 서버에 전달된 조치의 효과를 되돌릴 수 없습니다.');
      return root;
    },
  };
}

// 제공 UI가 정리한 code와 message만 사용하고 원문 예외나 응답 객체는 표시하지 않는다.
function aiFailureText(error) {
  const code = typeof error?.code === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(error.code)
    ? error.code : 'AI_REQUEST_UNVERIFIED';
  const message = error?.message;
  const safe = typeof message === 'string' && message.length <= 300 && message.trim()
    && !/[\r\n]|https?:|bearer|password|token|api[_ -]?key|secret|[a-z0-9_-]{24,}|비밀번호|토큰/i.test(message);
  return code + ' · ' + (safe ? message : '요청 결과를 확인할 수 없습니다.');
}
