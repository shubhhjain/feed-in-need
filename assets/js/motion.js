/* ============================================================
   MISSION FEED IN NEED — motion engine
   Loads after main.js. Everything here is progressive enhancement:
   if it fails, the page is still a complete, readable site.
   ============================================================ */
(function () {
'use strict';

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Only allow JS-driven hiding once we know JS is running — otherwise a failure
// anywhere in this file would leave images permanently invisible.
if (!REDUCED) document.documentElement.classList.add('js');
const nf = new Intl.NumberFormat('en-US');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp  = (a, b, t) => a + (b - a) * t;

/* ============================================================
   1. MASK-REVEAL TYPOGRAPHY
   Splits headings on <br> and wraps each line in an overflow
   mask so the words rise out from behind an invisible edge.
   ============================================================ */
(function maskLines() {
  if (REDUCED) return;
  $$('[data-lines]').forEach(el => {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    if (parts.length < 1) return;
    el.innerHTML = parts
      .map(p => `<span class="ln"><span class="ln-i">${p.trim()}</span></span>`)
      .join('');
  });
  const hero = document.querySelector('.hero');
  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));
})();

/* ============================================================
   2. REVEAL — mask lines, wipes, rules, cards
   main.js handles .rv; this covers the extra premium classes.
   ============================================================ */
(function revealExtras() {
  const els = $$('.wipe, .rule, .fportrait, .kid');
  if (!els.length) return;
  if (REDUCED) { els.forEach(e => e.classList.add('in')); return; }

  // A plain geometry sweep, not IntersectionObserver. These elements hide
  // content, so the reveal must be deterministic — an observer that misses
  // once leaves a section permanently blank.
  let pending = els.slice();
  const sweep = () => {
    if (!pending.length) return;
    const vh = innerHeight;
    pending = pending.filter(e => {
      const r = e.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > -40) { e.classList.add('in'); return false; }
      return true;
    });
    if (!pending.length) {
      removeEventListener('scroll', sweep);
      removeEventListener('resize', sweep);
    }
  };
  addEventListener('scroll', sweep, { passive: true });
  addEventListener('resize', sweep, { passive: true });
  sweep();
  addEventListener('load', sweep);
  // last-resort safety net: nothing stays invisible forever
  setTimeout(() => els.forEach(e => {
    if (e.getBoundingClientRect().top < innerHeight) e.classList.add('in');
  }), 2500);
})();

/* ============================================================
   3. CURSOR WARMTH + CARD LIGHT
   ============================================================ */
(function pointerLight() {
  if (REDUCED || window.matchMedia('(hover: none)').matches) return;
  const spot = $('.fx-spot');
  if (!spot) return;
  let tx = 0, ty = 0, cx = 0, cy = 0, on = false;

  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!on) { on = true; document.body.classList.add('has-pointer'); cx = tx; cy = ty; }
  }, { passive: true });

  (function loop() {
    cx = lerp(cx, tx, 0.09);
    cy = lerp(cy, ty, 0.09);
    spot.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    requestAnimationFrame(loop);
  })();

  // light follows the pointer across cards
  $$('.card, .kid').forEach(c => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      c.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    }, { passive: true });
  });
})();

/* ============================================================
   4. MAGNETIC BUTTONS
   ============================================================ */
(function magnetic() {
  if (REDUCED || window.matchMedia('(hover: none)').matches) return;
  $$('.btn').forEach(b => {
    b.classList.add('mag');
    let raf = null;
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        b.style.transform = `translate(${dx * 11}px, ${dy * 7}px)`;
      });
    });
    b.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      b.style.transform = '';
    });
  });
})();

/* ============================================================
   5. ODOMETER — digits roll like a mechanical meter
   <span class="odo" data-odo="1250"></span>
   ============================================================ */
const Odo = {
  build(el) {
    el._digits = [];
    el.innerHTML = '';
  },
  set(el, value) {
    const str = nf.format(Math.round(value));
    if (el._str === str) return;
    el._str = str;

    // rebuild only when the character count changes
    if (!el._cells || el._cells.length !== str.length) {
      el.innerHTML = '';
      el._cells = [...str].map(ch => {
        if (ch < '0' || ch > '9') {
          const s = document.createElement('span');
          s.className = 'sep';
          s.textContent = ch;
          el.appendChild(s);
          return { sep: true, node: s };
        }
        const d = document.createElement('span');
        d.className = 'd';
        const u = document.createElement('u');
        for (let i = 0; i <= 9; i++) {
          const b = document.createElement('b');
          b.textContent = i;
          u.appendChild(b);
        }
        d.appendChild(u);
        el.appendChild(d);
        return { sep: false, roll: u };
      });
    }
    [...str].forEach((ch, i) => {
      const cell = el._cells[i];
      if (!cell) return;
      if (cell.sep) { cell.node.textContent = ch; return; }
      cell.roll.style.transform = `translateY(${-parseInt(ch, 10) * 1.3}em)`;
    });
  }
};

(function odometers() {
  const els = $$('[data-odo]');
  if (!els.length) return;
  els.forEach(el => { Odo.build(el); Odo.set(el, 0); });

  const run = (el) => {
    const to = parseFloat(el.dataset.odo);
    const t0 = performance.now(), dur = 2100;
    const tick = (t) => {
      const p = clamp((t - t0) / dur, 0, 1);
      Odo.set(el, to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
  const io = new IntersectionObserver((ents) => {
    ents.forEach(en => {
      if (!en.isIntersecting) return;
      run(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.5 });
  els.forEach(e => io.observe(e));
})();

// expose for the slider in main.js, then repaint it through the odometer
window.FIN_Odo = Odo;
if (typeof window.FIN_repaintEngine === 'function') window.FIN_repaintEngine();

/* ============================================================
   6. EMBERS — slow warm motes rising in the dark bands.
   Reads as steam coming off hot food.
   ============================================================ */
(function embers() {
  if (REDUCED) return;
  const canvases = $$('.embers');
  if (!canvases.length) return;

  canvases.forEach(cv => {
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, parts = [], running = false, dpr = Math.min(devicePixelRatio || 1, 2);

    const size = () => {
      const r = cv.parentElement.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((w * h) / 17000, 26, 110));
      parts = Array.from({ length: n }, () => spawn(true));
    };

    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 12,
      r: 0.6 + Math.random() * 2.1,
      v: 0.13 + Math.random() * 0.42,
      drift: (Math.random() - 0.5) * 0.22,
      a: 0.12 + Math.random() * 0.5,
      ph: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.32 ? 44 : 30,
    });

    const draw = (t) => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.y -= p.v;
        p.x += p.drift + Math.sin(t / 2400 + p.ph) * 0.24;
        if (p.y < -14) Object.assign(p, spawn(false));
        const flick = 0.72 + Math.sin(t / 620 + p.ph) * 0.28;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.2);
        g.addColorStop(0, `hsla(${p.hue},96%,66%,${p.a * flick})`);
        g.addColorStop(1, 'hsla(34,96%,56%,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };

    size();
    addEventListener('resize', size, { passive: true });

    // only burn CPU while the band is on screen
    new IntersectionObserver((ents) => {
      ents.forEach(en => {
        if (en.isIntersecting && !running) { running = true; requestAnimationFrame(draw); }
        else if (!en.isIntersecting) running = false;
      });
    }, { threshold: 0.01 }).observe(cv.parentElement);
  });
})();

/* ============================================================
   7. HERO DUST — fine motes drifting in the hero light
   ============================================================ */
(function heroDust() {
  if (REDUCED) return;
  const cv = $('.hero-dust');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  let w, h, ps, run = true, dpr = Math.min(devicePixelRatio || 1, 2);

  const size = () => {
    const r = cv.parentElement.getBoundingClientRect();
    w = r.width; h = r.height;
    cv.width = w * dpr; cv.height = h * dpr;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ps = Array.from({ length: Math.round(clamp(w / 14, 30, 96)) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 0.4 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.04 - Math.random() * 0.16,
      a: 0.08 + Math.random() * 0.32, ph: Math.random() * 6.28,
    }));
  };

  const draw = (t) => {
    if (!run) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
      if (p.x < -8) p.x = w + 8; if (p.x > w + 8) p.x = -8;
      ctx.globalAlpha = p.a * (0.55 + Math.sin(t / 1500 + p.ph) * 0.45);
      ctx.fillStyle = '#FFE7B8';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  };

  size();
  addEventListener('resize', size, { passive: true });
  new IntersectionObserver((e) => {
    run = e[0].isIntersecting;
    if (run) requestAnimationFrame(draw);
  }, { threshold: 0.01 }).observe(cv.parentElement);
})();

/* ============================================================
   8. AMBIENT VIDEO — load only when the band is near,
   never on save-data or a slow connection.
   ============================================================ */
(function ambientVideo() {
  const conn = navigator.connection || {};
  const slow = conn.saveData || /2g/.test(conn.effectiveType || '');
  if (REDUCED || slow) return;

  $$('.vbg video[data-src]').forEach(v => {
    new IntersectionObserver((ents, io) => {
      ents.forEach(en => {
        if (!en.isIntersecting) return;
        io.disconnect();
        v.src = v.dataset.src;
        v.load();
        v.play().catch(() => {});
        v.addEventListener('playing', () => v.classList.add('ready'), { once: true });
      });
    }, { rootMargin: '600px 0px' }).observe(v.closest('.vbg') || v);
  });
})();

/* ============================================================
   9. PARALLAX — hero copy and the movement band drift
   at different rates as you scroll.
   ============================================================ */
(function parallax() {
  if (REDUCED) return;
  const items = [
    { el: $('.hero .hero-in'), rate: 0.16, fade: true },
    { el: $('.movement-bg img'), rate: -0.09 },
  ].filter(o => o.el);
  if (!items.length) return;

  let ticking = false;
  const apply = () => {
    ticking = false;
    const vh = innerHeight;
    items.forEach(o => {
      const r = o.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const seen = clamp((vh - r.top) / (vh + r.height), 0, 1);
      const y = (seen - 0.5) * r.height * o.rate;
      o.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)` +
        (o.rate < 0 ? ' scale(1.12)' : '');
      if (o.fade) o.el.style.opacity = clamp(1 - Math.max(0, -r.top) / (vh * 0.62), 0, 1);
    });
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(apply); }
  }, { passive: true });
  apply();
})();

/* ============================================================
   10. THE PLATE SEQUENCE
   One plate becomes a billion. Scroll-driven canvas.
   ============================================================ */
(function plateSequence() {
  const track = $('#seq-track');
  const cv    = $('#seq-canvas');
  if (!track || !cv) return;

  const elAmt   = $('#seq-amt');
  const elMeals = $('#seq-meals');
  const elCap   = $('#seq-cap');
  const rail    = $$('#seq-rail i');

  const STAGES = [
    { usd: '0.08',  meals: 1,          cap: 'This is one meal. Seven rupees. Eight cents. Hot rice, dal and a vegetable, on a steel plate, at noon.' },
    { usd: '1',     meals: 12,         cap: 'One dollar. Twelve children eat. That is the whole trick — the exchange rate is doing something extraordinary.' },
    { usd: '10',    meals: 125,        cap: 'Ten dollars. A hundred and twenty-five hot meals. Less than dinner for two.' },
    { usd: '100',   meals: 1250,       cap: 'A hundred dollars feeds nearly six children every school day for an entire academic year.' },
    { usd: '1,000', meals: 12500,      cap: 'A thousand dollars. Fifty-seven children, fed for a year. A classroom that never learns hungry.' },
    { usd: null,    meals: 1000000000, big: '1 Billion', line: 'One hundred crore hot meals',
      cap: 'And this is the whole mission. A generation of Indian children who never learned hungry — funded eight cents at a time.' },
  ];

  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let W = 0, H = 0, running = false, prog = 0, shown = 0, stage = -1, lock = false;

  const size = () => {
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /* Golden-angle spiral: dots pack outward evenly however many there are,
     so 1 plate and 12,000 plates both look composed. */
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  const MAXDOTS = 2600;

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const count = shown;
    const n = Math.min(Math.ceil(count), MAXDOTS);
    if (n < 1) return;

    // wide screens: the field lives on the right, the copy on the left.
    // narrow screens: field above, copy below.
    const wide = W > 900;
    const cx = wide ? W * 0.70 : W * 0.5;
    const cy = wide ? H * 0.5  : H * 0.30;
    const R  = wide ? Math.min(W * 0.27, H * 0.42) : Math.min(W * 0.40, H * 0.24);
    // one plate is big and lonely; a thousand are small and dense
    const rad = clamp(R / Math.sqrt(Math.max(n, 1)) * 0.62, 1.1, 62);
    const spread = R / Math.sqrt(Math.max(n - 1, 1));

    for (let i = 0; i < n; i++) {
      const a = i * GOLD;
      const d = spread * Math.sqrt(i);
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;

      // fractional last dot fades in rather than popping
      const frac = i === n - 1 ? clamp(count - (n - 1), 0.15, 1) : 1;
      const t = i / Math.max(n - 1, 1);
      const alpha = (0.42 + 0.58 * (1 - t)) * frac;

      const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.9);
      g.addColorStop(0,   `rgba(255,214,140,${0.95 * alpha})`);
      g.addColorStop(0.42,`rgba(244,130,10,${0.62 * alpha})`);
      g.addColorStop(1,   'rgba(216,96,11,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rad * 1.9, 0, 6.283); ctx.fill();

      // a bright core keeps it reading as a plate, not a blur
      if (rad > 2.4) {
        ctx.fillStyle = `rgba(255,240,205,${0.8 * alpha})`;
        ctx.beginPath(); ctx.arc(x, y, rad * 0.42, 0, 6.283); ctx.fill();
      }
    }

    // past the visible cap the field becomes a glowing continent of light
    if (count > MAXDOTS) {
      const over = clamp(Math.log10(count / MAXDOTS) / 5.6, 0, 1);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.7);
      g.addColorStop(0,   `rgba(255,206,120,${0.5 * over})`);
      g.addColorStop(0.5, `rgba(244,130,10,${0.34 * over})`);
      g.addColorStop(1,   'rgba(216,96,11,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  };

  const setStage = (i) => {
    if (i === stage) return;
    stage = i;
    const s = STAGES[i];
    elAmt.innerHTML = s.usd === null
      ? s.big
      : `<span class="c">$</span>${s.usd}`;
    elMeals.textContent = s.line
      || (s.meals === 1 ? '1 hot meal' : nf.format(s.meals) + ' hot meals');
    elCap.textContent = s.cap;
    rail.forEach((r, k) => r.classList.toggle('on', k === i));
  };

  const onScroll = () => {
    if (lock) return;
    const r = track.getBoundingClientRect();
    const span = r.height - innerHeight;
    prog = clamp(-r.top / Math.max(span, 1), 0, 1);

    const seg = 1 / (STAGES.length - 1);
    const idx = clamp(Math.floor(prog / seg), 0, STAGES.length - 2);
    const local = clamp((prog - idx * seg) / seg, 0, 1);
    // ease so each stage holds, then races to the next
    const e = local < 0.42 ? 0 : Math.pow((local - 0.42) / 0.58, 1.7);

    const from = STAGES[idx].meals, to = STAGES[idx + 1].meals;
    // interpolate in log space — 1 → 1e9 is otherwise all-or-nothing
    const target = Math.exp(lerp(Math.log(from), Math.log(to), e));

    setStage(local > 0.9 ? idx + 1 : idx);
    shown = target;
  };

  const loop = () => {
    if (!running) return;
    draw();
    requestAnimationFrame(loop);
  };

  size();
  addEventListener('resize', () => { size(); onScroll(); }, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  new IntersectionObserver((e) => {
    running = e[0].isIntersecting;
    if (running) requestAnimationFrame(loop);
  }, { threshold: 0.01 }).observe(track);

  if (REDUCED) { setStage(STAGES.length - 1); shown = MAXDOTS; draw(); }

  // debug hook — lets a stage be previewed without scrolling
  window.FIN_seq = (i) => { lock = true; setStage(clamp(i, 0, STAGES.length - 1)); shown = STAGES[i].meals; draw(); };
})();

})();
