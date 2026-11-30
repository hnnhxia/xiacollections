/* ==========================================================
   reviews.js — read + write reviews (Supabase table: reviews)
   Home page shows 3 reviews (data-limit="3"); Reviews page shows all + the form.
   ========================================================== */

/* --- moderation: censor bad words, block the worst (word-boundary match, so "class" stays "class") --- */
const BAD_WORDS = [
  'fuck', 'f*ck', 'sh*t', 'shit', 'ass', 'bitch', 'b*tch', 'damn', 'crap', 'bastard',
  'dick', 'cock', 'pussy', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'retard',
  'puta', 'gago', 'bobo', 'tangina', 'putangina', 'pakyu', 'tanga', 'ulol', 'bwisit',
  'leche', 'putang', 'nazi', 'fascist', 'kill yourself', 'kys',
  'cunt', 'motherfucker', 'asshole', 'wtf', 'stfu', 'slur', 'hate'
];
const HARD_BLOCK = ['cp', 'child porn', 'rape', 'pedophile'];
const wordRe = w => new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
const BAD_RES = BAD_WORDS.map(wordRe);
const HARD_RES = HARD_BLOCK.map(w => new RegExp('\\b' + w + '\\b', 'i'));

function censorText(text) {
  let out = text;
  BAD_RES.forEach(re => {
    out = out.replace(re, m => (m.length <= 2 ? '*'.repeat(m.length) : m[0] + '*'.repeat(m.length - 2) + m[m.length - 1]));
  });
  return out;
}
function hasHardBlock(text) { return HARD_RES.some(re => re.test(text)); }

/* --- Supabase read/write --- */
async function insertRev(rev) {
  const res = await sbFetch('/rest/v1/reviews', {
    method: 'POST',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify(rev)
  });
  if (!res.ok) throw new Error(await res.text());
}

async function renderReviews() {
  const grid = document.getElementById('reviewsGrid');
  const empty = document.getElementById('revEmpty');
  if (!grid || !empty) return;
  const limit = Number(grid.dataset.limit) || 50;
  grid.querySelectorAll('.rev-card').forEach(c => c.remove());

  const revs = await getRevs();
  const summary = document.getElementById('revSummary');
  if (!revs.length) {
    empty.textContent = 'No reviews yet — be the first! 🌸';
    empty.style.display = 'block';
    if (summary) summary.textContent = '';
    return;
  }
  empty.style.display = 'none';

  if (summary) {                                   // average rating (computation)
    const avg = revs.reduce((s, r) => s + (Number(r.stars) || 5), 0) / revs.length;
    summary.innerHTML = `<strong>${avg.toFixed(1)}</strong> ★ average from ${revs.length} review${revs.length === 1 ? '' : 's'}`;
  }

  revs.slice(0, limit).forEach(r => {
    const stars = Math.min(5, Math.max(0, Number(r.stars) || 5));
    const initial = esc((r.name || '?')[0]);
    const c = document.createElement('div');
    c.className = 'rev-card';
    c.innerHTML = `
      <div class="rev-quote" aria-hidden="true">“</div>
      ${r.photo ? `<img src="${esc(r.photo)}" alt="Photo from ${esc(r.name)}" style="width:100%;max-height:120px;object-fit:cover;border-radius:8px;margin-bottom:.5rem"/>` : ''}
      <p class="rev-text">${esc(r.text)}</p>
      <div class="rev-author">
        <div class="rev-avatar">${r.photo ? `<img src="${esc(r.photo)}" alt="${initial}"/>` : initial}</div>
        <div>
          <div class="rev-name">${esc(r.name)}</div>
          <div class="rev-stars" aria-label="${stars} out of 5 stars">${'★'.repeat(stars) + '☆'.repeat(5 - stars)}</div>
          <div class="rev-date">${esc(r.date || '')}</div>
        </div>
      </div>`;
    grid.appendChild(c);
  });
}

/* --- review form (reviews page only) --- */
(function reviewForm() {
  const form = document.getElementById('revForm');
  if (!form) return;
  let selStars = 5;
  let approvedPhoto = null;
  const stars = Array.from(document.querySelectorAll('#starSelect span'));
  const nameEl = document.getElementById('revName');
  const textEl = document.getElementById('revText');
  const nameErr = document.getElementById('revNameError');
  const textErr = document.getElementById('revError');
  const photoErr = document.getElementById('revPhotoError');
  const counter = document.getElementById('revCount');

  const paint = n => stars.forEach(x => x.classList.toggle('lit', +x.dataset.v <= n));
  stars.forEach(s => {
    const pick = () => { selStars = +s.dataset.v; paint(selStars); stars.forEach(x => x.setAttribute('aria-checked', +x.dataset.v === selStars)); };
    s.addEventListener('click', pick);
    s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    s.addEventListener('mouseenter', () => paint(+s.dataset.v));
    s.addEventListener('mouseleave', () => paint(selStars));
  });
  paint(selStars);

  textEl.addEventListener('input', () => { counter.textContent = `${textEl.value.length} / 500`; });

  document.getElementById('revPhotoInput').addEventListener('change', async e => {
    const input = e.target, file = input.files[0];
    const preview = document.getElementById('revPhotoPreview');
    const checking = document.getElementById('revPhotoChecking');
    approvedPhoto = null; preview.style.display = 'none'; photoErr.textContent = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { photoErr.textContent = 'Please choose an image file.'; input.value = ''; return; }
    if (file.size > 2 * 1024 * 1024) { photoErr.textContent = 'Photo must be smaller than 2 MB.'; input.value = ''; return; }

    checking.style.display = 'block';
    const b64 = await fileToBase64(file);
    const result = await checkImageWithAI(b64, file.type);
    checking.style.display = 'none';
    if (!result.ok) { photoErr.textContent = '🚫 Image not allowed: ' + result.reason + '. Please use a different photo.'; input.value = ''; return; }
    approvedPhoto = 'data:' + file.type + ';base64,' + b64;
    preview.src = approvedPhoto; preview.style.display = 'block';
    showToast('✅ Photo approved!', 'success');
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = nameEl.value.trim(), rawText = textEl.value.trim();
    nameErr.textContent = textErr.textContent = '';
    nameEl.classList.remove('is-invalid'); textEl.classList.remove('is-invalid');

    let bad = false;
    if (name.length < 2) { nameErr.textContent = 'Please enter your name (at least 2 characters).'; nameEl.classList.add('is-invalid'); bad = true; }
    if (hasHardBlock(name) || hasHardBlock(rawText)) { textErr.textContent = '⚠️ Your review contains prohibited language and cannot be submitted.'; textEl.classList.add('is-invalid'); bad = true; }
    else if (rawText.length < 10) { textErr.textContent = 'Please write at least 10 characters.'; textEl.classList.add('is-invalid'); bad = true; }
    if (bad) return;

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      await insertRev({
        name: censorText(name),
        text: censorText(rawText),
        stars: selStars,
        date: new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }),
        photo: approvedPhoto || null
      });
    } catch (err) {
      console.error('Review insert failed:', err);
      showToast('Could not post your review. Please try again.', 'error');
      btn.disabled = false;
      return;
    }
    await renderReviews();
    form.style.display = 'none';
    document.getElementById('revSuccess').style.display = 'block';
    showToast('Review submitted! 🌼', 'success');
    setTimeout(() => {
      form.reset(); selStars = 5; paint(5); approvedPhoto = null; counter.textContent = '0 / 500';
      document.getElementById('revPhotoPreview').style.display = 'none';
      form.style.display = 'flex';
      document.getElementById('revSuccess').style.display = 'none';
      btn.disabled = false;
    }, 3500);
  });
})();

renderReviews();
