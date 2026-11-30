import { api } from './api.js';
import { renderNav, itemCard, showAlert } from './ui.js';

renderNav();

const form = document.getElementById('filterForm');
const grid = document.getElementById('items');
const pager = document.getElementById('pager');
const msg = document.getElementById('msg');
const title = document.getElementById('resultsTitle');
let page = 1;

async function loadCategories() {
  const { categories } = await api('/items/meta');
  const select = document.getElementById('category');
  categories.forEach((c) => select.add(new Option(c, c)));
}

async function loadItems() {
  const params = new URLSearchParams({ page, limit: 12 });
  ['search', 'type', 'category', 'location', 'sort'].forEach((id) => {
    const v = document.getElementById(id).value.trim();
    if (v) params.set(id, v);
  });
  const filtered = ['search', 'type', 'category', 'location'].some((id) => document.getElementById(id).value.trim());
  title.textContent = filtered ? 'Search results' : 'Recently reported items';

  try {
    showAlert(msg, '');
    grid.innerHTML = '<p class="empty">Loading…</p>';
    const { items, total, pages } = await api('/items?' + params);
    grid.innerHTML = items.length ? items.map(itemCard).join('') : '<p class="empty">No items match your search.</p>';
    pager.innerHTML = pages > 1
      ? `<button class="btn secondary sm" id="prev" ${page <= 1 ? 'disabled' : ''}>Previous</button>
         <span class="meta">Page ${page} of ${pages} (${total} items)</span>
         <button class="btn secondary sm" id="next" ${page >= pages ? 'disabled' : ''}>Next</button>`
      : '';
  } catch (err) {
    grid.innerHTML = '';
    showAlert(msg, err.message);
  }
}

form.addEventListener('submit', (e) => { e.preventDefault(); page = 1; loadItems(); });
form.addEventListener('reset', () => setTimeout(() => { page = 1; loadItems(); }));
pager.addEventListener('click', (e) => {
  if (e.target.id === 'prev') page--;
  else if (e.target.id === 'next') page++;
  else return;
  loadItems();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
// Instant filtering when dropdowns change
['type', 'category', 'sort'].forEach((id) => document.getElementById(id).addEventListener('change', () => { page = 1; loadItems(); }));

loadCategories().then(loadItems).catch((err) => showAlert(msg, err.message));
