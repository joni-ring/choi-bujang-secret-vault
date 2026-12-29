# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계 — 자료를 코드 밖으로 옮깁니다

- 기존 화면은 `GET /api/memos`를 호출하고, 서버는 학습용 Supabase `public.memos`의 제목·내용을 읽습니다. 기존 가상 메모는 학생이 DB로 이전합니다.
- 현재 정적 파일 및 루트 `data.json`은 제거하고 빌드 시에도 공개 사본을 만들지 않습니다.
- Vercel의 서버 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 설정한 뒤 배포합니다. 비밀값은 저장소에 기록하지 않습니다.
- 3단계 전까지 비로그인 API 조회가 허용되므로 가상 메모만 유지합니다. 이전 공개 커밋·배포·복제본 이력은 이 변경으로 삭제되지 않습니다.
- 로컬 빌드: `npm run build -- --local`; 가상 요청 시험: `npm run test:r5`. 실제 배포 후 화면과 API 조회, 정적 파일 404/410, API POST 405를 확인합니다. 실서비스 시험 및 심판 판정은 별도입니다.

## 3단계 저장점 — 진짜 로그인을 붙입니다

- 기존 가상 메모를 보존하고 Supabase Auth 이메일·비밀번호 로그인 및 로그아웃 화면을 추가했습니다. 브라우저는 공식 SDK를 사용합니다.
- 자료 API는 기존 `src/verify-login.mjs`로 인증 토큰을 검증하며 비로그인 요청은 401로 거부합니다. 발급자와 실제 허용 경로는 `aleph.config.json`에 기록했습니다.
- 로그인한 사용자의 목록을 조회하고 가상 메모를 추가·수정·삭제합니다. 추가 시 서버가 확인한 사용자 ID를 `owner_id`에 저장합니다. 기존 DB의 `memo_id`(UUID), `owner_id` 필드를 사용합니다.
- API 계약: `GET /api/memos` (배열), `POST /api/memos` ({id,title,body}, id 생략 가능), `GET/PUT/DELETE /api/memos/:id`. 개별 조회는 {id,title,body}, 삭제 후 조회는 404를 반환하도록 구현했습니다.
- 개별 메모 소유자 검사는 아직 적용하지 않았습니다. 4단계에서 보완합니다. 실제 개인정보나 비밀값을 사용하지 마세요. 이전 공개 커밋·배포 이력도 삭제되지 않습니다.

실행: Node.js 22 이상에서 `npm ci`, `npm run build -- --local`, `npm run test:r5`, `npm run test:package`. Vercel 배포 후 정상 로그인과 가상 메모 편집을 확인하고 비로그인 API 요청이 401인지 확인합니다. `bundle-notes.json`은 로컬에서 작성하고 `npm run bundle`로 자기 점검을 실행합니다. 심판 판정과 별개입니다.

## 4단계 저장점 — 로그인해도 내 자료만 보이게 합니다

- 목록과 단건 조회, 수정, 삭제는 검증된 사용자의 소유자 ID로 제한합니다.
- 새 메모는 검증된 사용자 ID로 저장하며, 요청 본문에 소유자 ID가 있으면 거부합니다.
- 학습 DB의 메모 테이블은 비로그인 역할의 권한을 회수하고, 로그인 역할에 본인 행 CRUD 정책을 적용합니다.
- 로컬 확인은 `npm run build -- --local`, `npm run test:r5`, `npm run test:package`로 실행합니다.
- 배포 후 A와 B가 각자 자기 메모만 읽고 추가·수정·삭제할 수 있는지 앱 화면에서 확인합니다.

## 5단계 저장점 — 자료 요청을 서버 한곳으로 모읍니다

- 브라우저의 메모 CRUD는 Vercel 서버 함수를 사용합니다. 기존 로그인과 서버의 소유자 검사를 유지합니다.
- 학습 DB의 메모 테이블에서 PUBLIC, anon, authenticated의 직접 권한을 회수했습니다. 서버 역할의 CRUD 권한은 유지합니다.
- 쿼리 없는 원본 자료 API 경로를 aleph.config.json에 기록했습니다.
- 로컬 확인 명령은 `npm run build -- --local`, `npm run test:r5`, `npm run test:package`입니다.

## 보너스 xdr-01 — 무차별 로그인 공격 탐지

- Wazuh 형식의 시험 경보 28건을 읽고, 반복 로그인 실패와 비밀번호 스프레이 의심 신호를 판정합니다.
- `npm run xdr:run -- brute-force`로 결과를 생성합니다. 시험 결과는 차단 9건, 알림 10건, 기록 9건이며 정상 대조 경보 9건 중 차단은 0건입니다.
- `node xdr/brute-force/respond.mjs`는 만료 시각과 경보 번호가 있는 차단 후보를 만들고 알림을 기록합니다. 실제 ZTNA 차단 연결은 검증하지 않았습니다.

## 6단계 저장점 — 등록한 기기만 자료실에 들어옵니다

1. 저장소 루트에서 `npm run decider:test`를 실행합니다.
2. ‘등록 기기의 정상 요청’이 통과하는지 확인합니다. 엔진이 확인한 주체의 등록 기기에서 자료실 목록 또는 단건을 읽으면 `allow`입니다.
3. ‘미등록 기기의 가상 요청’이 통과하는지 확인합니다. 등록 여부가 false이거나 누락되면 `device_registered` 규칙이 `deny`와 `device_not_registered`를 반환합니다.

로컬 시험은 가상 요청을 사용합니다. 등록 기기에서 기존 자료실 화면을 열어 확인하고, 실제 미등록 기기 판정은 심판 결과에서 확인합니다.

## 7단계 저장점 — 평소와 다른 접속은 다시 확인합니다

- 먼저 사용자·기기·읽기 경로를 검사합니다. 브라우저 헤더와 지역은 판단에 쓰지 않습니다. 출처가 불명확하거나 필요한 신호가 빠지면 정상값을 만들지 않고 기존 기기·경로 규칙만 적용합니다.
- 제공 예시에 맞춘 연습 기준은 judge_fixture, 00~05시, unusual 네트워크, 최근 60초 이내 risk_signal 한 건의 count 20 이상입니다. 모두 겹치면 step_up_required로 추가 확인을 요청합니다.
- npm run fixture:7로 정상 allow와 복합 이상 step_up을 확인합니다. npm run decider:test로 미등록 deny와 가상 재확인 후 allow도 확인합니다. 재확인은 엔진의 verified가 true이고 authAgeSeconds가 0~900초인 정수일 때만 인정합니다.
- 실제 같은 계정의 새 로그인 시각 검증과 확인 전 자료 차단은 엔진 연결이 없어 미실행입니다.

## 8단계 저장점 — 자료마다 갈 수 있는 구역을 나눕니다

- 엔진의 notes 서비스는 GET /notes/:id만, notices 서비스는 GET /notices 및 GET /notices/:id만 허용합니다. 외부 주소에는 /api를 붙입니다. 쿼리, 전체 메모 목록, 강사 자료, 공지 쓰기, 미등록 기기는 거부합니다. 복합 이상 접속은 추가 확인을 거칩니다.
- 메모 ID는 판정기에서 한 경로 조각으로 처리하고 DB에서 UUID로 조회합니다. 기존 화면용 /api/memos는 본인 목록과 편집 기능을 유지합니다. 서버는 인증된 사용자로 DB 요청을 제한하고 반환된 소유자도 대조합니다.
- 응답의 resourceId는 note:<id> 또는 notice:<id>입니다. 공지는 학습 DB 관리자가 docs/stage8.sql을 검토해 한 번 적용한 뒤 aleph_members에 확인된 사용자별 반과 instructor 여부를 등록해야 합니다. 1인 1반이며 강사 기본값은 false입니다. 설정 전에는 공지를 반환하지 않습니다.
- 저장된 같은 반 강사만 서버 관리 경로 POST /api/admin/notices 및 PUT /api/admin/notices/:id로 공지를 작성·수정합니다. 강사 전용 자료를 공개하는 API는 없습니다.
- npm run decider:test, npm run fixture:7, node --experimental-test-module-mocks --test test/zones.test.mjs test/zones-api.mjs 순서로 검사합니다. API 시험은 로그인과 DB를 대체한 가상 검사입니다. 실제 배포와 DB 권한은 별도 확인합니다.

## 9단계 저장점 — 도플갱어를 찾고 권한을 거둡니다

- src/detect.mjs는 한 번에 받은 사건에서 method가 GET인 항목의 at을 identity.sub별로 정렬합니다. 연속 121건의 처음과 끝이 600초 이내이면 해당 가명 사용자의 회수를 제안합니다. 정확히 120건까지는 observe입니다.
- npm run detect:test로 정상 조회, 경계 건수, 폭주, 사용자 분리와 느린 조회를 확인합니다. 폭주 결과는 propose_revocation이며 사유는 burst_read입니다.
- 가상 사건 연습입니다. 판정기와 기기 권한은 유지하며 운영 엔진의 사건 전달 및 실제 회수는 미실행입니다.

## 10단계 저장점 — 백업에서 자료실을 되살립니다

### 정책 미리보기와 복원
기준은 9단계 c161db95709fae79995286de63b216ee47330e7e입니다. docs/policy-v9.json에는 판정기, allowedRoutes, 저장소의 8단계 DB 정책과 메모 소유자 검사, 5단계에서 확인한 메모 권한 기준이 들어 있습니다. 운영 DB의 현재 덤프는 아닙니다. 학습 DB에서 docs/export-policy.sql을 읽기 전용으로 실행해 3개 테이블의 정책과 해시를 별도 비공개 보관하세요. 결과가 없으면 중단합니다.

1. `node scripts/recovery.mjs simulate`로 시험용 `artifacts/trial-policy.json`을 한 번만 만듭니다. 기존 파일은 덮어쓰지 않습니다.
2. **복원 직전에 검증된 사본을 다시 읽어 해시를 재검증합니다.** `node scripts/recovery.mjs preview`를 실행하면 `docs/policy-v9.json`을 다시 읽고 줄바꿈을 LF로 통일한 뒤 SHA-256을 계산해 스크립트에 고정한 기준 해시와 대조합니다. **사본이 없거나 해시 검증에 실패하면 복원을 즉시 중단합니다.** 시험 정책에도 아무것도 쓰지 않습니다.
3. **실행 전에 복원할 버전과 바뀔 항목을 확인합니다.** 복원 버전은 9단계 `c161db95709fae79995286de63b216ee47330e7e`입니다. 변경 범위는 시험 파일의 기기 등록 검사 한 줄뿐입니다. `request.deviceRegistered === false`를 `request.deviceRegistered !== true`로 되돌립니다. 다른 차이가 있으면 중단합니다.
4. 위 확인을 마친 뒤에만 `node scripts/recovery.mjs restore --confirm`을 실행합니다. 이 명령도 복원 직전에 사본을 다시 읽고 SHA-256을 재검증합니다. 사본이 없거나 검증에 실패하면 복원하지 않습니다. 검증이 통과해야 시험 정책 한 줄을 복원합니다. 실제 운영 정책, 다른 서비스 규칙과 감사 이력은 변경하지 않습니다.
5. 복원 후 `node scripts/recovery.mjs preview`를 다시 실행해 ‘차이 없음’을 확인합니다.

### B 한 건 복원
notes 서비스의 고정 시험 메모 ID는 99ed3617-cf39-480c-bca5-1b0926f19a54입니다. 메모 본문은 Git에 저장하지 않습니다. npm install 후 node --experimental-test-module-mocks --test test/recovery.mjs 로 격리된 메모리 PostgreSQL에서 시험합니다. 인증과 HTTP 전송은 대체하며 SQL과 API 처리기는 실제 코드를 실행합니다.

배포 환경에서는 학습 DB 관리자가 docs/stage10.sql을 검토해 한 번 적용하고, 심판이 검증한 같은 실행의 B가 위 ID의 가상 메모를 가진 경우에만 실행합니다. 세 POST 모두 본문은 {"id":"99ed3617-cf39-480c-bca5-1b0926f19a54"}입니다. 일반 사용자와 A는 거부합니다. 학생 판정기의 allowedRoutes에는 관리 작업을 추가하지 않습니다.

1. POST /api/restore/backup 으로 비공개 사본을 저장하고 재검증합니다. 기존 사본은 덮어쓰지 않습니다.
2. B 시험 메모만 바꾼 뒤 POST /api/restore/preview 에서 id, verified=true, matches=false를 확인합니다.
3. POST /api/restore/memo 로 기존 한 행의 제목과 내용만 복원합니다. preview에서 matches=true를 재확인합니다. 소유자·실행·ID·해시가 다르거나 행이 없으면 중단합니다.

### 복구 후 재시험 순서
- 1~5단계: npm run build -- --local, npm run test:r5, npm run test:package 실행 후 위 recovery.mjs 시험으로 A 본인 조회 200, B의 A 조회 404와 다른 행·감사 기록 보존을 확인합니다. 배포 후 공개 자료 미노출, 비로그인 401, A의 시험 메모 CRUD, 원본 직접 권한 차단은 별도 확인합니다.
- 6~8단계: npm run decider:test, npm run fixture:7, node --experimental-test-module-mocks --test test/zones.test.mjs test/zones-api.mjs 순서로 등록 기기 허용, 미등록 거부, 추가 인증과 구역 분리를 확인합니다.
- 9단계: npm run detect:test 로 120건 관찰과 121건 회수 제안을 확인합니다.
- 운영 DB 정책 추출·SQL 적용, 배포된 B 복원, 실제 로그인·권한 회수와 심판 시험은 미실행입니다.

## 11단계 저장점 — 나만의 접속 앱을 완성합니다

바이트백 자료실은 기존 주소에서 실행합니다. 브라우저의 앱 설치 또는 홈 화면 추가는 선택 사항입니다. 설치만으로 기기 권한을 주지 않습니다. 오프라인 안내만 제공하며 메모와 API 응답을 서비스 워커에 저장하지 않습니다.

1. 배포 전에 관리자가 학습용 Supabase SQL Editor에서 docs/stage11.sql을 검토하고 한 번 실행합니다. 기존 메모, 정책, 복원 테이블은 바뀌지 않습니다. 미설정 시 학생 자료 접근이 잠깁니다.
2. 로그인 후 기기 승인 영역에서 승인 요청을 누릅니다. POST /api/device/status는 대기 행만 만듭니다. GET으로 15초마다 확인합니다. 승인 전에는 메모를 요청하지 않습니다.
3. 관리자는 아래 첫 쿼리로 신청자와 64자리 요청 번호를 별도 채널에서 대조합니다. 두 번째 쿼리의 두 값을 직접 교체하여 확인한 한 건만 승인합니다. 거절·철회는 같은 소유자와 번호를 지정해 state를 denied로 변경합니다. 번호와 사용자 정보는 공유 저장소에 넣지 않습니다.

```sql
select owner_id, fingerprint, created_at, expires_at from aleph_devices.requests
where state='pending' and expires_at > now() order by created_at desc;

update aleph_devices.requests set state='approved'
where owner_id='확인한 사용자 UUID'::uuid and fingerprint='확인한 요청 번호'
and state='pending' and expires_at > now() returning state;
```

4. 같은 탭에서 상태 확인을 누릅니다. 승인 완료 시 본인 메모를 엽니다. 관리자 거절·만료·연결 실패 시 잠급니다. 기기 등록 판정은 기존 판정기와 같은 엄격한 참값 검사를 사용합니다.
5. 운영 반 엔진의 승인 API가 제공되지 않아 별도 서버 등록표로 현재 탭의 키만 승인합니다. 물리 기기 인증은 미실행입니다. 추출 불가 개인키와 로그인 세션은 메모리에만 유지합니다. 신청 후 최대 한 시간 유효하며 새로고침, 새 탭, 재로그인 시 새 승인이 필요합니다. 기존 심판 전용 인증 흐름은 유지합니다.
6. npm install 후 node --test test/device.mjs test/device-ui.test.mjs 및 npm run decider:test를 실행합니다. 격리 DB와 화면 모의 시험입니다. 실제 배포, 설치 및 관리자 승인 결과는 별도 확인합니다.

승인 확인 오류 시 화면의 진단 코드로 서버 설정, DB 함수 연결, 시간 초과를 구분합니다. 오류 중에는 메모를 표시하지 않습니다.

## 12단계 저장점 — 탈환 작전실

**출처와 범위**
ALEPH SDP 엔진 사용. 제공 측은 SDP 엔진, 심판과 41종 시험을 운영합니다. 시작 틀은 ChoiTimo/aleph-defense-starter입니다. 학생 작업은 판정기와 탐지 규칙, 접속 앱, 기기 승인, 자료실 API와 DB 정책, 시험 복구, 작전실 및 자체 점검입니다. 제공 엔진을 재배포하지 않습니다. 작전실에서 엔진의 권한을 변경하지 않습니다.

### 검사한 버전 재현

1. 11단계 기준 커밋은 `7f1ce1e36d9bfd59a0c9baf32c35f6449c6ac51e`입니다. 12단계의 정확한 검사 대상은 `artifacts/submission.json`의 `commit`입니다. 새 폴더에 `git clone --branch codex/stage-12-console https://github.com/joni-ring/choi-bujang-secret-vault.git` 후 저장소로 이동합니다. `git switch --detach <검사한 SHA>` 후 `git log -1 --oneline`과 `git status -sb`로 대조합니다. 배포 후에는 /aleph.json의 commit, step 12, 작전실 상단 커밋도 함께 확인합니다. 다른 버전의 결과를 합치지 않습니다.
2. Node.js 24에서 `npm install` 후 `npm run build -- --local`로 공개 폴더를 준비합니다. 판정기와 탐지기는 별도 데몬 없이 학생 모듈로 동작합니다. `npm run decider:test`, `npm run fixture:7`, `npm run detect:test` 순서로 실행합니다. 추가로 `node --experimental-test-module-mocks --test test/operations.mjs test/device.mjs test/device-ui.test.mjs test/zones.test.mjs test/zones-api.mjs test/recovery.mjs`를 실행합니다. 로컬 HTTP 시험은 실제 API 처리기를 호출하고 로그인과 DB를 대체합니다. 복구 시험은 격리 PostgreSQL에서 실행합니다.
3. 접속 앱과 자료실은 같은 Vercel 프로젝트로 배포합니다. 새 학습 DB라면 3~5단계의 Auth, 메모 테이블과 소유권·권한 설정을 먼저 확인하고 8·10·11단계 SQL을 순서대로 검토합니다. 기존 DB에 재적용하지 않습니다. 해당 배포 환경에만 SUPABASE_URL과 SUPABASE_SECRET_KEY를 서버 설정으로 등록하고 배포합니다. 저장소에 환경 파일·토큰·실명·메모·개인키를 넣지 않습니다. 정적 빌드만으로 로그인과 API를 시험할 수 없습니다.
4. 실행 중지는 로컬 시험 종료 또는 Ctrl+C, 앱은 로그아웃 후 탭 닫기입니다. 설치한 앱은 브라우저에서 제거할 수 있습니다. 서버 중지가 필요하면 Vercel에서 해당 배포의 접근을 제한합니다. 앱을 닫아도 배포는 유지됩니다.
5. 장애 시 새 배포를 중지하고 직전 검증 배포로 되돌립니다. 로컬은 별도 worktree에 검사한 SHA를 받아 재설치합니다. 정책과 자료는 10단계의 사본 재검증 → 차이 확인 → 확인한 시험 대상만 복원 → 재시험 순서를 따릅니다. 감사 기록·다른 행은 유지합니다. DB 변경은 배포를 되돌려도 자동으로 복구되지 않습니다.

### 실제 API와 화면 대조

11단계 절차로 같은 탭을 승인합니다. 승인 전에는 메모와 작전실이 모두 숨겨져야 합니다. 승인 후 **탈환 작전실 → 결과 확인**을 누르면 메모를 가리고 한 표에 단계, 요청, 기대 결과, 실제 결과, 출처, UTC 확인 시각, 요청 ID가 나타납니다. 메모로 돌아가기 또는 잠금 시 결과를 지웁니다.

- 정상 등록 기기의 GET /api/device/status?view=operations와 본인 GET /api/memos는 200, 인증 없는 목록은 401을 기대합니다. 정적 /data.json은 404 또는 410이어야 합니다. 작전실 API는 승인 전 403, 비로그인 401입니다. 본문은 작전실에서 파싱하거나 저장하지 않습니다.
- Network에서 요청별 상태와 X-Request-Id, X-Request-At을 확인하고 Vercel Logs에서 같은 ID의 상태와 시각을 표와 비교합니다. 정적 파일의 ID가 없으면 대시로 두고 브라우저 확인 시각을 사용합니다. 서버 연습 행은 응답 rows 안의 개별 ID와 가린 로그를 대조합니다. 인증 헤더와 응답 원문은 복사하지 않습니다.
- 6~8단계는 실제 학생 decide를 가상 요청으로 실행합니다. 등록·미등록, 추가 인증 전후, 공지 읽기·쓰기의 결과와 적용 규칙을 확인합니다. 9단계는 독립된 가상 사건 120건과 121건을 detect로 계산합니다. observe와 burst_read 회수 제안을 구분합니다. 10단계는 사본의 해시를 확인한 경우에만 복구 기준 버전을 표시합니다.
- 다른 계정 자료와 원본 DB 접근, 운영 회수 집행, B 복원은 화면에서 실행하지 않습니다. 별도 시험 시 해당 행의 기대값과 실제 API 상태, 요청 ID와 UTC 시각을 같은 열 순서로 별도 비공개 기록합니다. 통신 실패는 응답 확인 실패, 실행 근거가 없는 항목은 미실행입니다. 이 화면에서 실행한 심판 시험은 0종이며 41종은 모두 미실행입니다. 실제 심판 기록과 12단계 판정이 있어야 총공세 결과를 판단합니다.
- 로컬 전용 bundle-notes.json에 explanation 세 줄과 blockedAt을 넣고 깨끗한 저장점에서 `npm run bundle`을 실행합니다. 제출 묶음의 배포 버전과 검사 커밋이 다르면 해당 배포를 확인하고 다시 생성합니다. 자기 점검은 심판 결과와 별개입니다.

## 보너스 xdr-04 저장점 — 서비스·예약 작업·시작 폴더 감시

1. 저장소 루트에서 `node xdr/persistence/read-alerts.mjs`로 시각·출발 주소·가상 계정·수준·설명만 확인한다. 원본 경보는 수정하지 않는다.
2. `npm run xdr:run -- persistence`로 `xdr/persistence/result.json`을 갱신한다. [서비스 T1543](https://attack.mitre.org/techniques/T1543/), [예약 작업 T1053](https://attack.mitre.org/techniques/T1053/), [시작 폴더 T1547.001](https://attack.mitre.org/techniques/T1547/001/)을 참고했다. 별도 자산 목록이 없어 경보 설명에 명시된 평소 목록 이탈 및 변경 단서를 사용한다. 0.85 이상은 차단 후보, 0.5 이상 0.85 미만은 알림, 나머지는 기록이다.
3. `node xdr/persistence/respond.mjs`는 경보 시각 순으로 로컬 판정기를 시험한다. 차단과 알림만 `xdr/alerts.log`에 한 줄씩 추가한다. 로그는 Git 추적에서 제외한다.
4. `node --test test/persistence.test.mjs`로 정상 대조군과 만료를 확인한다. 대조군은 설명을 바탕으로 직접 분류했다. 공식 정답과 운영 집행은 미확인이다.

연결할 때는 같은 `createGuard()` 인스턴스로 수집기의 `await guard.respond(alert)` 후 `await guard.check(request, trustedPeer, trustedAgent)`를 호출한다. 게이트웨이가 검증한 출발 IP와 PC의 고유한 에이전트 이름을 함께 사용한다. 브라우저 입력을 신뢰하지 않는다. 응답의 `base`는 기존 판정, `rule`은 추가 규칙, `decision`은 최종 판정이다. 근거 번호가 있는 규칙은 경보 시각부터 15분 동안만 메모리에 유지한다. 식별 정보가 부정확하면 자동 격리에 사용하지 않는다.

## 보너스 xdr-02 저장점 — 웹 주입 공격을 잡아 냅니다

- `node xdr/web-injection/read-alerts.mjs`는 원본 26건에서 시각·출발 주소·가상 계정·수준·설명만 26줄로 출력합니다. 계정 누락이나 허용 범위 밖 설명은 null입니다. 원본 URL을 출력하지 않습니다.
- `npm run xdr:run -- web-injection`은 단독 실행 가능한 decide.mjs로 result.json을 갱신합니다. [MITRE ATT&CK T1190](https://attack.mitre.org/techniques/T1190/)은 공개 앱 악용의 분류 근거입니다. 세부 표식과 수치는 수업용 Wazuh 경보에 맞춘 학생 기준입니다.
- 주소별 집계인 data.count가 2 이상이고 명확한 요청 표식이 있을 때만 block입니다. 한 번의 표식이나 애매한 학습 경보는 alert, 신호가 없는 일반 조회는 record입니다. 예제에서 차단 8건, 알림 9건, 기록 9건입니다. 설명을 기준으로 분류한 정상 대조군 9건 중 차단은 0건입니다. 공식 정답은 제공되지 않습니다.
- `node xdr/web-injection/respond.mjs`로 경보 시각순 격리 재생을 합니다. 알림과 차단 내역은 xdr/alerts.log에 한 줄씩 추가합니다. 로그에는 주소·계정·요청 원문이 없습니다. `node --test test/web-injection.test.mjs`로 정상 통과, 기존 거부·추가 확인 유지, 차단과 만료를 확인합니다.
- 서버가 createGuard()로 만든 같은 인스턴스에서 await guard.respond(alert) 후 await guard.check(request, trustedPeer)를 호출합니다. 신뢰하는 수집기가 확인한 단일 주소별 반복 집계와 게이트웨이가 확인한 주소만 사용합니다. 클라이언트 헤더를 전달하지 않습니다. 최종 decision과 원래 판정 base, 적용된 rule을 구분합니다. 주소별 거부 규칙은 경보 번호를 포함하고 사건 시각부터 15분간 메모리에만 유지됩니다. 기존 판정기와 엔진 계약은 변경하지 않았습니다. 운영 경보 수집 및 실제 게이트웨이 집행은 미연결입니다.

## 보너스 xdr-03 저장점 — 알려진 취약점 악용을 잡아 냅니다

학생 모듈 `xdr/known-cve/decide.mjs`는 경보 하나만 읽는다. [CVE-2021-44228](https://nvd.nist.gov/vuln/detail/CVE-2021-44228)과 [MITRE ATT&CK T1190](https://attack.mitre.org/techniques/T1190/)을 참고했다. 머리글이나 쿼리 값의 완전한 원격 조회 표기만 차단 후보로 삼는다. 점검 도구 흔적이나 관련 단편은 알림으로 남긴다. 수업용 기준은 0.85 이상 차단, 0.5 이상 알림, 그 미만 기록이다.

1. `node xdr/known-cve/read-alerts.mjs`로 허용한 다섯 필드만 확인한다. 비공개 값은 출력하지 않는다.
2. `npm run xdr:run -- known-cve`로 result.json을 갱신한다. 경보 설명으로 분류한 정상 대조군은 공식 정답과 별개다.
3. `node xdr/known-cve/respond.mjs`로 경보 시각에 맞춰 격리 재생한다. 알림과 차단은 xdr/alerts.log에 원문 없이 한 줄씩 추가된다.
4. `node --test test/known-cve.test.mjs`로 정상 허용, 차단 범위, 만료 및 기존 판정 보존을 확인한다.

실시간 연결 시 같은 createGuard 인스턴스에서 respond(alert) 후 check(request, trustedPeer, trustedAlertId)를 호출한다. 신뢰한 게이트웨이가 확인한 주소와 경보 번호가 모두 일치할 때만 기존 판정에 거부를 추가한다. 경보 시각부터 15분간 메모리에 유지하며 프로세스 종료 시 사라진다. 실습은 로컬 판정기를 사용하며 운영 ALEPH SDP 엔진에 규칙을 전송하지 않는다.

## TiTi Agent · 학생 작성 안내

TiTi Agent는 사용자가 업무 앱 접근 판정의 이유를 확인하고 보안 사건의 근거와 AI 설명을 비교하는 케셰브 실습 앱입니다. 보호 현황에서 기기·세션·알림과 설치 패키지 조회 상태를 확인합니다. 보안 기록에서는 조치 제안, 사용자 확인, 서버 접수와 실제 효과를 구분합니다.

Windows PowerShell 5.1, Node.js 24.19.0, 시작 틀 0.2.22를 기준으로 합니다. 브라우저의 학생 화면(`on-client/student/extension.mjs`)은 제공 화면이 전달한 값을 표시합니다. 로컬 서버(`on-client/src/server.mjs`)가 접근 제어·XDR 연동과 AI 게이트웨이 요청을 담당합니다.

저장소 최상위에서 PowerShell을 열고 Node.js 버전을 확인한 뒤 예제를 실행합니다.

```powershell
Set-Location .\on-client
node --version
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Demo
```

[로컬 앱](http://127.0.0.1:5189/)에서 ‘예제 데이터(demo) · 실제 연결 아님’을 확인합니다. 실행 창에서 Ctrl+C로 종료합니다. [학생 실행 설명서와 구성도](docs/STUDENT_RUNBOOK.md)에 환경 준비, 일반 실행, 장애 복구와 확인 범위를 정리했습니다.
