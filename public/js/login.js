import { api, saveSession, getToken } from './api.js';
import { renderNav, showAlert } from './ui.js';

renderNav();
if (getToken()) location.href = 'dashboard.html';

const form = document.getElementById('loginForm');
const msg = document.getElementById('msg');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.email.value.trim();
  const password = form.password.value;
  document.getElementById('emailErr').textContent = /^\S+@\S+\.\S+$/.test(email) ? '' : 'Enter a valid email';
  document.getElementById('passErr').textContent = password ? '' : 'Password is required';
  if (!/^\S+@\S+\.\S+$/.test(email) || !password) return;

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  try {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    saveSession(data);
    const next = new URLSearchParams(location.search).get('next');
    // only allow same-site relative redirects
    location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : 'dashboard.html';
  } catch (err) {
    showAlert(msg, err.message);
    btn.disabled = false;
  }
});
