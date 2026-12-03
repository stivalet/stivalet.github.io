/* Bertrand STIVALET: site interactions. No dependencies, no network calls. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const reveals = $$('.reveal');
  reveals.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
  });
  const revObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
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
      const dur = 1600;
      const t0 = performance.now();
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const eased = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
        el.textContent = Math.round(target * eased) + suffix;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => { if (!reduced) el.textContent = '0'; countObs.observe(el); });

  /* ---------------- Card spotlight ---------------- */
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest && e.target.closest('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - r.left}px`);
    card.style.setProperty('--y', `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ---------------- Hero grid follows cursor ---------------- */
  const hero = $('.hero');
  const grid = $('.grid-bg');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    grid.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    grid.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, { passive: true });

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

  /* ---------------- Name decode / scramble ---------------- */
  const GLYPHS = '!<>-_\\/[]{}=+*^?#$%&01ABCDEF';
  const scramble = (el, delay) => {
    const text = el.dataset.text;
    const len = text.length;
    const start = performance.now() + delay;
    const perChar = 55;
    const settle = 380;
    el.setAttribute('aria-label', text);
    const frame = (t) => {
      const elapsed = t - start;
      let out = '';
      let done = true;
      for (let i = 0; i < len; i++) {
        const at = i * perChar + settle;
        if (elapsed >= at) out += text[i];
        else { done = false; out += elapsed < 0 ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      }
      el.textContent = out;
      if (!done) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  if (!reduced) $$('.scramble').forEach((el, i) => scramble(el, 150 + i * 260));

  /* ---------------- Matrix-style glyph rain ---------------- */
  const canvas = $('.matrix');
  const ctx = canvas.getContext('2d');
  const RAIN = '0123456789ABCDEF<>/{}[]$#*+=:;アカサタナハマヤラワ';
  let cols = [];
  let fs = 15;
  let W = 0;
  let H = 0;
  let raf = 0;
  let running = false;
  let last = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fs = W < 700 ? 13 : 15;
    const n = Math.ceil(W / (fs * 1.25));
    cols = Array.from({ length: n }, () => ({ y: Math.random() * -H, v: 0.5 + Math.random() * 0.9 }));
    ctx.fillStyle = '#05080a'; ctx.fillRect(0, 0, W, H);
    if (reduced) drawStatic();
  };
  const drawStatic = () => {
    ctx.font = `${fs}px "JetBrains Mono", monospace`;
    for (let i = 0; i < cols.length; i++) {
      for (let y = 0; y < H; y += fs * 1.4) {
        if (Math.random() > 0.08) continue;
        ctx.fillStyle = `rgba(61,255,154,${0.08 + Math.random() * 0.25})`;
        ctx.fillText(RAIN[(Math.random() * RAIN.length) | 0], i * fs * 1.25, y);
      }
    }
  };
  const draw = (t) => {
    raf = requestAnimationFrame(draw);
    if (t - last < 50) return; // ~20fps is plenty and easy on batteries
    last = t;
    ctx.fillStyle = 'rgba(5, 8, 10, 0.12)';
    ctx.fillRect(0, 0, W, H);
    ctx.font = `${fs}px "JetBrains Mono", monospace`;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const ch = RAIN[(Math.random() * RAIN.length) | 0];
      const x = i * fs * 1.25;
      ctx.fillStyle = Math.random() > 0.975 ? 'rgba(220,255,235,0.9)' : (i % 7 === 0 ? 'rgba(46,230,255,0.55)' : 'rgba(61,255,154,0.55)');
      ctx.fillText(ch, x, c.y);
      c.y += fs * c.v;
      if (c.y > H && Math.random() > 0.97) { c.y = Math.random() * -200; c.v = 0.5 + Math.random() * 0.9; }
    }
  };
  const start = () => { if (!running && !reduced) { running = true; raf = requestAnimationFrame(draw); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  resize();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : hero.getBoundingClientRect().bottom > 0 && start()));

  /* ---------------- Interactive terminal ---------------- */
  const out = $('.term-out');
  const body = $('.term-body');
  const form = $('.term-form');
  const input = $('#term-input');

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
    body.scrollTop = body.scrollHeight;
  };
  const promptLine = (cmd) => write(span('➜ ', 'p'), span('~ ', 'c'), cmd);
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
      write('Chief Information Security Officer @ MKS PAMP · Geneva, CH');
      write(span('15+ years · CISO · ex-pentester · ex-NIST researcher · CISSP', 'm'));
    },
    experience: () => {
      [['2026–now', 'CISO', 'MKS PAMP'], ['2023–2026', 'CISO', 'Hublot (LVMH)'], ['2018–2023', 'ICT Security Expert', 'ICRC'],
        ['2016–2018', 'Security Engineer / Pentester', 'immunIT'], ['2011–2016', 'Security Engineer / Researcher', 'NIST']]
        .forEach(([d, r, o], i) => write(span(d.padEnd(11), i ? 'm' : 'ok'), r, span(` @ ${o}`, 'c')));
    },
    certs: () => write(span('[✓] ', 'ok'), 'CISSP: Certified Information Systems Security Professional'),
    awards: () => {
      write(span('★ ', 'w'), 'IEEE ICST 2016 Best Paper Award (Tool Demo Track)');
      ['United Nations', 'UN Women', 'European Broadcasting Union'].forEach((o) => write(span('◆ ', 'ok'), `${o}: Hall of Fame, responsible disclosure`));
    },
    research: () => { write('7 publications & 3 talks on SAST, test-suite generation and more.'); write(span('→ jumping to research…', 'm')); goTo('research'); },
    contact: () => write('LinkedIn: ', link('linkedin.com/in/bertrandstivalet', 'https://www.linkedin.com/in/bertrandstivalet/')),
    ls: () => write(...sections.map((s) => span(`${s}/  `, 'c'))),
    cd: (arg) => {
      const id = (arg || '').replace(/\/$/, '');
      if (!id || id === '~') return write(span('already home.', 'm'));
      if (sections.includes(id)) { write(span(`→ ${id}`, 'm')); goTo(id); }
      else write(span(`cd: no such section: ${id}`, 'w'));
    },
    clear: () => { out.textContent = ''; },
    date: () => write(new Date().toString()),
    sudo: () => write(span('visitor is not in the sudoers file. This incident will be reported.', 'w')),
    rm: () => write(span('Permission denied. Least privilege works.', 'w')),
    nmap: () => write(span('Scanning detected. Nice try. Use ', 'w'), span('contact', 'c'), span(' instead.', 'w')),
    exit: () => write(span('There is no escape. But there is LinkedIn: type ', 'm'), span('contact', 'c')),
  };
  COMMANDS.xp = COMMANDS.experience;
  COMMANDS.about = () => goTo('about');
  COMMANDS.hack = COMMANDS.nmap;

  const history = [];
  let hIdx = 0;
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
  body.addEventListener('click', () => { if (!form.hidden && !window.getSelection().toString()) input.focus({ preventScroll: true }); });

  const typeCmd = async (cmd) => {
    const p = span('', null);
    const cur = span('', 'cursor');
    out.append(span('➜ ', 'p'), span('~ ', 'c'), p, cur);
    for (const ch of cmd) { p.textContent += ch; await sleep(45 + Math.random() * 55); }
    await sleep(260);
    cur.remove();
    out.append('\n');
  };

  const intro = async () => {
    const script = [
      ['whoami', COMMANDS.whoami],
      ['cat mindset.txt', () => {
        write(span('[✓] ', 'ok'), 'Think like an attacker');
        write(span('[✓] ', 'ok'), 'Align security with business goals');
        write(span('[✓] ', 'ok'), 'People > technology');
      }],
      ['experience', COMMANDS.experience],
    ];
    if (reduced) {
      script.forEach(([c, f]) => { promptLine(c); f(); });
    } else {
      await sleep(900);
      for (const [c, f] of script) { await typeCmd(c); f(); await sleep(450); }
    }
    write(span('Type ', 'm'), span('help', 'c'), span(' to explore. This terminal is interactive.', 'm'));
    form.hidden = false;
  };
  intro();

  /* ---------------- A note for the curious ---------------- */
  console.log('%c> Curious, are we?', 'color:#3dff9a;font:600 16px monospace');
  console.log('%cNo trackers, no cookies, strict CSP. Responsible disclosure welcome via LinkedIn: https://www.linkedin.com/in/bertrandstivalet/', 'color:#8a9c97;font:12px monospace');
})();
