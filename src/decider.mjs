export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered', 'step_up_required', 'resource_zone']);

// Only the engine's fixture carries synthetic risk signals. Never read browser headers.
function fixtureRisk({ signals, recentEvents }) {
  if (signals?.source !== 'judge_fixture') return null;
  const { hour, network } = signals;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23
      || !['usual', 'unusual'].includes(network)
      || !Array.isArray(recentEvents) || recentEvents.length > 12
      || !recentEvents.every(event => typeof event?.kind === 'string'
        && Number.isSafeInteger(event.ageSeconds) && event.ageSeconds >= 0
        && Number.isSafeInteger(event.count) && event.count >= 0)) return null;
  return hour < 6 && network === 'unusual'
    && recentEvents.some(event => event.kind === 'risk_signal'
      && event.ageSeconds <= 60 && event.count >= 20);
}

export async function decide(request) {
  const response = {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision: 'deny',
    reasonCode: 'device_not_registered',
    ruleIds: ['device_registered'],
  };
  if (!registered(request.deviceRegistered)) return response;

  const signedIn = typeof request.subjectId === 'string' && request.subjectId.trim().length > 0;
  if (!signedIn || !readableResource(request)) {
    return { ...response, reasonCode: 'starter_not_ready', ruleIds: ['starter.deny', 'resource_zone'] };
  }
  response.ruleIds.push('resource_zone');
  const risk = fixtureRisk(request);
  if (risk === true) {
    const { verified, authAgeSeconds } = request.stepUp ?? {};
    const checked = verified === true && Number.isInteger(authAgeSeconds)
      && authAgeSeconds >= 0 && authAgeSeconds <= 900;
    const ruleIds = [...response.ruleIds, 'step_up_required'];
    if (!checked) {
      return { ...response, decision: 'step_up', reasonCode: 'step_up_required', ruleIds };
    }
    return { ...response, decision: 'allow', reasonCode: 'approved', ruleIds };
  }
  // Unknown signals leave the existing device and route policy in effect.
  return { ...response, decision: 'allow', reasonCode: 'approved' };
}

// Engine paths omit the external /api prefix. Never treat a query as a route.
function readableResource({ service, method, route, path, queryLength }) {
  if (method !== 'GET' || typeof path !== 'string' || queryLength !== 0) return false;
  if (service !== 'notes' && service !== 'notices') return false;
  const base = '/' + service;
  if (service === 'notices' && path === base && route === 'GET ' + base) return true;
  if (route !== 'GET ' + base + '/:id' || !path.startsWith(base + '/')) return false;
  const id = path.slice(base.length + 1);
  return id.length > 0 && !/[/?#%\\\s\p{Cc}]/u.test(id)
    && !['.', '..', 'export', 'admin'].includes(id.toLowerCase());
}

export function registered(value) { return value === true; }
