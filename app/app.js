// Bargain Atlas — entry logic: hash routes, toolbar wiring, card and detail rendering.
//   #/            the deal list, with search and filters
//   #/deal/<id>   one deal, with its verdict and same-product prices elsewhere
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { DEALS } from './deals.js';
import {
  discountPct, saving, signalLabel, formatPrice, formatChecked,
  sourceLabel, filterDeals, sortDeals, distinctValues,
} from './filters.js';

const app = document.getElementById('app');
const summary = document.getElementById('summary');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const storeSelect = document.getElementById('store');
const tierSelect = document.getElementById('tier');
const sortSelect = document.getElementById('sort');

for (const c of distinctValues(DEALS, 'category')) {
  const o = document.createElement('option');
  o.value = c; o.textContent = c;
  categorySelect.appendChild(o);
}
for (const s of distinctValues(DEALS, 'store')) {
  const o = document.createElement('option');
  o.value = s; o.textContent = s;
  storeSelect.appendChild(o);
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function cardHtml(deal) {
  const pct = discountPct(deal);
  return `<li class="card">
    <div class="card-top">
      <span class="card-cat">${escapeHtml(deal.category)}</span>
      <span class="badge badge-${deal.signal}">${signalLabel(deal.signal)}</span>
    </div>
    <h2><a href="#/deal/${deal.id}">${escapeHtml(deal.product)}</a></h2>
    <p class="store-line"><strong>${escapeHtml(deal.store)}</strong> &middot; ${escapeHtml(sourceLabel(deal.source))}</p>
    <div class="price-row">
      <span class="sale">${formatPrice(deal.price)}</span>
      <span class="usual">${formatPrice(deal.usual_price)}</span>
      <span class="off">-${pct}%</span>
    </div>
    <p class="save-line">You save ${formatPrice(saving(deal))} off the usual price.</p>
    <div class="meta">
      <span>Checked ${formatChecked(deal.checked_at)}</span>
      <span>Source: ${escapeHtml(deal.source)}</span>
    </div>
    <a class="store-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View deal at ${escapeHtml(deal.store)} &rarr;</a>
  </li>`;
}

function renderList() {
  const state = {
    query: searchInput.value,
    category: categorySelect.value,
    store: storeSelect.value,
    tier: tierSelect.value,
  };
  const shown = sortDeals(filterDeals(DEALS, state), sortSelect.value);
  const best = shown.length ? discountPct(shown[0]) : 0;
  summary.innerHTML = shown.length === DEALS.length
    ? `<strong>${DEALS.length} Black Friday deals</strong> from ${distinctValues(DEALS, 'store').length} stores, checked 28 Nov 2026. Best discount ${best}% off.`
    : `<strong>${shown.length} of ${DEALS.length} deals</strong> match your search and filters.`;
  if (!shown.length) {
    app.innerHTML = `<div class="empty"><h2>No deals match that search</h2>
      <p>Try a different word, or clear a filter to see all ${DEALS.length} deals again.</p></div>`;
    return;
  }
  app.innerHTML = `<ul class="grid">${shown.map(cardHtml).join('')}</ul>`;
}

function renderDetail(id) {
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) {
    document.title = 'Deal not found | Bargain Atlas';
    summary.textContent = '';
    app.innerHTML = `<div class="empty"><h2>That deal is not here</h2>
      <p><a class="back-link" href="#/">&larr; Back to all deals</a></p></div>`;
    return;
  }
  document.title = `${deal.product} | Bargain Atlas`;
  const pct = discountPct(deal);
  const sameProduct = DEALS.filter((d) =>
    d.id !== deal.id && d.product.toLowerCase() === deal.product.toLowerCase());
  const compare = sameProduct.length
    ? `<section class="compare"><h2>Same product at other stores</h2><ul>${sameProduct.map((d) =>
        `<li><a href="#/deal/${d.id}">${escapeHtml(d.store)}</a> — ${formatPrice(d.price)} (${discountPct(d)}% off, ${signalLabel(d.signal)})</li>`).join('')}</ul></section>`
    : '';
  summary.textContent = '';
  app.innerHTML = `<article class="detail">
    <a class="back-link" href="#/">&larr; All deals</a>
    <h1>${escapeHtml(deal.product)}</h1>
    <p class="store-line"><strong>${escapeHtml(deal.store)}</strong> &middot; ${escapeHtml(deal.category)} &middot; <span class="badge badge-${deal.signal}">${signalLabel(deal.signal)}</span></p>
    <div class="detail-prices">
      <span class="sale">${formatPrice(deal.price)}</span>
      <span class="usual">${formatPrice(deal.usual_price)}</span>
      <span class="off">-${pct}%</span>
    </div>
    <p class="save-line">You save ${formatPrice(saving(deal))} off the usual price of ${formatPrice(deal.usual_price)}.</p>
    <section class="verdict"><h2>Is it really a deal?</h2><p>${escapeHtml(deal.signal_note || signalLabel(deal.signal))}</p></section>
    <ul class="facts">
      <li><span>Store</span>${escapeHtml(deal.store)}</li>
      <li><span>Category</span>${escapeHtml(deal.category)}</li>
      <li><span>Price checked</span>${formatChecked(deal.checked_at)}</li>
      <li><span>Where checked</span>${escapeHtml(sourceLabel(deal.source))} (${escapeHtml(deal.source)})</li>
    </ul>
    <a class="store-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View deal at ${escapeHtml(deal.store)} &rarr;</a>
    ${compare}
  </article>`;
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    renderDetail(dedecode(match[1]));
  } else {
    document.title = 'Bargain Atlas — Black Friday Deal Finder';
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function dedecode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

for (const el of [searchInput, categorySelect, storeSelect, tierSelect, sortSelect]) {
  el.addEventListener('input', () => {
    if (location.hash.startsWith('#/deal/')) location.hash = '#/';
    else renderList();
  });
}

window.addEventListener('hashchange', render);
render();
