/* Bertrand STIVALET: site interactions. No dependencies, no network calls. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Footer year ---------------- */
  const y = $('.year');
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------------- Nav: scrolled state, progress, active link ---------------- */
  const nav = $('.nav');
  const progress = $('.progress');
  const onScroll = () => {
    const st = window.scrollY;
    nav.classList.toggle('scrolled', st > 10);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--p', max > 0 ? (st / max).toFixed(4) : 0);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const links = $$('#nav-links a[href^="#"]');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const secObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove('active'));
      const a = byId.get(e.target.id);
      if (a && !a.classList.contains('nav-cta')) a.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => secObs.observe(s));

  // Mobile menu
  const toggle = $('.nav-toggle');
  const menu = $('#nav-links');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    nav.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------------- Reveal on scroll (with sibling stagger) ---------------- */
  const reveals = $$('.reveal, .sec-grid');
  reveals.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 0.07}s`);
  });
  const revObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  reveals.forEach((el) => revObs.observe(el));

  /* ---------------- Animated counters ---------------- */
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      const el = e.target;
      const target = +el.dataset.count;
      const suffix = el.dataset.suffix || '';
      if (reduced) { el.textContent = target + suffix; return; }
      const dur = 1400;
      const t0 = performance.now();
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(target * eased) + suffix;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => { if (!reduced) el.textContent = '0'; countObs.observe(el); });

  /* ---------------- Live Geneva clock ---------------- */
  const clock = $('.clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hour12: false });
    const zone = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', timeZoneName: 'short' });
    const render = () => {
      const now = new Date();
      const [h, m] = fmt.format(now).split(':');
      const tz = (zone.formatToParts(now).find((p) => p.type === 'timeZoneName') || {}).value || '';
      clock.textContent = '';
      const colon = document.createElement('span');
      colon.className = 'colon';
      colon.textContent = ':';
      clock.append(h, colon, `${m} ${tz.replace('GMT+1', 'CET').replace('GMT+2', 'CEST')}`);
      clock.setAttribute('datetime', now.toISOString());
    };
    render();
    setInterval(render, 15000);
  }

  /* ---------------- Ridge parallax (very subtle) ---------------- */
  const alps = $('.alps');
  const hero = $('.hero');
  if (alps && !reduced && window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      alps.style.setProperty('--px', (((e.clientX - r.left) / r.width) - 0.5).toFixed(3));
      alps.style.setProperty('--py', (((e.clientY - r.top) / r.height) - 0.5).toFixed(3));
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { alps.style.setProperty('--px', 0); alps.style.setProperty('--py', 0); });
  }

  /* ---------------- Research filters ---------------- */
  const chips = $$('.chip');
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => { x.classList.toggle('active', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    const f = c.dataset.filter;
    $$('.pub').forEach((p) => {
      p.classList.toggle('hidden', f !== 'all' && p.dataset.type !== f);
      p.classList.add('in');
    });
  }));
})();
