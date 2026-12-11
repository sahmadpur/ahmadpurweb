(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ── Headline: split into words that rise in ─────── */
  const h1 = $('[data-split]');
  if (h1) {
    let n = 0;
    const wrapWords = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = part; i.style.setProperty('--n', n++);
            w.append(i); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) wrapWords(child);
      }
    };
    h1.setAttribute('aria-label', h1.textContent);
    wrapWords(h1);
  }

  /* ── Reveal on scroll ────────────────────────────── */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ── Counters ────────────────────────────────────── */
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count;
    if (reduced) { el.textContent = to; return; }
    const t0 = performance.now() + 1100, dur = 1400;
    const tick = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / dur));
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ── Marquee: duplicate tracks for a seamless loop ─ */
  $$('.marquee__row').forEach((row) => {
    const track = $('.marquee__track', row);
    for (let i = 0; i < 3; i++) { const c = track.cloneNode(true); c.setAttribute('aria-hidden', 'true'); row.append(c); }
  });

  /* ── Statement: words light up with the scroll ───── */
  const st = $('#statement');
  let stWords = [];
  if (st) {
    const hot = new Set(['people', 'daily', 'use', 'move.']);
    const words = st.textContent.trim().split(/\s+/);
    st.setAttribute('aria-label', st.textContent.trim());
    st.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span'); s.className = 'sw'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      if (hot.has(w)) s.dataset.hot = '1';
      st.append(s, i < words.length - 1 ? ' ' : '');
      stWords.push(s);
    });
  }

  /* ── Scroll-driven: progress bar, nav, statement, timeline ─ */
  const bar = $('#progress'), nav = $('#nav'), tl = $('#timeline');
  const links = $$('.nav__links a');
  const targets = links.map((a) => $(a.getAttribute('href')));
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (nav) nav.classList.toggle('is-scrolled', y > 40);
    if (st && !reduced) {
      const r = st.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.45)));
      const on = Math.round(p * stWords.length);
      stWords.forEach((s, i) => { const lit = i < on; s.classList.toggle('is-on', lit); s.classList.toggle('is-hot', lit && !!s.dataset.hot); });
    }
    if (tl) {
      const r = tl.getBoundingClientRect();
      tl.style.setProperty('--p', Math.min(1, Math.max(0, (vh * 0.7 - r.top) / r.height)).toFixed(3));
    }
    let active = -1;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < vh * 0.45) active = i; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === active));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ── Pointer effects (mouse only) ────────────────── */
  if (fine && !reduced) {
    const glow = $('#cursorGlow');
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
    addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    const follow = () => { gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12; glow.style.transform = `translate(${gx}px, ${gy}px)`; requestAnimationFrame(follow); };
    follow();

    $$('[data-spot]').forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));

    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.32}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });

    $$('[data-tilt]').forEach((el) => {
      const host = el.parentElement;
      host.addEventListener('pointermove', (e) => {
        const r = host.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `rotateY(${px * 14}deg) rotateX(${-py * 12}deg)`;
      });
      host.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ── Program diagram (SVG, animated pulses) ──────── */
  const dg = $('#diagram');
  if (dg) {
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; return n; };
    const svg = el('svg', { viewBox: '0 0 600 600', 'aria-hidden': 'true' });
    const defs = el('defs');
    const g1 = el('linearGradient', { id: 'dgGrad', x1: 0, y1: 0, x2: 1, y2: 1 });
    g1.append(el('stop', { offset: 0, 'stop-color': '#2f6bff' }), el('stop', { offset: 1, 'stop-color': '#22d3ee' }));
    const g2 = el('radialGradient', { id: 'dgCore', cx: '35%', cy: '30%' });
    g2.append(el('stop', { offset: 0, 'stop-color': '#9ff7ff' }), el('stop', { offset: 0.55, 'stop-color': '#22d3ee' }), el('stop', { offset: 1, 'stop-color': '#2f6bff' }));
    defs.append(g1, g2); svg.append(defs);
    svg.append(el('circle', { class: 'dg-orbit', cx: 300, cy: 300, r: 215 }), el('circle', { class: 'dg-orbit dg-orbit--2', cx: 300, cy: 300, r: 150 }));

    const areas = ['ScanVault', 'E-Queue', 'Corridor Map', 'RailOps', 'Rail Map', 'Train Guide', 'Dashboards'];
    const R = 215, nodes = el('g');
    areas.forEach((name, k) => {
      const a = (-90 + k * 360 / areas.length) * Math.PI / 180, x = 300 + R * Math.cos(a), y = 300 + R * Math.sin(a);
      const id = `dgp${k}`;
      svg.append(el('path', { id, class: 'dg-line', d: `M300 300 L${x.toFixed(1)} ${y.toFixed(1)}`, fill: 'none' }));
      if (!reduced) {
        const dot = el('circle', { class: 'dg-pulse', r: 4.5 });
        const mo = el('animateMotion', { dur: '2.4s', repeatCount: 'indefinite', begin: `${(k * 0.34).toFixed(2)}s`, keyPoints: '0;1', keyTimes: '0;1', calcMode: 'linear' });
        const mp = el('mpath'); mp.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${id}`); mp.setAttribute('href', `#${id}`);
        mo.append(mp); dot.append(mo); svg.append(dot);
      }
      const w = name.length * 9.6 + 44, g = el('g', { class: 'dg-node', style: `--k:${k}` });
      g.append(el('rect', { x: x - w / 2, y: y - 22, width: w, height: 44, rx: 22 }), el('text', { x, y: y + 5, 'text-anchor': 'middle' }, name));
      nodes.append(g);
    });
    svg.append(nodes);
    const core = el('g', { class: 'dg-core' });
    core.append(el('circle', { class: 'c2', cx: 300, cy: 300, r: 62 }), el('circle', { class: 'c2 c3', cx: 300, cy: 300, r: 62 }), el('circle', { class: 'c1', cx: 300, cy: 300, r: 62 }),
      el('text', { x: 300, y: 298 }, 'AI program'), el('text', { class: 's', x: 300, y: 317 }, '7 platforms'));
    svg.append(core);
    dg.append(svg);
  }

  /* ── Hero background: a live network that follows the cursor ─ */
  const cv = $('#net');
  if (cv && !reduced) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, pts = [], dpr = 1, running = true;
    const mouse = { x: -9999, y: -9999 };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(110, (W * H) / 13000));
      pts = Array.from({ length: count }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 1.6 + 0.6 }));
    };
    size(); addEventListener('resize', size);
    cv.parentElement.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
    cv.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) requestAnimationFrame(draw); }).observe(cv);
    const LINK = 140;
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 26000) { const f = (1 - d2 / 26000) * 0.6, d = Math.sqrt(d2) || 1; p.x += (dx / d) * f; p.y += (dy / d) * f; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
          if (d < LINK * LINK) { ctx.strokeStyle = `rgba(80, 150, 255, ${(1 - Math.sqrt(d) / LINK) * 0.32})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        const mdx = a.x - mouse.x, mdy = a.y - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 190) { ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - md / 190) * 0.7})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
        ctx.fillStyle = 'rgba(140, 200, 255, .85)'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  setTimeout(() => document.documentElement.classList.add('is-settled'), 2600);

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
