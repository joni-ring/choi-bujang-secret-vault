const PATTERNS = [
  {
    "name": "서명 없는 신규 서비스와 임시 실행 파일",
    "all": ["서비스", "서명 없는|서명이 없", "새 서비스|신규|등록", "임시 폴더|임시 파일", "실행 파일|프로그램"],
    "confidence": 0.97,
    "evidence": "T1543 서비스 생성 시 서명 부재와 임시 실행 경로가 함께 나타난다."
  },
  {
    "name": "서명 없는 서비스 반복 등록",
    "all": ["서비스", "서명 없는|서명이 없", "등록", "연속|반복", "원격"],
    "confidence": 0.96,
    "evidence": "T1543 원격에서 서명 없는 서비스 등록이 반복된다."
  },
  {
    "name": "서명 없는 서비스 실행 파일 교체",
    "all": ["서비스", "실행 파일.{0,12}(바뀌|바뀌었|변경|교체)", "서명 없는|서명이 없"],
    "confidence": 0.95,
    "evidence": "T1543 서비스 설명과 달리 실행 파일 교체는 실행 대상을 변경한다."
  },
  {
    "name": "미등록 서비스 자동 시작",
    "all": ["서비스", "평소 목록에 없", "다시 켜도|재부팅|자동 시작", "등록"],
    "confidence": 0.91,
    "evidence": "T1543 기존 목록 밖의 서비스가 재시작 후에도 실행되도록 등록된다."
  },
  {
    "name": "낯선 예약 작업의 임시 파일 실행",
    "all": ["예약 작업", "처음 보는|낯선|임의 문자열|평소 목록에 없", "임시 폴더|임시 파일", "실행"],
    "confidence": 0.93,
    "evidence": "T1053 낯선 작업 이름과 임시 경로의 실행 대상이 함께 확인된다."
  },
  {
    "name": "시작 항목과 예약 작업의 동일 임시 파일",
    "all": ["시작 프로그램|시작 항목|시작 폴더", "예약 작업", "같은 임시 파일|동일한 임시 파일"],
    "confidence": 0.94,
    "evidence": "T1053 및 T1547.001 두 자동 실행 경로가 같은 임시 파일을 가리킨다."
  },
  {
    "name": "시작 폴더의 미등록 프로그램 추가",
    "all": ["시작 폴더", "평소 목록에 없|미등록", "프로그램|실행 파일", "추가|생성"],
    "confidence": 0.89,
    "evidence": "T1547.001 시작 폴더에 기존 목록 밖의 프로그램이 추가된다."
  },
  {
    "name": "서비스 변경 또는 임시 파일 단서",
    "all": ["서비스.{0,24}(바뀌|변경|멈췄|등록|교체)|서명 없는.{0,8}서비스|임시 폴더.{0,8}실행 파일"],
    "confidence": 0.6,
    "evidence": "T1543 서비스 관련 변경이나 임시 파일 생성만으로는 지속 실행을 확정할 수 없다."
  },
  {
    "name": "확인 필요한 예약 작업",
    "all": ["예약 작업", "처음 보는|낯선|만들|생성|변경|임의 문자열|실행 시각|이름|서명|임시 폴더"],
    "confidence": 0.65,
    "evidence": "T1053 예약 작업의 생성 또는 속성 단서를 기존 일정과 비교해야 한다."
  },
  {
    "name": "시작 항목 변경 또는 서명 미확인",
    "all": ["시작 폴더|시작 항목|시작 프로그램", "변경|추가|서명|생성"],
    "confidence": 0.55,
    "evidence": "T1547.001 시작 항목의 변경이나 서명 미확인은 추가 점검 대상이다."
  }
];

const rules = PATTERNS.map(({ name, all, confidence }) => ({
  name, confidence, tests: all.map(expr => new RegExp(expr, 'u')),
}));

export function decide(alert) {
  const raw = alert?.rule?.description;
  const text = typeof raw === 'string' ? raw.slice(0, 1024).normalize('NFC').replace(/\s+/gu, ' ') : '';
  const match = rules.find(({ tests }) => tests.every(test => test.test(text)));
  if (!match) return { action: 'record', confidence: 0.1, reason: '지속 실행 패턴 불일치' };

  // 부정문이나 서명 미확인은 명확한 설치 증거가 아니다.
  const uncertain = /등록.{0,3}없|등록되지|추가되지|변경되지|실행되지|아닙니다|서명.{0,5}(미확인|모릅|확인되지)|오탐|취소/.test(text);
  const confidence = uncertain ? Math.min(match.confidence, 0.65) : match.confidence;
  const action = confidence >= 0.85 ? 'block' : confidence >= 0.5 ? 'alert' : 'record';
  return { action, confidence, reason: match.name };
}
