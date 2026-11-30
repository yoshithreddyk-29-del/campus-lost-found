import { api, requireLogin, esc, fmtDate } from './api.js';
import { renderNav, showAlert, toast, badge } from './ui.js';

renderNav();
if (!requireLogin()) throw new Error('redirecting');

const content = document.getElementById('tabContent');
const msg = document.getElementById('msg');
let tab = 'listings';

const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;

const views = {
  async listings() {
    const { items } = await api('/items/mine');
    if (!items.length) return '<p class="empty">You have not posted anything yet. <a href="report.html">Report an item</a></p>';
    return table(['Item', 'Type', 'Status', 'Date', 'Actions'], items.map((i) => `<tr>
      <td><a href="item.html?id=${esc(i._id)}">${esc(i.title)}</a></td><td>${badge(i.type)}</td><td>${badge(i.status)}</td><td>${fmtDate(i.date)}</td>
      <td><div class="actions">
        <a class="btn secondary sm" href="report.html?edit=${esc(i._id)}">Edit</a>
        ${i.status === 'closed' ? `<button class="btn sm" data-act="status" data-id="${esc(i._id)}" data-val="open">Reopen</button>`
          : i.status === 'open' ? `<button class="btn secondary sm" data-act="status" data-id="${esc(i._id)}" data-val="closed">Close</button>` : ''}
        <button class="btn danger sm" data-act="delete" data-id="${esc(i._id)}">Delete</button></div></td></tr>`));
  },
  async myclaims() {
    const { claims } = await api('/claims/mine');
    if (!claims.length) return '<p class="empty">You have not submitted any claims.</p>';
    return table(['Item', 'My message', 'Status', 'Submitted', ''], claims.map((c) => `<tr>
      <td>${c.item ? `<a href="item.html?id=${esc(c.item._id)}">${esc(c.item.title)}</a>` : '<em>deleted</em>'}</td>
      <td>${esc(c.message)}</td><td>${badge(c.status)}</td><td>${fmtDate(c.createdAt)}</td>
      <td>${c.status === 'pending' ? `<button class="btn danger sm" data-act="withdraw" data-id="${esc(c._id)}">Withdraw</button>` : ''}</td></tr>`));
  },
  async received() {
    const { claims } = await api('/claims/received');
    if (!claims.length) return '<p class="empty">No one has claimed your items yet.</p>';
    return table(['Item', 'Claimant', 'Message', 'Status', 'Actions'], claims.map((c) => `<tr>
      <td><a href="item.html?id=${esc(c.item?._id)}">${esc(c.item?.title)}</a></td>
      <td>${esc(c.claimant?.name)}<br><span class="meta">${esc(c.claimant?.email)}</span></td>
      <td>${esc(c.message)}</td><td>${badge(c.status)}</td>
      <td>${c.status === 'pending' ? `<div class="actions">
        <button class="btn success sm" data-act="review" data-id="${esc(c._id)}" data-val="approved">Approve</button>
        <button class="btn danger sm" data-act="review" data-id="${esc(c._id)}" data-val="rejected">Reject</button></div>` : ''}</td></tr>`));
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

content.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, id, val } = b.dataset;
  try {
    if (act === 'delete') { if (!confirm('Delete this listing?')) return; await api('/items/' + id, { method: 'DELETE' }); }
    if (act === 'status') { const fd = new FormData(); fd.append('status', val); await api('/items/' + id, { method: 'PUT', form: fd }); }
    if (act === 'withdraw') await api('/claims/' + id, { method: 'DELETE' });
    if (act === 'review') await api(`/claims/${id}/status`, { method: 'PATCH', body: { status: val } });
    toast('Done');
    render();
  } catch (err) { showAlert(msg, err.message); }
});

render();
