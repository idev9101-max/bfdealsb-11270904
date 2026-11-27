// Page markup. Every value coming from the data is escaped before it reaches the document.

import { esc, usd, dateParts } from './format.js';
import { verdictOf, savingOf, deals, checkedAt, provenance, categories, stores, SORTS } from './deals.js';
import { categoryIcon, ribbon } from './visuals.js';

const checked = dateParts(checkedAt);

const options = (values, selected, allLabel) => `<option value="all"${selected === 'all' ? ' selected' : ''}>${esc(allLabel)}</option>`
  + values.map((value) => `<option value="${esc(value)}"${selected === value ? ' selected' : ''}>${esc(value)}</option>`).join('');

export function shell() {
  return `
<header class="masthead wrap">
  <div class="mastrow">
    <div class="identity">
      <div class="kicker">Independent price desk · Edition BF/26</div>
      <h1 class="brand">The Price <em>Ledger</em></h1>
      <div class="tagline">Black Friday 2026 · a checked, offline comparison board</div>
    </div>
    <nav class="nav" aria-label="Primary">
      <a href="#/" data-nav="board">The board</a>
      <a href="#/method" data-nav="method">How we check</a>
      <span class="nav-time">SNAPSHOT ${esc(checked.full)}</span>
    </nav>
  </div>
</header>
<section class="stats wrap" id="stats" aria-label="Board statistics"></section>
<main class="wrap" id="board">
  <div class="section-head">
    <h2>The verified board</h2>
    <p>26 price checks, one timestamp, no live requests. Sort, narrow and export the snapshot below.</p>
  </div>
  <div class="chips" id="chips" aria-live="polite"></div>
  <section class="filters" aria-label="Filter and sort deals">
    <label class="f-search" for="q"><span>Search product names</span><input id="q" type="search" placeholder="Pixel, robot, chair…" autocomplete="off" spellcheck="false"></label>
    <label for="cat"><span>Category</span><select id="cat">${options(categories, 'all', 'All categories')}</select></label>
    <label for="store"><span>Store</span><select id="store">${options(stores, 'all', 'All stores')}</select></label>
    <label for="min"><span>Minimum cut</span><select id="min"><option value="0" selected>Any cut</option><option value="20">20% and up</option><option value="30">30% and up</option><option value="40">40% and up</option><option value="50">50% and up</option><option value="60">60% and up</option></select></label>
    <label for="sort"><span>Sort by</span><select id="sort">${SORTS.map((s) => `<option value="${s.id}">${esc(s.label)}</option>`).join('')}</select></label>
    <div class="export"><span>Export view</span><div class="export-row"><button id="csv" type="button" title="Download the deals currently shown as CSV">CSV ↓</button><button id="json" type="button" title="Download the deals currently shown as JSON">JSON ↓</button></div></div>
  </section>
  <div class="table-wrap" id="board-table">
    <table class="board-table">
      <thead><tr>
        <th scope="col" class="c-rank">NO.</th>
        <th scope="col" class="c-product"><button type="button" data-sort="name">DEAL <span aria-hidden="true">↕</span></button></th>
        <th scope="col" class="c-store">STORE</th>
        <th scope="col" class="c-price"><button type="button" data-sort="price">SALE <span aria-hidden="true">↕</span></button></th>
        <th scope="col" class="c-was">USUAL</th>
        <th scope="col" class="c-save"><button type="button" data-sort="save">SAVED <span aria-hidden="true">↕</span></button></th>
        <th scope="col" class="c-cut"><button type="button" data-sort="cut">CUT <span aria-hidden="true">↕</span></button></th>
        <th scope="col" class="c-verdict">REAL-DEAL SIGNAL</th>
        <th scope="col" class="c-check">CHECKED</th>
      </tr></thead>
      <tbody id="rows"></tbody>
    </table>
  </div>
  <section class="method" id="method" tabindex="-1" aria-labelledby="method-title">
    <div class="method-head">
      <span class="kicker">The fine print</span>
      <h2 id="method-title">How a price earns its signal</h2>
      <p>Every figure on this board comes from ${esc(provenance)}, checked in one pass at ${esc(checked.full)}. The board is a snapshot, not a live price feed.</p>
    </div>
    <div class="method-grid">
      <article><h3><span>01</span> Where the numbers came from</h3><p>26 product prices were read from ${esc(provenance)}. Each line keeps the published product name, store, product link, sale price, reference usual price and discount percentage. All rows share one check time: ${esc(checked.day)}, ${esc(checked.time)}. Nothing is fetched or updated when you use this page.</p></article>
      <article><h3><span>02</span> What “real deal” means here</h3><p>The signal scores the size of the cut, not the quality of the product: discount percentage plus one point for every $25 saved, capped at 30 points. Exceptional is 65 or more, strong 40–64, fair 25–39, modest below 25. The line under each label gives the exact maths, for example “68% off, $2,700 below usual”.</p></article>
      <article><h3><span>03</span> What it cannot tell you</h3><p>Prices change without notice, stock can vanish, and a store link may land on a different colour or capacity. “Usual price” is the reference published in the checked coverage, not our own long-term price history. We make no claim that an item is good value beyond the size of its documented cut — confirm the price at the store before paying.</p></article>
    </div>
  </section>
</main>
<footer class="wrap footer"><span>The Price Ledger — an independent, offline price board.</span><span>26 snapshots · ${esc(checked.full)} · no retailer is affiliated with this page.</span></footer>
<div id="sheet-host" hidden></div>`;
}

export function statsHTML(stats, all) {
  const cuts = all.map((d) => d.discountPct);
  return `
  <div class="stat"><span>Deals in view</span><b>${stats.count}<small> / ${stats.total}</small></b></div>
  <div class="stat"><span>Average cut</span><b>${stats.avg}<small>%</small></b></div>
  <div class="stat"><span>Biggest saving</span><b>${usd(stats.biggest)}</b></div>
  <div class="stat stat-chart"><span>Cut spread · ${Math.min(...cuts)}% to ${Math.max(...cuts)}%</span>${ribbon(all, Math.max(...cuts))}</div>`;
}

export function chipsHTML(state, shown, total) {
  const chip = (key, value) => `<span class="chip"><b>${key}</b> ${esc(value)}</span>`;
  return `<div class="chip-row">
    ${chip('SHOWING', `${shown} of ${total}`)}
    ${chip('SEARCH', state.q ? `“${state.q}”` : 'all products')}
    ${chip('CATEGORY', state.category === 'all' ? 'all' : state.category)}
    ${chip('STORE', state.store === 'all' ? 'all' : state.store)}
    ${chip('MIN CUT', `${state.min}%+`)}
    ${chip('SORT', SORTS.find((s) => s.id === state.sort)?.label ?? 'Biggest cut')}
  </div><button type="button" class="reset" data-reset>Reset filters</button>`;
}

export function rowsHTML(list) {
  return list.map((d, index) => {
    const v = verdictOf(d);
    const t = dateParts(d.checkedAt);
    return `<tr class="deal-row">
      <td class="c-rank" data-label="NO.">${String(index + 1).padStart(2, '0')}</td>
      <td class="c-product" data-label="DEAL"><span class="ico">${categoryIcon(d.category)}</span><span class="pname"><a href="#/deal/${esc(d.id)}">${esc(d.product)}</a><small>${esc(d.category)}</small></span></td>
      <td class="c-store" data-label="STORE"><span class="pill"><i></i>${esc(d.store)}</span></td>
      <td class="c-price" data-label="SALE">${usd(d.salePrice)}</td>
      <td class="c-was" data-label="USUAL">${usd(d.usualPrice)}</td>
      <td class="c-save" data-label="SAVED">${usd(savingOf(d))}</td>
      <td class="c-cut" data-label="CUT">${d.discountPct}%</td>
      <td class="c-verdict" data-label="SIGNAL"><span class="verdict v-${v.key}"><span class="vmark"></span><span><b>${esc(v.level.toUpperCase())}</b><small>${esc(v.reason)}</small></span></span></td>
      <td class="c-check" data-label="CHECKED">${esc(t.day)}<small>${esc(t.time)}</small></td>
    </tr>`;
  }).join('');
}

export function emptyHTML() {
  return `<tr><td class="empty" colspan="9">No checked deal matches these filters. <button type="button" data-reset>Clear all filters</button></td></tr>`;
}

export function sheetHTML(d) {
  const v = verdictOf(d);
  const t = dateParts(d.checkedAt);
  return `<div class="scrim">
    <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-top"><span class="kicker">Price record · ${esc(d.id.toUpperCase())}</span><button id="sheet-close" type="button" aria-label="Close deal detail">Close <span aria-hidden="true">✕</span></button></div>
      <h2 id="sheet-title">${esc(d.product)}</h2>
      <div class="sheet-price">
        <div><span class="mini">Sale price</span><b>${usd(d.salePrice)}</b></div>
        <div><span class="mini">Usual price</span><s>${usd(d.usualPrice)}</s></div>
        <div><span class="mini">Saved</span><b class="red">${usd(savingOf(d))}</b></div>
        <div><span class="mini">Cut</span><b class="red">${d.discountPct}%</b></div>
      </div>
      <div class="sheet-verdict v-${v.key}"><span class="vmark"></span><div><span class="mini">Real-deal signal · ${esc(v.level.toUpperCase())} · score ${v.score}</span><p>${esc(v.reason)}</p></div></div>
      <dl class="sheet-meta">
        <dt>Store</dt><dd>${esc(d.store)}</dd>
        <dt>Category</dt><dd>${esc(d.category)}</dd>
        <dt>Checked</dt><dd>${esc(t.full)}</dd>
        <dt>Product link</dt><dd class="url-field">${esc(d.url)}</dd>
        <dt>Provenance</dt><dd>${esc(provenance)}</dd>
      </dl>
      <a class="store-link" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Open at ${esc(d.store)} <span aria-hidden="true">↗</span></a>
      <p class="sheet-note">The link opens the retailer's own product page in a new tab. This board works fully without it, and prices may have changed since ${esc(t.full)}.</p>
      <p class="sheet-hint">Press Esc or use Close to return to the board.</p>
    </section>
  </div>`;
}
