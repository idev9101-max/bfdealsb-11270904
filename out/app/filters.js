import { deals } from './data.js';
import { savingOf, scoreOf } from './scoring.js';

export const categories = [...new Set(deals.map((deal) => deal.category))].sort();
export const stores = [...new Set(deals.map((deal) => deal.store))].sort();

export const SORTS = [
  { id: 'cut', label: 'Deepest cut' },
  { id: 'score', label: 'Signal score' },
  { id: 'save', label: 'Most dollars saved' },
  { id: 'priceAsc', label: 'Lowest price' },
  { id: 'priceDesc', label: 'Highest price' },
  { id: 'nameAsc', label: 'Name A–Z' },
  { id: 'nameDesc', label: 'Name Z–A' },
];

export function initialState() {
  return { q: '', category: 'all', store: 'all', min: 0, sort: 'cut' };
}

const byId = (a, b) => a.id.localeCompare(b.id);

const comparators = {
  cut: (a, b) => b.discountPct - a.discountPct || savingOf(b) - savingOf(a) || byId(a, b),
  score: (a, b) => scoreOf(b) - scoreOf(a) || b.discountPct - a.discountPct || byId(a, b),
  save: (a, b) => savingOf(b) - savingOf(a) || b.discountPct - a.discountPct || byId(a, b),
  priceAsc: (a, b) => a.salePrice - b.salePrice || byId(a, b),
  priceDesc: (a, b) => b.salePrice - a.salePrice || byId(a, b),
  nameAsc: (a, b) => a.product.localeCompare(b.product) || byId(a, b),
  nameDesc: (a, b) => b.product.localeCompare(a.product) || byId(a, b),
};

export function matchesSearch(deal, query) {
  if (!query) return true;
  const haystack = `${deal.product} ${deal.store} ${deal.category} ${deal.id}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((term) => haystack.includes(term));
}

export function selectDeals(state) {
  return deals
    .filter((deal) => matchesSearch(deal, state.q.trim())
      && (state.category === 'all' || deal.category === state.category)
      && (state.store === 'all' || deal.store === state.store)
      && deal.discountPct >= state.min)
    .sort(comparators[state.sort] ?? comparators.cut);
}

export function activeFilterCount(state) {
  return Number(state.q.trim() !== '') + Number(state.category !== 'all') + Number(state.store !== 'all') + Number(state.min > 0) + Number(state.sort !== 'cut');
}
