const API = 'https://sleep-analytics-api.3082554929.workers.dev';
const sidKey = 'sleep_analytics_session';
let sessionId = sessionStorage.getItem(sidKey);
if (!sessionId) {
  sessionId = crypto.randomUUID();
  sessionStorage.setItem(sidKey, sessionId);
}
const visitStarted = Date.now();
let clickSent = false;
function track(event, extra = {}) {
  const body = JSON.stringify({ sessionId, event, ...extra });
  fetch(`${API}/api/track`, {
    method: 'POST',
    mode: 'cors',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true
  }).catch(() => {});
}
track('page_view');
addEventListener('pointerdown', () => {
  if (clickSent) return;
  clickSent = true;
  track('click');
}, { passive: true });
function sendDuration() {
  const seconds = Math.max(0, Math.round((Date.now() - visitStarted) / 1000));
  track('page_end', { seconds });
}
addEventListener('pagehide', sendDuration, { once: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') sendDuration();
});
