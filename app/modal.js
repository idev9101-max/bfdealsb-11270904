import { usd, esc, timeParts, snapshotName } from './data.js';
import { verdictOf, savingOf, scoreOf } from './scoring.js';
import { priceDropSVG } from './charts.js';

let previousFocus = null;

export function modalHTML(deal) {
  const verdict = verdictOf(deal);
  const checked = timeParts(deal.checkedAt);
  return `<div class="scrim" data-scrim>
    <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-head">
        <div><p class="kicker">Price record · ${esc(deal.id.toUpperCase())} · ${esc(deal.category)}</p><h2 id="sheet-title">${esc(deal.product)}</h2></div>
        <button type="button" id="sheet-close" aria-label="Close deal detail">Close <span aria-hidden="true">✕</span></button>
      </div>
      <div class="sheet-verdict">
        <span class="verdict-chip v-${verdict.key}"><i></i><b>${esc(verdict.label.toUpperCase())}</b><small>${verdict.score}</small></span>
        <span>${esc(verdict.note)} · score ${verdict.score}/100</span>
      </div>
      <div class="figures">
        <div><span>Sale price</span><b>${usd(deal.salePrice)}</b></div>
        <div><span>Usual price</span><s>${usd(deal.usualPrice)}</s></div>
        <div><span>You save</span><b class="hot">${usd(savingOf(deal))}</b></div>
        <div><span>Discount</span><b class="hot">${deal.discountPct}%</b></div>
      </div>
      <div class="sheet-chart">
        <div class="chart-head"><strong>Price-drop visual</strong><span>Sale as a share of the checked usual price</span></div>
        ${priceDropSVG(deal, 'detail')}
        <p>${esc(verdict.reason)} · signal score ${Math.round(scoreOf(deal))}</p>
      </div>
      <dl class="fact-grid">
        <dt>Store</dt><dd>${esc(deal.store)}</dd>
        <dt>Category</dt><dd>${esc(deal.category)}</dd>
        <dt>Checked</dt><dd>${esc(checked.full)}</dd>
        <dt>Record</dt><dd>${esc(deal.id.toUpperCase())}</dd>
        <dt>Snapshot</dt><dd>${esc(snapshotName)}</dd>
        <dt>Product URL</dt><dd class="fact-url">${esc(deal.url)}</dd>
      </dl>
      <a class="retailer-link" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">Open product at ${esc(deal.store)} <span aria-hidden="true">↗</span></a>
      <p class="sheet-note">The retailer link opens in a new tab and is not fetched by this offline board. Prices and stock can change after ${esc(checked.full)}.</p>
      <p class="sheet-note">Verdicts compare the size of the documented cut only; they are not product reviews.</p>
    </section>
  </div>`;
}

export function openModal(host, deal) {
  if (!host.hidden) closeModal(host);
  previousFocus = document.activeElement;
  host.innerHTML = modalHTML(deal);
  host.hidden = false;
  document.body.classList.add('modal-open');
  host.querySelector('#sheet-close').focus();
}

export function closeModal(host) {
  if (host.hidden) return;
  host.hidden = true;
  host.innerHTML = '';
  document.body.classList.remove('modal-open');
  if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  previousFocus = null;
}

export function focusables(host) {
  return [...host.querySelectorAll('button, a[href], [tabindex="0"]')];
}
