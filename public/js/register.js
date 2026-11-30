import { api, saveSession, getToken } from './api.js';
import { renderNav, showAlert } from './ui.js';

renderNav();
if (getToken()) location.href = 'dashboard.html';

const form = document.getElementById('registerForm');
const msg = document.getElementById('msg');
const setErr = (id, text) => { document.getElementById(id).textContent = text; return !text; };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const password = form.password.value;
  const ok = [
    setErr('nameErr', name.length >= 2 ? '' : 'Name must be at least 2 characters'),
    setErr('emailErr', /^\S+@\S+\.\S+$/.test(email) ? '' : 'Enter a valid email'),
    setErr('passErr', password.length >= 6 ? '' : 'Password must be at least 6 characters'),
    setErr('confirmErr', password === form.confirm.value ? '' : 'Passwords do not match'),
  ].every(Boolean);
  if (!ok) return;

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  try {
    saveSession(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
    location.href = 'dashboard.html';
  } catch (err) {
    showAlert(msg, err.message);
    btn.disabled = false;
  }
});
