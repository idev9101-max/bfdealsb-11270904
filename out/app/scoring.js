import { deals, usd } from './data.js';

export const savingOf = (deal) => deal.usualPrice - deal.salePrice;

export const scoreOf = (deal) => deal.discountPct + Math.min(savingOf(deal) / 25, 30);

export const computedDropOf = (deal) => Math.round((1 - deal.salePrice / deal.usualPrice) * 1000) / 10;

export function breakdownOf(deal) {
  const cutPoints = deal.discountPct;
  const rawSavePoints = savingOf(deal) / 25;
  const savePoints = Math.round(Math.min(rawSavePoints, 30) * 10) / 10;
  return {
    cutPoints,
    savePoints,
    capped: rawSavePoints > 30,
    total: Math.round(scoreOf(deal)),
    formula: `1 − (${usd(deal.salePrice)} ÷ ${usd(deal.usualPrice)}) = ${computedDropOf(deal)}%`,
  };
}

export const verdictStyles = {
  exceptional: { label: 'Exceptional', note: 'Deep cut with meaningful dollars saved' },
  strong: { label: 'Strong', note: 'Clear reduction against the checked usual price' },
  fair: { label: 'Fair', note: 'A modest reduction, worth comparing' },
};

export function verdictOf(deal) {
  const score = scoreOf(deal);
  const key = score >= 62 ? 'exceptional' : score >= 38 ? 'strong' : 'fair';
  return {
    key,
    label: verdictStyles[key].label,
    note: verdictStyles[key].note,
    score: Math.round(score),
    reason: `${deal.discountPct}% off · ${usd(savingOf(deal))} below usual`,
  };
}

export function statsOf(visible, total = deals.length) {
  const savings = visible.map(savingOf);
  return {
    count: visible.length,
    total,
    avg: visible.length ? Math.round(visible.reduce((sum, deal) => sum + deal.discountPct, 0) / visible.length) : 0,
    biggest: savings.length ? Math.max(...savings) : 0,
    totalSavings: savings.reduce((sum, value) => sum + value, 0),
    minCut: visible.length ? Math.min(...visible.map((deal) => deal.discountPct)) : 0,
    maxCut: visible.length ? Math.max(...visible.map((deal) => deal.discountPct)) : 0,
  };
}
