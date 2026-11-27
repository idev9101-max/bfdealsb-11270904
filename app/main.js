// Router and event wiring. The board renders once; filters, sorting and the detail sheet update in place.

import { deals, selectDeals, statsOf } from './deals.js';
import { shell, statsHTML, chipsHTML, rowsHTML, emptyHTML, sheetHTML } from './ui.js';
import { csvFor, jsonFor, download } from './export.js';

const app = document.getElementById('app');
app.innerHTML = shell();

const el = (id) => document.getElementById(id);
const fields = { q: el('q'), cat: el('cat'), store: el('store'), min: el('min'), sort: el('sort') };
const state = { q: '', category: 'all', store: 'all', min: 0, sort: 'cut' };
let visible = [];
let previousFocus = null;

function renderResults() {
  visible = selectDeals(deals, state);
  el('rows').innerHTML = visible.length ? rowsHTML(visible) : emptyHTML();
  el('stats').innerHTML = statsHTML(statsOf(visible), deals);
  el('chips').innerHTML = chipsHTML(state, visible.length, deals.length);
  for (const button of document.querySelectorAll('[data-sort]')) {
    const key = button.dataset.sort;
    const active = state.sort === key || state.sort.startsWith(key);
    const descending = active && (key === 'name' ? state.sort === 'nameDesc' : state.sort !== 'priceAsc');
    button.closest('th').setAttribute('aria-sort', active ? (descending ? 'descending' : 'ascending') : 'none');
    button.classList.toggle('is-active', active);
  }
}

function reset() {
  Object.assign(state, { q: '', category: 'all', store: 'all', min: 0, sort: 'cut' });
  fields.q.value = '';
  fields.cat.value = 'all';
  fields.store.value = 'all';
  fields.min.value = '0';
  fields.sort.value = 'cut';
  renderResults();
  fields.q.focus();
}

function openSheet(id) {
  const deal = deals.find((d) => d.id === id);
  if (!deal) {
    location.hash = '#/';
    return;
  }
  if (el('sheet-host').hidden) previousFocus = document.activeElement;
  el('sheet-host').innerHTML = sheetHTML(deal);
  el('sheet-host').hidden = false;
  document.body.classList.add('locked');
  el('sheet-close').focus();
}

function closeSheet() {
  const host = el('sheet-host');
  if (host.hidden) return;
  host.hidden = true;
  host.innerHTML = '';
  document.body.classList.remove('locked');
  if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  previousFocus = null;
}

function route() {
  const hash = location.hash;
  const match = /^#\/deal\/([^/?]+)$/.exec(hash);
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.classList.toggle('is-current', link.dataset.nav === (hash === '#/method' ? 'method' : 'board'));
  });
  if (match) {
    const id = decodeURIComponent(match[1]);
    openSheet(id);
    document.title = `${deals.find((d) => d.id === id)?.product ?? 'Unknown deal'} | The Price Ledger`;
    return;
  }
  closeSheet();
  document.title = hash === '#/method' ? 'How we check | The Price Ledger' : 'The Price Ledger — Black Friday 2026';
  if (hash === '#/method') {
    const method = el('method');
    method.scrollIntoView({ block: 'start' });
    method.classList.add('flash');
  } else if (hash === '#/' || hash === '') {
    window.scrollTo(0, 0);
  }
}

fields.q.addEventListener('input', () => {
  state.q = fields.q.value;
  renderResults();
});
fields.q.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && fields.q.value !== '') {
    event.preventDefault();
    fields.q.value = '';
    state.q = '';
    renderResults();
  }
});
for (const [input, key] of [['cat', 'category'], ['store', 'store'], ['min', 'min'], ['sort', 'sort']]) {
  fields[input].addEventListener('change', () => {
    state[key] = key === 'min' ? Number(fields[input].value) : fields[input].value;
    renderResults();
  });
}
for (const [button, type] of [['csv', 'text/csv;charset=utf-8'], ['json', 'application/json;charset=utf-8']]) {
  el(button).addEventListener('click', () => {
    const name = type.startsWith('text/csv') ? 'price-ledger-view.csv' : 'price-ledger-view.json';
    download(name, type.startsWith('text/csv') ? csvFor(visible) : jsonFor(visible), type);
  });
}
el('board-table').addEventListener('click', (event) => {
  const button = event.target.closest('[data-sort]');
  if (!button) return;
  const key = button.dataset.sort;
  state.sort = key === 'name'
    ? (state.sort === 'nameAsc' ? 'nameDesc' : 'nameAsc')
    : key === 'price'
      ? (state.sort === 'priceAsc' ? 'priceDesc' : 'priceAsc')
      : key;
  fields.sort.value = state.sort;
  renderResults();
});
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-reset]')) reset();
});
document.addEventListener('keydown', (event) => {
  const host = el('sheet-host');
  if (host.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    location.hash = '#/';
    closeSheet();
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = [...host.querySelectorAll('button, a[href]')];
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});
window.addEventListener('hashchange', route);

window.__ledger = {
  state,
  deals,
  apply(patch) {
    Object.assign(state, patch);
    fields.q.value = state.q;
    fields.cat.value = state.category;
    fields.store.value = state.store;
    fields.min.value = String(state.min);
    fields.sort.value = state.sort;
    renderResults();
  },
};

renderResults();
route();
window.__shotReady = true;
