/* ============================================================
   MISSION FEED IN NEED — behaviour
   ============================================================ */

const CONFIG = {
  // ---- economics -------------------------------------------
  inrPerMeal: 7,
  usdPerMeal: 0.08,          // ₹7 at ~₹88/USD
  fxRate: 88,                // ₹ per $1

  // ---- mission ---------------------------------------------
  goalMeals: 1000000000,     // 1 Billion
  mealsFunded: 1250000,      // TODO: replace with the real running total

  // ---- default slider position -----------------------------
  defaultUsd: 100,
};

/* ---------- utils ---------- */
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const nf = new Intl.NumberFormat('en-US');
const inrf = new Intl.NumberFormat('en-IN');

function compact(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(n % 1e9 === 0 ? 0 : 2) + ' Billion';
  if (n >= 1e7) return (n / 1e7).toFixed(n % 1e7 === 0 ? 0 : 2) + ' Crore';
  if (n >= 1e5) return (n / 1e5).toFixed(n % 1e5 === 0 ? 0 : 1) + ' Lakh';
  return nf.format(n);
}

/* ============================================================
   NAV
   ============================================================ */
(function nav() {
  const bar  = $('.nav');
  const prog = $('.scroll-bar');
  const hero = $('.hero');
  if (!bar) return;

  const onScroll = () => {
    const y = window.scrollY;
    bar.classList.toggle('scrolled', y > 40);
    if (hero) bar.classList.toggle('on-hero', y < hero.offsetHeight - 90);
    if (prog) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', () =>
      document.body.classList.toggle('menu-open'));
    $$('.mobile-menu a').forEach(a =>
      a.addEventListener('click', () =>
        document.body.classList.remove('menu-open')));
  }
})();

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
(function reveal() {
  const els = $$('.rv');
  if (!('IntersectionObserver' in window)) {
    els.forEach(e => e.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const d = parseInt(en.target.dataset.d || 0, 10);
      setTimeout(() => en.target.classList.add('in'), d);
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  els.forEach(e => io.observe(e));

  // safety net — a missed observation must never leave copy invisible
  const sweep = () => els.forEach(e => {
    if (e.classList.contains('in')) return;
    const r = e.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.96 && r.bottom > -40) e.classList.add('in');
  });
  window.addEventListener('scroll', sweep, { passive: true });
  window.addEventListener('load', sweep);
})();

/* ============================================================
   COUNT-UP  (data-count, data-suffix, data-prefix, data-dec)
   ============================================================ */
(function countUp() {
  const els = $$('[data-count]');
  if (!els.length) return;

  const run = (el) => {
    const to  = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.dec || 0, 10);
    const pre = el.dataset.prefix || '';
    const suf = el.dataset.suffix || '';
    const dur = 1900;
    const t0  = performance.now();

    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);           // easeOutCubic
      const v = to * e;
      el.textContent = pre + (dec
        ? v.toFixed(dec)
        : nf.format(Math.round(v))) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      run(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.5 });
  els.forEach(e => io.observe(e));
})();

/* ============================================================
   THE 8-CENT ENGINE  — donation slider
   ============================================================ */
(function engine() {
  const range = $('#give-range');
  if (!range) return;

  const elUsd    = $('#eg-usd');
  const elInr    = $('#eg-inr');
  const elMeals  = $('#eg-meals');
  const elKids   = $('#eg-kids');
  const elDays   = $('#eg-days');
  const chips    = $$('.chip[data-usd]');

  // non-linear scale so small gifts get real resolution
  const STOPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000];

  const nearestIndex = (usd) => {
    let best = 0, d = Infinity;
    STOPS.forEach((v, i) => {
      const dd = Math.abs(v - usd);
      if (dd < d) { d = dd; best = i; }
    });
    return best;
  };

  const paint = (usd) => {
    const meals = Math.round(usd / CONFIG.usdPerMeal);
    const inr   = Math.round(usd * CONFIG.fxRate);
    // a child eats one school meal a day, ~220 school days a year
    const kids  = Math.max(1, Math.round(meals / 220));

    // roll the digits if the odometer engine is loaded, else plain text
    const put = (el, v) => {
      if (el.classList.contains('odo') && window.FIN_Odo) window.FIN_Odo.set(el, v);
      else el.textContent = nf.format(Math.round(v));
    };

    elUsd.textContent   = nf.format(usd);
    elInr.innerHTML     = '≈ <b>₹' + inrf.format(inr) + '</b> Indian Rupees';
    put(elMeals, meals);
    put(elKids,  kids);
    put(elDays,  meals);

    chips.forEach(c =>
      c.classList.toggle('on', parseInt(c.dataset.usd, 10) === usd));

    // fill the track
    const pct = (range.value / (STOPS.length - 1)) * 100;
    range.style.background =
      `linear-gradient(90deg,#D8600B 0%,#F4820A ${pct * 0.6}%,#FFC33D ${pct}%,#F0E7D7 ${pct}%)`;
  };

  range.min = 0;
  range.max = STOPS.length - 1;
  range.step = 1;
  range.value = nearestIndex(CONFIG.defaultUsd);

  range.addEventListener('input', () => paint(STOPS[range.value]));
  chips.forEach(c => c.addEventListener('click', () => {
    range.value = nearestIndex(parseInt(c.dataset.usd, 10));
    paint(STOPS[range.value]);
  }));

  paint(STOPS[range.value]);
  window.FIN_repaintEngine = () => paint(STOPS[range.value]);
})();

/* ============================================================
   BILLION-MEAL PROGRESS
   ============================================================ */
(function progress() {
  const bar = $('#mission-bar');
  if (!bar) return;

  const pct = Math.min(100, (CONFIG.mealsFunded / CONFIG.goalMeals) * 100);
  const shown = Math.max(pct, 0.6);        // keep a visible sliver

  const label = $('#mission-pct');
  const done  = $('#mission-done');
  if (label) label.textContent = pct < 0.1 ? pct.toFixed(3) + '%' : pct.toFixed(2) + '%';
  if (done)  done.textContent  = compact(CONFIG.mealsFunded);

  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      requestAnimationFrame(() => { bar.style.width = shown + '%'; });
      io.unobserve(en.target);
    });
  }, { threshold: 0.4 });
  io.observe(bar);
})();

/* ============================================================
   FAQ
   ============================================================ */
(function faq() {
  $$('.q').forEach(q => {
    const btn = $('button', q);
    const ans = $('.a', q);
    if (!btn || !ans) return;
    btn.addEventListener('click', () => {
      const open = q.classList.contains('open');
      $$('.q.open').forEach(o => {
        o.classList.remove('open');
        $('.a', o).style.maxHeight = null;
      });
      if (!open) {
        q.classList.add('open');
        ans.style.maxHeight = ans.scrollHeight + 'px';
      }
    });
  });
})();

/* ============================================================
   IMAGE FALLBACK  — never show a broken frame
   ============================================================ */
(function imgFallback() {
  $$('img').forEach(img => {
    img.addEventListener('error', () => {
      const box = img.parentElement;
      if (!box) return;
      img.style.display = 'none';
      box.style.background =
        'linear-gradient(135deg,rgba(216,96,11,.14),rgba(255,195,61,.14))';
    }, { once: true });
  });
})();

/* ============================================================
   YEAR
   ============================================================ */
$$('[data-year]').forEach(e => (e.textContent = new Date().getFullYear()));
