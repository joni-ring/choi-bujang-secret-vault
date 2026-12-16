export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered']);

export async function decide(request) {
  const response = {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision: 'deny',
    reasonCode: 'device_not_registered',
    ruleIds: ['device_registered'],
  };
  if (request.deviceRegistered !== true) return response;

  const signedIn = typeof request.subjectId === 'string' && request.subjectId.trim().length > 0;
  const readNotes = request.service === 'notes' && request.method === 'GET'
    && typeof request.path === 'string'
    && ((request.route === 'GET /notes' && request.path === '/notes')
      || (request.route === 'GET /notes/:id' && /^\/notes\/[a-zA-Z0-9_-]+$/u.test(request.path)));

  if (!signedIn || !readNotes) {
    return { ...response, reasonCode: 'starter_not_ready', ruleIds: ['starter.deny'] };
  }
  return { ...response, decision: 'allow', reasonCode: 'approved' };
}
