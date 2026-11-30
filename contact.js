/* ==========================================================
   contact.js — validated contact / commission form (simulated send)
   ========================================================== */
(function () {
  const form = document.getElementById('contactForm');
  if (!form) return;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const f = id => document.getElementById(id);
  const msgEl = f('cMessage'), counter = f('cCount');

  msgEl.addEventListener('input', () => { counter.textContent = `${msgEl.value.length} / 500`; });

  function setErr(input, text) {
    const err = f(input.id + 'Error');
    if (err) err.textContent = text;
    input.classList.toggle('is-invalid', !!text);
    input.setAttribute('aria-invalid', !!text);
    return !!text;
  }

  function validate() {
    let bad = false;
    bad = setErr(f('cFirst'), f('cFirst').value.trim().length < 2 ? 'Enter your first name (at least 2 letters).' : '') || bad;
    bad = setErr(f('cLast'), f('cLast').value.trim().length < 2 ? 'Enter your last name (at least 2 letters).' : '') || bad;
    bad = setErr(f('cEmail'), !EMAIL_RE.test(f('cEmail').value.trim()) ? 'Enter a valid email, like you@example.com.' : '') || bad;
    const len = msgEl.value.trim().length;
    bad = setErr(msgEl, len < 10 ? 'Tell us a bit more (at least 10 characters).' : len > 500 ? 'Please keep it under 500 characters.' : '') || bad;
    return !bad;
  }

  ['cFirst', 'cLast', 'cEmail', 'cMessage'].forEach(id => f(id).addEventListener('blur', validate));

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) { form.querySelector('.is-invalid')?.focus(); return; }
    if (!confirm('Send this message to Xia?')) return;

    const first = f('cFirst').value.trim(), last = f('cLast').value.trim();
    const email = f('cEmail').value.trim(), flower = f('cFlower').value.trim(), msg = msgEl.value.trim();

    const body = `Hi Xia!\n\n${msg}\n\nFavourite flower: ${flower || '—'}\nName: ${first} ${last}\nEmail: ${email}`;
    f('mailLink').href = 'mailto:hannahalexiag@gmail.com?subject=' + encodeURIComponent('Fuzz & Bloom inquiry from ' + first) + '&body=' + encodeURIComponent(body);
    f('contactName').textContent = first;

    f('contactSuccess').classList.add('show');
    form.reset();
    counter.textContent = '0 / 500';
    f('contactSuccess').scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Message ready! 🌼', 'success');
  });
})();
