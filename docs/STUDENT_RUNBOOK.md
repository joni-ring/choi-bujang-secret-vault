# TiTi Agent 학생 실행 설명서

접근 판정과 그 근거를 확인하려면 **업무 앱**과 **보안 기록**을 엽니다. 현재 기기와 세션, 알림, AI 연결 점검과 패키지 조회 결과는 **보호 현황**에서 확인합니다. 처음에는 외부 서비스 연결 없이 예제 자료로 화면을 확인합니다.

이 문서의 파일 경로는 [저장소 최상위](../README.md)를 기준으로 합니다. [제공 시작 안내](../on-client/README.md)와 이 문서의 실행 명령은 `on-client`에서 사용합니다.

## 1. 실행 환경과 작업 위치

| 구분 | 확인한 내용 |
|---|---|
| 수업 PC | Windows PowerShell 5.1에서 Node.js `v24.19.0`을 선택해 실행했다. 브라우저 세부 버전은 기록하지 않았다. |
| 개발용 앱 | `on-client/package.json`의 `alekov-client-starter` 0.2.22, `engines.node` 24.19.0. 실행 도구는 주 버전 22~24를 허용한다. 수업 PC의 v26.14.0은 실행 도구가 거부했다. |
| 설치 | 기존 저장소와 PC 브라우저를 사용한다. Node.js가 없으면 [Node.js 공식 사이트](https://nodejs.org/)에서 수업 버전을 설치하고 새 PowerShell을 연다. Git은 저장소를 받거나 변경 내역을 관리할 때 사용한다. |
| 의존성 | 루트 `package.json`과 `package-lock.json`(lockfileVersion 3)은 앞 단계 프로젝트용이다. `on-client/package.json`에는 외부 npm 의존성이 없고 이 폴더에는 별도 잠금 파일이 없다. 화면을 켜기 위해 루트 의존성을 다시 설치하거나 버전을 변경할 필요가 없다. |
| 적용 범위 | 소스 폴더에서 실행하는 Windows 개발용 절차다. 설치형 전체 앱은 제공 바로가기를 사용한다. macOS·Linux에서 이 PowerShell 실행 절차는 미확인이다. |

### 새 PowerShell에서 준비

수업 PC의 저장소 위치는 `$env:USERPROFILE\aleph-stage13`이다. 다른 위치에 복사했다면 첫 줄을 실제 저장소 경로에 맞춘다. 기존 창에서 앱을 실행 중이면 그 창에서 먼저 Ctrl+C로 종료한다.

```powershell
Set-Location "$env:USERPROFILE\aleph-stage13"
Set-Location .\on-client
node --version
```

수업 PC처럼 압축을 푼 Node.js가 사용자 폴더에 있고 기본 버전이 다를 때만 아래 두 줄을 실행한다. 이 변경은 현재 창에만 적용된다.

```powershell
$env:Path = "$env:USERPROFILE\node-v24.19.0-win-x64;$env:Path"
node --version
```

`v24.19.0`을 확인한다. 다음 명령은 모두 `on-client`에서 실행한다.

### 예제 실행과 종료

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Demo
```

1. **시작 확인** — “케셰브가 켜졌습니다”가 나오면 창을 열어 두고 [http://127.0.0.1:5189/](http://127.0.0.1:5189/)를 연다. 이 신호는 로컬 서버의 응답만 확인한다.
2. **예제 확인** — 상단의 “예제 데이터(demo) · 실제 연결 아님”을 확인한다. 보호 현황에서 연습 사용자와 현재 세션을 확인한다. 보안 기록의 ‘event-01 상세’를 열면 개발 저장소 접속이 거부된 예제와 기기 확인 불가 상태를 볼 수 있다.
3. **종료** — PowerShell에서 Ctrl+C를 누르고 프롬프트가 돌아오는지 확인한다. 브라우저 탭만 닫으면 서버가 계속 실행될 수 있다.
4. **재실행** — 같은 폴더에서 위 예제 명령을 다시 실행하고 브라우저를 새로 고친다. 새 창은 작업 위치와 Node.js 버전부터 다시 확인한다.

### 일반 실행

예제 서버 종료 후 아래 명령 하나를 실행한다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

같은 주소에서 보호 현황을 확인한다. 연결 어댑터가 없으면 로그인·업무 앱·기록 조회가 실패할 수 있다. 계정 연결과 AI 앱 승인은 별도 절차다. ‘계정 연결 시작’ → ‘계정 확인 페이지 열기’ → 포털 확인 → ‘로그인 확인 완료’ 순서로 진행한다. 이어 ‘AI 연결 시작’ → ‘승인 페이지 열기’ → 승인 → ‘승인했으며 연결 확인’ 순서다. 승인이 늦으면 ‘상태 다시 확인’을 사용한다. 연결 후 ‘현재 API 연결 점검’은 모델 응답만 점검한다. 예제 화면 확인에는 AI 요청과 실제 조치가 필요하지 않다.

## 2. 시스템 구성과 데이터 흐름

아래 모듈 경로는 모두 `on-client/` 기준이다. 화살표는 요청과 응답 경로를 나타낸다. 외부 서비스는 연결 조건이 갖춰졌을 때만 응답한다.

```mermaid
flowchart TD
  B["브라우저 · public/index.html<br/>public/app.js · student/extension.mjs"]
  L["로컬 앱 서버 · src/server.mjs<br/>http://127.0.0.1:5189/"]
  X["접근 제어·XDR 시스템<br/>연동 모듈 src/engine/sdp-host.mjs"]
  A["CLCO 수업용 AI 게이트웨이<br/>연동 모듈 src/ai/service.mjs · src/ai/vault-service.mjs"]
  O["OSV 공개 취약점 DB<br/>조회 모듈 src/vulnerabilities/osv.mjs"]
  B <-->|로컬 API| L
  L <-->|접속 판정과 보안 기록| X
  L <-->|연결 점검과 사건 설명| A
  L <-->|승인된 공개 패키지와 설치 버전| O
```

| 경로 | 입력과 응답 |
|---|---|
| 브라우저 ↔ 로컬 서버 | `tools/start-alekov.ps1`이 Node.js로 서버를 시작한다. `public/app.js`가 요청을 보내고 `studentData`가 상태를 전달한다. `renderStudent`가 학생 함수가 반환한 요소로 해당 화면을 교체한다. |
| 로컬 서버 ↔ 접근 제어·XDR | `src/engine.mjs`가 예제 또는 연동 엔진을 선택한다. `GET /api/events`는 접속·경보 기록을, `POST /api/access`는 선택한 앱의 판정을 받는다. 예제에서는 로컬 자료를 쓴다. 실제 연동에는 담당자가 준비한 어댑터와 권한이 필요하다. |
| 로컬 서버 ↔ AI | `POST /api/ai/check`로 연결을 점검한다. 별도 요청인 `POST /api/ai/explain`은 선택한 사건 ID를 받아 서버에서 기록을 확인하고 설명을 요청한다. 학생 화면은 전달받은 인용 ID를 해당 기록의 근거와 대조한다. |
| 로컬 서버 ↔ OSV | `GET /api/vulnerabilities` 요청 시 `src/vulnerabilities/project-scan.mjs`가 대상 프로젝트의 잠금 파일과 설치 메타데이터를 대조한다. 승인된 공개 패키지만 [OSV 조회 API](https://api.osv.dev/v1/querybatch)에 보낸다. |
| 조치 경로 | 제공 화면과 `src/actions/service.mjs`가 준비·사용자 확인·전송·결과 조회를 담당한다. AI 제안은 집행을 시작하지 않는다. 현재 예제는 지원 조치가 없어 준비 버튼이 나타나지 않는다. |

**설정 경계** — 실행 도구의 기본 포트는 5189이며 서버는 `ON_PORT`를 읽는다. 일반 실행에서는 연동 설정에 따라 `ON_ENGINE_ADAPTER`를 사용할 수 있다. 패키지 조회의 `ON_PROJECT_DIRECTORY`와 `ON_APPROVED_PUBLIC_PACKAGES`는 담당자가 준비한다. 저장소 루트가 자동으로 조회된다고 가정하지 않는다. 설정 견본이 없어도 예제 실행에 별도 설정 파일을 만들 필요가 없다. 개인 인증 자료와 비공개 설정값은 문서·로그·캡처·커밋에 남기지 않는다.

## 3. 제공 기능과 학생 구현

제공된 `on-client/public/index.html`과 `public/app.js`가 메뉴, 요청 버튼, 오류 처리, 취소와 늦은 응답 차단을 담당한다. 서버는 인증 정보 보관과 연동 결과 검증을 맡는다. 학생은 [student/extension.mjs](../on-client/student/extension.mjs)의 `createStudentView()`에서 다음 화면을 구현했다. 공통 조회 입력은 `status`, `mode`와 상황에 따른 `data` 또는 `error`다.

| 학생 함수 | 입력과 표시 내용 |
|---|---|
| `renderIdentity` | `me`, `devices`, `sessions`로 로그인 사용자와 기기, 현재 검증된 세션을 표시한다. 과거 세션 전체를 조회하지 않는다. |
| `renderDecision` | `appId`와 판정 결과로 허용·거부·추가 확인·확인 불가를 구분한다. 요청 실패는 접근 거부로 기록하지 않는다. |
| `renderEvents` | 기록 종류·업무 앱·접속 상태로 목록을 필터링한다. 상세에서 사건 ID, 근거, 규칙과 상태를 보여 준다. |
| `renderStatus` | 기기·세션·알림·진단 결과를 표시한다. ‘도움정보 불러오기’ 후 학생 칸의 ‘도움정보 복사’를 누를 때만 지정된 진단 항목을 복사한다. |
| `renderAiConnection` | 시험 연결(test)과 권한 확인(verified), 모델 수와 점검 시각을 표시한다. 점검 결과로 사건 설명의 성공을 판단하지 않는다. |
| `renderExplanation` | `event`와 `explanation`의 근거 ID를 대조해 참고용 요약, 규칙, 확인 불가 상태와 미실행 제안을 표시한다. |
| `renderAction` | 사건·대상·접수 내역·관측 결과를 표시한다. 서버 접수(ACK)와 효과를 구분하고 `succeeded`이면서 `observation.effectApplied === true`인 현재 조치만 효과 확인으로 표시한다. |
| `renderVulnerabilities` | 전체 조회 상태, 잠금 파일 정보, 정확한 설치 버전, 출처와 확인 시각을 표시한다. 일부 조회 실패에도 받은 취약점 ID와 수정 시각을 유지한다. |

## 4. 증상별 확인과 복구

| 화면 또는 오류 | 먼저 확인할 점 | 다음 조치 |
|---|---|---|
| “앱 폴더가 아닙니다” 또는 스크립트를 찾을 수 없음 | 현재 폴더에 `package.json`, `tools/start-alekov.ps1`, `src/server.mjs`가 있는지 확인한다. | 실제 `on-client` 폴더에서 다시 실행한다. |
| Node.js 버전 경고 또는 실행 중단 | `node --version`과 실행 도구의 허용 범위를 비교한다. | 1절에서 수업 버전을 선택한 뒤 같은 창에서 다시 실행한다. |
| 포트 사용 중 또는 `ERR_CONNECTION_REFUSED` | 실행 창의 첫 오류와 출력 주소를 확인한다. | 본인이 켠 이전 서버만 Ctrl+C로 종료한다. 다른 프로그램이 사용 중이면 실행 도구가 안내하는 다른 포트를 사용하고 출력된 주소를 연다. |
| “기존 서버·에이전트의 연결을 확인할 수 없습니다” | 일반 실행인지, 제공 화면도 같은 오류인지 확인한다. | 화면 실습은 예제로 재실행한다. 실연동이 필요하면 담당자에게 어댑터 상태를 확인한 뒤 ‘다시 불러오기’를 누른다. |
| “확인 불가(unknown)” 또는 “요청 실패” | 원본 상태가 미상인지 조회 자체가 실패했는지 확인한다. | 보호 현황의 ‘도움정보 불러오기’로 상태를 확인하고 해당 조회만 다시 시도한다. 정상이나 거부로 단정하지 않는다. |
| `NATIVE_HOST_DISABLED` | 예제 실행 또는 `npm start`로 켰는지 확인한다. | 종료 후 1절 일반 실행을 사용한다. 계속되면 시작 틀 0.2.22와 실행 도구를 확인한다. |
| `ON_AI_LOGIN_REQUIRED` / `ON_AI_PROVISIONING_PENDING` | 계정 연결과 AI 앱 승인을 각각 확인한다. | 계정부터 연결한다. 승인 후에는 ‘상태 다시 확인’을 누르고 대기가 지속되면 담당자에게 권한 확인을 요청한다. |
| `ALEKOV_CONNECT_EXPIRED` | 승인 기한이 지났는지 확인한다. | 기한이 지난 경우 ‘AI 연결 시작’으로 새 절차를 진행한다. |
| “결과 불명(unknown)” | 사건과 접수 ID가 현재 요청에 해당하는지 확인한다. | 재전송하지 않는다. 제공 화면에서 가능할 때 ‘원천 결과만 재조회’를 사용한다. ‘조치 화면 취소’는 이미 적용된 효과를 되돌리지 않는다. |
| `not_configured` / `not_checked` | 각각 대상 프로젝트 설정 여부와 승인된 공개 조회 대상 유무를 확인한다. | 담당자에게 설정 확인을 요청한다. 둘 다 미조회 상태다. |
| “설치 패키지 조회 실패” / `partial` / `unverifiable` | 요청 오류, 일부 실패, 잠금 파일 또는 개별 패키지 확인 불가를 구분한다. | 실패 원인을 확인한 뒤 ‘설치 패키지 조회’를 직접 누른다. `none_found`는 해당 조회 범위에서 알려진 항목이 없다는 의미로만 해석한다. |

## 5. 확인 기록과 한계

| 확인 방법 | 확인한 결과 |
|---|---|
| 수업 PC 예제 화면 | 보호 현황에 연습 사용자와 세션이 표시됐다. 보안 기록에 `event-01` 접속 거부와 기기 상태 `unknown`이 표시됐다. 학생 조치 칸은 `idle`이었다. |
| 수업 PC 패키지 조회 | ‘설치 패키지 조회’ 전에는 조회 전 안내가 보였다. 클릭 후 제공 칸의 `PROJECT_NOT_CONFIGURED`와 학생 칸의 `not_configured`가 같은 시각을 표시했다. |
| 수업 PC 일반 실행 | 계정 연결과 AI 앱 승인 후 `verified` 및 응답 모델 1개를 확인했다. 당시 별도 접속·XDR 서버 조회에는 연결 오류가 표시됐다. |
| 브라우저 모의 입력 | 조치 상태 11종과 이전 표시 제거를 점검했다. 패키지 부분 결과 보존, 취소 후 늦은 응답 무시, 오류 후 수동 재조회와 해시 교체를 확인했다. |
| 코드 대조 | 실행 도구의 버전·포트 검사, 서버 경로, 제공 화면의 입력 전달과 학생 함수 8개를 확인했다. |

### 기다림(UNV) 및 미확인

실제 조직의 접근 제어·XDR 연동과 접속 회수, 실제 사건에 대한 AI 설명, 실계정 보안 조치 집행과 효과 재조회, 승인된 프로젝트의 외부 OSV 응답은 미확인이다. 새 Windows PowerShell 창에서 이 문서만 따라 재실행하는 검사도 아직 미확인이다. 공식 과제 판정과 실행 확인은 별도로 기록한다.
