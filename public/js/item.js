import { api, getUser, esc, fmtDate } from './api.js';
import { renderNav, showAlert, toast, iconFor, badge } from './ui.js';

renderNav();
const id = new URLSearchParams(location.search).get('id');
const msg = document.getElementById('msg');
const view = document.getElementById('itemView');
const claimSection = document.getElementById('claimSection');
const ownerClaims = document.getElementById('ownerClaims');
const user = getUser();
let item;

async function load() {
  if (!id) return showAlert(msg, 'No item selected');
  try {
    ({ item } = await api('/items/' + id));
  } catch (err) { return showAlert(msg, err.message); }

  document.title = item.title + ' | Campus Lost & Found';
  const photo = item.image ? `<img src="${esc(item.image)}" alt="${esc(item.title)}">` : `<span aria-hidden="true">${iconFor(item.category)}</span>`;
  view.innerHTML = `<div class="panel detail">
    <div class="photo">${photo}</div>
    <div>
      ${badge(item.type)} ${badge(item.status)}
      <h2>${esc(item.title)}</h2>
      <p>${esc(item.description)}</p>
      <dl>
        <dt>Category</dt><dd>${esc(item.category)}</dd>
        <dt>Location</dt><dd>${esc(item.location)}</dd>
        <dt>Date</dt><dd>${fmtDate(item.date)}</dd>
        <dt>Posted by</dt><dd>${esc(item.owner?.name || 'Unknown')}</dd>
      </dl>
      <div id="ownerActions" class="actions"></div>
    </div></div>`;

  const isOwner = user && item.owner && item.owner._id === user.id;
  const isAdmin = user && user.role === 'admin';
  if (isOwner || isAdmin) {
    document.getElementById('ownerActions').innerHTML =
      `<a class="btn secondary sm" href="report.html?edit=${esc(item._id)}">Edit</a>
       <button class="btn danger sm" id="delBtn">Delete</button>`;
    document.getElementById('delBtn').addEventListener('click', deleteItem);
    loadOwnerClaims();
  }
  renderClaimForm(isOwner);
}

function renderClaimForm(isOwner) {
  claimSection.innerHTML = '';
  if (isOwner || item.status !== 'open') return;
  if (!user) {
    claimSection.innerHTML = `<div class="panel"><p><a href="login.html?next=${encodeURIComponent(location.pathname + location.search)}">Log in</a> to submit a claim for this item.</p></div>`;
    return;
  }
  claimSection.innerHTML = `<div class="panel form-wide"><h3>${item.type === 'found' ? 'Is this your item?' : 'Did you find this item?'}</h3>
    <div id="claimMsg"></div>
    <form id="claimForm" novalidate>
      <div class="field"><label for="claimText">Explain how you can prove ${item.type === 'found' ? 'ownership' : 'you found it'}</label>
        <textarea id="claimText" maxlength="500"></textarea><div class="error" id="claimErr"></div></div>
      <button class="btn" type="submit">Submit claim</button>
    </form></div>`;
  document.getElementById('claimForm').addEventListener('submit', submitClaim);
}

async function submitClaim(e) {
  e.preventDefault();
  const message = document.getElementById('claimText').value.trim();
  const err = document.getElementById('claimErr');
  if (message.length < 10) { err.textContent = 'Please write at least 10 characters'; return; }
  err.textContent = '';
  try {
    await api('/claims', { method: 'POST', body: { itemId: item._id, message } });
    toast('Claim submitted');
    claimSection.innerHTML = '<div class="alert ok">Your claim was submitted. Track it from your dashboard.</div>';
  } catch (ex) { showAlert(document.getElementById('claimMsg'), ex.message); }
}

async function deleteItem() {
  if (!confirm('Delete this listing permanently?')) return;
  try {
    await api('/items/' + item._id, { method: 'DELETE' });
    location.href = 'dashboard.html';
  } catch (err) { showAlert(msg, err.message); }
}

async function loadOwnerClaims() {
  try {
    const { claims } = await api(`/items/${item._id}/claims`);
    ownerClaims.innerHTML = `<h3>Claims on this item (${claims.length})</h3>` + (claims.length
      ? `<div class="table-wrap"><table><thead><tr><th>Claimant</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>
          ${claims.map((c) => `<tr><td>${esc(c.claimant?.name)}<br><span class="meta">${esc(c.claimant?.email)}</span></td>
            <td>${esc(c.message)}</td><td>${badge(c.status)}</td>
            <td>${c.status === 'pending' ? `<div class="actions">
              <button class="btn success sm" data-claim="${esc(c._id)}" data-status="approved">Approve</button>
              <button class="btn danger sm" data-claim="${esc(c._id)}" data-status="rejected">Reject</button></div>` : ''}</td></tr>`).join('')}
          </tbody></table></div>`
      : '<p class="empty">No claims yet.</p>');
  } catch (err) { showAlert(msg, err.message); }
}

ownerClaims.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-claim]');
  if (!btn) return;
  try {
    await api(`/claims/${btn.dataset.claim}/status`, { method: 'PATCH', body: { status: btn.dataset.status } });
    toast('Claim ' + btn.dataset.status);
    load();
  } catch (err) { showAlert(msg, err.message); }
});

load();
