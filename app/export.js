import { snapshotName } from './data.js';
import { savingOf, verdictOf } from './scoring.js';

const cell = (value) => `"${String(value).replace(/"/g, '""')}"`;

export function csvFor(list) {
  const header = ['record', 'product', 'store', 'category', 'sale_usd', 'usual_usd', 'saved_usd', 'discount_pct', 'verdict', 'checked_utc', 'product_url', 'snapshot'];
  const lines = list.map((deal) => [
    deal.id, deal.product, deal.store, deal.category, deal.salePrice, deal.usualPrice,
    savingOf(deal), deal.discountPct, verdictOf(deal).label, deal.checkedAt, deal.url, snapshotName,
  ].map(cell).join(','));
  return `${header.join(',')}\r\n${lines.join('\r\n')}${lines.length ? '\r\n' : ''}`;
}

export function jsonFor(list) {
  return `${JSON.stringify({
    board: 'Friday Ledger',
    snapshot: snapshotName,
    count: list.length,
    deals: list.map((deal) => ({
      ...deal,
      savedUsd: savingOf(deal),
      verdict: verdictOf(deal),
    })),
  }, null, 2)}\n`;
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
