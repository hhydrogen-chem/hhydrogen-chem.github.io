/* hhhydrogen — a little planetary ball mill.
   Steel balls and powder grains are simulated with position-based physics inside the jar.
   The jar swings around its orbit, so the push the balls feel keeps rotating.
   Grains that get hit hard turn from rock brown to fertilizer green. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROCK = [168, 138, 92], DONE = [74, 160, 92];

  // Jar interior in jar coordinates (TOC style: -110..110 wide, -148..138 tall, rounded base)
  const JX = 110, JT = -148, JB = 138, CR = 22;

  function make(canvas) {
    const box = canvas.closest('.mill-wrap') || canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const rpmIn = box.querySelector('input[type=range]');
    const rpmOut = box.querySelector('output');
    const meter = box.querySelector('.meter i');
    const pct = box.querySelector('.pct');
    const playBtn = box.querySelector('.play');
    const resetBtn = box.querySelector('.reset');

    let W = 0, H = 0, S = 1, dpr = 1;
    let rpm = rpmIn ? +rpmIn.value : 320;
    let running = !reduce, t = 0, visible = true, done = 0;
    const balls = [], grains = [], sparks = [];

    const rnd = (a, b) => a + Math.random() * (b - a);
    function seed() {
      balls.length = grains.length = sparks.length = 0;
      const pos = [[-62, 98], [0, 104], [62, 98], [-32, 46], [32, 46], [0, -6]];
      for (const [x, y] of pos) balls.push({ x, y, px: x, py: y, r: 27, inv: 0.02 });
      for (let i = 0; i < 300; i++) {
        const x = rnd(-104, 104), y = rnd(70, 134);
        grains.push({ x, y, px: x, py: y, r: 3.3, inv: 1, c: 0 });
      }
      done = 0;
    }

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      S = Math.min(W / 380, H / 430);
    }

    // Keep a particle inside the jar (box with rounded bottom corners)
    function wall(p) {
      const lo = -JX + p.r, hi = JX - p.r, top = JT + p.r, bot = JB - p.r;
      let hit = 0;
      if (p.y > bot - (CR - p.r) && Math.abs(p.x) > JX - CR) {
        const cx = Math.sign(p.x) * (JX - CR), cy = JB - CR;
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy), lim = CR - p.r;
        if (d > lim) { p.x = cx + dx / d * lim; p.y = cy + dy / d * lim; hit = 1; }
      }
      if (p.x < lo) { p.x = lo; hit = 1; } else if (p.x > hi) { p.x = hi; hit = 1; }
      if (p.y < top) { p.y = top; hit = 1; } else if (p.y > bot) { p.y = bot; hit = 1; }
      return hit;
    }

    function pair(a, b, impact) {
      const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 === 0) return;
      const d = Math.sqrt(d2), o = (rr - d) / (a.inv + b.inv), nx = dx / d, ny = dy / d;
      a.x -= nx * o * a.inv; a.y -= ny * o * a.inv;
      b.x += nx * o * b.inv; b.y += ny * o * b.inv;
      if (impact) impact(a, b, nx, ny);
    }

    const CELL = 8, cols = Math.ceil(2 * JX / CELL) + 2, rows = Math.ceil((JB - JT) / CELL) + 2;
    const grid = new Array(cols * rows);
    const key = (x, y) => (Math.floor((y - JT) / CELL) + 1) * cols + Math.floor((x + JX) / CELL) + 1;

    function grainHit(ball, g) {
      const vx = (ball.x - ball.px) - (g.x - g.px), vy = (ball.y - ball.py) - (g.y - g.py);
      const v = Math.hypot(vx, vy);
      if (v > 1.1 && g.c < 1) {
        const before = g.c;
        g.c = Math.min(1, g.c + 0.05 * v);
        if (before < 1 && g.c >= 1) done++;
        if (v > 2.6 && sparks.length < 60 && Math.random() < .25)
          sparks.push({ x: g.x, y: g.y, vx: rnd(-1.5, 1.5), vy: rnd(-1.5, 1.5), life: 1 });
      }
    }

    function step(dt) {
      const w = rpm / 60 * 2 * Math.PI * 0.35;      // swing rate of the push vector
      const A = 900 + rpm * 4.2;                      // strength of the orbit push
      const ax = Math.cos(t * w) * A, ay = 900 + Math.sin(t * w) * A;
      const dt2 = dt * dt;
      for (const list of [balls, grains]) for (const p of list) {
        const vx = (p.x - p.px) * 0.992, vy = (p.y - p.py) * 0.992;
        p.px = p.x; p.py = p.y;
        p.x += vx + ax * dt2; p.y += vy + ay * dt2;
      }
      for (let it = 0; it < 2; it++) {
        grid.fill(undefined);
        for (const g of grains) { const k = key(g.x, g.y); (grid[k] || (grid[k] = [])).push(g); }
        for (const g of grains) {
          const cx = Math.floor((g.x + JX) / CELL) + 1, cy = Math.floor((g.y - JT) / CELL) + 1;
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
            const cell = grid[(cy + j) * cols + cx + i];
            if (cell) for (const h of cell) if (h !== g && h.x > g.x) pair(g, h);
          }
        }
        for (const b of balls) {
          const cx = Math.floor((b.x + JX) / CELL) + 1, cy = Math.floor((b.y - JT) / CELL) + 1;
          for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
            const cell = grid[(cy + j) * cols + cx + i];
            if (cell) for (const g of cell) pair(b, g, (a, gg) => grainHit(a, gg));
          }
        }
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) pair(balls[i], balls[j]);
        for (const b of balls) {
          const sp = Math.hypot(b.x - b.px, b.y - b.py);
          if (wall(b) && sp > 3.2 && sparks.length < 60) for (let k = 0; k < 3; k++)
            sparks.push({ x: b.x, y: b.y, vx: rnd(-2, 2), vy: rnd(-2, 2), life: 1 });
        }
        for (const g of grains) wall(g);
      }
      t += dt;
    }

    function lerp(a, b, k) { return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const w = rpm / 60 * 2 * Math.PI * 0.35;
      const ox = Math.cos(t * w) * 7, oy = Math.sin(t * w) * 3, tilt = Math.sin(t * w) * 0.035;
      ctx.translate(W / 2 + ox * S, H / 2 + 8 * S + oy * S);
      ctx.scale(S, S);

      // shadow on the table
      ctx.fillStyle = 'rgba(0,0,0,.12)';
      ctx.beginPath(); ctx.ellipse(0, 168, 130, 10, 0, 0, Math.PI * 2); ctx.fill();

      // rotation arrows: a flattened ellipse with moving dashes, like the TOC
      ctx.save(); ctx.rotate(-0.14);
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.setLineDash([62, 34]); ctx.lineDashOffset = -t * rpm * 0.35;
      ctx.beginPath(); ctx.ellipse(0, 40, 150, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore(); ctx.setLineDash([]);

      ctx.save(); ctx.rotate(tilt);
      // jar body
      const body = new Path2D('M -120,-150 V 118 Q -120,142 -98,142 H 98 Q 120,142 120,118 V -150 Z');
      ctx.fillStyle = '#f5f6f7'; ctx.fill(body);
      ctx.save(); ctx.clip(body);
      // powder grains
      for (const g of grains) { ctx.fillStyle = lerp(ROCK, DONE, g.c); ctx.beginPath(); ctx.arc(g.x, g.y, g.r + .4, 0, 7); ctx.fill(); }
      // balls, with a short motion smear
      for (const b of balls) {
        const sx = b.x - b.px, sy = b.y - b.py, sp = Math.hypot(sx, sy);
        if (sp > 1.5) { ctx.fillStyle = 'rgba(156,163,171,.35)'; ctx.beginPath(); ctx.arc(b.x - sx * 2.2, b.y - sy * 2.2, b.r * .92, 0, 7); ctx.fill(); }
        // same shading as the balls in Hritwik's schemes
        const gr = ctx.createRadialGradient(b.x - b.r * .3, b.y - b.r * .4, 0, b.x - b.r * .3, b.y - b.r * .4, b.r * 1.4);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(.2, '#e8ecef'); gr.addColorStop(.55, '#9ba3aa'); gr.addColorStop(.85, '#4a5158'); gr.addColorStop(1, '#2a2e33');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      }
      // sparks
      for (const s of sparks) { ctx.fillStyle = `rgba(245,196,81,${s.life})`; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * s.life + .6, 0, 7); ctx.fill(); }
      ctx.restore();
      // outline, rim and lid
      ctx.strokeStyle = '#1f2a37'; ctx.lineWidth = 2; ctx.stroke(body);
      ctx.fillStyle = '#e1e4e7'; ctx.beginPath(); ctx.ellipse(0, -150, 120, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7d1220'; ctx.beginPath(); ctx.ellipse(0, -154, 110, 13, 0, 0, 7); ctx.fill();
      ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }

    function hud() {
      const k = Math.round(done / grains.length * 100);
      if (meter) meter.style.width = k + '%';
      if (pct) pct.textContent = k >= 100 ? 'Done. Fresh rock loading…' : `Milled ${k}%`;
    }

    let last = 0, hold = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      if (!running || !visible) { last = now; return; }
      const el = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      const n = 3, dt = 1 / 180;
      for (let i = 0; i < Math.round(el / dt) && i < 9; i++) step(dt);
      for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.life -= 0.06; }
      for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
      if (done >= grains.length) { hold += el; if (hold > 2.2) { hold = 0; seed(); } }
      draw(); hud();
    }

    seed(); resize();
    new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
    if (rpmIn) rpmIn.addEventListener('input', () => { rpm = +rpmIn.value; if (rpmOut) rpmOut.textContent = rpm + ' rpm'; });
    if (playBtn) playBtn.addEventListener('click', () => {
      running = !running; playBtn.textContent = running ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', String(!running));
    });
    if (resetBtn) resetBtn.addEventListener('click', () => { seed(); draw(); hud(); });
    if (reduce) { for (let i = 0; i < 400; i++) step(1 / 180); draw(); hud(); if (playBtn) playBtn.textContent = 'Play'; }
    requestAnimationFrame(loop);
  }

  document.querySelectorAll('canvas.mill').forEach(make);
}
