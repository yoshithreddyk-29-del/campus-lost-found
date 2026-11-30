// Shared API + session helpers (ES module)
const TOKEN_KEY = 'lf_token';
const USER_KEY = 'lf_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
};
export function saveSession({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
export function logout() {
  clearSession();
  location.href = '/';
}

// Redirects to login when the user is not signed in (client-side protected pages)
export function requireLogin(role) {
  const user = getUser();
  if (!getToken() || !user) {
    location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search);
    return false;
  }
  if (role && user.role !== role) {
    location.href = '/';
    return false;
  }
  return true;
}

// Wrapper around fetch(): adds the JWT, parses JSON, throws Error(message) on failure
export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form; // FormData -> browser sets the multipart boundary
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }

  const res = await fetch('/api' + path, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) { clearSession(); location.href = '/login.html'; }
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

// Escape user-supplied text before putting it in innerHTML (prevents XSS)
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
