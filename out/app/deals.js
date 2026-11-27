// Deal logic: the honest real-deal score, filtering, sorting and snapshot statistics.

import { deals, checkedAt, provenance } from './data.js';
import { usd } from './format.js';

export { deals, checkedAt, provenance };

export const savingOf = (d) => d.usualPrice - d.salePrice;

// Discount depth plus a capped cash bonus: $25 saved is worth one point, capped at 30 points.
export const scoreOf = (d) => d.discountPct + Math.min(savingOf(d) / 25, 30);

export function verdictOf(d) {
  const score = scoreOf(d);
  const level = score >= 65 ? 'Exceptional' : score >= 40 ? 'Strong' : score >= 25 ? 'Fair' : 'Modest';
  return { level, key: level.toLowerCase(), score: Math.round(score), reason: `${d.discountPct}% off, ${usd(savingOf(d))} below usual` };
}

export const categories = [...new Set(deals.map((d) => d.category))].sort();
export const stores = [...new Set(deals.map((d) => d.store))].sort();

export const SORTS = [
  { id: 'cut', label: 'Biggest cut' },
  { id: 'save', label: 'Most dollars saved' },
  { id: 'priceAsc', label: 'Lowest sale price' },
  { id: 'priceDesc', label: 'Highest sale price' },
  { id: 'nameAsc', label: 'Name A–Z' },
  { id: 'nameDesc', label: 'Name Z–A' },
];

const byId = (a, b) => a.id.localeCompare(b.id);
const comparators = {
  cut: (a, b) => b.discountPct - a.discountPct || savingOf(b) - savingOf(a) || byId(a, b),
  save: (a, b) => savingOf(b) - savingOf(a) || b.discountPct - a.discountPct || byId(a, b),
  priceAsc: (a, b) => a.salePrice - b.salePrice || byId(a, b),
  priceDesc: (a, b) => b.salePrice - a.salePrice || byId(a, b),
  nameAsc: (a, b) => a.product.localeCompare(b.product) || byId(a, b),
  nameDesc: (a, b) => b.product.localeCompare(a.product) || byId(a, b),
};

export function selectDeals(list, state) {
  const query = state.q.trim().toLowerCase();
  return list
    .filter((d) => (query === '' || d.product.toLowerCase().includes(query))
      && (state.category === 'all' || d.category === state.category)
      && (state.store === 'all' || d.store === state.store)
      && d.discountPct >= state.min)
    .sort(comparators[state.sort] ?? comparators.cut);
}

export function statsOf(list) {
  const savings = list.map(savingOf);
  return {
    count: list.length,
    total: deals.length,
    avg: list.length === 0 ? 0 : Math.round(list.reduce((sum, d) => sum + d.discountPct, 0) / list.length),
    biggest: savings.length === 0 ? 0 : Math.max(...savings),
  };
}
