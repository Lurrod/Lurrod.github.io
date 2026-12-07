/* Titouan Borde — portfolio interactions (shared FR / EN) */
(function () {
  'use strict';
  const lang = (document.documentElement.lang || 'fr').toLowerCase();
  const isEN = lang.startsWith('en');
  const T = isEN
    ? {
        sending: 'Sending…',
        menuOpen: 'Open menu',
        menuClose: 'Close menu',
        ok: { title: 'Message sent', message: "Thanks! I'll get back to you very soon." },
        invalid: { title: 'A few fields to check', message: 'Please review the highlighted fields.' },
        rate: { title: 'Easy there', message: 'Several messages in a row. Please try again in a few minutes.' },
        err: { title: "Couldn't send", message: 'Something went wrong. Retry, or write to contact@titouan-borde.com.' },
      }
    : {
        sending: 'Envoi en cours…',
        menuOpen: 'Ouvrir le menu',
        menuClose: 'Fermer le menu',
        ok: { title: 'Message envoyé', message: 'Merci ! Je vous réponds très vite.' },
        invalid: { title: 'Quelques champs à revoir', message: 'Vérifiez les champs signalés.' },
        rate: { title: 'Doucement', message: "Plusieurs messages d'affilée. Réessayez dans quelques minutes." },
        err: { title: 'Envoi impossible', message: 'Une erreur est survenue. Réessayez, ou écrivez à contact@titouan-borde.com.' },
      };

  const reduceMo = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* Hero reveals immediately */
  document.querySelectorAll('.hero .reveal').forEach(el => el.classList.add('in'));

  /* Nav: scroll state, active link, glow parallax (glows cross left↔right by scroll progress) */
  const nav = document.getElementById('nav');
  const links = [...document.querySelectorAll('.nav-links a')];
  // Only in-page anchors mark a section active (the CV link is a download).
  const ids = links.map(a => a.getAttribute('href') || '').filter(h => h.startsWith('#')).map(h => h.slice(1));
  const sections = ids.map(id => document.getElementById(id)).filter(Boolean);
  const plls = [...document.querySelectorAll('.pll')];

  addEventListener('scroll', () => {
    if (nav) nav.classList.toggle('scrolled', scrollY > 40);
    let cur = null; // above the first section (hero): no link is active
    for (const s of sections) { if (scrollY >= s.offsetTop - 160) cur = s.id; }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) cur = ids[ids.length - 1];
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
    if (!reduceMo && plls.length) {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const prog = Math.min(1, scrollY / max), dist = innerWidth * 0.78;
      plls.forEach(p => { p.style.transform = 'translate3d(' + (p.dataset.dir * prog * dist) + 'px,0,0)'; });
    }
  }, { passive: true });

  /* Mobile menu — floating bar, same choreography as Vol d'Histoire (style.css):
     .open widens the bar, unrolls the panel and lifts the links in cascade. */
  const burger = document.getElementById('burger');
  const MOBILE_MENU = matchMedia('(max-width:920px)');
  if (burger && nav) {
    const scrim = document.createElement('div');
    scrim.className = 'nav-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    document.body.appendChild(scrim);

    const setMenu = (open) => {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? T.menuClose : T.menuOpen);
      scrim.classList.toggle('show', open);
      document.body.classList.toggle('nav-open', open);
    };
    const isOpen = () => nav.classList.contains('open');

    burger.addEventListener('click', () => {
      setMenu(!isOpen());
      if (isOpen()) links[0] && links[0].focus({ preventScroll: true });
    });
    scrim.addEventListener('click', () => setMenu(false));
    links.forEach(a => a.addEventListener('click', () => setMenu(false)));
    MOBILE_MENU.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      const focusInMenu = nav.querySelector('.nav-links').contains(document.activeElement);
      setMenu(false);
      if (focusInMenu) burger.focus();
    });
  }

  /* Reveal on scroll */
  const io = new IntersectionObserver((es) => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal:not(.in)').forEach(el => io.observe(el));

  /* Stat counters */
  const counted = new WeakSet();
  const cio = new IntersectionObserver((es) => {
    es.forEach(e => {
      if (!e.isIntersecting || counted.has(e.target)) return;
      counted.add(e.target);
      const el = e.target, target = +el.dataset.count; let n = 0;
      const step = Math.max(1, Math.round(target / 48));
      const tm = setInterval(() => { n += step; if (n >= target) { n = target; clearInterval(tm); } el.textContent = n; }, 22);
    });
  }, { threshold: .6 });
  document.querySelectorAll('.stat b[data-count]').forEach(el => cio.observe(el));

  /* Hero forms — independent parallax per shape */
  const hfs = [...document.querySelectorAll('.hf')];
  if (hfs.length && !reduceMo) {
    addEventListener('pointermove', (e) => {
      const x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5);
      hfs.forEach(el => {
        if (el.classList.contains('is-morphing')) return; // nav-morph.js owns the tiles' geometry
        const d = +el.dataset.depth; el.style.transform = 'translate3d(' + (x * d) + 'px,' + (y * d) + 'px,0)';
      });
    }, { passive: true });
  }

  /* Footer signature — the inner light follows the pointer with an eased lag */
  const sign = document.querySelector('.foot-sign');
  if (sign && !reduceMo && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const rest = { x: 50, y: 35, i: .55 };
    let target = rest, cur = rest, raf = 0;
    const tick = () => {
      cur = { x: cur.x + (target.x - cur.x) * .07, y: cur.y + (target.y - cur.y) * .07, i: cur.i + (target.i - cur.i) * .05 };
      sign.style.setProperty('--gx', cur.x + '%');
      sign.style.setProperty('--gy', cur.y + '%');
      sign.style.setProperty('--gi', cur.i);
      const settled = Math.abs(target.x - cur.x) < .05 && Math.abs(target.y - cur.y) < .05 && Math.abs(target.i - cur.i) < .002;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const foot = sign.closest('footer');
    foot.addEventListener('pointermove', (e) => {
      const r = sign.getBoundingClientRect();
      target = { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, i: 1 };
      run();
    }, { passive: true });
    foot.addEventListener('pointerleave', () => { target = rest; run(); });
  }

  /* Contact form — posted to the site's own API (server/), feedback as toasts */
  const form = document.getElementById('contactForm');
  if (form) {
    const btn = form.querySelector('.btn-submit');
    const label = btn.querySelector('.bt');
    const original = label.textContent;
    const fields = [...form.querySelectorAll('input[name], textarea[name]')];
    const notify = (type, { title, message }) => window.toast && window.toast({ type, title, message });
    const markInvalid = (names) => fields.forEach(f => f.toggleAttribute('aria-invalid', names.includes(f.name)));
    const fieldErrors = (body) => (body && body.data && body.data.fields) || {};

    // The API words field errors in French: show them as-is on the FR page.
    const invalidMessage = (errors) => (isEN ? T.invalid.message : Object.values(errors).join(' ') || T.invalid.message);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      btn.disabled = true; label.textContent = T.sending;
      markInvalid([]);
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), lang: isEN ? 'en' : 'fr' }),
        });
        const body = await res.json().catch(() => null);
        const errors = fieldErrors(body);
        if (res.ok && body && body.success) {
          notify('success', T.ok); form.reset();
        } else if (res.status === 429) {
          notify('info', T.rate);
        } else if (res.status === 400 && Object.keys(errors).length) {
          markInvalid(Object.keys(errors));
          notify('error', { title: T.invalid.title, message: invalidMessage(errors) });
        } else {
          notify('error', T.err);
        }
      } catch {
        notify('error', T.err);
      } finally {
        label.textContent = original; btn.disabled = false;
      }
    });
  }
})();
