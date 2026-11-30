// Backend URL.
// - Opened via the Express server (http://localhost:3000): same origin, no base needed.
// - Opened separately (e.g. VS Code Live Server on :5500): talks to http://localhost:3000.
// Override anytime by setting window.API_BASE before this file loads.
const API_BASE = window.API_BASE !== undefined
  ? window.API_BASE
  : (location.port === '3000' ? '' : 'http://localhost:3000');

async function apiRequest(method, url, body) {
  const res = await fetch(API_BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const api = {
  get: (url) => apiRequest('GET', url),
  post: (url, body) => apiRequest('POST', url, body || {})
};
