// Local export only: builds CSV/JSON text in the browser and saves it with a blob URL. No upload, no network.

import { provenance, savingOf, verdictOf } from './deals.js';

const cell = (value) => `"${String(value).replace(/"/g, '""')}"`;

export function csvFor(list) {
  const head = ['product', 'store', 'category', 'sale_usd', 'usual_usd', 'saved_usd', 'discount_pct', 'verdict', 'checked_utc', 'product_url', 'source'];
  const lines = list.map((d) => [d.product, d.store, d.category, d.salePrice, d.usualPrice, savingOf(d), d.discountPct, verdictOf(d).level, d.checkedAt, d.url, provenance].map(cell).join(','));
  return [head.join(','), ...lines].join('\r\n') + '\r\n';
}

export function jsonFor(list) {
  return JSON.stringify({
    board: 'The Price Ledger',
    checkedAt: list[0]?.checkedAt ?? null,
    source: provenance,
    count: list.length,
    deals: list.map((d) => ({ ...d, savedUsd: savingOf(d), verdict: verdictOf(d) })),
  }, null, 2) + '\n';
}

export function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
