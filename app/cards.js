import { deals, checkedAt, cyberMondayEndsAt, snapshotName, usd, esc, timeParts } from './data.js';
import { verdictOf, savingOf, computedDropOf } from './scoring.js';
import { categories, stores, SORTS } from './filters.js';
import { countdownParts, countdownHTML, sparkBars, historySVG } from './charts.js';
import { categoryHeat, editorialOf, leaderboard, shortNameOf, storeCountOf, topSignal } from './editorial.js';

const stamp = timeParts(checkedAt);
const hero = topSignal();
const heroVoice = editorialOf(hero);
const heatLabels = {
  'Home & Kitchen': 'HOME / KIT',
  'Home & Cleaning': 'HOME / CLN',
  'TV & Displays': 'TV / DISPLAY',
  Accessories: 'ACCESSORY',
  Computers: 'COMPUTERS',
  Phones: 'PHONES',
  Wearables: 'WEARABLES',
  Audio: 'AUDIO',
};

const ICON_PATHS = {
  Audio: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4" height="7" rx="1.5"/><rect x="17.5" y="13" width="4" height="7" rx="1.5"/>',
  Accessories: '<rect x="7" y="3" width="10" height="9" rx="2"/><path d="M10 12v3m4-3v3M9 18h6v3H9zM8 6h2"/>',
  Phones: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M10 5h4"/><circle cx="12" cy="19" r=".9"/>',
  'TV & Displays': '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M9 21h6m-3-4v4"/>',
  Wearables: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7V3h6v4m-6 10v4h6v-4"/>',
  Computers: '<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 19h20"/>',
  'Home & Cleaning': '<circle cx="12" cy="13" r="5"/><path d="M12 2v3m0 16v2M2 13h3m14 0h3M5 6l2 2m10 10 2 2M19 6l-2 2M7 18l-2 2"/>',
  'Home & Kitchen': '<path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M16 10h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2"/>',
};

export function categoryIcon(category) {
  return `<svg class="category-svg" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[category] ?? ICON_PATHS.Accessories}</svg>`;
}

function filterButton(kind, value, label, active) {
  return `<button type="button" class="chip-btn${active ? ' is-active' : ''}" data-${kind}="${esc(value)}" aria-pressed="${active}">${esc(label)}</button>`;
}

function wireItems() {
  return leaderboard(6)
    .map((deal) => `<span class="wire-item"><b>−${deal.discountPct}%</b> ${esc(shortNameOf(deal))} <i>${usd(savingOf(deal))} off</i><em>·</em></span>`)
    .join('');
}

function leaderboardHTML() {
  const top = leaderboard(5);
  const ceiling = savingOf(top[0]) || 1;
  const rows = top.map((deal, index) => `<tr data-open="${esc(deal.id)}" tabindex="0" aria-label="Open full record for ${esc(deal.product)}">
    <td class="rank-num">${String(index + 1).padStart(2, '0')}</td>
    <td class="rank-name"><b>${esc(shortNameOf(deal))}</b><small>${esc(deal.store)} · −${deal.discountPct}%</small><span class="rank-bar" style="--pct:${Math.max(6, Math.round((savingOf(deal) / ceiling) * 100))}%"></span></td>
    <td class="rank-save">${usd(savingOf(deal))}</td>
  </tr>`).join('');
  return `<aside class="leaderboard" aria-label="Price-drop leaderboard">
    <div class="board-head"><div><p class="kicker">02 / The leaderboard</p><h2>Biggest dollar cuts</h2></div><span>Usual − sale</span></div>
    <table><thead><tr><th scope="col">#</th><th scope="col">Record / cut</th><th scope="col">Saved</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="board-foot">Computed from the checked prices. <a href="#/method">See the method →</a></p>
  </aside>`;
}

function heatHTML() {
  const cells = categoryHeat().map((row) => `<div class="heat-cell" style="--heat:${Math.max(8, Math.round((row.avg / 55) * 100))}" title="${esc(row.category)}: ${row.avg}% average cut across ${row.count} records">
    <b>${esc(heatLabels[row.category] ?? row.category.toUpperCase())}</b><span>${row.avg}%<i>${row.count}</i></span><i class="heat-fill"></i>
  </div>`).join('');
  return `<section class="heat-strip wrap" aria-label="Category heat by average discount">
    <div class="heat-label"><b>Category heat</b><span>AVG CUT / N</span></div>
    <div class="heat-cells">${cells}</div>
  </section>`;
}

function spotlightHTML() {
  return `<article class="spotlight" data-open="${esc(hero.id)}" tabindex="0" aria-label="Deal of the hour: ${esc(hero.product)}">
    <div class="spotlight-copy">
      <p class="kicker">01 / Deal of the hour · ${esc(hero.id.toUpperCase())}</p>
      <h2 class="spotlight-title">${esc(heroVoice.headline)}</h2>
      <p class="spotlight-product">${esc(hero.product)} <span>·</span> ${esc(hero.store)}</p>
      <div class="spotlight-figures">
        <b class="spotlight-price">${usd(hero.salePrice)}</b>
        <s>${usd(hero.usualPrice)}</s>
        <span class="spotlight-cut">−${hero.discountPct}%</span>
        <span class="spotlight-save">${usd(savingOf(hero))} OFF</span>
      </div>
      <p class="spotlight-line">${esc(heroVoice.line)}</p>
      <a class="spotlight-cta" href="#/deal/${esc(hero.id)}" data-open="${esc(hero.id)}">Read the full record <span aria-hidden="true">↗</span></a>
    </div>
    <div class="hero-art" aria-hidden="true">
      <span class="art-ghost">${hero.discountPct}</span>
      <span class="art-halo"></span>
      <span class="art-ring"></span>
      <span class="chair-art"><i class="chair-head"></i><i class="chair-back"></i><i class="chair-seat"></i><i class="chair-arm"></i><i class="chair-base"></i><i class="chair-foot"></i></span>
      <span class="art-caption">CSS PRODUCT STUDY · ZERO-GRAVITY SILHOUETTE</span>
    </div>
    <span class="spotlight-corner"><small>SIGNAL</small><b>${verdictOf(hero).score}</b><small>/ 100</small></span>
  </article>`;
}

export function shell() {
  const sortOptions = SORTS.map((sort) => `<option value="${sort.id}">${esc(sort.label)}</option>`).join('');
  const categoryChips = [['all', 'All categories'], ...categories.map((category) => [category, category])]
    .map(([value, label]) => filterButton('category', value, label, value === 'all')).join('');
  const storeChips = [['all', 'All stores'], ...stores.map((store) => [store, store])]
    .map(([value, label]) => filterButton('store', value, label, value === 'all')).join('');
  const wire = wireItems();

  return `
  <a class="skip-link" href="#board">Skip to deal board</a>
  <div class="wire" aria-label="Deal wire: deepest recorded cuts in this snapshot">
    <span class="wire-tag"><i aria-hidden="true"></i>THE WIRE</span>
    <div class="wire-window"><div class="wire-track"><span class="wire-set">${wire}</span><span class="wire-set" aria-hidden="true">${wire}</span></div></div>
    <span class="wire-stamp">${esc(stamp.short)}</span>
  </div>
  <header class="masthead">
    <div class="mastrow wrap">
      <div class="identity">
        <p class="kicker">Issue 04 · Black Friday 2026 · Independent price desk</p>
        <h1 class="brand"><span>FRIDAY</span><em>LEDGER</em><i aria-hidden="true"></i></h1>
      </div>
      <nav class="mastnav" aria-label="Primary">
        <button type="button" id="board-link">The board</button>
        <button type="button" id="method-link">Method</button>
      </nav>
      <div class="ticker" aria-label="Countdown to the end of Cyber Monday">
        <span class="ticker-label">Cyber Monday closes in</span>
        <div class="ticker-clock">${countdownHTML(countdownParts(cyberMondayEndsAt))}</div>
      </div>
    </div>
  </header>
  <div class="snapshot-bar">
    <div class="wrap snapshot-inner">
      <span class="live-dot" aria-hidden="true"></span>
      <strong>${esc(snapshotName)}</strong>
      <span>${deals.length} checked records · one clock · ${esc(stamp.full)}</span>
      <span class="offline-mark">Offline by design · no live price calls</span>
    </div>
  </div>
  <section class="stats wrap" id="stats" aria-label="Snapshot statistics"></section>
  <main class="wrap" id="board">
    <section class="lead" aria-label="Editor lead and price-drop leaderboard">
      ${spotlightHTML()}
      ${leaderboardHTML()}
    </section>
    ${heatHTML()}
    <section class="control-deck" aria-label="Filter and sort the deal board">
      <div class="deck-top">
        <label class="field search-field" for="search">
          <span>Search the board <kbd>/</kbd></span>
          <input id="search" type="search" placeholder="Pixel, robot, chair, Best Buy…" autocomplete="off" spellcheck="false">
        </label>
        <label class="field range-field" for="min-cut">
          <span>Minimum discount <output id="min-value">0%+</output></span>
          <input id="min-cut" type="range" min="0" max="70" step="1" value="0">
          <span class="range-ticks" aria-hidden="true"><i>0</i><i>20</i><i>40</i><i>60</i><i>70%</i></span>
        </label>
        <label class="field sort-field" for="sort">
          <span>Sort by</span>
          <select id="sort">${sortOptions}</select>
        </label>
        <div class="export-field">
          <span>Export view</span>
          <div class="export-buttons">
            <button type="button" id="export-csv">CSV ↓</button>
            <button type="button" id="export-json">JSON ↓</button>
          </div>
        </div>
      </div>
      <div class="chip-groups">
        <div class="chip-group" role="group" aria-label="Filter by category"><span class="chip-label">Category</span>${categoryChips}</div>
        <div class="chip-group" role="group" aria-label="Filter by store"><span class="chip-label">Store</span>${storeChips}</div>
      </div>
    </section>
    <div class="results-head">
      <div>
        <p class="kicker">03 / The signal board</p>
        <h2>Verified cuts, ranked by depth</h2>
      </div>
      <div class="results-actions"><strong id="result-count">${deals.length} of ${deals.length} records shown</strong><button type="button" id="reset" disabled>Reset filters</button></div>
    </div>
    <section class="deal-grid" id="grid" aria-label="Deal cards"></section>
    <section class="method" id="method" tabindex="-1" aria-labelledby="method-title">
      <div class="method-head">
        <p class="kicker">04 / The fine print</p>
        <h2 id="method-title">How the signal is built</h2>
        <p>Every card is a static record checked at ${esc(stamp.full)}. Nothing on this page requests a live price.</p>
      </div>
      <div class="method-grid">
        <article><h3><span>01</span> Source of truth</h3><p>All ${deals.length} product names, stores, links, sale prices, usual prices, discount percentages and categories are transcribed unchanged from the supplied Black Friday 2026 seed file. Every row carries the same UTC check time.</p></article>
        <article><h3><span>02</span> Score and verdict</h3><p>The score is the discount percentage plus one point for each $25 saved, capped at 30 bonus points. A score of 62 or more is <b>Exceptional</b>, 38 to 61 is <b>Strong</b>, and below 38 is <b>Fair</b>. Verdicts measure the size of the cut, not product quality.</p></article>
        <article><h3><span>03</span> Reading the trace</h3><p>The twelve-week price trace is a deterministic reference curve anchored to the checked usual and sale prices; high and low markers are those checked anchors. It is a visual aid, not a retailer price feed. Retailer links open in a new tab; confirm the price before paying.</p></article>
      </div>
    </section>
  </main>
  <footer class="footer wrap"><span>Friday Ledger · an independent, offline price desk.</span><span>${deals.length} snapshots · ${esc(stamp.full)} · no retailer is affiliated with this page.</span></footer>
  <div id="modal-host" hidden></div>`;
}

export function statsHTML(stats, list) {
  const biggestDeal = list.reduce((best, deal) => (savingOf(deal) > savingOf(best) ? deal : best), list[0] ?? null);
  return `
  <article class="stat stat-count"><span>Records in view</span><b>${stats.count}<small>/${stats.total}</small></b><em>of the checked snapshot</em></article>
  <article class="stat stat-avg"><span>Average cut</span><b>${stats.avg}<small>%</small></b><em>range ${stats.minCut}–${stats.maxCut}%</em>${sparkBars(list)}</article>
  <article class="stat stat-big"><span>Biggest saving</span><b>${usd(stats.biggest)}</b><em>${biggestDeal ? `${esc(shortNameOf(biggestDeal))} · ${biggestDeal.id.toUpperCase()}` : 'no matching record'}</em></article>
  <article class="stat stat-total"><span>Total dollars off</span><b>${usd(stats.totalSavings)}</b><em>sale subtracted from usual</em></article>`;
}

export function cardHTML(deal, index) {
  const verdict = verdictOf(deal);
  const voice = editorialOf(deal);
  const checked = timeParts(deal.checkedAt);
  return `<article class="deal-card" data-open="${esc(deal.id)}" tabindex="0" role="button" aria-label="Open full record for ${esc(deal.product)}">
    <div class="card-top">
      <span class="record-id">${String(index + 1).padStart(2, '0')} <i>/</i> ${deal.id.toUpperCase()}</span>
      <span class="card-micro">${computedDropOf(deal).toFixed(1)}% computed</span>
      <span class="icon-box">${categoryIcon(deal.category)}</span>
    </div>
    <div class="card-title-row">
      <strong class="cut-badge">−${deal.discountPct}%</strong>
      <h3 class="card-title"><a href="#/deal/${esc(deal.id)}" data-open="${esc(deal.id)}">${esc(deal.product)}</a></h3>
    </div>
    <div class="card-meta"><span class="store-pill">${esc(deal.store)}</span><span>${esc(deal.category)}</span><span class="store-count">${storeCountOf(deal)} in board</span></div>
    <div class="price-row">
      <div><span class="price-label">Sale now</span><b class="sale-price">${usd(deal.salePrice)}</b></div>
      <div class="usual-price"><span>Usual</span><s>${usd(deal.usualPrice)}</s><em>save ${usd(savingOf(deal))}</em></div>
    </div>
    <div class="card-trace"><span class="trace-title">12-WEEK TRACE <i>high → current</i></span><div class="trace-svg">${historySVG(deal, 'card')}</div></div>
    <p class="card-voice">${esc(voice.line)}</p>
    <div class="card-foot">
      <span class="verdict-chip v-${verdict.key}"><i></i><b>${esc(verdict.label.toUpperCase())}</b><small>${verdict.score}</small></span>
      <span class="card-checked">${esc(checked.short)}</span>
      <span class="open-link">Full record <b aria-hidden="true">→</b></span>
    </div>
  </article>`;
}

export function gridHTML(list) {
  if (!list.length) {
    return `<div class="empty-state"><b>No matching records</b><p>Loosen a chip, lower the discount floor or clear the search.</p><button type="button" id="empty-reset">Clear all filters</button></div>`;
  }
  return list.map((deal, index) => cardHTML(deal, index)).join('');
}
