import { api, requireLogin, esc, fmtDate } from './api.js';
import { renderNav, showAlert, toast } from './ui.js';

renderNav();
if (!requireLogin()) throw new Error('redirecting');

const form = document.getElementById('itemForm');
const msg = document.getElementById('msg');
const dupBox = document.getElementById('dupBox');
const params = new URLSearchParams(location.search);
const editId = params.get('edit');
const today = new Date().toISOString().slice(0, 10);
form.date.max = today;
form.date.value = today;

if (['lost', 'found'].includes(params.get('type'))) form.type.value = params.get('type');

async function init() {
  const { categories } = await api('/items/meta');
  categories.forEach((c) => form.category.add(new Option(c, c)));

  if (editId) {
    document.getElementById('formTitle').textContent = 'Edit listing';
    document.getElementById('submitBtn').textContent = 'Save changes';
    const { item } = await api('/items/' + editId);
    form.type.value = item.type;
    form.title.value = item.title;
    form.category.value = item.category;
    form.description.value = item.description;
    form.location.value = item.location;
    form.date.value = item.date.slice(0, 10);
  }
}

// ---- Custom feature: duplicate-item alert ----
let dupTimer;
async function checkDuplicates() {
  const title = form.title.value.trim();
  if (title.length < 3) { dupBox.innerHTML = ''; return; }
  const q = new URLSearchParams({ title, type: form.type.value });
  if (form.category.value) q.set('category', form.category.value);
  if (editId) q.set('exclude', editId);
  try {
    const { matches } = await api('/items/duplicates?' + q);
    dupBox.innerHTML = matches.length
      ? `<div class="alert warn"><strong>Similar listings already exist:</strong><ul>${matches
          .map((m) => `<li><a href="item.html?id=${esc(m._id)}" target="_blank" rel="noopener">${esc(m.title)}</a>
              (${esc(m.type)}, ${esc(m.location)}, ${fmtDate(m.date)}) &ndash; <em>${esc(m.relation)}</em></li>`).join('')}</ul></div>`
      : '';
  } catch { dupBox.innerHTML = ''; }
}
const scheduleDupCheck = () => { clearTimeout(dupTimer); dupTimer = setTimeout(checkDuplicates, 400); };
form.title.addEventListener('input', scheduleDupCheck);
form.category.addEventListener('change', scheduleDupCheck);
form.addEventListener('change', (e) => { if (e.target.name === 'type') scheduleDupCheck(); });

function validate() {
  const rules = {
    title: (v) => (v.length >= 3 ? '' : 'Item name must be at least 3 characters'),
    category: (v) => (v ? '' : 'Choose a category'),
    description: (v) => (v.length >= 10 ? '' : 'Description must be at least 10 characters'),
    location: (v) => (v ? '' : 'Location is required'),
    date: (v) => (!v ? 'Date is required' : v > today ? 'Date cannot be in the future' : ''),
  };
  let ok = true;
  for (const [field, rule] of Object.entries(rules)) {
    const err = rule(form[field].value.trim());
    document.getElementById(field + 'Err').textContent = err;
    if (err) ok = false;
  }
  const file = form.image.files[0];
  let imgErr = '';
  if (file && file.size > 2 * 1024 * 1024) imgErr = 'Image must be 2 MB or smaller';
  document.getElementById('imageErr').textContent = imgErr;
  return ok && !imgErr;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validate()) return;
  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  try {
    const fd = new FormData(form);
    if (!form.image.files[0]) fd.delete('image');
    const { item } = await api(editId ? '/items/' + editId : '/items', { method: editId ? 'PUT' : 'POST', form: fd });
    toast(editId ? 'Listing updated' : 'Report submitted');
    setTimeout(() => (location.href = 'item.html?id=' + item._id), 600);
  } catch (err) {
    showAlert(msg, err.message);
    btn.disabled = false;
  }
});

init().catch((err) => showAlert(msg, err.message));
