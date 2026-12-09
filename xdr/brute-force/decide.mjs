const PATTERNS = Object.freeze({
  repeated: 'repeated-login-failures',
  spraying: 'suspected-password-spraying',
});

export function decide(alert) {
  const rule = alert?.rule;
  const data = alert?.data;
  const description = typeof rule?.description === 'string' ? rule.description : '';
  const level = Number(rule?.level);
  const count = Number(data?.count);
  const accounts = Number(data?.accounts);
  const hasSource = typeof data?.srcip === 'string' && data.srcip.trim() !== '';
  const tagged = Array.isArray(rule?.mitre) && rule.mitre.some(
    id => typeof id === 'string' && /^T1110(?:\.\d{3})?$/.test(id)
  );

  const failure = /실패|failed|failure/i.test(description);
  const laterSuccess = /뒤에 성공|뒤 성공|이후 성공|followed by success/i.test(description);
  const samePassword = /같은 비밀번호|same password/i.test(description);
  const multipleAccounts = accounts >= 5 || /\d+\s*개.*계정|계정\s*\d+\s*개|여러 계정|multiple accounts/i.test(description);
  const reason = samePassword || multipleAccounts ? PATTERNS.spraying : PATTERNS.repeated;
  let confidence = 0.1;

  if (tagged && hasSource && !laterSuccess && (failure || samePassword)) {
    if (level >= 10 && samePassword && multipleAccounts) {
      confidence = 0.95;
    } else if (level >= 10 && failure && count >= 30) {
      confidence = 0.9;
    } else {
      confidence = 0.65;
    }
  } else if (tagged && failure) {
    confidence = 0.55;
  }

  const action = confidence >= 0.85 ? 'block' : confidence >= 0.5 ? 'alert' : 'record';
  return { action, confidence, reason };
}