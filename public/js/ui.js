import { getUser, logout, esc, fmtDate } from './api.js';

export function renderNav() {
  const user = getUser();
  const here = location.pathname.split('/').pop() || 'index.html';
  const link = (href, text) => `<a href="${href}" class="${here === href ? 'active' : ''}">${text}</a>`;
  const links = [link('index.html', 'Home'), link('report.html', 'Report Item')];
  if (user) {
    links.push(link('dashboard.html', 'My Dashboard'));
    if (user.role === 'admin') links.push(link('admin.html', 'Admin'));
    links.push(`<button id="logoutBtn" type="button">Logout (${esc(user.name.split(' ')[0])})</button>`);
  } else {
    links.push(link('login.html', 'Login'), link('register.html', 'Register'));
  }
  const header = document.getElementById('site-header');
  header.className = 'site-header';
  header.innerHTML = `<div class="container nav">
      <a class="brand" href="/">Campus <span>Lost &amp; Found</span></a>
      <nav class="nav-links" aria-label="Main navigation">${links.join('')}</nav>
    </div>`;
  document.getElementById('logoutBtn')?.addEventListener('click', logout);

  const footer = document.getElementById('site-footer');
  if (footer) footer.innerHTML = '<div class="container">&copy; 2026 Sai University &ndash; Web Technology &amp; Internet Programming Project</div>';
}

let toastTimer;
export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

export function showAlert(container, message, kind = 'error') {
  container.innerHTML = message ? `<div class="alert ${kind}" role="alert">${esc(message)}</div>` : '';
}

const ICON = { Electronics: '🔌', 'Books & Stationery': '📚', 'ID & Cards': '🪪', Clothing: '🧥', Accessories: '👓', Keys: '🔑', Bags: '🎒', Sports: '🏸', Other: '📦' };
export const iconFor = (cat) => ICON[cat] || '📦';

export function itemCard(item) {
  const thumb = item.image
    ? `<img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy">`
    : `<span aria-hidden="true">${iconFor(item.category)}</span>`;
  return `<a class="item-card" href="item.html?id=${esc(item._id)}">
    <div class="thumb">${thumb}</div>
    <div class="body">
      <span class="badge ${esc(item.type)}">${esc(item.type)}</span>
      <h3>${esc(item.title)}</h3>
      <div class="meta">${esc(item.category)}</div>
      <div class="meta">📍 ${esc(item.location)}</div>
      <div class="meta">🗓 ${fmtDate(item.date)}</div>
    </div></a>`;
}

export const badge = (text) => `<span class="badge ${esc(text)}">${esc(text)}</span>`;
