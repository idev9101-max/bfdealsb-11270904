import { usd, esc } from './data.js';

export function priceDropSVG(deal, suffix = 'card') {
  const ratio = Math.max(0.02, Math.min(1, deal.salePrice / deal.usualPrice));
  const saleWidth = Math.round(320 * ratio * 10) / 10;
  const savedWidth = Math.round((320 - saleWidth) * 10) / 10;
  const gradientId = `drop-${deal.id}-${suffix}`;
  const label = `${deal.product}: usual ${usd(deal.usualPrice)}, sale ${usd(deal.salePrice)}, ${deal.discountPct} percent off`;
  return `<svg class="drop-svg" viewBox="0 0 320 48" role="img" aria-label="${esc(label)}" preserveAspectRatio="none">
    <defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ff7a42"/><stop offset="1" stop-color="#f6b23f"/>
    </linearGradient></defs>
    <text class="drop-label" x="0" y="8">USUAL ${usd(deal.usualPrice)}</text>
    <rect x="0" y="13" width="320" height="10" rx="5" fill="#302a23"/>
    <rect x="${saleWidth}" y="13" width="${savedWidth}" height="10" fill="#6a3526" opacity="0.75"/>
    <rect x="0" y="13" width="${saleWidth}" height="10" rx="5" fill="url(#${gradientId})"/>
    <line x1="${saleWidth}" y1="10" x2="${saleWidth}" y2="27" stroke="#ffe0a3" stroke-width="1.5"/>
    <polyline points="1,35 61,33 122,36 182,39 243,43 319,45" fill="none" stroke="#ff7a42" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="319" cy="45" r="2.4" fill="#ff7a42"/>
    <text class="drop-label" x="0" y="47">SALE ${usd(deal.salePrice)}</text>
    <text class="drop-cut" x="320" y="47" text-anchor="end">−${deal.discountPct}%</text>
  </svg>`;
}

export function sparkBars(list) {
  if (list.length === 0) return '<div class="spark-bars" aria-hidden="true"></div>';
  const bars = list.map((deal) => `<i style="height:${Math.max(12, Math.round((deal.discountPct / 70) * 100))}%"></i>`).join('');
  return `<div class="spark-bars" aria-hidden="true">${bars}</div>`;
}

export function countdownParts(target, now = Date.now()) {
  const remaining = Math.max(0, new Date(target).getTime() - now);
  const seconds = Math.floor(remaining / 1000);
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    ended: remaining === 0,
  };
}

export function countdownHTML(parts) {
  const cell = (value, unit) => `<span class="tick-cell"><b id="tick-${unit}">${String(value).padStart(2, '0')}</b><small>${unit}</small></span>`;
  return `${cell(parts.days, 'days')}<i>:</i>${cell(parts.hours, 'hrs')}<i>:</i>${cell(parts.minutes, 'min')}<i>:</i>${cell(parts.seconds, 'sec')}`;
}
