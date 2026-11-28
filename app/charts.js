import { usd, esc } from './data.js';
import { pathGeometry } from './editorial.js';

export function priceDropSVG(deal, suffix = 'card') {
  const ratio = Math.max(0.02, Math.min(1, deal.salePrice / deal.usualPrice));
  const saleWidth = Math.round(320 * ratio * 10) / 10;
  const savedWidth = Math.round((320 - saleWidth) * 10) / 10;
  const gradientId = `drop-${deal.id}-${suffix}`;
  const label = `${deal.product}: usual ${usd(deal.usualPrice)}, sale ${usd(deal.salePrice)}, ${deal.discountPct} percent off`;
  return `<svg class="drop-svg" viewBox="0 0 320 48" role="img" aria-label="${esc(label)}" preserveAspectRatio="none">
    <defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ff6a3d"/><stop offset="1" stop-color="#f6b23f"/>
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

export function historySVG(deal, suffix = 'card', detail = false) {
  const height = detail ? 140 : 54;
  const geom = pathGeometry(deal, 320, height, 10, height - 13);
  const bottom = height - 13;
  const line = geom.xy.map((point, index) => `${index ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const area = `${line} L320 ${bottom} L0 ${bottom} Z`;
  const first = geom.xy[0];
  const last = geom.xy[geom.xy.length - 1];
  const gradientId = `hist-${deal.id}-${suffix}`;
  const label = `${deal.product}: twelve-week price path from ${usd(geom.high)} high to ${usd(geom.low)} current low`;
  const grids = [80, 160, 240].map((x) => `<line x1="${x}" y1="12" x2="${x}" y2="${bottom}" stroke="#3a332c" stroke-width="0.6" stroke-dasharray="2 4"/>`).join('');
  const weekLabels = detail
    ? `<text class="hist-week" x="0" y="${height - 2}">WEEK 1</text><text class="hist-week" x="160" y="${height - 2}" text-anchor="middle">WEEK 6</text><text class="hist-week" x="320" y="${height - 2}" text-anchor="end">NOW</text>`
    : '';
  return `<svg class="history-svg${detail ? ' is-detail' : ''}" viewBox="0 0 320 ${height}" role="img" aria-label="${esc(label)}" preserveAspectRatio="none">
    <defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f6b23f" stop-opacity="0.34"/><stop offset="1" stop-color="#f6b23f" stop-opacity="0"/>
    </linearGradient></defs>
    ${grids}
    <line x1="0" y1="${last.y.toFixed(1)}" x2="320" y2="${last.y.toFixed(1)}" stroke="#7a4d32" stroke-width="0.8" stroke-dasharray="3 4"/>
    <path d="${area}" fill="url(#${gradientId})"/>
    <path d="${line}" fill="none" stroke="#f6b23f" stroke-width="${detail ? 2 : 1.6}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${first.x.toFixed(1)}" cy="${first.y.toFixed(1)}" r="${detail ? 3.4 : 2.6}" fill="none" stroke="#e9d6bb" stroke-width="1.3"/>
    <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="${detail ? 4 : 3}" fill="#ff6a3d" stroke="#ffd9a1" stroke-width="1"/>
    <text class="hist-label" x="2" y="8">HIGH ${usd(geom.high)}</text>
    <text class="hist-now" x="318" y="8" text-anchor="end">${detail ? 'CURRENT ' : ''}${usd(geom.low)}</text>
    ${weekLabels}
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
