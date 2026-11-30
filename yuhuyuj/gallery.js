/* ==========================================================
   gallery.js — photo gallery, lightbox, price-list popup
   Static photos live in /images (f1.jpg … f13.jpg).
   Extra photos uploaded by the admin come from the Supabase "gallery" bucket.
   ========================================================== */
let galleryImages = [];
let lbIdx = 0;

async function buildGallery() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;
  grid.innerHTML = '';
  galleryImages = [];

  for (let i = 1; i <= 13; i++) galleryImages.push({ src: `images/f${i}.jpg`, isAdmin: false });
  const adminPhotos = await getAdminPhotos();
  adminPhotos.forEach(src => galleryImages.push({ src, isAdmin: true }));

  galleryImages.forEach((img, idx) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'gallery-item reveal' + (img.isAdmin ? ' admin-added' : '');
    item.setAttribute('aria-label', `Open photo ${idx + 1}`);
    item.style.border = 'none';
    item.style.padding = '0';
    if (idx < 13) item.style.transitionDelay = (idx * 0.05) + 's';
    item.innerHTML = `<img src="${esc(img.src)}" alt="Fuzz & Bloom wire flower piece ${idx + 1}" loading="lazy" data-onerror="hide-parent"/><div class="gallery-overlay"><div class="gallery-zoom">🔍</div></div>`;
    item.addEventListener('click', () => {
      if (img.src.endsWith('/f7.jpg')) openModal('priceModal');   // f7 is the printed price list
      else openLightbox(idx);
    });
    grid.appendChild(item);
    observeReveal(item);
  });
}

const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCounter = document.getElementById('lbCounter');
function showLb() { lbImg.src = galleryImages[lbIdx].src; lbCounter.textContent = (lbIdx + 1) + ' / ' + galleryImages.length; }
function openLightbox(idx) { if (!lb) return; lbIdx = idx; showLb(); lb.classList.add('open'); syncScrollLock(); }
function closeLightbox() { if (!lb) return; lb.classList.remove('open'); syncScrollLock(); }
function lbStep(d) { lbIdx = (lbIdx + d + galleryImages.length) % galleryImages.length; showLb(); }

if (lb) {
  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  document.getElementById('lbPrev').addEventListener('click', () => lbStep(-1));
  document.getElementById('lbNext').addEventListener('click', () => lbStep(1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lbStep(-1);
    if (e.key === 'ArrowRight') lbStep(1);
  });
  // swipe on touch screens
  let sx = 0;
  lb.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1); });
}

// price list shown when the f7 photo is clicked (filled from data.js)
const priceList = document.getElementById('priceModalList');
if (priceList) priceList.innerHTML = STEMS.map(s => `<div class="price-row"><span class="price-flower">${s.icon} ${esc(s.name)}</span><span class="price-amt">${peso(s.price)}</span></div>`).join('');

buildGallery();
