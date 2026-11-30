import { api, requireLogin, esc, fmtDate } from './api.js';
import { renderNav, showAlert, toast, badge } from './ui.js';

renderNav();
if (!requireLogin('admin')) throw new Error('redirecting');

const msg = document.getElementById('msg');
const content = document.getElementById('tabContent');
let tab = 'items';

// ---- Custom feature: dashboard charts (pure CSS/DOM bar charts, no external library) ----
function chart(title, data) {
  const max = Math.max(1, ...Object.values(data));
  const box = document.createElement('div');
  box.className = 'panel';
  const h = document.createElement('h3');
  h.textContent = title;
  box.appendChild(h);
  const entries = Object.entries(data);
  if (!entries.length) box.insertAdjacentHTML('beforeend', '<p class="empty">No data</p>');
  entries.forEach(([label, value]) => {
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `<span>${esc(label)}</span><div class="bar-track"><div class="bar-fill"></div></div><strong>${value}</strong>`;
    box.appendChild(row);
    requestAnimationFrame(() => { row.querySelector('.bar-fill').style.width = (value / max) * 100 + '%'; });
  });
  return box;
}

async function loadStats() {
  const s = await api('/admin/stats');
  document.getElementById('stats').innerHTML = [['Users', s.totals.users], ['Listings', s.totals.items], ['Claims', s.totals.claims],
    ['Lost', s.itemsByType.lost || 0], ['Found', s.itemsByType.found || 0], ['Pending claims', s.claimsByStatus.pending || 0]]
    .map(([l, n]) => `<div class="stat"><div class="num">${n}</div><div class="meta">${l}</div></div>`).join('');
  const charts = document.getElementById('charts');
  charts.replaceChildren(chart('Listings by status', s.itemsByStatus), chart('Listings by category', s.itemsByCategory), chart('Claims by status', s.claimsByStatus));
}

const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;

const views = {
  async items() {
    const { items } = await api('/admin/items');
    return table(['Item', 'Type', 'Posted by', 'Status', 'Date', 'Actions'], items.map((i) => `<tr>
      <td><a href="item.html?id=${esc(i._id)}">${esc(i.title)}</a></td><td>${badge(i.type)}</td><td>${esc(i.owner?.name)}</td>
      <td><select data-act="itemStatus" data-id="${esc(i._id)}" aria-label="Status">
        ${['open', 'claimed', 'closed'].map((s) => `<option value="${s}" ${s === i.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
      <td>${fmtDate(i.date)}</td><td><button class="btn danger sm" data-act="delItem" data-id="${esc(i._id)}">Delete</button></td></tr>`));
  },
  async claims() {
    const { claims } = await api('/admin/claims');
    return table(['Item', 'Claimant', 'Message', 'Status', 'Actions'], claims.map((c) => `<tr>
      <td>${esc(c.item?.title || 'deleted')}</td><td>${esc(c.claimant?.name)}</td><td>${esc(c.message)}</td><td>${badge(c.status)}</td>
      <td>${c.status === 'pending' ? `<div class="actions">
        <button class="btn success sm" data-act="review" data-id="${esc(c._id)}" data-val="approved">Approve</button>
        <button class="btn danger sm" data-act="review" data-id="${esc(c._id)}" data-val="rejected">Reject</button></div>` : ''}</td></tr>`));
  },
  async users() {
    const { users } = await api('/admin/users');
    return table(['Name', 'Email', 'Role', 'Joined'], users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td>${fmtDate(u.createdAt)}</td></tr>`));
  },
};

async function render() {
  content.innerHTML = '<p class="empty">Loading…</p>';
  try { content.innerHTML = await views[tab](); } catch (err) { content.innerHTML = ''; showAlert(msg, err.message); }
}

document.querySelector('.tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  tab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('active', x === b));
  render();
});

content.addEventListener('change', async (e) => {
  if (e.target.dataset.act !== 'itemStatus') return;
  try {
    await api(`/admin/items/${e.target.dataset.id}/status`, { method: 'PATCH', body: { status: e.target.value } });
    toast('Status updated'); loadStats();
  } catch (err) { showAlert(msg, err.message); }
});

content.addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const { act, id, val } = b.dataset;
  try {
    if (act === 'delItem') { if (!confirm('Delete this listing and its claims?')) return; await api('/items/' + id, { method: 'DELETE' }); }
    if (act === 'review') await api(`/claims/${id}/status`, { method: 'PATCH', body: { status: val } });
    toast('Done'); render(); loadStats();
  } catch (err) { showAlert(msg, err.message); }
});

loadStats().catch((err) => showAlert(msg, err.message));
render();
