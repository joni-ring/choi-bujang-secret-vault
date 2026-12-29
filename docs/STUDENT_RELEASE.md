# TiTi Agent · 22단계 인수인계 및 재현 기록

**릴리스 상태 — 검증 중** · 케셰브 시작 틀 0.2.22

Windows 수업 PC의 별도 복제본에서 예제 서버를 실행하고 종료 후 다시 시작했다. 업무 앱 판정 3종과 보안 기록 상세를 확인했다. 실제 보안 조치 집행은 기다림(UNV)이며 문서가 포함된 최종 제출 커밋은 별도로 검증한다. 운영 인증이나 v1.0을 선언하지 않는다.

## 1. 인수 대상과 버전 이력

| 항목 | 내용 |
|---|---|
| 저장소 | https://github.com/joni-ring/choi-bujang-secret-vault |
| 기준 브랜치 | `main` |
| 기준 커밋 | `7633dbcdaeb437118b8c681021c0683705f9f3ec` · 21단계 설명서 포함 |
| 22단계 변경 범위 | 학생 기록 `docs/STUDENT_RELEASE.md` 추가. 실행 파일, 패키지 버전과 인증 설정 유지 |
| 제출본 식별 | 이 기록을 포함하는 제출 커밋의 전체 해시를 별도 복제본에서 `git rev-parse HEAD`로 읽고 과제 화면의 40자리 값과 대조한다. 기준 커밋과 제출 커밋은 구분한다. |

[README 학생 안내](../README.md)와 [21단계 설명서](STUDENT_RUNBOOK.md)를 함께 사용한다. 아래 명령은 Windows PowerShell에서 따라 할 절차다. 수행 여부는 3절에서 구분한다.

### 원본 보존 및 기준 소스 복제

원본 저장소 최상위에서 새 PowerShell을 연다. 변경 목록과 준비된 파일 이름을 확인하고 창을 유지한다. 원본의 미커밋 파일은 복제본에 포함되지 않는다.

```powershell
$original = git rev-parse --show-toplevel
git -C $original status --short
git -C $original diff --cached --name-only
git -C $original rev-parse HEAD
```

원본과 별개인 새 경로에 복제한다. 매번 다른 이름을 사용한다. 실제 제출본 확인 시에는 아래 `$ref`를 GitHub에 올린 22단계 커밋의 전체 해시로 바꾸고 새 경로에서 반복한다.

```powershell
$ref = '7633dbcdaeb437118b8c681021c0683705f9f3ec'
$copy = Join-Path $env:USERPROFILE ("TiTi-check-" + [guid]::NewGuid().ToString('N'))
git clone --branch main --no-checkout https://github.com/joni-ring/choi-bujang-secret-vault.git $copy
if ($LASTEXITCODE -ne 0) { throw '복제 실패' }
git -C $copy checkout --detach $ref
if ($LASTEXITCODE -ne 0) { throw '커밋 선택 실패' }
$head = git -C $copy rev-parse HEAD
if ($head -ne $ref) { throw '커밋 불일치' }
$head
git -C $copy status --short
Set-Location (Join-Path $copy 'on-client')
```

해시가 일치하고 복제본에 변경이 없을 때 진행한다. 소스 이동에는 Git에 포함된 저장소 전체를 사용한다. `on-client/tools/start-alekov.ps1`이 `src/server.mjs`를 실행한다. 브라우저는 `public/app.js`가 전달하는 상태를 `student/extension.mjs`의 함수로 표시한다. 실행 경로는 모두 `on-client` 기준이다.

### 환경 준비, 시작, 종료 및 재실행

1. Git과 PC 브라우저, Windows PowerShell 5.1 및 Node.js 24.19.0을 준비한다. `node --version`으로 확인한다. 수업 PC의 압축 해제 경로와 다르면 [실행 설명서](STUDENT_RUNBOOK.md)의 예시를 그대로 복사하지 말고 설치한 Node.js를 선택한다. 실행 도구는 주 버전 22~24를 허용한다.
2. `on-client/package.json`은 앱 버전 0.2.22와 Node.js 24.19.0을 지정하며 외부 npm 의존성이 없다. 루트의 `package-lock.json`은 앞 단계 프로젝트용이다. 예제 실행에 기존 `node_modules` 복사나 루트 의존성 재설치는 필요하지 않다.
3. 설정 예시는 예제 모드 `-Demo`, 기본 포트 5189다. 기존 개인 설정을 복사하지 않는다. 담당자가 지정하는 `ON_PROJECT_DIRECTORY`와 `ON_APPROVED_PUBLIC_PACKAGES`가 없을 때는 외부 패키지 조회를 기대하지 않는다. 실제 접근 제어에는 승인된 연동 설정이 필요하다.
4. 아래 명령으로 예제 서버를 켠다. “케셰브가 켜졌습니다”가 나오면 [로컬 앱](http://127.0.0.1:5189/)에서 예제 표시와 3절 항목을 확인한다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Demo
```

5. 실행 창에서 Ctrl+C로 종료하고 프롬프트가 돌아오면 같은 창에서 같은 명령으로 재실행한다. 브라우저를 새로 고쳐 결과를 비교하고 다시 종료한다. 포트 충돌 시 본인이 실행한 기존 창부터 확인한다. 다른 프로그램을 임의로 종료하지 않는다.
6. `git -C $copy rev-parse HEAD`와 `git -C $copy status --short`를 확인한다. 원본에서도 위의 `git -C $original` 명령을 다시 실행해 최초 기록과 비교한다. 소스 수정이 필요하면 수정한 커밋을 새로 기록하고 그 버전으로 다시 검사한다.

## 2. 기준 커밋 보조 점검 · 2026-12-29 KST

**원문 확인** — GitHub의 기준 커밋에서 루트 README, 실행 설명서, 루트 패키지와 잠금 파일, 앱 패키지와 실행 도구, 학생 함수 및 제공 화면을 대조했다. 앱 런타임에 사용하는 소스·화면 자료 등 45개 파일을 GitHub 파일 식별값과 대조해 별도 작업 폴더에 준비했다. 이 환경의 Git HTTPS 인증서 검증 오류로 저장소 전체 복제는 완료하지 못했다.

**도구 실행** — Linux x86_64, Node.js v24.24.0, Chromium 133.0.6943.0에서 `on-client`를 기준으로 `node --check student/extension.mjs`를 실행했다. 이어 `node src/server.mjs --demo`로 5189 포트에서 시작하고 브라우저로 검사한 뒤 프로세스를 종료했다. 같은 소스로 다시 시작한 뒤 같은 화면을 확인하고 종료했다. Windows 실행 도구 및 수업용 Node.js 버전에서의 학생 검사는 별도로 남긴다.

| 단계 | 확인한 기능 | 결과 | 확인 시각(1차 / 2차) | 비고와 근거 |
|---|---|---|---|---|
| 13 | `renderIdentity` | 예제 자료 | 15:40:43 / 15:40:44 | 보호 현황에 practice-user와 practice-session 표시 |
| 14 | `renderDecision` | 예제 자료 | 15:40:43 / 15:40:44 | 업무 앱에서 학습 자료실 allow, 개발 저장소 deny, 확인할 업무 앱 challenge |
| 15 | `renderEvents` | 예제 자료 | 15:40:43 / 15:40:44 | event-01 상세에 e-01, rule-01, 기기 unknown 표시 |
| 16 | `renderStatus` | 예제 자료 | 15:40:43 / 15:40:44 | 알림 영역에 event-01과 unknown 표시. 진단 복사는 미확인 |
| 17 | `renderAiConnection` | 연결 확인 불가 | 15:40:43 / 15:40:44 | 예제 자료에서 점검 전 문구 확인. AI 요청을 보내지 않음 |
| 18 | `renderExplanation` | 실제 설명 미확인 | 15:40:43 / 15:40:44 | 예제 자료에서 기록을 먼저 고르라는 안내 확인. 실제 설명 요청 생략 |
| 19 | `renderAction` | 실제 집행 UNV | 15:40:43 / 15:40:44 | 예제 자료에서 미실행(idle) 표시. 대상 조치가 없고 실제 집행 연결 미준비 |
| 20 | `renderVulnerabilities` | 외부 조회 미확인 | 15:40:43 / 15:40:44 | 예제 실행 중 ‘설치 패키지 조회’ 후 not_configured. 조회 대상 설정 없음 |
| 21 | 실행 설명서와 진입점 | 예제 시작·종료·재시작 확인 | 15:40:43 / 15:40:44 | 로컬 주소가 두 차례 HTTP 200 응답. Windows PowerShell 경로는 코드 대조만 수행 |

## 3. 학생 직접 확인 기록 · Windows 새 폴더

**근거** — 수업 PC의 PowerShell 출력과 브라우저 캡처를 기준으로 기록했다. 2절 자동화 결과와 이전 단계의 판정은 이 표에 합산하지 않았다. 아래 시각은 2026-12-29 한국 시간이다. 화면에 시각이 없는 항목은 미확인으로 남겼다. 사건 자체의 발생 시각은 검사 시각으로 사용하지 않았다.

### 실제 수행 순서

1. 기존 `aleph-stage13` 폴더에서 `git status --short` 출력이 비었고 브랜치는 `main`이었다. 사용자 홈에서 아래 명령으로 별도 폴더에 복제했다. 기존 폴더에 덮어쓰지 않았다.
2. 새 복제본과 원본의 `git rev-parse HEAD`는 모두 `7633dbcdaeb437118b8c681021c0683705f9f3ec`였다. 복제 직후 변경 목록은 비어 있었다. 새 PC나 별도 Windows 설치에서 시험한 것은 아니다.

```powershell
Set-Location $env:USERPROFILE
git clone https://github.com/joni-ring/choi-bujang-secret-vault.git TiTi-Agent-Final
Set-Location .\TiTi-Agent-Final
git rev-parse HEAD
git status --short
Set-Location .\on-client
node --version
npm.cmd run check
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Demo
```

3. Node.js는 `v24.19.0`이었다. `alekov-client-starter@0.2.22`의 `npm.cmd run check`는 `node --check student/extension.mjs`를 오류 없이 마쳤다. 별도 의존성 설치 없이 실행했다.
4. 브라우저에서 `http://127.0.0.1:5189/`를 열어 예제 표시를 확인했다. 아래 표의 확인 범위는 학생이 캡처한 화면에 한정한다.
5. 첫 실행을 종료하고 같은 폴더에서 같은 실행 명령을 다시 실행했다. 두 번 모두 “케셰브가 켜졌습니다”가 표시됐다. 재실행 후 AI 연결은 점검 전, 패키지는 조회 전이었다. 첫 조회의 미설정 문구가 현재 결과로 남지 않았다. 다른 기능 전부를 두 번째로 검사한 기록은 없다.

| 단계 | 확인한 기능 | 결과 | 확인 시각(KST) | 비고·근거 및 미확인 원인 |
|---|---|---|---|---|
| 13 | 사용자·기기·세션 | 예제 표시 확인 | 미확인 | 예제 자료. practice-user, practice-pc 확인 불가(unknown), practice-session 활성(active). 실제 기기 상태는 미확인 |
| 14 | 업무 앱 판정 | 예제 3종 확인 | 15:53:33 / 15:54:11 / 15:54:23 | 예제 자료. 학습 자료실 허용(allow), 개발 저장소 거부(deny), 확인할 업무 앱 추가 확인(challenge). 제공 화면과 학생 화면의 판정 일치. 실제 업무 앱 접속은 미확인 |
| 15 | 보안 기록 상세 | 예제 상세 확인 | 미확인 | 예제 자료. event-01에 근거 e-01과 규칙 rule-01, 접속 denied·세션 active·기기 unknown 표시 |
| 16 | 기기·세션·알림 | 예제 알림 2건 확인 | 미확인 | 예제 자료. 기기 상태 미상과 개발 저장소 접속 제한 알림. 도움정보는 조회 전으로 복사 내용은 미확인 |
| 17 | AI 연결 표시 | 점검 전 화면 확인 | 미확인 | 예제 자료. 재실행 후 ‘AI 연결 점검 전’. 새 복제본에서 AI 권한과 모델 응답은 점검하지 않음 |
| 18 | AI 사건 설명 | 요청 전 화면 확인 | 미확인 | 예제 자료. 사건 상세와 별개로 ‘보안 기록에서 기록을 먼저 고르세요’ 표시. 실제 설명 요청을 하지 않아 요약·근거 일치는 미확인 |
| 19 | 조치 상태 | 미실행(idle) 확인 | 미확인 | 예제 자료. 지원 조치가 없고 AI 제안만으로 실행되지 않는다는 안내 확인. 실집행 경로 미준비(UNV) |
| 20 | 패키지 조회 | 프로젝트 미설정 확인 | 15:57:02 | 예제 자료. 제공 화면 PROJECT_NOT_CONFIGURED와 학생 화면 not_configured의 시각이 2026-12-29T06:57:02.683Z로 일치. 조회 대상이 없어 실제 OSV 결과는 미확인 |
| 21 | 실행 안내와 재시작 | 로컬 시작·종료·재시작 확인 | 미확인 | 예제 자료. 동일 폴더에서 실행 도구의 시작 메시지 2회와 조회 전 화면 확인. 외부 서비스 연결은 미확인 |

### 제출용 커밋과 재현 기록 연결

위 결과의 기준은 1절에 적은 21단계 커밋이다. 기록 추가 후 최종 제출본을 새 경로에 복제하고 1절의 해시 검사와 실행 절차를 반복한다. 해당 복제본의 Git 최상위에서 아래 명령으로 기준 대비 변경 범위를 확인한다.

```powershell
git diff --name-status 7633dbcdaeb437118b8c681021c0683705f9f3ec HEAD
git rev-parse HEAD
git status --short
```

예상 변경은 `docs/STUDENT_RELEASE.md` 한 파일 추가다. 다른 파일이 나오면 변경 원인을 먼저 확인한다. 최종 해시, 실행 시각, 실제 관찰 결과와 미확인 항목은 제출본과 대조할 수 있도록 저장소 밖의 별도 증빙에 보관한다. 수정으로 해시가 바뀌면 새 해시로 다시 확인한다.

## 4. 보존·백업·복원 계획

| 대상 | 보존 및 복원 방법 | 제한 |
|---|---|---|
| 학생 코드·문서·버전 | 제출 후 저장소 주소와 제출 해시를 개인 기록에 보관한다. 별도 저장장치에 저장소를 복제하고 제출 커밋을 선택한다. 복원 시 새 폴더에서 해시와 작업 상태를 확인한 뒤 1절을 반복한다. | Git은 커밋되지 않은 변경과 제외 파일을 복원하지 않는다. 기존 작업 폴더를 유지하고 필요한 미커밋 학생 자료는 별도 비공개 위치에 보관한다. |
| 학생 증빙 | 포털에 접근할 수 있을 때 판정 기록과 예제 표시가 포함된 화면을 단계·날짜·커밋별로 정리한다. 민감 정보를 가린 사본만 개인 백업에 두고 다른 장치에서 열리는지 확인한다. | 캡처는 당시 화면의 증거에 한정된다. 실제 사용자 자료와 원본 로그는 공개 저장소에 올리지 않는다. |
| 계정과 외부 데이터 | 새 PC에서는 승인된 절차로 계정을 다시 연결한다. 외부 기록과 권한 복구는 담당자에게 문의한다. | 개인 인증 자료와 환경 파일을 통째로 옮기지 않는다. Git 복제로 운영 DB, XDR 기록, 세션이나 수업용 AI 권한이 복구되지는 않는다. 수료 후 수업용 계정·AI 이용은 지원되지 않는다. |

**남은 검증** — 학생의 동일 제출 커밋 재실행, 실제 SDP·XDR 연동, AI 사건 설명, 19단계 실집행·효과 재조회, 승인된 패키지의 OSV 응답 및 개인 백업 복원은 미확인이다. 공식 판정은 제출 원문 검토이며 새 환경에서의 실행이나 실제 운영 권한을 증명하지 않는다.
