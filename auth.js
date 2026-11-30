/* ==========================================================
   auth.js — Login, Sign Up and Forgot Password pages
   Uses your Supabase Auth endpoints (unchanged).
   ========================================================== */
(function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const $id = id => document.getElementById(id);
  const next = safeNext(new URLSearchParams(location.search).get('next'));
  if (next !== 'index.html') document.querySelectorAll('[data-keep-next]').forEach(a => { a.href += '?next=' + encodeURIComponent(next); });

  function setErr(input, text) {
    const err = $id(input.id + 'Error');
    if (err) err.textContent = text;
    input.classList.toggle('is-invalid', !!text);
    input.setAttribute('aria-invalid', !!text);
    return !!text;
  }
  function banner(id, type, text) {
    const el = $id(id);
    if (!el) return;
    el.className = 'form-msg show ' + type;
    el.textContent = text;
  }
  function clearBanner(id) { const el = $id(id); if (el) { el.className = 'form-msg'; el.textContent = ''; } }
  function busy(btn, on, label) {
    btn.disabled = on;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; }
    else if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }

  /* show / hide password */
  document.querySelectorAll('.pw-toggle').forEach(b => b.addEventListener('click', () => {
    const input = $id(b.dataset.target);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.textContent = show ? '🙈' : '👁';
    b.setAttribute('aria-pressed', show);
    b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));

  /* ---------- LOGIN ---------- */
  const loginForm = $id('loginForm');
  if (loginForm) {
    if (isLoggedIn()) banner('loginMsg', 'success', `You’re already logged in as ${localStorage.getItem('sb_user_email')}.`);
    const eEl = $id('loginEmail'), pEl = $id('loginPassword');

    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      clearBanner('loginMsg');
      const email = eEl.value.trim().toLowerCase(), password = pEl.value;
      let bad = false;
      bad = setErr(eEl, !EMAIL_RE.test(email) ? 'Enter a valid email, like you@example.com.' : '') || bad;
      bad = setErr(pEl, !password ? 'Enter your password.' : '') || bad;
      if (bad) { (loginForm.querySelector('.is-invalid')).focus(); return; }

      const btn = loginForm.querySelector('button[type=submit]');
      busy(btn, true, 'Signing in…');
      try {
        const res = await fetch(SUPA_URL + '/auth/v1/token?grant_type=password', {
          method: 'POST',
          headers: { 'apikey': SUPA_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) {
          const raw = (data.error_description || data.msg || '').toLowerCase();
          banner('loginMsg', 'error',
            raw.includes('not confirmed') ? 'Please confirm your email first — check your inbox for the link.'
              : raw.includes('invalid') ? 'Incorrect email or password. Please try again.'
              : (data.error_description || data.msg || 'Could not log in. Please try again.'));
          busy(btn, false);
          return;
        }
        saveSession(data, email);
        logSystemAction('USER_LOGIN', `User logged in: ${email}`);
        setFlash('Logged in successfully! 🌸', 'success');
        banner('loginMsg', 'success', 'Login successful! Taking you back to the shop…');
        setTimeout(() => { location.href = next; }, 700);
      } catch (err) {
        banner('loginMsg', 'error', 'Network problem. Check your connection and try again.');
        busy(btn, false);
      }
    });
  }

  /* ---------- SIGN UP ---------- */
  const signupForm = $id('signupForm');
  if (signupForm) {
    const nameEl = $id('suName'), userEl = $id('suUser'), emailEl = $id('suEmail'), passEl = $id('suPass'), confEl = $id('suConfirm');
    const meter = $id('pwMeter'), meterLabel = $id('pwLabel');

    passEl.addEventListener('input', () => {                     // password strength meter
      const v = passEl.value;
      let score = 0;
      if (v.length >= 6) score++;
      if (v.length >= 10) score++;
      if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
      if (/\d/.test(v)) score++;
      if (/[^A-Za-z0-9]/.test(v)) score++;
      if (!v) score = 0;
      const labels = ['', 'Weak', 'Weak', 'Okay', 'Strong', 'Very strong'];
      const colors = ['#c0392b', '#c0392b', '#e67e22', '#d4ac0d', '#5e8c5e', '#2f7d4f'];
      meter.style.width = (score * 20) + '%';
      meter.style.background = colors[score];
      meterLabel.textContent = v ? labels[score] : '';
    });

    function validateSignup() {
      let bad = false;
      bad = setErr(nameEl, !/^[A-Za-zÀ-ÿ'’.\- ]{2,60}$/.test(nameEl.value.trim()) ? 'Enter your full name (letters only, at least 2 characters).' : '') || bad;
      bad = setErr(userEl, !/^[A-Za-z0-9_]{3,20}$/.test(userEl.value.trim()) ? 'Username: 3–20 letters, numbers or underscores.' : '') || bad;
      bad = setErr(emailEl, !EMAIL_RE.test(emailEl.value.trim()) ? 'Enter a valid email, like you@example.com.' : '') || bad;
      bad = setErr(passEl, passEl.value.length < 6 ? 'Password must be at least 6 characters.' : '') || bad;
      bad = setErr(confEl, !confEl.value ? 'Please confirm your password.' : confEl.value !== passEl.value ? 'Passwords do not match.' : '') || bad;
      return !bad;
    }
    confEl.addEventListener('input', () => { if (confEl.value) setErr(confEl, confEl.value !== passEl.value ? 'Passwords do not match.' : ''); });

    signupForm.addEventListener('submit', async e => {
      e.preventDefault();
      clearBanner('signupMsg');
      if (!validateSignup()) { signupForm.querySelector('.is-invalid').focus(); return; }

      const email = emailEl.value.trim().toLowerCase(), password = passEl.value;
      const btn = signupForm.querySelector('button[type=submit]');
      busy(btn, true, 'Creating account…');
      try {
        // 1. register through Supabase Auth (full name + username kept as account metadata)
        const res = await fetch(SUPA_URL + '/auth/v1/signup', {
          method: 'POST',
          headers: { 'apikey': SUPA_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, data: { full_name: nameEl.value.trim(), username: userEl.value.trim() } })
        });
        const data = await res.json();
        if (!res.ok) {
          const raw = (data.msg || data.error_description || '').toLowerCase();
          banner('signupMsg', 'error', raw.includes('already') ? 'That email is already registered. Try logging in instead.' : (data.msg || data.error_description || 'Sign up failed. Please try again.'));
          busy(btn, false);
          return;
        }

        // 2. save the profile row (same as your original code)
        const userId = data.id || (data.user && data.user.id);
        if (userId) {
          await sbFetch('/rest/v1/profiles', {
            method: 'POST',
            headers: { 'Prefer': 'return=minimal', 'Authorization': 'Bearer ' + (data.access_token || SUPA_KEY) },
            body: JSON.stringify({ id: userId, email })
          }).catch(() => {});
        }
        logSystemAction('USER_SIGNUP', `New user registered and saved to database: ${email}`);

        setFlash(data.access_token ? 'Account created successfully! 🎉 You can now log in.' : 'Account created! 🎉 Check your email to confirm it, then log in.', 'success');
        banner('signupMsg', 'success', 'Account created! Redirecting you to the login page…');
        setTimeout(() => { location.href = 'login.html' + (next !== 'index.html' ? '?next=' + encodeURIComponent(next) : ''); }, 1200);
      } catch (err) {
        banner('signupMsg', 'error', 'Network problem. Check your connection and try again.');
        busy(btn, false);
      }
    });
  }

  /* ---------- FORGOT PASSWORD ---------- */
  const forgotForm = $id('forgotForm');
  if (forgotForm) {
    const eEl = $id('fpEmail');
    forgotForm.addEventListener('submit', async e => {
      e.preventDefault();
      clearBanner('forgotMsg');
      $id('forgotDone').classList.remove('show');
      const email = eEl.value.trim().toLowerCase();
      if (setErr(eEl, !EMAIL_RE.test(email) ? 'Enter the email you registered with.' : '')) { eEl.focus(); return; }

      const btn = forgotForm.querySelector('button[type=submit]');
      busy(btn, true, 'Sending…');
      try {
        const res = await fetch(SUPA_URL + '/auth/v1/recover', {
          method: 'POST',
          headers: { 'apikey': SUPA_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        if (!res.ok) {
          banner('forgotMsg', 'error', 'Could not send the recovery email. Please try again later.');
          busy(btn, false);
          return;
        }
        logSystemAction('PASSWORD_RESET', `Password reset requested for: ${email}`);
        $id('forgotSentTo').textContent = email;
        $id('forgotDone').classList.add('show');
        showToast('Password reset link sent! ✉️', 'success');
        forgotForm.reset();
        busy(btn, false);
      } catch (err) {
        banner('forgotMsg', 'error', 'Network problem. Check your connection and try again.');
        busy(btn, false);
      }
    });
  }
})();
