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

  /* ---------------- Interactive terminal ---------------- */
  const out = $('.term-out');
  const tbody = $('.term-body');
  const form = $('.term-form');
  const input = $('#term-input');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Output is always built from text nodes: nothing typed is ever parsed as HTML.
  const span = (text, cls) => { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; return s; };
  const link = (text, href) => {
    const a = document.createElement('a'); a.textContent = text; a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  const write = (...parts) => {
    parts.forEach((p) => out.append(typeof p === 'string' ? document.createTextNode(p) : p));
    out.append('\n');
    tbody.scrollTop = tbody.scrollHeight;
  };
  const promptLine = (cmd) => write(span('$ ', 'p'), cmd);
  const goTo = (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
  const sections = ['about', 'experience', 'recognition', 'research', 'education', 'contact'];

  const COMMANDS = {
    help: () => {
      write(span('Available commands:', 'm'));
      [['whoami', 'who is behind this page'], ['experience', 'career timeline'], ['certs', 'certifications'],
        ['awards', 'recognition & Halls of Fame'], ['research', 'publications & talks'], ['contact', 'get in touch'],
        ['cd <section>', 'jump to a section'], ['ls', 'list sections'], ['clear', 'clear the screen']]
        .forEach(([c, d]) => write('  ', span(c.padEnd(14), 'c'), span(d, 'm')));
    },
    whoami: () => {
      write(span('Bertrand STIVALET', 'ok'));
      write('Chief Information Security Officer @ MKS PAMP, Geneva, CH');
      write(span('15+ years · CISO · ex-pentester · ex-NIST researcher · CISSP', 'm'));
    },
    experience: () => {
      [['2026–now', 'CISO', 'MKS PAMP'], ['2023–2026', 'CISO', 'Hublot (LVMH)'], ['2018–2023', 'ICT Security Expert', 'ICRC'],
        ['2016–2018', 'Security Engineer / Pentester', 'immunIT'], ['2011–2016', 'Security Engineer / Researcher', 'NIST']]
        .forEach(([d, r, o], i) => write(span(d.padEnd(11), i ? 'm' : 'p'), r, span(` @ ${o}`, i ? 'm' : 'c')));
    },
    certs: () => write(span('[✓] ', 'p'), 'CISSP: Certified Information Systems Security Professional'),
    awards: () => {
      write(span('★ ', 'p'), 'IEEE ICST 2016 Best Paper Award (Tool Demo Track)');
      ['United Nations', 'UN Women', 'European Broadcasting Union'].forEach((o) => write(span('■ ', 'p'), `${o}: Hall of Fame, responsible disclosure`));
    },
    research: () => { write('7 publications and 3 talks on SAST, test-suite generation and more.'); write(span('→ jumping to research…', 'm')); goTo('research'); },
    contact: () => write('LinkedIn: ', link('linkedin.com/in/bertrandstivalet', 'https://www.linkedin.com/in/bertrandstivalet/')),
    ls: () => write(...sections.map((s) => span(`${s}/  `, 'c'))),
    cd: (arg) => {
      const id = (arg || '').replace(/\/$/, '');
      if (!id || id === '~') return write(span('already home.', 'm'));
      if (sections.includes(id)) { write(span(`→ ${id}`, 'm')); goTo(id); }
      else write(span(`cd: no such section: ${id.slice(0, 40)}`, 'w'));
    },
    clear: () => { out.textContent = ''; },
    date: () => write(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Zurich' }) + ' (Geneva)'),
    sudo: () => write(span('visitor is not in the sudoers file. This incident will be reported.', 'w')),
    rm: () => write(span('Permission denied. Least privilege works.', 'w')),
    nmap: () => write(span('Scan detected. Nice try. Type ', 'w'), span('contact', 'c'), span(' instead.', 'w')),
    exit: () => write(span('No escape, but there is LinkedIn: type ', 'm'), span('contact', 'c')),
  };
  COMMANDS.xp = COMMANDS.experience;
  COMMANDS.hack = COMMANDS.nmap;
  COMMANDS.about = () => goTo('about');

  const history = [];
  let hIdx = 0;
  let busy = true; // until the intro has finished
  const run = (raw) => {
    const line = raw.trim();
    promptLine(line);
    if (!line) return;
    history.push(line); hIdx = history.length;
    const [cmd, ...args] = line.split(/\s+/);
    const fn = COMMANDS[cmd.toLowerCase()];
    if (fn) fn(args.join(' '));
    else write(span(`command not found: ${cmd.slice(0, 40)}`, 'w'), span('. Type ', 'm'), span('help', 'c'));
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && hIdx > 0) { hIdx--; input.value = history[hIdx]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ''; e.preventDefault(); }
  });
  tbody.addEventListener('click', () => { if (!form.hidden && !window.getSelection().toString()) input.focus({ preventScroll: true }); });

  const typeCmd = async (cmd) => {
    const p = span('', null);
    const cur = span('', 'cursor');
    out.append(span('$ ', 'p'), p, cur);
    for (const ch of cmd) { p.textContent += ch; await sleep(reduced ? 0 : 40 + Math.random() * 50); }
    await sleep(reduced ? 0 : 240);
    cur.remove();
    out.append('\n');
  };

  $$('.cmd').forEach((b) => b.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    await typeCmd(b.dataset.cmd);
    const [c, ...a] = b.dataset.cmd.split(' ');
    history.push(b.dataset.cmd); hIdx = history.length;
    COMMANDS[c](a.join(' '));
    busy = false;
  }));

  const intro = async () => {
    await typeCmd('whoami');
    COMMANDS.whoami();
    await sleep(reduced ? 0 : 400);
    await typeCmd('cat mindset.txt');
    write(span('[✓] ', 'p'), 'Think like an attacker');
    write(span('[✓] ', 'p'), 'Align security with business goals');
    write(span('[✓] ', 'p'), 'People > technology');
    write('');
    write(span('Type ', 'm'), span('help', 'c'), span(' or pick a command. This terminal is interactive.', 'm'));
    form.hidden = false;
    busy = false;
  };
  const termObs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { termObs.disconnect(); intro(); } }, { threshold: 0.4 });
  termObs.observe($('.terminal'));

  /* ---------------- A note for the curious ---------------- */
  console.log('%cCurious, are we?', 'color:#d52b1e;font:600 15px sans-serif');
  console.log('%cNo trackers, no cookies, strict CSP. Responsible disclosure welcome via LinkedIn: https://www.linkedin.com/in/bertrandstivalet/', 'color:#6b6b72;font:12px sans-serif');
})();
