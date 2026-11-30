/* ==========================================================
   main.js — shared by every page
   1. Supabase config + helpers (UNCHANGED from your original)
   2. UI shell (cursor, nav, reveal, modals, toasts)
   3. Session / auth state
   4. Cart + checkout
   5. Admin panel
   6. Chatbot
   ========================================================== */

/* ---------- 1. SUPABASE CONFIG (your original values) ---------- */
const SUPA_URL = 'https://pjcfervptwugvpgcghve.supabase.co';
const SUPA_KEY = 'sb_publishable__VfyC_7ZMHxhPdTIK10YOg_yh5imRk_';

async function sbFetch(path, opts = {}) {
  const res = await fetch(SUPA_URL + path, {
    ...opts,
    headers: {
      'apikey': SUPA_KEY,
      'Authorization': 'Bearer ' + SUPA_KEY,
      'Content-Type': 'application/json',
      'Prefer': opts.prefer || '',
      ...(opts.headers || {})
    }
  });
  return res;
}

async function logSystemAction(action, details) {
  try {
    await sbFetch('/rest/v1/system_logs', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ action, details })
    });
  } catch (e) { /* logging must never break the page */ }
}

async function getRevs() {
  try {
    const res = await sbFetch('/rest/v1/reviews?order=created_at.desc&select=*');
    if (!res.ok) { console.error('Failed to fetch reviews:', await res.text()); return []; }
    return await res.json();
  } catch (e) { console.error('Network error fetching reviews:', e); return []; }
}

/* Gallery storage helpers (same Supabase bucket "gallery") */
async function getAdminPhotos() {
  try {
    const res = await sbFetch('/storage/v1/object/list/gallery', {
      method: 'POST',
      body: JSON.stringify({ prefix: '', limit: 100, offset: 0 })
    });
    if (!res.ok) return [];
    const files = await res.json();
    return files
      .filter(f => f.name && f.name !== '.emptyFolderPlaceholder')
      .map(f => SUPA_URL + '/storage/v1/object/public/gallery/' + f.name);
  } catch { return []; }
}

async function uploadToStorage(file) {
  const ext = file.name.split('.').pop();
  const fileName = Date.now() + '_' + Math.random().toString(36).slice(2) + '.' + ext;
  const res = await fetch(SUPA_URL + '/storage/v1/object/gallery/' + fileName, {
    method: 'POST',
    headers: {
      'apikey': SUPA_KEY,
      'Authorization': 'Bearer ' + (adminToken || SUPA_KEY),
      'Content-Type': file.type,
      'x-upsert': 'true'
    },
    body: file
  });
  if (!res.ok) throw new Error('Upload failed');
  return SUPA_URL + '/storage/v1/object/public/gallery/' + fileName;
}

async function deleteFromStorage(url) {
  const fileName = url.split('/gallery/').pop();
  const res = await sbFetch('/storage/v1/object/gallery/' + fileName, {
    method: 'DELETE',
    headers: adminToken ? { 'Authorization': 'Bearer ' + adminToken } : {}
  });
  return res.ok;
}

/* AI image check (your original call — unchanged). Because the browser has no
   API key for this endpoint it normally falls back to "accepted by default". */
async function checkImageWithAI(base64Data, mediaType) {
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Data } },
            { type: 'text', text: 'You are a content moderator for a small Filipino handmade wire flower shop called Fuzz & Bloom. Is this image safe and appropriate to show on a family-friendly craft shop website? Only approve images that show: flowers, crafts, art, nature, people, products, or everyday objects. Reject: nudity, violence, gore, hate symbols, inappropriate content, memes with slurs, disturbing imagery. Reply with ONLY one word: APPROVED or REJECTED' }
          ]
        }]
      })
    });
    if (!res.ok) return { ok: true, reason: 'API unavailable — image accepted by default' };
    const data = await res.json();
    const verdict = (data.content[0]?.text || '').trim().toUpperCase();
    if (verdict.startsWith('REJECTED')) return { ok: false, reason: 'AI detected inappropriate content' };
    return { ok: true };
  } catch (e) {
    return { ok: true, reason: 'Check unavailable — accepted by default' };
  }
}

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result.split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

/* ---------- small helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function toNumber(v) { return typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.]/g, '')); }
function currentPageWithQuery() { return (location.pathname.split('/').pop() || 'index.html') + location.search; }
function safeNext(n) { return /^[a-z0-9-]+(\.html)?(\?[\w=&%.-]*)?$/i.test(n || '') ? n : 'index.html'; }

function showToast(msg, type = 'info') {
  const box = $('#toastContainer');
  if (!box) return;
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3800);
}
function setFlash(msg, type = 'success') { sessionStorage.setItem('fb_flash', JSON.stringify({ msg, type })); }
function showFlash() {
  try {
    const f = JSON.parse(sessionStorage.getItem('fb_flash'));
    if (f) { sessionStorage.removeItem('fb_flash'); showToast(f.msg, f.type); }
  } catch { /* ignore */ }
}

/* Images that fail to load: hide them, or swap in a little flower */
const FLOWER_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Ccircle cx='100' cy='100' r='100' fill='%23e8b4c8'/%3E%3Ctext x='100' y='125' text-anchor='middle' font-size='80'%3E%F0%9F%8C%B8%3C/text%3E%3C/svg%3E";
function applyImgFallback(img) {
  const mode = img.dataset.onerror;
  if (!mode) return;
  if (mode === 'hide') img.style.display = 'none';
  else if (mode === 'hide-parent' && img.parentElement) img.parentElement.style.display = 'none';
  else if (mode === 'flower') { img.removeAttribute('data-onerror'); img.src = FLOWER_SVG; }
}
document.addEventListener('error', e => { if (e.target instanceof HTMLImageElement) applyImgFallback(e.target); }, true);

/* ---------- 2. UI SHELL ---------- */
let revealObserver = null;
function observeReveal(el) {
  if (!('IntersectionObserver' in window)) { el.classList.add('visible'); return; }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('visible'); revealObserver.unobserve(en.target); }
    }), { threshold: .1 });
  }
  revealObserver.observe(el);
}

function syncScrollLock() {
  const open = $('.price-modal.open, .lightbox.open, .admin-sidebar.open, .mobile-menu.open');
  document.body.style.overflow = open ? 'hidden' : '';
}
function openModal(id) { const m = document.getElementById(id); if (m) { m.classList.add('open'); syncScrollLock(); } }
function closeModal(id) { const m = document.getElementById(id); if (m) { m.classList.remove('open'); syncScrollLock(); } }

function initCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const c = $('#cursor'), r = $('#cursorRing');
  if (!c || !r) return;
  document.body.classList.add('has-cursor');
  c.style.visibility = r.style.visibility = 'hidden';
  let mx = 0, my = 0, rx = 0, ry = 0;
  addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    c.style.visibility = r.style.visibility = 'visible';
    c.style.left = mx + 'px'; c.style.top = my + 'px';
  });
  (function loop() { rx += (mx - rx) * .12; ry += (my - ry) * .12; r.style.left = rx + 'px'; r.style.top = ry + 'px'; requestAnimationFrame(loop); })();
  const sel = 'a,button,.product-card,.gallery-item,.quick-btn,.step-card,.rev-card';
  document.addEventListener('mouseover', e => {
    const on = !!e.target.closest(sel);
    c.classList.toggle('active', on); r.classList.toggle('active', on);
  });
}

function initNav() {
  const nav = $('#mainNav'), top = $('#backTop');
  const onScroll = () => {
    if (nav) nav.classList.toggle('scrolled', scrollY > 60);
    if (top) top.classList.toggle('show', scrollY > 500);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (top) top.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  // highlight the current page in the menus
  const norm = s => (s || '').split('?')[0].split('#')[0].split('/').pop().replace(/\.html$/, '') || 'index';
  let here = norm(location.pathname);
  if (here === 'details') here = 'products';
  $$('.nav-links a[href], .mobile-link[href]').forEach(a => {
    if (norm(a.getAttribute('href')) === here && !a.dataset.action) {
      a.classList.add('active'); a.setAttribute('aria-current', 'page');
    }
  });

  // mobile menu
  const ham = $('#hamburger'), menu = $('#mobileMenu');
  if (!ham || !menu) return;
  const setMenu = open => {
    ham.classList.toggle('open', open); menu.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', open); ham.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    syncScrollLock();
  };
  ham.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 1000) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
}

/* Greeting + live Manila clock (home page) */
function initHeroClock() {
  const el = $('#heroClock');
  if (!el) return;
  const tz = 'Asia/Manila';
  const dateFmt = new Intl.DateTimeFormat('en-PH', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeFmt = new Intl.DateTimeFormat('en-PH', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
  const hourFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' });
  const tick = () => {
    const now = new Date();
    const h = parseInt(hourFmt.format(now), 10);
    const hello = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const name = localStorage.getItem('sb_user_name');
    el.innerHTML = `<strong>${hello}${name ? ', ' + esc(name) : ''}!</strong> It’s ${esc(dateFmt.format(now))} · ${esc(timeFmt.format(now))} in Cebu 🌸`;
  };
  tick();
  setInterval(tick, 30000);
}

/* One click handler for every data-action button/link on the site */
const actions = {
  'open-cart': () => openCartModal(),
  'close-modal': el => { const m = el.closest('.price-modal'); if (m) closeModal(m.id); },
  'logout': () => logout(),
  'cart-inc': el => changeCartQty(el.dataset.name, 1),
  'cart-dec': el => changeCartQty(el.dataset.name, -1),
  'cart-del': el => removeCartItem(el.dataset.name),
  'purchase': () => purchaseCart(),
  'add-to-cart': async el => {
    el.disabled = true;
    try { await addToCart(el.dataset.name, el.dataset.price); } finally { el.disabled = false; }
  },
  'heart': el => {
    const liked = el.classList.toggle('liked');
    el.textContent = liked ? '♥' : '♡';
    el.setAttribute('aria-pressed', liked);
  },
  'admin-login': () => doAdminLogin(),
  'admin-logout': () => adminLogout(),
  'admin-del-review': el => adminDelRev(el.dataset.id),
  'admin-del-photo': el => adminDelGalleryPhoto(el.dataset.src),
  'order-update': el => updateOrderStatus(el.dataset.id, el.dataset.status),
  'order-email': el => sendOrderAcceptedEmail(el.dataset.email, el.dataset.items),
  'chat-quick': el => askQuick(el.dataset.q)
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el) {
    if (el.tagName === 'A') e.preventDefault();
    const fn = actions[el.dataset.action];
    if (fn) fn(el, e);
    return;
  }
  if (e.target.classList && e.target.classList.contains('price-modal')) closeModal(e.target.id);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $$('.price-modal.open').forEach(m => closeModal(m.id)); closeAdminSidebar(); }
});

/* ---------- 3. SESSION / AUTH STATE ---------- */
const SESSION_KEYS = ['sb_user_token', 'sb_user_refresh', 'sb_user_exp', 'sb_user_email', 'sb_user_id', 'sb_user_name'];

function saveSession(d, email) {
  localStorage.setItem('sb_user_token', d.access_token);
  if (d.refresh_token) localStorage.setItem('sb_user_refresh', d.refresh_token);
  localStorage.setItem('sb_user_exp', String(Date.now() + (Number(d.expires_in) || 3600) * 1000));
  localStorage.setItem('sb_user_email', email);
  if (d.user && d.user.id) localStorage.setItem('sb_user_id', d.user.id);
  const md = (d.user && d.user.user_metadata) || {};
  localStorage.setItem('sb_user_name', md.username || md.full_name || localStorage.getItem('sb_user_name') || email.split('@')[0]);
}
function clearSession() {
  SESSION_KEYS.forEach(k => localStorage.removeItem(k));
  localStorage.removeItem('sb-pjcfervptwugvpgcghve-auth-token');
}
const isLoggedIn = () => !!localStorage.getItem('sb_user_token');

/* Returns a valid access token (refreshes it when it is about to expire) */
async function getUserToken() {
  const token = localStorage.getItem('sb_user_token');
  if (!token) return null;
  const exp = Number(localStorage.getItem('sb_user_exp') || 0);
  const refresh = localStorage.getItem('sb_user_refresh');
  if (exp && Date.now() > exp - 60000 && refresh) {
    try {
      const res = await fetch(SUPA_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { 'apikey': SUPA_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh })
      });
      if (res.ok) {
        const d = await res.json();
        saveSession(d, localStorage.getItem('sb_user_email') || '');
        return d.access_token;
      }
      clearSession(); refreshAuthUI();
      return null;
    } catch { return token; }
  }
  return token;
}

async function getUserId(token) {
  let id = localStorage.getItem('sb_user_id');
  if (id) return id;
  try {
    const r = await fetch(SUPA_URL + '/auth/v1/user', { headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + token } });
    if (r.ok) { id = (await r.json()).id; if (id) localStorage.setItem('sb_user_id', id); }
  } catch { /* ignore */ }
  return id || null;
}

function refreshAuthUI() {
  const logged = isLoggedIn();
  const email = localStorage.getItem('sb_user_email') || '';
  const name = localStorage.getItem('sb_user_name') || email.split('@')[0];
  const nav = $('#authNavContainer');
  if (nav) {
    nav.innerHTML = logged
      ? `<a href="#" data-action="logout" id="navLoginBtn">Logout (${esc(name)})</a>`
      : `<a href="login.html" id="navLoginBtn">Login / Sign Up</a>`;
  }
  const mob = $('#mobileAuthLink');
  if (mob) {
    mob.textContent = logged ? 'Logout' : 'Login / Sign Up';
    mob.setAttribute('href', logged ? '#' : 'login.html');
    if (logged) mob.dataset.action = 'logout'; else delete mob.dataset.action;
  }
  const mu = $('#mobileUsernameDisplay');
  if (mu) { mu.hidden = !logged; mu.textContent = logged ? '👤 ' + name : ''; }
}

function logout() {
  clearSession();
  localCart = [];
  setFlash('Logged out. See you soon! 🌸', 'info');
  location.href = 'index.html';
}

/* ---------- 4. CART + CHECKOUT (Supabase table: cart_items / orders) ---------- */
let localCart = [];
let cartReady = Promise.resolve();

function updateCartBadge() {
  const n = localCart.reduce((a, i) => a + (Number(i.quantity) || 0), 0);
  ['cartCount', 'mobileCartCount'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = n; });
}

async function loadUserCart() {
  const token = await getUserToken();
  if (!token) { localCart = []; updateCartBadge(); return; }
  try {
    const uid = await getUserId(token);
    const filter = uid ? `&user_id=eq.${encodeURIComponent(uid)}` : '';
    const res = await sbFetch('/rest/v1/cart_items?select=*' + filter, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    });
    if (res.ok) localCart = await res.json();
  } catch (e) { console.error('Could not load cart', e); }
  updateCartBadge();
  if ($('#cartModal.open')) renderCartModal();
}

function redirectToLogin() {
  setTimeout(() => { location.href = 'login.html?next=' + encodeURIComponent(currentPageWithQuery()); }, 900);
}

async function addToCart(name, price, qty = 1) {
  const token = await getUserToken();
  if (!token) {
    showToast('Please log in to add items to your cart! 🌸', 'error');
    redirectToLogin();
    return false;
  }
  qty = Math.max(1, Math.floor(Number(qty) || 1));
  const catalogue = typeof PRODUCTS !== 'undefined' ? PRODUCTS : [];
  const product = catalogue.find(p => p.name.trim() === String(name).trim());
  const exactName = product ? product.name : String(name).trim();
  const numericPrice = product ? product.price : toNumber(price);
  if (isNaN(numericPrice)) { showToast('Sorry, that price is unavailable.', 'error'); return false; }

  await cartReady;
  const existing = localCart.find(i => i.product_name === exactName);
  let res;
  try {
    if (existing) {
      // already in the cart → raise the quantity instead of creating a duplicate row
      res = await sbFetch(`/rest/v1/cart_items?id=eq.${existing.id}`, {
        method: 'PATCH',
        headers: { 'Authorization': 'Bearer ' + token, 'Prefer': 'return=representation' },
        body: JSON.stringify({ quantity: existing.quantity + qty })
      });
    } else {
      const userId = await getUserId(token);
      res = await sbFetch('/rest/v1/cart_items', {
        method: 'POST',
        headers: { 'Prefer': 'return=representation', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ user_id: userId, product_name: exactName, price: numericPrice, quantity: qty })
      });
    }
  } catch (e) {
    showToast('Network problem. Please try again.', 'error');
    return false;
  }
  if (res.ok) {
    showToast(`Added ${exactName} to cart! 🛒`, 'success');
    await loadUserCart();
    logSystemAction('ADD_TO_CART', `User added ${exactName} (₱${numericPrice}) x${qty} to cart`);
    return true;
  }
  console.error('Cart error:', await res.json().catch(() => ({})));
  showToast('Failed to add to cart.', 'error');
  return false;
}

async function changeCartQty(name, delta) {
  const token = await getUserToken();
  const item = localCart.find(i => i.product_name === name);
  if (!token || !item) return;
  const newQty = item.quantity + delta;
  if (newQty <= 0) return removeCartItem(name);
  const res = await sbFetch(`/rest/v1/cart_items?id=eq.${item.id}`, {
    method: 'PATCH',
    headers: { 'Authorization': 'Bearer ' + token, 'Prefer': 'return=representation' },
    body: JSON.stringify({ quantity: newQty })
  });
  if (res.ok) await loadUserCart(); else showToast('Failed to update quantity.', 'error');
}

async function removeCartItem(name) {
  const token = await getUserToken();
  const item = localCart.find(i => i.product_name === name);
  if (!token || !item) return;
  const res = await sbFetch(`/rest/v1/cart_items?id=eq.${item.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': 'Bearer ' + token }
  });
  if (res.ok) { showToast('Item removed from cart 🗑️', 'info'); await loadUserCart(); }
  else showToast('Failed to remove item.', 'error');
}

function renderCartModal() {
  const box = $('#cartItemsContainer'), totalEl = $('#cartTotalPrice');
  if (!box) return;
  if (!localCart.length) {
    box.innerHTML = '<div class="cart-empty">Your cart is empty. 🌸</div>';
    if (totalEl) totalEl.textContent = '₱0';
    return;
  }
  let total = 0;
  box.innerHTML = [...localCart].sort((a, b) => a.product_name.localeCompare(b.product_name)).map(item => {
    total += item.price * item.quantity;
    const n = esc(item.product_name);
    return `<div class="cart-item-row">
      <div class="cart-item-info">
        <div class="cart-item-name">${n}</div>
        <div class="cart-item-price">₱${Number(item.price).toFixed(2)}</div>
      </div>
      <div class="cart-qty-controls">
        <button class="cart-qty-btn" data-action="cart-dec" data-name="${n}" aria-label="Decrease quantity of ${n}">−</button>
        <span class="cart-qty-num">${item.quantity}</span>
        <button class="cart-qty-btn" data-action="cart-inc" data-name="${n}" aria-label="Increase quantity of ${n}">+</button>
      </div>
      <button class="cart-del-btn" data-action="cart-del" data-name="${n}" title="Remove" aria-label="Remove ${n}">🗑️</button>
    </div>`;
  }).join('');
  if (totalEl) totalEl.textContent = '₱' + total.toFixed(2);
}

async function openCartModal() {
  if (!isLoggedIn()) {
    showToast('Please log in to view your cart.', 'error');
    redirectToLogin();
    return;
  }
  renderCartModal();
  openModal('cartModal');
  await loadUserCart();
  renderCartModal();
}

async function purchaseCart() {
  if (!localCart.length) { showToast('Your cart is empty! 🌸', 'error'); return; }
  const token = await getUserToken();
  if (!token) { showToast('Please log in to complete your purchase.', 'error'); redirectToLogin(); return; }

  const total = localCart.reduce((acc, i) => acc + i.price * i.quantity, 0);
  if (!confirm(`Place this order for ₱${total.toFixed(2)}?\n\nXia will review it and contact you about payment.`)) return;

  const email = localStorage.getItem('sb_user_email') || 'customer@gmail.com';
  const res = await sbFetch('/rest/v1/orders', {
    method: 'POST',
    headers: { 'Prefer': 'return=representation', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({ customer_email: email, items: localCart, total_amount: total, status: 'Pending' })
  });

  if (res.ok) {
    // clear only the rows that were just ordered
    const ids = localCart.map(i => i.id).join(',');
    await sbFetch(`/rest/v1/cart_items?id=in.(${ids})`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + token } });
    localCart = [];
    updateCartBadge();
    renderCartModal();
    closeModal('cartModal');
    showToast('Order placed successfully! Waiting for admin approval. 🌸', 'success');
    logSystemAction('PURCHASE_CART', `Order placed by ${email} totaling ₱${total}`);
  } else {
    console.error('Checkout error response:', await res.json().catch(() => ({})));
    showToast('Checkout failed. Please try again.', 'error');
  }
}

/* ---------- 5. ADMIN PANEL (footer ⚙ button) ---------- */
let adminToken = sessionStorage.getItem('fb_admin_token') || null;
let adminLoggedIn = !!adminToken;

function openAdminSidebar() {
  $('#adminSidebar')?.classList.add('open');
  $('#adminOverlay')?.classList.add('open');
  syncScrollLock();
  if (adminLoggedIn) { setAdminTabsVisible(true); showSidebarPanel('reviews'); renderAdminRevs(); }
  else showSidebarPanel('login');
}
function closeAdminSidebar() {
  $('#adminSidebar')?.classList.remove('open');
  $('#adminOverlay')?.classList.remove('open');
  syncScrollLock();
}
function setAdminTabsVisible(v) { const t = $('#sidebarTabs'); if (t) t.style.display = v ? 'flex' : 'none'; }
function showSidebarPanel(name) {
  $$('.sidebar-panel').forEach(p => p.classList.remove('active'));
  $('#panel-' + name)?.classList.add('active');
  $$('.sidebar-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
}

function initAdmin() {
  $('#adminTrigger')?.addEventListener('click', openAdminSidebar);
  $('#sidebarClose')?.addEventListener('click', closeAdminSidebar);
  $('#adminOverlay')?.addEventListener('click', closeAdminSidebar);
  $$('.sidebar-tab').forEach(t => t.addEventListener('click', () => {
    showSidebarPanel(t.dataset.tab);
    if (t.dataset.tab === 'reviews') renderAdminRevs();
    if (t.dataset.tab === 'gallery') renderAdminGallery();
    if (t.dataset.tab === 'orders') renderAdminOrders();
    if (t.dataset.tab === 'logs') renderAdminLogs();
  }));
  $('#adminPass')?.addEventListener('keydown', e => { if (e.key === 'Enter') doAdminLogin(); });
  $('#adminUser')?.addEventListener('keydown', e => { if (e.key === 'Enter') doAdminLogin(); });
  $('#adminPhotoInput')?.addEventListener('change', e => handleAdminPhotoUpload(e.target));
}

async function doAdminLogin() {
  const uEl = $('#adminUser'), pEl = $('#adminPass'), errEl = $('#loginErr');
  if (!uEl || !pEl) return;
  const showErr = msg => { if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; } };
  const email = uEl.value.trim(), password = pEl.value.trim();
  if (!email || !password) return showErr('❌ Enter your email and password.');

  try {
    const res = await fetch(SUPA_URL + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'apikey': SUPA_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return showErr('❌ Incorrect credentials.');

    const profileRes = await fetch(SUPA_URL + `/rest/v1/profiles?id=eq.${data.user.id}&select=is_admin`, {
      headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + data.access_token }
    });
    const profiles = await profileRes.json();
    const profile = Array.isArray(profiles) ? profiles[0] : null;

    if (profile && profile.is_admin === true) {
      adminToken = data.access_token;
      adminLoggedIn = true;
      sessionStorage.setItem('fb_admin_token', adminToken);
      setAdminTabsVisible(true);
      showSidebarPanel('reviews');
      renderAdminRevs();
      if (errEl) errEl.style.display = 'none';
      showToast('Welcome back, Admin! 👑', 'success');
    } else {
      adminLoggedIn = false;
      showErr('❌ Access denied. Admins only!');
    }
  } catch (e) {
    showErr('❌ Network problem. Please try again.');
  }
}

function adminLogout() {
  adminLoggedIn = false;
  adminToken = null;
  sessionStorage.removeItem('fb_admin_token');
  setAdminTabsVisible(false);
  if ($('#adminUser')) $('#adminUser').value = '';
  if ($('#adminPass')) $('#adminPass').value = '';
  showSidebarPanel('login');
  closeAdminSidebar();
  showToast('Logged out successfully.', 'info');
}

const adminAuth = () => (adminToken ? { 'Authorization': 'Bearer ' + adminToken } : {});

async function renderAdminRevs() {
  const list = $('#adminRevList');
  if (!list) return;
  list.innerHTML = '<div class="admin-empty">Loading…</div>';
  const revs = await getRevs();
  if (!revs.length) { list.innerHTML = '<div class="admin-empty">No reviews yet. 🌸</div>'; return; }
  list.innerHTML = revs.map(r => `
    <div class="admin-rev-item">
      <button class="admin-del-btn" data-action="admin-del-review" data-id="${esc(r.id)}" title="Delete" aria-label="Delete review by ${esc(r.name)}">🗑</button>
      <div class="admin-rev-meta">${esc(r.name)} <span>${'★'.repeat(r.stars || 0)} · ${esc(r.date || '')}</span></div>
      ${r.photo ? `<img src="${esc(r.photo)}" class="admin-rev-img" alt="Review photo"/>` : ''}
      <div class="admin-rev-text">${esc(r.text)}</div>
    </div>`).join('');
}

async function adminDelRev(reviewId) {
  if (!confirm('Delete this review?')) return;
  const res = await sbFetch(`/rest/v1/reviews?id=eq.${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
    headers: { 'Prefer': 'return=representation', ...adminAuth() }
  });
  if (res.ok) {
    showToast('Review deleted successfully! 🗑️', 'success');
    renderAdminRevs();
    if (typeof renderReviews === 'function') renderReviews();
  } else {
    console.error('Delete review error:', await res.json().catch(() => ({})));
    showToast('Failed to delete review.', 'error');
  }
}

async function renderAdminGallery() {
  const grid = $('#adminGalleryGrid');
  if (!grid) return;
  const note = t => `<div style="color:rgba(255,255,255,.3);font-size:.85rem;font-style:italic;grid-column:1/-1;padding:.5rem">${t}</div>`;
  grid.innerHTML = note('Loading…');
  const photos = await getAdminPhotos();
  if (!photos.length) { grid.innerHTML = note('No custom photos added yet.'); return; }
  grid.innerHTML = photos.map(src => `
    <div class="admin-gallery-item"><img src="${esc(src)}" alt="Gallery photo"/>
      <button class="admin-gallery-del" data-action="admin-del-photo" data-src="${esc(src)}" title="Remove" aria-label="Remove photo">✕</button>
    </div>`).join('');
}

async function adminDelGalleryPhoto(src) {
  if (!confirm('Remove this photo from the gallery?')) return;
  const ok = await deleteFromStorage(src);
  await renderAdminGallery();
  if (typeof buildGallery === 'function') await buildGallery();
  showToast(ok ? 'Photo removed from gallery.' : 'Could not remove photo.', ok ? 'info' : 'error');
}

async function handleAdminPhotoUpload(input) {
  const files = Array.from(input.files);
  if (!files.length) return;
  const checkMsg = $('#adminCheckMsg'), approvedMsg = $('#adminApprovedMsg'), rejectedMsg = $('#adminRejectedMsg');
  if (checkMsg) checkMsg.style.display = 'block';
  if (approvedMsg) approvedMsg.style.display = 'none';
  if (rejectedMsg) rejectedMsg.style.display = 'none';
  let anyApproved = false, anyRejected = false;

  for (const file of files) {
    const b64 = await fileToBase64(file);
    const result = await checkImageWithAI(b64, file.type);
    if (result.ok) {
      try { await uploadToStorage(file); anyApproved = true; }
      catch { showToast('Upload failed for one image.', 'error'); }
    } else anyRejected = true;
  }
  if (checkMsg) checkMsg.style.display = 'none';
  if (anyApproved) { if (approvedMsg) approvedMsg.style.display = 'block'; if (typeof buildGallery === 'function') await buildGallery(); }
  if (anyRejected && rejectedMsg) rejectedMsg.style.display = 'block';
  await renderAdminGallery();
  input.value = '';
  if (anyApproved) showToast('Photos added to gallery! ✦', 'success');
  if (anyRejected) showToast('Some photos were rejected by AI.', 'error');
}

async function renderAdminOrders() {
  const list = $('#adminOrdersList');
  if (!list) return;
  list.innerHTML = '<div class="admin-empty">Loading orders…</div>';
  let res;
  try { res = await sbFetch('/rest/v1/orders?order=created_at.desc&select=*', { method: 'GET', headers: adminAuth() }); }
  catch { list.innerHTML = '<div class="admin-empty">Network problem. Please try again.</div>'; return; }
  if (!res.ok) { list.innerHTML = '<div class="admin-empty">Failed to load orders. Check RLS policies.</div>'; return; }
  const orders = await res.json();
  if (!orders || !orders.length) { list.innerHTML = '<div class="admin-empty">No orders found yet. 🌸</div>'; return; }

  list.innerHTML = orders.map(ord => {
    const items = Array.isArray(ord.items) ? ord.items.map(i => `${i.product_name} (x${i.quantity})`).join(', ') : 'Custom Order';
    let buttons = '';
    if (ord.status === 'Pending') {
      buttons = `<div class="admin-rev-actions">
        <button class="sidebar-btn sidebar-btn-primary" data-action="order-update" data-id="${esc(ord.id)}" data-status="Accepted">Accept ✔</button>
        <button class="sidebar-btn sidebar-btn-danger" data-action="order-update" data-id="${esc(ord.id)}" data-status="Rejected">Reject ✖</button>
      </div>`;
    } else if (ord.status === 'Accepted') {
      buttons = `<div class="admin-rev-actions">
        <button class="sidebar-btn sidebar-btn-ghost" data-action="order-email" data-email="${esc(ord.customer_email)}" data-items="${esc(items)}">✉ Email customer</button>
      </div>`;
    }
    return `<div class="admin-rev-item">
      <div class="admin-rev-meta">${esc(ord.customer_email)} <span>Status: <strong>${esc(ord.status)}</strong></span></div>
      <div class="admin-rev-text">Items: ${esc(items)}<br>Total: <strong>₱${esc(ord.total_amount)}</strong></div>${buttons}</div>`;
  }).join('');
}

async function updateOrderStatus(orderId, newStatus) {
  const token = adminToken || await getUserToken();
  if (!token) { showToast('Unauthorized. Please log in.', 'error'); return; }
  const res = await sbFetch(`/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: { 'Authorization': 'Bearer ' + token, 'Prefer': 'return=representation' },
    body: JSON.stringify({ status: newStatus })
  });
  if (res.ok) {
    showToast(`Order status updated to ${newStatus}! 🌸`, 'success');
    logSystemAction('ORDER_' + newStatus.toUpperCase(), `Order #${orderId} marked ${newStatus}`);
    renderAdminOrders();
  } else showToast('Failed to update order status.', 'error');
}

/* Opens Gmail with the payment instructions pre-filled (runs from a direct click, so pop-up blockers allow it) */
function sendOrderAcceptedEmail(email, items) {
  const subject = encodeURIComponent('Your Fuzz & Bloom Order Has Been Accepted! 🌸');
  const body = encodeURIComponent(
    `Hello! 🌸\n\nYour order for (${items}) has been accepted by Fuzz & Bloom!\n\n` +
    `Since we do not have direct online checkout transactions yet, you can send your payment through:\n` +
    `• Our official Facebook Page: ${FB_PAGE_URL}\n` +
    `• Right here by replying to this email\n\n` +
    `Once payment is confirmed, we will process your handmade items right away! Thank you so much! ✨`
  );
  window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${subject}&body=${body}`, '_blank', 'noopener');
}

async function renderAdminLogs() {
  const list = $('#adminLogsList');
  if (!list) return;
  list.innerHTML = '<div class="admin-empty">Loading logs…</div>';
  let res;
  try { res = await sbFetch('/rest/v1/system_logs?order=created_at.desc&limit=50&select=*', { method: 'GET', headers: adminAuth() }); }
  catch { list.innerHTML = '<div class="admin-empty">Network problem. Please try again.</div>'; return; }
  if (!res.ok) { list.innerHTML = '<div class="admin-empty">Failed to load logs.</div>'; return; }
  const logs = await res.json();
  if (!logs.length) { list.innerHTML = '<div class="admin-empty">No activity logs recorded yet.</div>'; return; }
  list.innerHTML = logs.map(l => `<div class="admin-rev-item">
    <div class="admin-rev-meta">[${esc(l.action)}] <span>${esc(new Date(l.created_at).toLocaleString())}</span></div>
    <div class="admin-rev-text">${esc(l.details)}</div></div>`).join('');
}

/* ---------- 6. CHATBOT ---------- */
let chatOpen = false, botTyping = false;

const _stemPrices = (typeof STEMS !== 'undefined' ? STEMS : []).map(s => s.price);
const _prodPrices = (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []).map(p => p.price);
const priceReply = () => (_stemPrices.length && _prodPrices.length)
  ? `Single wire stems are ${peso(Math.min(..._stemPrices))}–${peso(Math.max(..._stemPrices))} each, and ready-made pieces run from ${peso(Math.min(..._prodPrices))} to ${peso(Math.max(..._prodPrices))}. See the Shop page for the full list! 💰`
  : 'Check the Shop page for our latest prices! 💰';

/* [pattern, reply] — first match wins. Word boundaries stop "hi" matching "this". */
const BOT_RULES = [
  [/\b(who are you|your name)\b/, () => 'I am JoshBot 1.1, a friendly chatbot here to help with any questions about Fuzz & Bloom! 🌼'],
  [/\b(how (do|can) i order|how to order|order|buy|purchase)\b/, () => 'To order, log in, add items to your cart and check out! You can also message Xia on Facebook. 🛒🌸'],
  [/\b(price|prices|how much|cost)\b/, priceReply],
  [/\b(ship|shipping|deliver|delivery|pickup)\b/, () => 'We deliver within Cebu City and nearby areas, and local pickup is available too! 📦'],
  [/\b(how long|wait|wait time|take)\b/, () => 'Most pieces take 3–7 days to handcraft. 🕐'],
  [/\b(custom|customize|commission)\b/, () => 'Absolutely! 🎨 Send us your favourite flower, colours and occasion on the Contact page or on Facebook!'],
  [/\b(material|materials|wire)\b/, () => 'We use premium copper, silver, and gold-filled wire. 🔩'],
  [/\b(cebu|where|location)\b/, () => 'Yes! We’re based in beautiful Cebu City, Philippines! 🇵🇭'],
  [/\b(hello|hi|hey)\b/, () => 'Hello! 👋 Welcome to Fuzz & Bloom! How can I help you today? 🌼'],
  [/\b(thanks|thank you|thank)\b/, () => 'You’re so welcome! 🥰'],
  [/\b(bye|goodbye)\b/, () => 'Bye! 🌸 Thank you for visiting Fuzz & Bloom!'],
  [/\b(who (made|created|built|designed)|developer|website)\b/, () => 'Joshxd is the creative genius who designed and built this website! 💻✨']
];
function getBotReply(msg) {
  const l = msg.toLowerCase();
  for (const [re, fn] of BOT_RULES) if (re.test(l)) return fn();
  return 'Thanks for your message! 🌼 For the best help, log in to order or message Xia directly on Facebook! 💕';
}
function addMsg(html, role) {
  const box = $('#chatMessages');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'chat-msg ' + role;
  el.innerHTML = html;
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
}
function showTyping() {
  const box = $('#chatMessages');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'typing'; el.id = 'typingInd';
  el.innerHTML = '<span></span><span></span><span></span>';
  box.appendChild(el); box.scrollTop = box.scrollHeight;
}
function botRespond(msg) {
  botTyping = true; showTyping();
  setTimeout(() => { $('#typingInd')?.remove(); addMsg(getBotReply(msg), 'bot'); botTyping = false; }, 700 + Math.random() * 600);
}
function sendMessage() {
  const input = $('#chatInput');
  if (!input || botTyping) return;
  const msg = input.value.trim();
  if (!msg) return;
  addMsg(esc(msg), 'user'); input.value = '';
  botRespond(msg);
}
function askQuick(q) { if (botTyping) return; addMsg(esc(q), 'user'); botRespond(q); }

function initChat() {
  const fab = $('#chatFab'), win = $('#chatWindow');
  if (!fab || !win) return;
  const setOpen = open => {
    chatOpen = open;
    win.classList.toggle('open', open);
    fab.setAttribute('aria-expanded', open);
    if (open) {
      $('.chat-badge')?.remove();
      const box = $('#chatMessages');
      if (box && !box.childElementCount) setTimeout(() => addMsg('Hi! 👋 Welcome to <strong>Fuzz &amp; Bloom</strong>! I’m Xia’s little helper. Ask me anything! 🌼', 'bot'), 400);
      $('#chatInput')?.focus();
    }
  };
  fab.addEventListener('click', () => setOpen(!chatOpen));
  $('#chatClose')?.addEventListener('click', () => setOpen(false));
  $('#chatSend')?.addEventListener('click', sendMessage);
  $('#chatInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') sendMessage(); });
}

/* ---------- INIT ---------- */
function initSite() {
  $$('img[data-onerror]').forEach(img => { if (img.complete && img.naturalWidth === 0) applyImgFallback(img); });
  initCursor();
  initNav();
  initAdmin();
  initChat();
  initHeroClock();
  $$('.reveal,.reveal-left,.reveal-right').forEach(observeReveal);
  refreshAuthUI();
  cartReady = loadUserCart();
  if (adminLoggedIn) setAdminTabsVisible(true);
  showFlash();
  if (!sessionStorage.getItem('fb_welcomed')) {            // onload welcome message (once per visit)
    sessionStorage.setItem('fb_welcomed', '1');
    const name = localStorage.getItem('sb_user_name');
    setTimeout(() => showToast(name ? `Welcome back, ${name}! 🌸` : 'Welcome to Fuzz & Bloom! 🌸', 'info'), 600);
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSite);
else initSite();
