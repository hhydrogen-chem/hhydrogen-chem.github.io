/* hhhydrogen — small shared behaviours. No libraries. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Highlight the current page in the nav
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a[href]').forEach(a => {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
  });

  // Marquee bulbs: fill every .bulbs row and chase the lights
  document.querySelectorAll('.bulbs').forEach(row => {
    const n = Math.max(8, Math.floor(row.clientWidth / 22));
    row.innerHTML = '<i></i>'.repeat(n);
  });
  const bulbs = [...document.querySelectorAll('.bulbs i')];
  if (bulbs.length) {
    let k = 0;
    const paint = () => bulbs.forEach((b, i) => b.classList.toggle('on', reduce || i % 3 !== k % 3));
    paint();
    if (!reduce) setInterval(() => { k++; paint(); }, 420);
  }

  // Stagger children of any element with data-seq="<selector>"
  document.querySelectorAll('[data-seq]').forEach(p => {
    const sel = p.dataset.seq;
    [...p.querySelectorAll(sel)].forEach((e, i) => { e.classList.add('sq'); e.style.transitionDelay = (i * 0.09) + 's'; });
  });

  // Fade sections in as they scroll into view
  const rv = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('in'));
  else {
    const seen = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(e => seen.observe(e));
  }

  // Count-up numbers: <span data-count="556">556</span>
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = +el.dataset.count;
    if (reduce) return;
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = now => {
        const p = Math.min(1, (now - t0) / 1400);
        el.textContent = Math.round(target * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
  });

  // Opening countdown (home page only, once per visit)
  const leader = document.getElementById('leader');
  if (leader) {
    let seen = false;
    try { seen = sessionStorage.getItem('hh-leader') === '1'; } catch (e) {}
    const close = () => { leader.classList.add('gone'); setTimeout(() => document.body.classList.add('go'), 150); try { sessionStorage.setItem('hh-leader', '1'); } catch (e) {} };
    if (seen || reduce) leader.remove();
    else {
      const num = leader.querySelector('.num'), sweep = leader.querySelector('.sweep');
      const t0 = performance.now();
      const tick = now => {
        if (leader.classList.contains('gone')) return;
        const left = 3 - Math.floor((now - t0) / 650);
        if (left < 1) return close();
        num.textContent = left;
        sweep.style.background = `conic-gradient(rgba(245,196,81,.4) ${(((now - t0) % 650) / 650) * 360}deg, transparent 0deg)`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      leader.querySelector('button').addEventListener('click', close);
      addEventListener('keydown', close, { once: true });
    }
  }
}

/* curtains, poster tilt */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = () => document.body.classList.add('go');
  const leader = document.getElementById('leader');
  if (!leader || leader.classList.contains('gone')) go();

  if (!reduce && matchMedia('(hover: hover)').matches) document.querySelectorAll('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(700px) rotateY(${(x - .5) * 14}deg) rotateX(${(.5 - y) * 12}deg) translateY(-6px)`;
      el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* custom cursor: a pointer tip with a small Erlenmeyer flask.
   The flask fills as you scroll and the contents turn from rock brown to fertilizer green: reaction progress. */
{
  const ok = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ok) {
    document.documentElement.classList.add('has-cur');
    const cur = document.createElement('div');
    cur.className = 'cur';
    cur.innerHTML = `<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <defs><clipPath id="flaskclip"><path d="M22 18 h8 v9 l10 17 q3 6 -4 6 h-20 q-7 0 -4 -6 l10 -17 z"/></clipPath></defs>
      <path d="M1 1 L15 5 L5 15 Z" fill="#1c1916" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
      <g class="flask">
        <g clip-path="url(#flaskclip)"><rect class="liq" x="8" y="40" width="40" height="14" fill="#b49e78"/>
          <circle class="bub" cx="24" cy="46" r="1.6" fill="#fff" opacity=".8"/><circle class="bub" cx="29" cy="44" r="1.2" fill="#fff" opacity=".8"/></g>
        <path d="M22 18 h8 v9 l10 17 q3 6 -4 6 h-20 q-7 0 -4 -6 l10 -17 z" fill="rgba(255,255,255,.35)" stroke="#1c1916" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M20.5 18 h11" stroke="#1c1916" stroke-width="2.6" stroke-linecap="round"/>
      </g></svg><span class="cur-tag">click · rt</span>`;
    const tag = cur.querySelector('.cur-tag'), liq = cur.querySelector('.liq');
    const cv = Object.assign(document.createElement('canvas'), { id: 'dust' });
    document.body.append(cv, cur);
    const cx = cv.getContext('2d'); let W, H;
    const fit = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
    fit(); addEventListener('resize', fit);
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    const ROCK = [180, 158, 120], DONE = [90, 173, 83];
    let col = ROCK;
    const level = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const k = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1;
      const h = 6 + k * 18; liq.setAttribute('y', 50 - h); liq.setAttribute('height', h + 4);
      col = mix(ROCK, DONE, k); liq.setAttribute('fill', `rgb(${col})`);
    };
    level(); addEventListener('scroll', level, { passive: true });
    let mx = -200, my = -200, lx = 0, ly = 0;
    const parts = [];
    const bubble = (n, burst) => { for (let i = 0; i < n; i++) parts.push({ x: mx + 26 + (Math.random() - .5) * 6, y: my + 18, vx: (Math.random() - .5) * (burst ? 3 : .5), vy: -(Math.random() * (burst ? 3 : 1) + .6), l: 1, r: Math.random() * (burst ? 3 : 2) + 1 }); };
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      const sp = Math.hypot(mx - lx, my - ly); lx = mx; ly = my;
      if (sp > 10 && parts.length < 60 && Math.random() < .5) bubble(1);
      const a = e.target.closest('a,button,input[type=range],summary,label');
      cur.classList.toggle('link', !!a);
      if (a) tag.textContent = a.matches('input[type=range]') ? 'Δ rpm' : a.matches('button') ? 'press · rt' : a.target === '_blank' ? 'new tab · rt' : 'click · rt';
    });
    addEventListener('pointerdown', () => { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); bubble(14, true); });
    document.addEventListener('pointerleave', () => { mx = my = -200; });
    const tick = () => {
      cur.style.transform = `translate(${mx}px,${my}px)`;
      cx.clearRect(0, 0, W, H);
      for (const p of parts) { p.x += p.vx + Math.sin(p.y / 9) * .3; p.y += p.vy; p.l -= .022; cx.strokeStyle = `rgba(${col},${Math.max(0, p.l)})`; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.stroke(); }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].l <= 0) parts.splice(i, 1);
      requestAnimationFrame(tick);
    };
    tick();
  }
}

/* curtain intro on the home page, once per visit; deck of papers that deals itself */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cur = document.getElementById('curtain');
  if (cur) {
    let seen = false;
    try { seen = sessionStorage.getItem('hh-curtain') === '1'; } catch (e) {}
    if (seen || reduce) cur.remove();
    else {
      const open = () => { if (cur.classList.contains('open')) return; cur.classList.add('open'); try { sessionStorage.setItem('hh-curtain', '1'); } catch (e) {} document.body.classList.add('cur-open'); setTimeout(() => cur.remove(), 1900); };
      setTimeout(open, 2800);
      cur.addEventListener('click', open); addEventListener('keydown', open, { once: true });
    }
  }
  document.querySelectorAll('.deck').forEach(deck => {
    const cards = [...deck.children], n = cards.length; let k = 0;
    const set = () => cards.forEach((c, i) => c.dataset.pos = (i - k % n + n) % n);
    set(); if (!reduce) setInterval(() => { k++; set(); }, 2800);
  });
}

/* About: rotating ball-and-stick molecules (house-ball style) */
document.querySelectorAll('svg.molview').forEach((svg, n) => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const col = { P: ['#ffd9b8', '#ff8a3d', '#a8430f'], O: ['#ffd0d4', '#e23b4b', '#7d1220'] };
  const defs = document.createElementNS(NS, 'defs');
  for (const [el, [a, b, c]] of Object.entries(col)) {
    defs.insertAdjacentHTML('beforeend', `<radialGradient id="mg${el}${n}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`);
  }
  svg.appendChild(defs);
  const t = 0.82, s = 1.55;
  const tet = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v => v.map(x => x / Math.sqrt(3)));
  const pyr = [0, 1, 2].map(i => { const a = i * 2.094; const v = [Math.cos(a), -0.42, Math.sin(a)]; const L = Math.hypot(...v); return v.map(x => x / L); });
  const mols = [
    { f: 'PO₄³⁻', d: 'phosphate · what the rock is made of', atoms: [['P',0,0,0], ...tet.map(v => ['O', ...v.map(x => x * s)])], bonds: [[0,1],[0,2],[0,3],[0,4]] },
    { f: 'PO₃³⁻', d: 'ortho-phosphite · we made it by milling', atoms: [['P',0,0.25,0], ...pyr.map(v => ['O', v[0]*s, v[1]*s + 0.25, v[2]*s])], bonds: [[0,1],[0,2],[0,3]] },
    { f: 'P₄', d: 'white phosphorus · we hate pyrophoric stuff', atoms: tet.map(v => ['P', ...v.map(x => x * 1.25)]), bonds: [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]] },
  ];
  const g = document.createElementNS(NS, 'g'); svg.appendChild(g);
  const f = svg.querySelector('.mf'), d = svg.querySelector('.md');
  let k = 0, start = performance.now();
  const R = { P: 0.46, O: 0.36 };
  const draw = (now) => {
    const m = mols[k], el = (now - start) / 1000, cyc = 6;
    let sc = 1; if (el < 0.6) sc = 1 - Math.pow(1 - el / 0.6, 3); if (el > cyc - 0.5) sc = Math.max(0, (cyc - el) / 0.5);
    const ay = el * 0.9, ax = 0.45 + 0.15 * Math.sin(el * 0.7);
    const P = m.atoms.map(([e, x, y, z]) => {
      let x1 = x * Math.cos(ay) + z * Math.sin(ay), z1 = -x * Math.sin(ay) + z * Math.cos(ay);
      let y1 = y * Math.cos(ax) - z1 * Math.sin(ax), z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
      const p = 6 / (6 + z2), u = 105 * sc;
      return { e, x: 300 + x1 * u * p, y: 330 + y1 * u * p, z: z2, r: R[e] * u * p };
    });
    const items = [...m.bonds.map(([a, b]) => ({ z: (P[a].z + P[b].z) / 2 + 0.01, b: [P[a], P[b]] })), ...P.map(a => ({ z: a.z, a }))].sort((p, q) => q.z - p.z);
    g.innerHTML = items.map(it => it.b
      ? `<line x1="${it.b[0].x}" y1="${it.b[0].y}" x2="${it.b[1].x}" y2="${it.b[1].y}" stroke="#4a5158" stroke-width="${16 * sc}" stroke-linecap="round"/><line x1="${it.b[0].x}" y1="${it.b[0].y}" x2="${it.b[1].x}" y2="${it.b[1].y}" stroke="#c9ced3" stroke-width="${6 * sc}" stroke-linecap="round"/>`
      : `<ellipse cx="${it.a.x}" cy="${it.a.y + it.a.r * 0.95}" rx="${it.a.r * 0.8}" ry="${it.a.r * 0.18}" fill="#000" opacity=".08"/><circle cx="${it.a.x}" cy="${it.a.y}" r="${it.a.r}" fill="url(#mg${it.a.e}${n})"/>`).join('');
    f.textContent = m.f; d.textContent = m.d;
    f.style.opacity = d.style.opacity = sc;
    if (el > cyc) { k = (k + 1) % mols.length; start = now; }
    if (!reduce) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
});

/* Dry Process TOC: play the storyboard once when it scrolls into view */
document.querySelectorAll('.anim-toc').forEach(el => {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { el.classList.add('go'); io.disconnect(); } }), { threshold: 0.35 });
  io.observe(el);
});

/* Mobile menu button */
(() => {
  const bar = document.querySelector('.nav .wrap'), nav = document.querySelector('.nav');
  if (!bar || !nav) return;
  const b = document.createElement('button');
  b.className = 'menu-btn'; b.type = 'button'; b.setAttribute('aria-expanded', 'false');
  b.innerHTML = '<i></i><span>Menu</span>';
  const main = bar.querySelector('nav[aria-label="Main"]');
  bar.insertBefore(b, main);
  b.addEventListener('click', () => { const o = nav.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); });
})();
