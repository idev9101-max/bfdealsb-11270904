import { deals, cyberMondayEndsAt } from './data.js';
import { statsOf } from './scoring.js';
import { initialState, selectDeals, activeFilterCount } from './filters.js';
import { countdownParts } from './charts.js';
import { shell, statsHTML, gridHTML } from './cards.js';
import { openModal, closeModal, focusables } from './modal.js';
import { csvFor, jsonFor, download } from './export.js';

const app = document.getElementById('app');
app.innerHTML = shell();

const el = (id) => document.getElementById(id);
const modalHost = el('modal-host');
const fields = {
  search: el('search'),
  minCut: el('min-cut'),
  minValue: el('min-value'),
  sort: el('sort'),
  reset: el('reset'),
};
const grid = el('grid');

let state = initialState();
let visible = [];

function syncControls() {
  fields.search.value = state.q;
  fields.minCut.value = String(state.min);
  fields.minCut.style.setProperty('--fill', `${Math.round((state.min / Number(fields.minCut.max)) * 100)}%`);
  fields.minValue.textContent = `${state.min}%+`;
  fields.sort.value = state.sort;
  fields.reset.disabled = activeFilterCount(state) === 0;
  for (const button of document.querySelectorAll('[data-category]')) {
    const active = button.dataset.category === state.category;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  for (const button of document.querySelectorAll('[data-store]')) {
    const active = button.dataset.store === state.store;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function render() {
  visible = selectDeals(state);
  grid.innerHTML = gridHTML(visible);
  el('stats').innerHTML = statsHTML(statsOf(visible, deals.length), deals);
  el('result-count').textContent = `${visible.length} of ${deals.length} records shown`;
  syncControls();
}

function resetFilters() {
  state = initialState();
  render();
  fields.search.focus();
}

function route() {
  const hash = location.hash;
  const match = /^#\/deal\/([^/?]+)$/.exec(hash);
  const wasOpen = !modalHost.hidden;
  if (match) {
    const deal = deals.find((item) => item.id === decodeURIComponent(match[1]));
    if (!deal) {
      location.hash = '#/';
      return;
    }
    openModal(modalHost, deal);
    document.title = `${deal.product} · Friday Ledger`;
    return;
  }
  closeModal(modalHost);
  document.title = 'Friday Ledger · Black Friday 2026 deal board';
  if (wasOpen && hash === '#/') return;
  if (hash === '#/method') {
    const method = el('method');
    method.scrollIntoView({ block: 'start' });
    method.classList.add('flash');
    setTimeout(() => method.classList.remove('flash'), 1200);
  } else if (hash === '#/' || hash === '') {
    window.scrollTo(0, 0);
  }
}

function updateCountdown() {
  const parts = countdownParts(cyberMondayEndsAt);
  for (const unit of ['days', 'hours', 'minutes', 'seconds']) {
    const node = el(`tick-${unit}`);
    if (node) node.textContent = String(parts[unit]).padStart(2, '0');
  }
  const label = document.querySelector('.ticker-label');
  if (label) label.textContent = parts.ended ? 'Cyber Monday has closed' : 'Cyber Monday closes in';
}

function exportView(kind) {
  const csv = kind === 'csv';
  download(csv ? 'friday-ledger-view.csv' : 'friday-ledger-view.json',
    csv ? csvFor(visible) : jsonFor(visible),
    csv ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8');
}

fields.search.addEventListener('input', () => {
  state.q = fields.search.value;
  render();
});

fields.search.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.q) {
    state.q = '';
    render();
  }
});

document.addEventListener('click', (event) => {
  const featured = event.target.closest('.leaderboard tr[data-open], .spotlight[data-open]');
  if (featured && !event.target.closest('a')) {
    location.hash = `#/deal/${featured.dataset.open}`;
    return;
  }
  const categoryButton = event.target.closest('[data-category]');
  if (categoryButton) {
    const value = categoryButton.dataset.category;
    state.category = state.category === value ? 'all' : value;
    render();
    return;
  }
  const storeButton = event.target.closest('[data-store]');
  if (storeButton) {
    const value = storeButton.dataset.store;
    state.store = state.store === value ? 'all' : value;
    render();
    return;
  }
  if (event.target.closest('#reset') || event.target.closest('#empty-reset')) resetFilters();
  if (event.target.closest('#board-link')) location.hash = '#/';
  if (event.target.closest('#method-link')) location.hash = '#/method';
  if (event.target.closest('#export-csv')) exportView('csv');
  if (event.target.closest('#export-json')) exportView('json');
  if (event.target.closest('#sheet-close') || event.target.matches('[data-scrim]')) {
    location.hash = '#/';
    closeModal(modalHost);
  }
});

fields.minCut.addEventListener('input', () => {
  state.min = Number(fields.minCut.value);
  render();
});

fields.sort.addEventListener('change', () => {
  state.sort = fields.sort.value;
  render();
});

grid.addEventListener('click', (event) => {
  const openTarget = event.target.closest('[data-open]');
  if (openTarget && !event.target.closest('a')) location.hash = `#/deal/${openTarget.dataset.open}`;
});

grid.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const card = event.target.closest('.deal-card[data-open]');
  if (!card) return;
  event.preventDefault();
  location.hash = `#/deal/${card.dataset.open}`;
});

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && modalHost.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
    event.preventDefault();
    fields.search.focus();
    fields.search.select();
    return;
  }
  if (modalHost.hidden) {
    if (event.key === 'Enter' || event.key === ' ') {
      const featured = event.target.closest('.leaderboard tr[data-open], .spotlight[data-open]');
      if (featured) {
        event.preventDefault();
        location.hash = `#/deal/${featured.dataset.open}`;
      }
    }
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    location.hash = '#/';
    closeModal(modalHost);
    return;
  }
  if (event.key !== 'Tab') return;
  const items = focusables(modalHost);
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

window.addEventListener('hashchange', route);

window.__desk = {
  deals,
  get state() { return { ...state }; },
  get visible() { return visible; },
  stats() { return statsOf(visible, deals.length); },
  apply(patch) {
    state = { ...state, ...patch };
    render();
  },
  reset: resetFilters,
  open(id) { location.hash = `#/deal/${id}`; },
  close() { location.hash = '#/'; closeModal(modalHost); },
  isModalOpen() { return !modalHost.hidden; },
  exportText(kind) { return kind === 'csv' ? csvFor(visible) : jsonFor(visible); },
  fireExport(kind) { exportView(kind); },
  countdown() { return countdownParts(cyberMondayEndsAt); },
};

render();
route();
updateCountdown();
setInterval(updateCountdown, 1000);
window.__ready = true;
