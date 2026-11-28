import { usd, esc, timeParts, snapshotName } from './data.js';
import { verdictOf, savingOf, scoreOf, breakdownOf, computedDropOf } from './scoring.js';
import { historySVG, priceDropSVG } from './charts.js';
import { editorialOf, storeCountOf } from './editorial.js';

let previousFocus = null;

export function modalHTML(deal) {
  const verdict = verdictOf(deal);
  const voice = editorialOf(deal);
  const breakdown = breakdownOf(deal);
  const checked = timeParts(deal.checkedAt);
  return `<div class="scrim" data-scrim>
    <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <header class="sheet-head">
        <div>
          <p class="kicker">Price record · ${esc(deal.id.toUpperCase())} · ${esc(deal.category)}</p>
          <h2 id="sheet-title">${esc(deal.product)}</h2>
          <p class="sheet-deck">${esc(voice.headline)}</p>
        </div>
        <button type="button" id="sheet-close" aria-label="Close deal detail">Close <span aria-hidden="true">✕</span></button>
      </header>
      <div class="sheet-body">
        <div class="sheet-main">
          <div class="sheet-verdict">
            <span class="verdict-chip v-${verdict.key}"><i></i><b>${esc(verdict.label.toUpperCase())}</b><small>${verdict.score}</small></span>
            <p>${esc(voice.line)}</p>
          </div>
          <div class="figures">
            <div><span>Sale price</span><b>${usd(deal.salePrice)}</b></div>
            <div><span>Usual price</span><s>${usd(deal.usualPrice)}</s></div>
            <div><span>You save</span><b class="hot">${usd(savingOf(deal))}</b></div>
            <div><span>Discount</span><b class="hot">${deal.discountPct}%</b></div>
          </div>
          <div class="sheet-chart">
            <div class="chart-head"><strong>Price path · 12-week reference</strong><span>High and low markers are checked anchors</span></div>
            ${historySVG(deal, 'detail', true)}
            <p>${esc(breakdown.formula)} · computed drop ${computedDropOf(deal).toFixed(1)}%</p>
          </div>
          <div class="sheet-take">
            <p class="kicker">The take</p>
            <p>${esc(voice.line)} <b>${esc(deal.store)}</b> is the checked seller; ${storeCountOf(deal)} records from this store are in the snapshot.</p>
          </div>
        </div>
        <aside class="sheet-rail">
          <div class="rail-block">
            <h3>Signal breakdown <small>/ 100</small></h3>
            <div class="score-line"><b>${breakdown.total}</b><span>${esc(verdict.label)}</span></div>
            <dl class="breakdown-list">
              <div><dt>Discount points</dt><dd>+${breakdown.cutPoints}</dd><i style="--pct:${Math.min(100, breakdown.cutPoints)}%"></i></div>
              <div><dt>Savings bonus</dt><dd>+${breakdown.savePoints}${breakdown.capped ? ' cap' : ''}</dd><i style="--pct:${Math.min(100, (breakdown.savePoints / 30) * 100)}%"></i></div>
              <div class="breakdown-total"><dt>Total signal</dt><dd>${breakdown.total}</dd></div>
            </dl>
          </div>
          <div class="rail-block rail-compare">
            <h3>Usual vs sale</h3>
            ${priceDropSVG(deal, 'detail')}
          </div>
          <dl class="fact-grid">
            <dt>Store</dt><dd>${esc(deal.store)} · ${storeCountOf(deal)} records in board</dd>
            <dt>Category</dt><dd>${esc(deal.category)}</dd>
            <dt>Checked</dt><dd>${esc(checked.full)}</dd>
            <dt>Record</dt><dd>${esc(deal.id.toUpperCase())} · score ${Math.round(scoreOf(deal))}</dd>
            <dt>Snapshot</dt><dd>${esc(snapshotName)}</dd>
            <dt>Product URL</dt><dd class="fact-url">${esc(deal.url)}</dd>
          </dl>
          <a class="retailer-link" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">Open product at ${esc(deal.store)} <span aria-hidden="true">↗</span></a>
          <p class="sheet-note">The retailer link opens in a new tab and is not fetched by this offline board. Prices and stock can change after ${esc(checked.full)}.</p>
          <p class="sheet-note">Verdicts compare the size of the documented cut only; they are not product reviews.</p>
        </aside>
      </div>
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
