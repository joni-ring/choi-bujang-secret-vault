const WINDOW_MS = 10 * 60 * 1000;
const READ_LIMIT = 120;

// Keep only the verified pseudonym and timestamps for this batch.
function groupReads(events) {
  const groups = new Map();
  for (const event of events) {
    if (event?.method !== 'GET') continue;
    const subject = event.identity?.sub;
    const at = event.at;
    if (typeof subject !== 'string' || !subject.trim() || typeof at !== 'string') continue;
    const time = Date.parse(at);
    if (!Number.isFinite(time)) continue;
    if (!groups.has(subject)) groups.set(subject, []);
    groups.get(subject).push(time);
  }
  return groups;
}

export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');
  for (const [subject, times] of groupReads(events)) {
    if (times.length <= READ_LIMIT) continue;
    times.sort((a, b) => a - b);
    // The endpoints of each consecutive set of 121 reads define its shortest window.
    for (let end = READ_LIMIT; end < times.length; end++) {
      if (times[end] - times[end - READ_LIMIT] <= WINDOW_MS) {
        return { action: 'propose_revocation', reasonCode: 'burst_read', subject };
      }
    }
  }
  return { action: 'observe' };
}
