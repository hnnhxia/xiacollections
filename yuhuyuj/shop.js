/* ==========================================================
   shop.js — featured items (home), products page, details page
   Each block only runs if its container exists on the page.
   ========================================================== */

const FB_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073C24 5.406 18.627 0 12 0S0 5.406 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.49 0-1.956.93-1.956 1.887v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>';

function productCardHTML(p) {
  const price = (p.priceFrom ? 'From ' : '') + peso(p.price);
  return `
    <a class="product-img" href="details.html?id=${esc(p.id)}" aria-label="View details of ${esc(p.name)}">
      <img src="images/${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" data-onerror="hide"/>
      <div class="product-overlay"><span class="product-overlay-btn">View details</span></div>
    </a>
    <div class="product-info">
      <div class="product-tag">${esc(p.tag)}</div>
      <h3 class="product-name"><a href="details.html?id=${esc(p.id)}">${esc(p.name)}</a></h3>
      <p class="product-desc">${esc(p.desc)}</p>
      <div class="product-footer">
        <div class="product-price">${price}</div>
        <button class="product-heart" data-action="heart" aria-pressed="false" aria-label="Save ${esc(p.name)}">♡</button>
      </div>
      <a href="details.html?id=${esc(p.id)}" class="btn btn-secondary btn-sm btn-block" style="margin-top:1rem">View details</a>
      <button class="btn btn-cart" data-action="add-to-cart" data-name="${esc(p.name)}" data-price="${p.price}">🛒 Add to cart</button>
    </div>`;
}

function renderProducts(list, grid) {
  grid.innerHTML = '';
  list.forEach((p, i) => {
    const card = document.createElement('article');
    card.className = 'product-card reveal';
    card.style.transitionDelay = Math.min(i, 5) * 0.08 + 's';
    card.innerHTML = productCardHTML(p);
    grid.appendChild(card);
    observeReveal(card);
  });
}

/* ----- Home: three featured pieces ----- */
(function featured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  const picks = ['mini-tulips', 'aurora-bouquet', 'deep-horizon-bouquet'];
  renderProducts(picks.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean), grid);
})();

/* ----- Products page: search + category filter + sort ----- */
(function productsPage() {
  const grid = document.getElementById('shopGrid');
  if (!grid) return;
  const search = document.getElementById('shopSearch');
  const sort = document.getElementById('shopSort');
  const chipsBox = document.getElementById('shopChips');
  const count = document.getElementById('resultCount');

  const params = new URLSearchParams(location.search);
  let cat = CATEGORIES.includes(params.get('cat')) ? params.get('cat') : 'All';

  chipsBox.innerHTML = CATEGORIES.map(c =>
    `<button type="button" class="chip${c === cat ? ' active' : ''}" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('');

  function update() {
    const q = search.value.trim().toLowerCase();
    let list = PRODUCTS.filter(p =>
      (cat === 'All' || p.cat === cat) &&
      (!q || (p.name + ' ' + p.desc + ' ' + p.tag + ' ' + p.cat).toLowerCase().includes(q)));
    if (sort.value === 'low') list.sort((a, b) => a.price - b.price);
    if (sort.value === 'high') list.sort((a, b) => b.price - a.price);
    if (sort.value === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    renderProducts(list, grid);
    count.textContent = `Showing ${list.length} of ${PRODUCTS.length} pieces`;
    if (!list.length) grid.innerHTML = '<p class="empty-state">No pieces match your search. Try another word or clear the filter 🌸</p>';
  }

  chipsBox.addEventListener('click', e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    cat = b.dataset.cat;
    chipsBox.querySelectorAll('.chip').forEach(c => { const on = c === b; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on); });
    update();
  });
  search.addEventListener('input', update);
  sort.addEventListener('change', update);
  update();
})();

/* ----- Products page: stem price list + total cost calculator ----- */
(function stemCalculator() {
  const table = document.getElementById('stemTable');
  const select = document.getElementById('calcStem');
  if (!table || !select) return;
  const qty = document.getElementById('calcQty');
  const wrap = document.getElementById('calcWrap');
  const unit = document.getElementById('calcUnit');
  const total = document.getElementById('calcTotal');
  const err = document.getElementById('calcError');

  table.innerHTML = STEMS.map(s => `<div class="price-row-item"><span class="price-flower-name">${s.icon} ${esc(s.name)}</span><span class="price-flower-amt">${peso(s.price)}</span></div>`).join('');
  select.innerHTML = STEMS.map((s, i) => `<option value="${i}">${s.icon} ${esc(s.name)} — ${peso(s.price)}</option>`).join('');

  function compute() {
    const stem = STEMS[+select.value];
    const n = Number(qty.value);
    const valid = Number.isInteger(n) && n >= 1 && n <= 100;
    err.textContent = valid ? '' : 'Enter a whole number from 1 to 100.';
    qty.classList.toggle('is-invalid', !valid);
    const each = stem.price + (wrap.checked ? WRAP_FEE : 0);
    unit.textContent = peso(each);
    total.textContent = valid ? peso(each * n) : '—';
    return { stem, n, each, valid };
  }
  [select, qty, wrap].forEach(el => el.addEventListener('input', compute));

  document.getElementById('calcAdd').addEventListener('click', async e => {
    const { stem, n, each, valid } = compute();
    if (!valid) { qty.focus(); return; }
    e.target.disabled = true;
    try { await addToCart(`${stem.name}${wrap.checked ? ' (with wrap)' : ''}`, each, n); }
    finally { e.target.disabled = false; }
  });
  compute();
})();

/* ----- Details page ----- */
(function detailsPage() {
  const root = document.getElementById('detailRoot');
  if (!root) return;
  const id = new URLSearchParams(location.search).get('id');
  const p = PRODUCTS.find(x => x.id === id);

  if (!p) {
    root.innerHTML = `<div class="empty-state"><p>We couldn’t find that piece.</p><p style="margin-top:1rem"><a class="btn btn-primary" href="products.html">Browse the shop</a></p></div>`;
    return;
  }

  document.title = `${p.name} — Fuzz & Bloom`;
  document.getElementById('crumbName').textContent = p.name;
  document.getElementById('detailTitle').innerHTML = esc(p.name);

  const thumbs = p.variants
    ? `<div class="detail-thumbs" role="group" aria-label="Choose a variant">${p.variants.map((v, i) =>
        `<button type="button" class="${i ? '' : 'active'}" data-img="${esc(v.img)}" data-label="${esc(v.label)}" aria-label="${esc(v.label)}" title="${esc(v.label)}"><img src="images/${esc(v.img)}" alt="${esc(v.label)}" data-onerror="hide-parent"/></button>`).join('')}</div>
       <p class="form-hint" style="margin-top:.6rem">Variant: <strong id="variantLabel">${esc(p.variants[0].label)}</strong></p>` : '';

  root.innerHTML = `
    <div class="detail-grid">
      <div class="reveal-left">
        <div class="detail-main-img"><img id="detailImg" src="images/${esc(p.img)}" alt="${esc(p.name)}" data-onerror="flower"/></div>
        ${thumbs}
      </div>
      <div class="reveal-right">
        <div class="product-tag">${esc(p.tag)} · ${esc(p.cat)}</div>
        <div class="detail-price">${p.priceFrom ? 'From ' : ''}${peso(p.price)}</div>
        <p class="detail-desc">${esc(p.desc)}</p>
        <ul class="facts">${PRODUCT_FACTS.map(f => `<li><span>${esc(f[0])}</span><span>${esc(f[1])}</span></li>`).join('')}</ul>
        <div class="buy-row">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" id="qtyMinus" aria-label="Decrease quantity">−</button>
            <input id="qtyInput" type="number" min="1" max="50" value="1" inputmode="numeric" aria-label="Quantity"/>
            <button type="button" id="qtyPlus" aria-label="Increase quantity">+</button>
          </div>
          <div class="buy-total">Total: <strong id="buyTotal">${peso(p.price)}</strong></div>
        </div>
        <p class="field-error" id="qtyError" role="alert"></p>
        <button class="btn btn-primary btn-block" id="detailAdd">🛒 Add to cart</button>
        <a class="btn btn-facebook btn-block" style="margin-top:.8rem" href="${FB_PAGE_URL}" target="_blank" rel="noopener">${FB_ICON.replace('<svg', '<svg style="width:16px;height:16px;fill:#fff"')} Order on Facebook</a>
      </div>
    </div>`;

  const qty = document.getElementById('qtyInput');
  const totalEl = document.getElementById('buyTotal');
  const err = document.getElementById('qtyError');
  root.querySelectorAll('.reveal-left,.reveal-right').forEach(observeReveal);

  function calc() {
    const n = Number(qty.value);
    const ok = Number.isInteger(n) && n >= 1 && n <= 50;
    err.textContent = ok ? '' : 'Quantity must be a whole number from 1 to 50.';
    totalEl.textContent = ok ? peso(p.price * n) : '—';
    return ok ? n : null;
  }
  qty.addEventListener('input', calc);
  document.getElementById('qtyMinus').addEventListener('click', () => { qty.value = Math.max(1, (Number(qty.value) || 1) - 1); calc(); });
  document.getElementById('qtyPlus').addEventListener('click', () => { qty.value = Math.min(50, (Number(qty.value) || 0) + 1); calc(); });

  let variant = p.variants ? p.variants[0].label : null;
  root.querySelectorAll('.detail-thumbs button').forEach(b => b.addEventListener('click', () => {
    root.querySelectorAll('.detail-thumbs button').forEach(x => x.classList.toggle('active', x === b));
    document.getElementById('detailImg').src = 'images/' + b.dataset.img;
    document.getElementById('variantLabel').textContent = b.dataset.label;
    variant = b.dataset.label;
  }));

  document.getElementById('detailAdd').addEventListener('click', async e => {
    const n = calc();
    if (!n) { qty.focus(); return; }
    e.target.disabled = true;
    try { await addToCart(variant ? `${p.name} (${variant})` : p.name, p.price, n); }
    finally { e.target.disabled = false; }
  });

  // related pieces
  const rel = document.getElementById('relatedGrid');
  if (rel) {
    const others = PRODUCTS.filter(x => x.id !== p.id);
    others.sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat));
    renderProducts(others.slice(0, 3), rel);
  }
})();
