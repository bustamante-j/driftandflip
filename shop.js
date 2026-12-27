/* ==========================================================================
   ✦ EDIT HERE ✦
   - currency, links, payment options: your settings
     (instagram: leave "" to hide it)
   ========================================================================== */
const CONFIG = {
  currency: '₱',
  facebook: 'https://www.facebook.com/profile.php?id=61577872667624',
  messenger: 'https://m.me/61577872667624',   // opens a Messenger chat with the page
  instagram: '',
  payments: {
    'Meet-up': ['GCash', 'Bank transfer', 'Cash on meet-up'],
    'Pick-up': ['GCash', 'Bank transfer'],
    Delivery: ['GCash', 'Bank transfer'],
  },
  newCount: 6,                                 // how many of the newest pieces go in "Just dropped" and get a "New" badge
  newDays: 7,                                  // the "New" badge disappears after N days
};

/* ========================================================================== */

(() => {
  'use strict';
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM   = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const CATS = [
    { key:'shirts', label:'Shirts' },
    { key:'shorts', label:'Shorts' },
    { key:'hats',   label:'Hats' },
    { key:'earrings', label:'Earrings' },
  ];
  const money = n => CONFIG.currency + Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  /* ---------- placeholder garment art ---------- */
  const SHAPES = {
    earrings: { body:`<circle class="s" cx="62" cy="62" r="20"/><circle class="s" cx="138" cy="62" r="20"/><path class="s" d="M62 82V104M138 82V104"/><use class="mk" href="#i-cross" x="38" y="102" width="48" height="58"/>`, mark:[138, 130, 48] },
    shirts: { body:`<path class="g" d="M72 34Q100 52 128 34L164 50 184 90 158 102 150 88V194H50V88L42 102 16 90 36 50Z"/><path class="s" d="M72 34Q100 52 128 34M50 88 42 102M150 88l8 14"/><path class="s" d="M88 36q12 8 24 0" opacity=".5"/>`, mark:[100, 94, 30] },
    shorts: { body:`<path class="g" d="M46 44H154L168 170 114 178 100 100 86 178 32 170Z"/><path class="s" d="M46 58H154M100 58V100M58 58q4 22-6 34M142 58q-4 22 6 34"/>`, mark:[134, 140, 22] },
    hats:   { body:`<path class="g" d="M40 132C40 70 74 52 106 52S170 74 170 132Z"/><path class="g" d="M36 130C92 120 150 122 194 144 186 160 160 160 132 152 100 144 64 142 36 146Z"/><path class="s" d="M106 52Q96 90 98 130M106 52q16 36 20 76M74 66q-10 30-10 64"/><circle cx="106" cy="52" r="3" fill="url(#g-chrome-b)"/>`, mark:[104, 100, 26] },
  };
  const CARD_SIZES = '(min-width:1200px) 25vw, (min-width:768px) 33vw, calc(50vw - 22px)';
  const SMALL_PHOTO = '200px';                 // always picks the small copy
  const photo = (p, i = 0, sizes = CARD_SIZES, cls = '', eager = false) => {
    const im = p.imgs && p.imgs[i];
    if (!im) return '';
    const srcset = im.srcset ? ` srcset="${esc(im.srcset)}" sizes="${sizes}"` : '';
    return `<img${cls ? ` class="${cls}"` : ''}${srcset} src="${esc(im.url)}" alt="${esc(fullName(p))}" data-cat="${esc(p.cat || '')}"${eager ? '' : ' loading="lazy"'} decoding="async" width="800" height="1000">`;
  };
  function art(p, sizes) {
    if (p.imgs && p.imgs.length) return photo(p, 0, sizes);
    const s = SHAPES[p.cat] || SHAPES.shirts;
    const [x, y, w] = s.mark;
    const isCH = /chrome/i.test(p.brand);
    const mark = `<use class="mk" href="${isCH ? '#i-cross' : '#i-star'}" x="${x - w/2}" y="${y - w*.6}" width="${w}" height="${w*1.2}"/>`;
    return `<svg class="ph" viewBox="0 0 200 220" role="img" aria-label="${esc(p.brand + ' ' + p.name)}">${s.body}${mark}</svg>`;
  }

  // a photo that fails to load gets one more try, then the drawn garment takes its place
  document.addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !('cat' in img.dataset) || img.matches('.back')) return;
    img.classList.add('is-broken');
    if (img.dataset.again || img.matches('.alt')) {
      if (!img.matches('.alt')) img.outerHTML = art({ cat: img.dataset.cat, brand: '', name: img.alt });
      return;
    }
    img.dataset.again = '1';
    img.addEventListener('load', () => img.classList.remove('is-broken'), { once: true });
    setTimeout(() => { if (img.srcset) img.srcset = img.srcset; else img.src = img.src; }, 1500);
  }, true);

  /* ---------- FLIP: turning a piece over ----------
     One element turns; at 90° it swaps front for back. Only the piece being turned costs anything. */
  const canMove = () => typeof gsap !== 'undefined' && !RM;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const hasBack = p => (p.imgs?.length || 0) > 1;
  const turnArt = (p, sizes = CARD_SIZES) => `<div class="turn">${art(p, sizes)}${hasBack(p)
    ? photo(p, 1, sizes, 'back', true).replace(' srcset=', ' data-srcset=').replace(' src=', ' data-src=').replace(/alt="([^"]*)"/, 'alt="$1, back"') : ''}</div>`;
  const flipBtn = p => `<span class="flip-spot"><button class="flip-btn" type="button" data-name="${esc(p.name)}" aria-label="See the back of ${esc(p.name)}" data-cursor="link"><svg aria-hidden="true"><use href="#i-turn"/></svg><span>Back</span></button></span>`;
  const turns = new WeakMap();                 // element → { a: angle, back: side it is heading to }
  const turnOf = el => { if (!turns.has(el)) turns.set(el, { a: 0, back: false }); return turns.get(el); };
  function paintTurn(el) {
    const { a } = turnOf(el), n = ((a % 360) + 360) % 360, back = n > 90 && n < 270;
    const edge = Math.abs(Math.sin(a * Math.PI / 180));
    el.classList.toggle('is-back', back);
    el.style.transform = edge < .002 ? '' : `perspective(900px) rotateY(${(back ? a - 180 : a).toFixed(2)}deg) scale(${(1 - edge * .08).toFixed(4)})`;
  }
  // the back photo is only fetched when it is about to be needed; resolves false if it can't load
  function loadBack(el) {
    const img = $('.back', el);
    if (!img) return Promise.resolve(false);
    if (img.dataset.src) {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src; delete img.dataset.srcset;
    }
    return img.decode().then(() => true, () => img.complete && img.naturalWidth > 0);
  }
  function labelTurn(el) {
    const btn = $('.flip-btn', el.closest('.has-back') || document.createElement('div'));
    if (!btn) return;
    const side = turnOf(el).back ? 'Front' : 'Back';
    $('span', btn).textContent = side;
    btn.setAttribute('aria-label', `See the ${side.toLowerCase()} of ${btn.dataset.name}`);
  }
  function turnTo(el, back, { dir = 1, duration = .65, ease = 'power2.inOut' } = {}) {
    const s = turnOf(el);
    let goal = Math.round(s.a / 180) * 180;
    if ((Math.abs(goal / 180) % 2 === 1) !== back) goal += 180 * dir;
    s.back = back;
    labelTurn(el);
    if (typeof gsap !== 'undefined') gsap.killTweensOf(s);
    const rest = () => { s.a = back ? 180 : 0; paintTurn(el); };
    if (!duration || !canMove()) { rest(); return; }
    gsap.to(s, { a: goal, duration, ease, onUpdate: () => paintTurn(el), onComplete: rest });
  }
  async function flipOver(el) {
    const s = turnOf(el), back = s.back = !s.back;
    if (back && !await Promise.race([loadBack(el), pause(4000).then(() => false)])) {
      if (s.back) { s.back = false; toast('The back photo didn’t load. Try again.'); }
      return;
    }
    if (s.back === back) turnTo(el, back);
  }
  // swipe sideways on a card to turn it by hand; up/down always scrolls the page (touch-action: pan-y)
  function swipeToTurn(root) {
    let drag = null, quietUntil = 0;
    root.addEventListener('click', e => {
      if (performance.now() < quietUntil) { e.preventDefault(); e.stopPropagation(); return; }
      const btn = e.target.closest('.flip-btn');
      if (!btn) return;
      e.preventDefault(); e.stopPropagation();
      const el = $('.turn', btn.closest('.has-back'));
      if (el) flipOver(el);
    }, true);
    if (RM) return;
    root.addEventListener('dragstart', e => { if (e.target.closest('.has-back .card-media')) e.preventDefault(); });
    root.addEventListener('pointerdown', e => {
      const box = e.button === 0 && e.target.closest('.has-back .card-media');
      if (!box || drag) return;
      const el = $('.turn', box);
      loadBack(el);
      drag = { id: e.pointerId, el, x: e.clientX, y: e.clientY, w: box.clientWidth, a: 0, v: 0, on: false, lx: e.clientX, lt: e.timeStamp };
    });
    addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id || typeof gsap === 'undefined') return;
      const s = turnOf(drag.el);
      if (!drag.on) {
        const dx = Math.abs(e.clientX - drag.x);
        if (dx < 10 || dx < Math.abs(e.clientY - drag.y) * 1.2) return;
        gsap.killTweensOf(s);
        Object.assign(drag, { on: true, x: e.clientX, a: s.a });
      }
      const dt = e.timeStamp - drag.lt;
      if (dt > 0) { drag.v = drag.v * .6 + (e.clientX - drag.lx) / dt * .4; drag.lx = e.clientX; drag.lt = e.timeStamp; }
      s.a = drag.a + Math.max(-180, Math.min(180, (e.clientX - drag.x) / drag.w * 170));
      paintTurn(drag.el);
    }, { passive: true });
    // a sideways swipe is ours: otherwise the browser may treat a quick release as a scroll and ignore the next tap
    root.addEventListener('touchmove', e => { if (drag?.on && e.cancelable) e.preventDefault(); }, { passive: false });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { el, on, a, v } = drag;
      drag = null;
      if (!on) return;
      quietUntil = performance.now() + 350;     // a swipe must not open the piece
      const s = turnOf(el), from = Math.round(a / 180);
      const goal = Math.max(from - 1, Math.min(from + 1, Math.round((s.a + (e.type === 'pointerup' ? v * 170 : 0)) / 180)));
      turnTo(el, Math.abs(goal) % 2 === 1, { dir: goal * 180 >= s.a ? 1 : -1, duration: .5, ease: 'power3.out' });
    };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
  }
  // pieces that stay on screen get their back photo ready; the very first one gives a small turn as a hint
  const cardWatch = (() => {
    if (!('IntersectionObserver' in window)) return { reset() {} };
    const timers = new Map();
    let hinted = RM;
    try { hinted = hinted || localStorage.getItem('df.flipHint') === '1'; } catch (e) {}
    const hint = async el => {
      if (hinted || !canMove()) return;
      hinted = true;
      if (!await loadBack(el) || turnOf(el).a) return;
      try { localStorage.setItem('df.flipHint', '1'); } catch (e) {}
      const s = turnOf(el);
      gsap.to(s, { a: -42, duration: .5, ease: 'power2.inOut', yoyo: true, repeat: 1, onUpdate: () => paintTurn(el) });
    };
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      clearTimeout(timers.get(en.target));
      if (!en.isIntersecting) return;
      timers.set(en.target, setTimeout(() => {
        const el = $('.turn', en.target);
        if (!el || navigator.connection?.saveData) return;
        loadBack(el);
        hint(el);
      }, 600));
    }), { threshold: .6 });
    return { reset() { io.disconnect(); timers.forEach(clearTimeout); timers.clear(); $$('.card.has-back, .drop-card.has-back').forEach(c => io.observe(c)); } };
  })();

  /* ---------- LIGHT: headings catch one flash, sold pieces get stamped, as they come into view ---------- */
  const once = (cls, threshold) => {
    if (RM || !('IntersectionObserver' in window)) return { observe: el => el.classList.add(cls) };
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add(cls); io.unobserve(en.target); }
    }), { threshold });
    return io;
  };
  const glint = once('glint', .9), stamp = once('is-stamped', .45);
  $$('.sec-title.chrome, .how-title').forEach(el => glint.observe(el));

  /* ---------- COLOUR: a soft glow in the piece's own colour ---------- */
  const colours = new Map();
  function colourOf(p) {
    const src = p.imgs?.[0]?.small;
    if (!src) return Promise.resolve(null);
    if (!colours.has(src)) colours.set(src, (async () => {
      try {
        const img = new Image();
        img.src = src;
        await img.decode();
        const W = 32, H = 40, c = document.createElement('canvas');
        c.width = W; c.height = H;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, W, H);
        const px = ctx.getImageData(0, 0, W, H).data, bins = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
        // middle of the photo only, vivid pixels only: the grey fur and black cloth don't count
        for (let y = 8; y < 34; y++) for (let x = 7; x < 25; x++) {
          const i = (y * W + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2], max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
          if (sat < .38 || max < 55) continue;
          const d = max - min, hue = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
          const bin = bins[Math.round(hue / 30) % 12], w = sat * sat * (max / 255);
          bin[0] += w; bin[1] += r * w; bin[2] += g * w; bin[3] += b * w;
        }
        const [w, r, g, b] = bins.reduce((a, bin) => (bin[0] > a[0] ? bin : a));
        if (w < 3) return null;
        const k = 225 / Math.max(r, g, b);      // same brightness for every colour
        return `rgb(${[r, g, b].map(v => Math.round(v * k)).join(' ')})`;
      } catch (e) { return null; }              // photo from another address: neutral glow
    })());
    return colours.get(src);
  }
  const glowJobs = new WeakMap();
  async function glowFor(host, p) {
    glowJobs.set(host, p);
    const colour = await colourOf(p) || '#8d8a84';
    if (glowJobs.get(host) !== p) return;
    const [a, b] = host.children, next = a.classList.contains('on') ? b : a, prev = next === a ? b : a;
    if (prev.dataset.c === colour) return;
    next.dataset.c = colour;
    next.style.setProperty('--glow', colour);
    next.classList.add('on'); prev.classList.remove('on');
  }

  /* ---------- RENDER ---------- */
  /* ---------- products: Supabase and the existing Archive ---------- */
  let PRODUCTS = [];
  let STYLES = new Map();
  const DAY = 864e5;
  const isAvail = p => p.status === 'available';
  const stockOf = p => Math.min(999, Math.max(1, Math.floor(Number(p?.qty)) || 1));   // pieces on hand for a size
  const fullName = p => (p.name || '').toLowerCase().startsWith((p.brand || '').toLowerCase()) ? p.name : `${p.brand} ${p.name}`;
  const styleKey = p => p.style_id || p.id;
  let NEWEST = [];                             // the latest drop: newest pieces for sale, with photos
  const isNew = p => isAvail(p) && Date.now() - p.created < (CONFIG.newDays || 7) * DAY && NEWEST.some(s => s.key === styleKey(p));
  const productHash = (key, sizeId) => '#item/' + [key, sizeId].filter(Boolean).map(encodeURIComponent).join('/');
  const stylePrice = style => style.price == null ? 'Sold out'
    : style.price === style.maxPrice ? money(style.price) : `${money(style.price)}–${money(style.maxPrice)}`;
  // S, M, L, XL… (or 28, 30, 32…) always read small to large; anything else keeps the order it was saved in
  const sizeRank = size => {
    const s = String(size || '').toUpperCase().replace(/[\s.-]/g, '').replace('SMALL', 'S').replace('MEDIUM', 'M').replace('LARGE', 'L');
    if (s === 'M') return 0;
    if (/^\d+$/.test(s)) return 1000 + Number(s);
    const m = s.match(/^(?:(\d+)X|(X*))([SL])$/);
    if (!m) return null;
    const x = 1 + (m[1] ? Number(m[1]) : m[2].length);
    return m[3] === 'L' ? x : -x;
  };
  function groupStyles(products) {
    const groups = new Map();
    for (const product of products) {
      const key = styleKey(product);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(product);
    }
    return new Map([...groups.entries()].map(([key, variants]) => {
      const known = variants.every(p => sizeRank(p.size) !== null);
      variants.sort((a, b) => (known ? sizeRank(a.size) - sizeRank(b.size) : 0) || (a.size_position || 0) - (b.size_position || 0));
      const available = variants.filter(isAvail);
      const inRack = variants.filter(p => !p.sold);
      const preferred = available.length ? available : inRack.length ? inRack : variants;
      const prices = preferred.filter(p => p.price != null).map(p => Number(p.price));
      return [key, {
        ...preferred[0], key, variants,
        created: Math.max(...preferred.map(p => p.created)),
        price: prices.length ? Math.min(...prices) : null,
        maxPrice: prices.length ? Math.max(...prices) : null,
      }];
    }));
  }
  // one shape for both sources
  const normalize = p => {
    const status = ['available', 'reserved', 'sold'].includes(p.status) ? p.status : (p.sold ? 'sold' : 'available');
    const created = p.created ? Date.parse(p.created) : 0;
    return { ...p, status, sold: status === 'sold', created: created || 0,
      imgs: p.imgs || (p.img ? [{ url: p.img }] : []) };
  };
  // sold pieces from assets/products/sold-out/ (built by scripts/build_sold.py → data/sold-out.json)
  async function loadSoldFolder() {
    try {
      const res = await fetch('data/sold-out.json', { cache: 'no-cache', signal: AbortSignal.timeout?.(10000) });
      if (!res.ok) return [];
      const { items } = await res.json();
      return (items || []).map(p => normalize({ ...p, status: 'sold', price: null }));
    } catch (e) { return []; }
  }
  async function loadMain() {
    try {
      const { loadPublishedProducts } = await import('./catalog.js');
      return (await loadPublishedProducts()).map(normalize);
    } catch (e) {
      console.warn('[Drift&Flip] Could not load the rack:', e);
      return null;
    }
  }

  const setShopCount = n => $('#shop-count').textContent = `(${pad(n)}) ${n === 1 ? 'listing' : 'listings'}`;

  /* ---------- view state: category + search + brand + sort ---------- */
  const view = { cat: 'all', q: '', brand: 'all', sort: 'new' };
  const rackOf = () => [...STYLES.values()].filter(p => !p.sold);
  const sortList = list => list.slice().sort((a, b) =>
    view.sort === 'low' ? a.price - b.price || b.created - a.created :
    view.sort === 'high' ? b.price - a.price || b.created - a.created :
    b.created - a.created);
  const matches = p => {
    if (view.cat !== 'all' && p.cat !== view.cat) return false;
    if (view.brand !== 'all' && p.brand !== view.brand) return false;
    if (!view.q) return true;
    const sizes = p.variants.map(variant => variant.size || '').join(' ');
    const hay = `${p.brand} ${p.name} ${p.cat} size ${sizes}`.toLowerCase();
    return view.q.split(/\s+/).every(t => hay.includes(t));
  };
  let shownKeys = '';
  // one heading per type, made once and moved into place on each view change
  function groupHead(grid, cat) {
    const def = CATS.find(c => c.key === cat);
    if (!def) return null;
    let h = grid.querySelector(`.grid-head[data-cat="${cat}"]`);
    if (!h) {
      h = document.createElement('h3');
      h.className = 'grid-head';
      h.dataset.cat = cat;
      h.innerHTML = `<span class="grid-head-t goth chrome">${esc(def.label)}</span><span class="grid-head-n mono"></span>`;
      glint.observe(h.firstElementChild);
    }
    return h;
  }
  function applyView(animate = true) {
    const grid = $('#grid'), cards = $$('.card', grid);
    if (!cards.length) return;
    const byCard = new Map(cards.map(c => [c.dataset.id, c]));
    // Grouped by type (Shirts, Shorts, …), each with its own heading; the chosen sort applies inside each group.
    const catIndex = p => { const i = CATS.findIndex(c => c.key === p.cat); return i < 0 ? CATS.length : i; };
    const ordered = sortList(rackOf()).sort((a, b) => catIndex(a) - catIndex(b));
    const counts = {}, placed = new Set(), shown = [];
    let n = 0;
    ordered.forEach(p => {
      const c = byCard.get(p.key);
      if (!c) return;
      if (!placed.has(p.cat)) {   // heading goes right before the first piece of its type
        placed.add(p.cat);
        const head = groupHead(grid, p.cat);
        if (head) grid.appendChild(head);
      }
      grid.appendChild(c);
      const show = matches(p);
      c.classList.toggle('is-hidden', !show);
      if (show) { n++; shown.push(c); counts[p.cat] = (counts[p.cat] || 0) + 1; }
    });
    $$('.grid-head', grid).forEach(h => {
      const count = counts[h.dataset.cat] || 0;
      h.hidden = !count || view.cat !== 'all';
      $('.grid-head-n', h).textContent = `(${pad(count)})`;
    });
    $$('.filter').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === view.cat)));
    setShopCount(n);
    $('#grid-none').hidden = n > 0;
    $('#q-clear').hidden = !view.q;
    const keys = shown.map(c => c.dataset.id).join();
    if (animate && canMove() && keys !== shownKeys) {
      const boxes = shown.map(c => $('.card-media', c)).filter(m => { const r = m.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).slice(0, 12);
      gsap.fromTo(boxes, { rotationY: -75, opacity: 0, transformPerspective: 900 },
        { rotationY: 0, opacity: 1, duration: .5, ease: 'power3.out', stagger: .035, overwrite: true, clearProps: 'transform,opacity' });
    }
    shownKeys = keys;
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }
  function resetView() {
    Object.assign(view, { cat: 'all', q: '', brand: 'all', sort: view.sort });
    $('#q').value = ''; $('#f-brand').value = 'all';
    applyView();
  }
  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('.filter');
    if (b && b.dataset.filter !== view.cat) { view.cat = b.dataset.filter; applyView(); }
  });
  let qTimer = 0;
  $('#q').addEventListener('input', e => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { view.q = e.target.value.trim().toLowerCase(); applyView(); }, 160);
  });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.value) { e.target.value = ''; view.q = ''; applyView(); } });
  $('#q-clear').addEventListener('click', () => { $('#q').value = ''; view.q = ''; applyView(); $('#q').focus(); });
  $('#f-brand').addEventListener('change', e => { view.brand = e.target.value; applyView(); });
  $('#f-sort').addEventListener('change', e => { view.sort = e.target.value; applyView(); });
  $('#grid-reset').addEventListener('click', resetView);

  function renderProducts(list, failed) {
    PRODUCTS = list;
    STYLES = groupStyles(list);
    const rack = rackOf(), sold = [...STYLES.values()].filter(p => p.sold);
    NEWEST = rack.filter(p => isAvail(p) && p.imgs?.length).sort((a, b) => b.created - a.created).slice(0, CONFIG.newCount || 6);
    // category chips
    const filterDefs = [{ key:'all', label:'All' }, ...CATS];
    $('#filters').innerHTML = filterDefs.map(f => {
      const n = f.key === 'all' ? rack.length : rack.filter(p => p.cat === f.key).length;
      return `<button class="filter" type="button" data-filter="${f.key}" aria-pressed="${f.key === view.cat}" data-cursor="link">${f.label}<sup>${pad(n)}</sup></button>`;
    }).join('');
    // brand options
    const brands = [...new Set(rack.map(p => p.brand))].sort((a, b) => a.localeCompare(b));
    $('#f-brand').innerHTML = `<option value="all">All brands</option>` + brands.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
    $('#shop-toolbar').hidden = rack.length === 0;
    $('#tools').hidden = rack.length < 2;
    // grid
    $('#grid').innerHTML = sortList(rack).map(cardHTML).join('');
    $('#grid').setAttribute('aria-busy', 'false');
    $('#shop-state').hidden = rack.length > 0;
    $('#shop-status').textContent = rack.length ? '' : failed ? 'The rack couldn’t load' : 'Dropping soon';
    $('#shop-retry').hidden = !failed;
    if (failed) $('#shop-count').textContent = '';
    else setShopCount(rack.length);
    $('#grid-none').hidden = true;
    if (rack.length) applyView(false);   // place the type headings
    dropStrip.render(NEWEST);
    cardWatch.reset();
    renderArchive(sold);
  }

  /* ---------- sold archive (proof of past sales) ---------- */
  function renderArchive(sold) {
    const sec = $('#archive');
    sec.hidden = !sold.length;
    if (!sold.length) return;
    $('#archive-count').textContent = `(${pad(sold.length)}) sold`;
    const html = (hidden) => sold.map(p => `
      <a class="arc-card" href="${productHash(p.key)}" data-cursor="view"${hidden ? ' tabindex="-1" aria-hidden="true"' : ''}>
        <div class="arc-media src-box">${art(p, SMALL_PHOTO)}${FINE ? photo(p, 1, SMALL_PHOTO, 'alt') : ''}<div class="sold-mark"><span class="chrome">Sold</span></div></div>
        <span class="arc-brand mono">${p.brand ? esc(p.brand) : '&nbsp;'}</span>
        <span class="arc-name">${esc(p.name)}</span>
      </a>`).join('');
    const loop = sold.length >= 4 && !RM;
    const track = $('#arc-track');
    // three identical sets: the middle one is home, so there is room to swipe both ways
    track.innerHTML = loop ? html(true) + html(false) + html(true) : html(false);
    track.classList.toggle('is-loop', loop);
    $$('.arc-card', track).forEach(card => stamp.observe(card));
    arcStrip.reset(loop ? sold.length : 0);
  }
  const arcStrip = (() => {
    const view = $('.arc-viewport'), track = $('#arc-track');
    const SPEED = 32, REST = 2500;               // px per second · pause after the last touch
    let count = 0, pos = 0, last = 0, raf = 0, idleAt = 0, visible = false, held = false, drag = null;
    const setWidth = () => (count ? track.children[count].offsetLeft - track.children[0].offsetLeft : 0);
    const home = () => {                          // jump to the same spot in the middle set (looks identical)
      const w = setWidth();
      if (!w) return;
      const x = view.scrollLeft, next = w + (((x % w) + w) % w);
      if (Math.abs(next - x) > 1) view.scrollLeft = next;
      pos = view.scrollLeft;
    };
    const touch = () => { idleAt = performance.now() + REST; };
    const tick = now => {
      raf = 0;
      if (!count || !visible) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (held || drag || now < idleAt || document.documentElement.classList.contains('modal-open')) { pos = -1; return; }
      if (pos < 0) home();
      pos += SPEED * dt;
      const w = setWidth();
      if (w && pos >= w * 2) pos -= w;
      view.scrollLeft = pos;
    };
    const start = () => { last = 0; if (!raf && count && visible) raf = requestAnimationFrame(tick); };
    view.addEventListener('touchstart', () => { held = true; }, { passive: true });
    for (const type of ['touchend', 'touchcancel']) view.addEventListener(type, () => { held = false; touch(); }, { passive: true });
    view.addEventListener('scroll', () => { if (pos < 0) touch(); }, { passive: true });   // momentum after a swipe
    view.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { pos = -1; touch(); } }, { passive: true });
    view.addEventListener('focusin', () => { if (view.matches(':has(:focus-visible)')) held = true; });
    view.addEventListener('focusout', () => { held = false; touch(); });
    if (FINE) {
      view.addEventListener('pointerenter', () => { held = true; });
      view.addEventListener('pointerleave', () => { if (!drag) { held = false; idleAt = 0; } });
      view.addEventListener('dragstart', e => e.preventDefault());
      view.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        home();
        drag = { x: e.clientX, from: view.scrollLeft, moved: false };
      });
      addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) < 6) return;
        drag.moved = true;
        view.classList.add('is-dragging');
        view.scrollLeft = drag.from - dx;
      });
      const drop = () => {
        if (!drag) return;
        if (drag.moved) {                         // a drag must not open the piece under the cursor
          const stop = e => { e.preventDefault(); e.stopPropagation(); };
          addEventListener('click', stop, { capture: true, once: true });
          setTimeout(() => removeEventListener('click', stop, { capture: true }), 0);
        }
        drag = null;
        view.classList.remove('is-dragging');
        held = view.matches(':hover');
        touch();
      };
      addEventListener('pointerup', drop);
      addEventListener('pointercancel', drop);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; start(); }).observe(view);
    return { reset(n) { count = n; pos = -1; start(); } };
  })();
  const addBtn = (p) => {
    const on = order.has(p.id);
    return `<button class="card-add" type="button" data-id="${esc(p.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(p.name)} ${on ? 'from' : 'to'} your order" data-cursor="link">
      <svg class="i-plus" aria-hidden="true"><use href="#i-plus"/></svg><svg class="i-check" aria-hidden="true"><use href="#i-check"/></svg><span>${on ? 'Added' : 'Add'}</span></button>`;
  };
  const sizeChips = p => `<div class="card-sizes" role="group" aria-label="Sizes">${p.variants.map(v => {
    const on = order.has(v.id), state = v.status === 'available' ? '' : `, ${v.status}`;
    return `<button class="size-chip" type="button" data-id="${esc(v.id)}" aria-pressed="${on}" aria-label="Size ${esc(v.size)}${state}" data-cursor="link"${isAvail(v) ? '' : ' disabled'}>${esc(v.size)}</button>`;
  }).join('')}</div>`;
  const cardHTML = p => `
    <div class="card is-${p.status}${hasBack(p) ? ' has-back' : ''}" data-id="${esc(p.key)}" data-cat="${esc(p.cat)}">
    <a class="card-hit" href="${productHash(p.key)}" data-cursor="view">
      <div class="card-media src-box">
        ${turnArt(p)}
        <span class="card-badges"><span class="card-tag mono">${esc(p.variants.length > 1 ? `${p.variants.length} sizes` : p.size)}</span>${isNew(p) ? '<span class="badge-new mono">New</span>' : ''}</span>
        ${p.status === 'reserved' ? '<div class="res-mark"><span class="mono">Reserved</span></div>' : ''}
      </div>
      <div class="card-info">
        <span class="card-brand mono">${esc(p.brand)}</span>
        <h3 class="card-name">${esc(p.name)}</h3>
        <span class="price">${stylePrice(p)}</span>
      </div>
    </a>
    ${hasBack(p) ? flipBtn(p) : ''}
    ${p.variants.length > 1 ? sizeChips(p) : isAvail(p) ? addBtn(p.variants[0]) : ''}
    </div>`;

  /* ---------- JUST DROPPED: a strip that drifts under the thumb and leans with the speed ---------- */
  const dropStrip = (() => {
    const sec = $('#drop'), track = $('#drop-track'), glow = $('#drop-glow');
    let pieces = [], cards = [], raf = 0, lean = 0, lastX = 0, lastT = 0, calm = 0, active = -1;
    const measure = () => { cards.forEach(c => { c.mid = c.el.offsetLeft + c.el.offsetWidth / 2; c.w = c.el.offsetWidth || 1; }); };
    const paint = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      cards.forEach((c, i) => {
        const off = (c.mid - mid) / c.w;
        if (Math.abs(off) < Math.abs((cards[best].mid - mid) / cards[best].w)) best = i;
        if (RM || Math.abs(off) > 2.5) return;
        const near = Math.min(1, Math.abs(off));
        c.lean.style.transform = near < .01 && Math.abs(lean) < .1 ? '' : `perspective(1000px) rotateY(${(lean - Math.max(-1, Math.min(1, off)) * 9).toFixed(2)}deg) scale(${(1 - near * .06).toFixed(4)})`;
      });
      if (best !== active && pieces[best]) { active = best; glowFor(glow, pieces[best]); }
    };
    const tick = now => {
      const x = track.scrollLeft, dt = Math.max(1, now - lastT), v = (x - lastX) / dt;
      lastX = x; lastT = now;
      lean += (Math.max(-16, Math.min(16, v * 9)) - lean) * .2;
      calm = Math.abs(v) < .005 && Math.abs(lean) < .1 ? calm + 1 : 0;
      if (calm > 4) lean = 0;
      paint();
      raf = calm > 4 ? 0 : requestAnimationFrame(tick);
    };
    track.addEventListener('scroll', () => {
      if (raf || !cards.length) return;
      lastX = track.scrollLeft; lastT = performance.now(); calm = 0;
      raf = requestAnimationFrame(tick);
    }, { passive: true });
    addEventListener('resize', () => { if (cards.length) { measure(); paint(); } });
    const step = d => track.scrollBy({ left: d * (cards[0]?.w || 300) * 1.06, behavior: RM ? 'auto' : 'smooth' });
    $('#drop-prev').addEventListener('click', () => step(-1));
    $('#drop-next').addEventListener('click', () => step(1));
    return { render(list) {
      pieces = list;
      sec.hidden = list.length < 2;
      $('#hero-cta').setAttribute('href', sec.hidden ? '#shop' : '#drop');
      track.innerHTML = sec.hidden ? '' : list.map(p => `
        <div class="drop-card${hasBack(p) ? ' has-back' : ''}" data-id="${esc(p.key)}"><div class="drop-lean">
          <a class="drop-hit" href="${productHash(p.key)}" data-cursor="view">
            <div class="drop-media src-box">${turnArt(p, SMALL_PHOTO)}</div>
            <div class="card-info"><span class="card-brand mono">${esc(p.brand)}</span><h3 class="card-name">${esc(p.name)}</h3><span class="price">${stylePrice(p)}</span></div>
          </a>
          ${hasBack(p) ? flipBtn(p) : ''}
        </div></div>`).join('');
      cards = $$('.drop-card', track).map(el => ({ el, lean: el.firstElementChild }));
      active = -1;
      track.scrollLeft = 0;
      if (cards.length) { measure(); paint(); }
    } };
  })();
  swipeToTurn($('#grid'));
  swipeToTurn($('#drop-track'));               // taps on the flip button only; swiping moves the strip

  const covered = () => document.documentElement.classList.contains('modal-open');   // a product or the order is open: rest what's behind it
  const crossFx = { kick() {} };               // filled in once the 3D cross is running

  /* ---------- order (bag → receipt → Messenger) ---------- */
  const scrollCtl = { lenis: null };
  const order = initOrder();

  let loadedOk = false;
  async function refreshCatalog() {
    $('#grid').setAttribute('aria-busy', 'true');
    $('#shop-retry').hidden = true;
    $('#shop-status').textContent = 'Loading the rack…';
    const [main, archive] = await Promise.all([loadMain(), loadSoldFolder()]);
    loadedOk = main !== null;
    const products = main || [];
    const ids = new Set(products.map(product => product.id));
    renderProducts(products.concat(archive.filter(product => !ids.has(product.id))), !loadedOk);
    order.sync();
  }
  const productsReady = refreshCatalog();
  $('#shop-retry').addEventListener('click', async () => {
    await refreshCatalog();
    if (loadedOk) {
      ($('#grid .card-hit') || $('#shop-status')).focus();
      route();
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    } else $('#shop-retry').focus();
  });

  // footer + links
  $('#fb-link').href = CONFIG.facebook;
  $('#msg-fab').href = CONFIG.messenger || CONFIG.facebook;   // m.me → Messenger app/web, straight into the chat
  const tuckFab = () => $('#msg-fab').classList.remove('is-peek');
  setTimeout(tuckFab, 6000);
  addEventListener('scroll', function once() { if (scrollY > 80) { tuckFab(); removeEventListener('scroll', once); } }, { passive: true });
  $('#dm-link').href = CONFIG.messenger || CONFIG.facebook;
  if (CONFIG.instagram) $('#ig-link').href = CONFIG.instagram; else $('#ig-item').remove();
  $('#yr').textContent = new Date().getFullYear();

  // the intro waits for its logo (assets/logo/logo.webp) to decode
  const introLogo = $('.pl-logo img');
  const logoReady = introLogo?.decode ? introLogo.decode().catch(() => {}) : Promise.resolve();

  let route = () => {};

  /* ---------- no GSAP? show static site ---------- */
  if (typeof gsap === 'undefined') {
    $('.preloader')?.remove();
    showFlatCross();
    initModal(null);
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });   // the phone's address bar sliding away must not re-measure the page
  history.scrollRestoration = 'manual';

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  // smooth scrolling on mouse/trackpad only — phones keep native (faster) scrolling
  if (!RM && FINE && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    scrollCtl.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollToEl = (target, opts = {}) => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: opts.offset ?? -96, duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  };

  /* ---------- in-page anchors ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#item/')) return; // handled by router
    if (href.length > 1 && $(href)) { e.preventDefault(); scrollToEl(href); }
  });
  $('#to-top').addEventListener('click', () => scrollToEl('#top'));

  /* ---------- custom cursor ---------- */
  const cursor = $('.cursor');
  if (FINE && !RM) {
    document.documentElement.classList.add('has-cursor');
    const dot = $('.cursor-dot'), ring = $('.cursor-ring');
    gsap.set([dot, ring], { x: innerWidth / 2, y: innerHeight / 2 });
    const dx = gsap.quickTo(dot, 'x', { duration: .08, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: .08, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
    addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], a, button');
      cursor.classList.toggle('is-view', !!t && t.dataset.cursor === 'view');
      cursor.classList.toggle('is-link', !!t && t.dataset.cursor !== 'view');
    });
    document.addEventListener('mouseleave', () => gsap.to(cursor, { opacity: 0, duration: .2 }));
    document.addEventListener('mouseenter', () => gsap.to(cursor, { opacity: 1, duration: .2 }));
  }

  /* ---------- scramble hover ---------- */
  if (!RM) $$('[data-scramble]').forEach(el => {
    const text = el.textContent;
    el.addEventListener('pointerenter', () => gsap.to(el, { duration: .6, scrambleText: { text, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ&✦', speed: .8 }, overwrite: true }));
  });

  /* ---------- magnetic ---------- */
  if (FINE && !RM) $$('[data-magnetic], .m-btn').forEach(el => {
    const xT = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1,.4)' });
    const yT = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      xT((e.clientX - r.left - r.width / 2) * .3); yT((e.clientY - r.top - r.height / 2) * .3);
    });
    el.addEventListener('pointerleave', () => { xT(0); yT(0); });
  });

  /* ---------- hero stars canvas ---------- */
  const stars = (() => {
    const c = $('#stars'), ctx = c.getContext('2d');
    let w = 0, h = 0, list = [], raf = 0, visible = true, mx = 0, my = 0, tmx = 0, tmy = 0, lastT = 0;
    const SMALL = innerWidth < 768;
    const N = SMALL ? 30 : 110;
    const FRAME = FINE ? 0 : 1000 / 30;          // phones: 30fps is plenty for drifting stars
    // glowing sparkle drawn once into a sprite, then stamped with drawImage (no per-frame shadowBlur)
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    (() => {
      const g = sprite.getContext('2d'), x = 32, y = 32, r = 22;
      g.fillStyle = '#ECE8DF'; g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(x, y - r);
      g.quadraticCurveTo(x + r * .12, y - r * .12, x + r, y); g.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r);
      g.quadraticCurveTo(x - r * .12, y + r * .12, x - r, y); g.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r);
      g.fill();
    })();
    const make = (y) => {
      const big = Math.random() < .13;
      return { x: Math.random() * w, y: y ?? Math.random() * h, r: big ? 3 + Math.random() * 7 : .5 + Math.random() * 1.3,
        sp: .06 + Math.random() * .32, ph: Math.random() * 6.28, tw: .4 + Math.random() * 1.6, z: .2 + Math.random() * .8, big };
    };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      list = Array.from({ length: N }, () => make());
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      mx += (tmx - mx) * .05; my += (tmy - my) * .05;
      ctx.fillStyle = '#ECE8DF';
      for (const s of list) {
        if (!RM) { s.y -= s.sp * s.z * (FRAME ? 2 : 1); if (s.y < -12) Object.assign(s, make(h + 12)); }
        const a = .2 + .8 * (.5 + .5 * Math.sin(t * .001 * s.tw + s.ph));
        const x = s.x + mx * s.z * 30, y = s.y + my * s.z * 30;
        if (s.big) {
          const d = s.r * (.7 + .3 * a) * 2.9;  // sprite has padding for the glow
          ctx.globalAlpha = a * .9;
          ctx.drawImage(sprite, x - d / 2, y - d / 2, d, d);
        } else {
          ctx.globalAlpha = a * .6;
          ctx.fillRect(x - s.r, y - s.r, s.r * 2, s.r * 2);
        }
      }
      ctx.globalAlpha = 1;
    };
    const loop = (t) => {
      if (!covered() && (!FRAME || t - lastT >= FRAME - 1)) { draw(t); lastT = t; }
      raf = visible && !RM ? requestAnimationFrame(loop) : 0;
    };
    resize();
    addEventListener('resize', () => { resize(); if (RM) draw(0); });
    addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; }, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf && !RM) raf = requestAnimationFrame(loop); }).observe(c);
    return { start() { RM ? draw(0) : (raf = requestAnimationFrame(loop)); } };
  })();

  /* ---------- hero interactions ---------- */
  const glow = $('.hero-glow'), heroCross = $('#hero-cross');
  if (FINE && !RM) {
    const gx = gsap.quickTo(glow, 'x', { duration: 1, ease: 'power3' });
    const gy = gsap.quickTo(glow, 'y', { duration: 1, ease: 'power3' });
    $('.hero').addEventListener('pointermove', e => { gx(e.clientX); gy(e.clientY); });
  }
  gsap.set(glow, { x: innerWidth / 2, y: innerHeight / 2 });

  // tap the cross: it spins up, the stage bounces
  heroCross.addEventListener('click', e => {
    if (RM || e.target.closest('a')) return;
    crossFx.kick(14);
    gsap.fromTo(heroCross, { scale: .94 }, { scale: 1, duration: .9, ease: 'elastic.out(1,.4)', overwrite: true });
  });

  /* ---------- text ring around the logo: slow spin, faster while scrolling ---------- */
  const ring = $('.hero-ring');
  if (ring && !RM) {
    const ringTween = gsap.to(ring, { rotation: 360, duration: 70, ease: 'none', repeat: -1 });
    const fast = { v: 1 };
    const applyFast = () => ringTween.timeScale(fast.v);
    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom top',
      onToggle: self => self.isActive ? ringTween.play() : ringTween.pause(),
      onUpdate(self) {
        const v = Math.abs(self.getVelocity());
        crossFx.kick(Math.min(3, v / 900));
        gsap.to(fast, { v: 1 + Math.min(v / 120, 14), duration: .2, overwrite: true, onUpdate: applyFast,
          onComplete: () => gsap.to(fast, { v: 1, duration: 1.4, ease: 'power2.out', onUpdate: applyFast }) });
      },
    });
  }

  /* ---------- 3D chrome cross; phones that can't run it get a flat picture instead, never both ---------- */
  function showFlatCross() {
    const img = new Image();
    img.className = 'cross-poster'; img.alt = ''; img.width = 754; img.height = 1000;
    img.onerror = () => img.remove();
    img.src = 'data/cross-poster.webp';
    $('#hero-cross').prepend(img);
  }
  // starts downloading during the intro; built once the curtain is up
  function loadCross3D() {
    const nav = navigator, conn = nav.connection || {};
    const lowEnd = (nav.deviceMemory && nav.deviceMemory < 4) || (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) || conn.saveData;
    if (RM || lowEnd || !window.WebGL2RenderingContext) return Promise.resolve(null);
    return Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.187.0/+esm'),
      fetch('data/cross.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
    ]).catch(e => { console.warn('[Drift&Flip] 3D cross skipped:', e); return null; });
  }
  async function initCross3D(parts) {
    const ready = await parts;
    if (!ready) { showFlatCross(); return; }
    const [THREE, data] = ready;
    const idle = window.requestIdleCallback || (cb => setTimeout(cb, 60));
    idle(() => {
      try { buildCross3D(THREE, $('#cross3d'), data && data.shape ? data : null); }
      catch (e) { console.warn('[Drift&Flip] 3D cross skipped:', e); $('#cross3d').remove(); showFlatCross(); }
    }, { timeout: 600 });
  }

  // built-in gothic cross (used until an image is uploaded to assets/cross/)
  function defaultCrossShape(THREE) {
    const s = new THREE.Shape(), b = .085, q = (cx, cy, x, y) => s.quadraticCurveTo(cx, cy, x, y);
    s.moveTo(b, b);
    s.lineTo(b, .52); q(b + .02, .6, .19, .64); q(.08, .68, .05, .78); q(.02, .88, 0, .98);
    q(-.02, .88, -.05, .78); q(-.08, .68, -.19, .64); q(-b - .02, .6, -b, .52); s.lineTo(-b, b);
    s.lineTo(-.5, b); q(-.58, b + .02, -.62, .19); q(-.66, .08, -.76, .05); q(-.86, .02, -.96, 0);
    q(-.86, -.02, -.76, -.05); q(-.66, -.08, -.62, -.19); q(-.58, -b - .02, -.5, -b); s.lineTo(-b, -b);
    s.lineTo(-b, -.95); q(-b - .02, -1.03, -.19, -1.07); q(-.08, -1.11, -.05, -1.21); q(-.02, -1.31, 0, -1.42);
    q(.02, -1.31, .05, -1.21); q(.08, -1.11, .19, -1.07); q(b + .02, -1.03, b, -.95); s.lineTo(b, -b);
    s.lineTo(.5, -b); q(.58, -b - .02, .62, -.19); q(.66, -.08, .76, -.05); q(.86, -.02, .96, 0);
    q(.86, .02, .76, .05); q(.66, .08, .62, .19); q(.58, b + .02, .5, b); s.lineTo(b, b);
    return s;
  }

  function buildCross3D(THREE, canvas, data) {
    const PHONE = !FINE;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.25 : 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, .1, 50);
    camera.position.set(0, 0, 4.7);

    // studio lighting painted on a small canvas → chrome reflections without downloading an HDR
    const env = document.createElement('canvas');
    env.width = 512; env.height = 256;
    const g = env.getContext('2d');
    g.fillStyle = '#040404'; g.fillRect(0, 0, 512, 256);
    const box = (x, y, w, h, a) => {
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
    };
    box(30, 40, 80, 150, 1); box(290, 24, 120, 120, .95); box(190, 150, 170, 34, .55); box(440, 60, 56, 130, .8);
    const hz = g.createLinearGradient(0, 108, 0, 162);
    hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(.5, 'rgba(210,210,210,.35)'); hz.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hz; g.fillRect(0, 108, 512, 54);
    const envTex = new THREE.CanvasTexture(env);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    const light = () => {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(envTex).texture;
      pmrem.dispose();
    };
    light();
    // phones may drop the 3D picture while the shopper is in Messenger: light it again when it comes back
    canvas.addEventListener('webglcontextrestored', () => setTimeout(light, 0));

    // shape: traced from the uploaded image, or the built-in gothic cross
    let shape;
    if (data) {
      shape = new THREE.Shape();
      data.shape.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    } else shape = defaultCrossShape(THREE);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: .13, bevelEnabled: true, bevelThickness: .05, bevelSize: .028, bevelSegments: 4, curveSegments: 10 });
    geo.computeBoundingBox();
    const bb = geo.boundingBox, h = bb.max.y - bb.min.y;
    geo.center();
    const front = new THREE.MeshStandardMaterial({ color: 0xdcdcdc, metalness: 1, roughness: .15 });
    const sides = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, metalness: 1, roughness: .22 });
    if (data && data.detail) {
      // engraving from the uploaded image pressed into the front face (UVs = outline coords)
      new THREE.TextureLoader().load(data.detail, tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.repeat.set(1 / (2 * data.aspect), .5);
        tex.offset.set(.5, .5);
        tex.anisotropy = 4;
        // the image tints the chrome (keeps its grooves + shading) and adds relief
        front.map = tex; front.color.set(0xffffff);
        front.bumpMap = tex; front.bumpScale = 1.2;
        front.roughness = .2;
        front.needsUpdate = true;
      });
    }
    const mesh = new THREE.Mesh(geo, [front, sides]);
    mesh.scale.setScalar(2 / h);
    const pivot = new THREE.Group();
    pivot.add(mesh);
    scene.add(pivot);

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    };
    resize();
    addEventListener('resize', resize);

    let visible = true, raf = 0, last = 0, spin = 0, boost = 0, tx = 0, ty = 0, rx = 0, ry = 0;
    const FRAME = PHONE ? 1000 / 30 : 0;
    addEventListener('pointermove', e => { tx = (e.clientY / innerHeight - .5) * .45; ty = (e.clientX / innerWidth - .5) * .8; }, { passive: true });
    const tick = (t) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(tick);
      if (covered() || (FRAME && t - last < FRAME - 1)) return;
      const dt = Math.min(.05, last ? (t - last) / 1000 : .016);
      last = t;
      boost *= Math.pow(.05, dt);
      spin += dt * (.32 + boost);
      rx += (tx - rx) * Math.min(1, dt * 2.5);
      ry += (ty - ry) * Math.min(1, dt * 2.5);
      pivot.rotation.set(rx + Math.sin(t * .0005) * .07, spin + ry, Math.sin(t * .0003) * .03);
      renderer.render(scene, camera);
    };
    const start = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; start(); }).observe(canvas);
    document.addEventListener('visibilitychange', start);
    crossFx.kick = (v = 6) => { boost = Math.max(boost, v); start(); };
    renderer.render(scene, camera);
    canvas.classList.add('is-on');
    start();
  }

  /* ---------- progress + nav ---------- */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  /* ---------- card tilt + spotlight ---------- */
  // Delegated so it also works for cards added after a catalog retry.
  if (FINE && !RM) {
    const grid = $('#grid');
    let active = null;
    const tilt = (m, x, y) => gsap.to(m, { rotationX: x, rotationY: y, transformPerspective: 900, duration: .6, ease: 'power3', overwrite: 'auto',
      onComplete: () => { if (!x && !y) gsap.set(m, { clearProps: 'transform' }); } });   // drop the layer when flat
    grid.addEventListener('pointermove', e => {
      const card = e.target.closest('.card');
      if (active && active !== card) tilt(active, 0, 0);
      if (!card) { active = null; return; }
      const m = $('.card-media', card);
      active = m;
      const r = m.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      m.style.setProperty('--mx', px * 100 + '%'); m.style.setProperty('--my', py * 100 + '%');
      tilt(m, -(py - .5) * 12, (px - .5) * 12);
    });
    grid.addEventListener('pointerleave', () => { if (active) tilt(active, 0, 0); active = null; });
  }

  /* ---------- modal ---------- */
  initModal(lenis);

  /* ---------- scroll animations (after fonts) ---------- */
  // background-clip:text breaks on transformed children → move chrome onto each split piece
  function chromeFix(root, pieces) {
    const holders = [root, ...$$('.chrome', root)].filter(n => n.classList.contains('chrome') && !pieces.includes(n));
    pieces.forEach(p => { if (holders.some(h => h.contains(p))) p.classList.add('chrome'); });
    holders.forEach(h => h.classList.remove('chrome'));
    return root.classList.contains('chrome') || holders.includes(root);
  }

  function initScroll() {
    // manifesto word scrub (opacity only — no blur filter)
    const mf = $('[data-words]');
    const ws = SplitText.create(mf, { type: 'words' });
    chromeFix(mf, ws.words);
    if (!RM) gsap.fromTo(ws.words, { opacity: .3, yPercent: 20 }, {
      opacity: 1, yPercent: 0, stagger: .12, ease: 'none',
      scrollTrigger: { trigger: mf, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
    if (!RM) gsap.from('.manifesto .star', { rotation: -360, scale: 0, ease: 'none', scrollTrigger: { trigger: '.manifesto', start: 'top 90%', end: 'top 30%', scrub: true } });

    if (RM) return;

    // the opening eases away as the page scrolls
    gsap.to('.hero-stage', { yPercent: -10, scale: .92, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '25% top', end: 'bottom top', scrub: true } });

    // footer
    const mega = $('.mega');
    gsap.from(mega, { yPercent: 35, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: mega, start: 'top 98%' } });
    $('.footer').addEventListener('pointermove', e => {
      const r = mega.getBoundingClientRect();
      gsap.to(mega, { '--x': ((e.clientX - r.left) / r.width * 100) + '%', '--y': ((e.clientY - r.top) / r.height * 100) + '%', duration: .6, ease: 'power3' });
    });

  }

  /* ---------- intro ---------- */
  // returning within 6 hours → skip the long intro
  let lastVisit = 0;
  try { lastVisit = +localStorage.getItem('df.lastVisit') || 0; localStorage.setItem('df.lastVisit', String(Date.now())); } catch (e) {}
  const QUICK = Date.now() - lastVisit < 6 * 3600e3;

  // first visit: intro lasts ~1.6s from page start (slow phones are usually past that already)
  const INTRO = RM || QUICK ? 0 : Math.max(0, 1600 - performance.now());
  const minTime = new Promise(r => setTimeout(r, INTRO));
  const timeout = ms => new Promise(r => setTimeout(r, ms));
  // fonts are loaded non-blocking; wait for the stylesheet, then the faces the headings use (max 3s)
  const fontsCss = $('#fonts-css');
  const cssReady = new Promise(r => { if (fontsCss.sheet && fontsCss.media === 'all') r(); else { fontsCss.addEventListener('load', r, { once: true }); fontsCss.addEventListener('error', r, { once: true }); } });
  const fonts = Promise.race([timeout(3000), cssReady.then(() => document.fonts
    ? Promise.all(['700 1em "Grenze Gotisch"', '800 1em "Grenze Gotisch"', '900 1em Archivo', '400 1em "Space Mono"', '700 1em "Space Mono"']
        .map(f => document.fonts.load(f).catch(() => {})))
    : null)]);

  const pre = $('.preloader');
  const counter = { v: 0 };
  if (QUICK && !RM) {
    gsap.set('.pl-logo', { clipPath: 'inset(0% 0% 0% 0%)' });
    gsap.set(['.pl-count', '.pl-tag', '.pl-bar'], { autoAlpha: 0 });
  } else if (!RM) {
    const d = Math.max(.4, INTRO / 1000);
    gsap.to('.pl-logo', { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'expo.inOut' });
    gsap.to('.pl-bar', { scaleX: .85, duration: d, ease: 'expo.inOut' });
    gsap.to(counter, { v: 99, duration: d, ease: 'expo.inOut', onUpdate: () => $('.pl-count').textContent = pad(Math.round(counter.v), 3) });
  }

  // below-the-fold work (split headings, scroll reveals) runs after the curtain, once fonts + products are in
  let revealed;
  const afterReveal = new Promise(r => { revealed = r; });
  const crossParts = loadCross3D();
  afterReveal.then(() => initCross3D(crossParts));
  Promise.all([afterReveal, fonts, productsReady]).then(() => {
    initScroll();
    ScrollTrigger.refresh();
  });
  Promise.all([afterReveal, productsReady]).then(() => route());

  // the curtain only waits for the logo (+ the short intro on first visits)
  Promise.all([minTime, Promise.race([logoReady, timeout(2500)])]).then(() => {
    scrollTo(0, 0);
    stars.start();
    if (RM) { pre.remove(); lenis?.start(); revealed(); return; }

    $('.pl-count').textContent = '100';
    gsap.set('.hero-side', { opacity: 0, y: 20 });
    gsap.timeline({ defaults: { ease: 'expo.inOut' } })
      .to('.pl-bar', { scaleX: 1, duration: QUICK ? 0 : .3, ease: 'power2.out' })
      .to(['.pl-count', '.pl-tag'], { yPercent: 120, opacity: 0, duration: QUICK ? 0 : .4, ease: 'power3.in' }, '<')
      .to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: QUICK ? .7 : 1 })
      .add(() => {                      // page is usable as soon as the curtain is up
        pre.remove();
        lenis?.start();
        revealed();
      })
      .from('.hero-cross', { scale: .86, opacity: 0, duration: 1.6, ease: 'expo.out' }, '-=.75')
      .from('#stars', { opacity: 0, duration: 1.6, ease: 'power2.out' }, '<')
      .to(glow, { opacity: 1, duration: 1.6, ease: 'power2.out' }, '<')
      .to('.hero-side', { opacity: 1, y: 0, stagger: .08, duration: 1, ease: 'expo.out' }, '<.2')
      .from('.hero-ring', { opacity: 0, scale: .82, duration: 1.8, ease: 'expo.out' }, '<');
  });

  // hero title: hidden until its font is in (no flash of a fallback font), then it flips up in 3D
  const title3d = $('.hero-title');
  if (!RM) gsap.set(['.hero-title', '.hero-tag', '.hero-cta'], { autoAlpha: 0 });
  Promise.all([afterReveal, fonts]).then(() => {
    if (RM) return;
    gsap.timeline()
      .fromTo(title3d, { autoAlpha: 0, rotationX: -78, y: 40, transformPerspective: 900, transformOrigin: '50% 100%' },
        { autoAlpha: 1, rotationX: 0, y: 0, duration: 1.6, ease: 'expo.out' })
      .fromTo('.hero-tag', { autoAlpha: 0, y: 14, letterSpacing: '.9em' }, { autoAlpha: 1, y: 0, letterSpacing: '.42em', duration: 1.4, ease: 'expo.out' }, .35)
      .fromTo('.hero-cta', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'expo.out', clearProps: 'transform' }, .3)
      .from('.hero-tag i', { scaleX: 0, duration: 1.2, ease: 'expo.out', stagger: .1 }, .55)
      .add(startTitleTilt);
  });
  // the title keeps turning slightly: follows the cursor on computers, sways by itself on phones
  function startTitleTilt() {
    gsap.set(title3d, { transformPerspective: 900, transformOrigin: '50% 60%' });
    if (FINE) {
      const ry = gsap.quickTo(title3d, 'rotationY', { duration: 1.2, ease: 'power3' });
      const rx = gsap.quickTo(title3d, 'rotationX', { duration: 1.2, ease: 'power3' });
      $('.hero').addEventListener('pointermove', e => { ry((e.clientX / innerWidth - .5) * 22); rx(-(e.clientY / innerHeight - .5) * 14); });
      $('.hero').addEventListener('pointerleave', () => { ry(0); rx(0); });
    } else {
      const sway = gsap.fromTo(title3d, { rotationY: -12, rotationX: 4 }, { rotationY: 12, rotationX: -4, duration: 4.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onToggle: self => self.isActive ? sway.play() : sway.pause() });
    }
  }

  /* ==========================================================================
     TOASTS — rendered inside the open dialog (top layer) when there is one
     ========================================================================== */
  function toast(msg, action) {
    const wrap = $('#toasts');
    const host = document.querySelector('dialog[open]') || document.body;
    if (wrap.parentElement !== host) host.appendChild(wrap);
    [...wrap.children].forEach(old => { if (old.firstElementChild.textContent === msg) old.remove(); });   // never stack the same message
    const t = document.createElement('div');
    t.className = 'toast mono';
    const label = document.createElement('span');
    label.textContent = msg;
    t.appendChild(label);
    const kill = () => {
      if (!t.isConnected) return;
      if (typeof gsap !== 'undefined' && !RM) gsap.to(t, { y: 16, opacity: 0, duration: .3, ease: 'power2.in', onComplete: () => t.remove() });
      else t.remove();
    };
    if (action) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = action.label;
      b.addEventListener('click', () => { kill(); action.run(); });
      t.appendChild(b);
    }
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'toast-x'; x.setAttribute('aria-label', 'Dismiss');
    x.innerHTML = '<svg aria-hidden="true"><use href="#i-close"/></svg>';
    x.addEventListener('click', kill);
    t.appendChild(x);
    wrap.appendChild(t);
    while (wrap.children.length > 3) wrap.firstElementChild.remove();
    if (typeof gsap !== 'undefined' && !RM) gsap.from(t, { y: 24, opacity: 0, duration: .5, ease: 'expo.out' });
    setTimeout(kill, action ? 5000 : 3200);
  }

  /* ==========================================================================
     ORDER — details → review → download PNG → Messenger
     ========================================================================== */
  function initOrder() {
    const K_BAG = 'df.bag.v1', K_CUS = 'df.customer.v1', K_QTY = 'df.qty.v1';
    const store = {
      get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };
    const G = () => typeof gsap !== 'undefined' && !RM;
    const storedIds = () => {
      const value = store.get(K_BAG, []);
      return Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string'))] : [];
    };
    let ids = storedIds();
    const storedQty = () => { const v = store.get(K_QTY, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
    let qtys = storedQty();
    const qtyOf = id => { const p = PRODUCTS.find(x => x.id === id); return Math.min(stockOf(p), Math.max(1, Math.floor(Number(qtys[id])) || 1)); };
    const subs = [];
    const byId = id => PRODUCTS.find(p => p.id === id);
    const items = () => ids.map(byId).filter(Boolean);
    const subtotalOf = lines => lines.reduce((cents, l) => cents + Math.round(Number(l.price) * 100) * (l.count || 1), 0) / 100;
    const total = () => subtotalOf(items().map(p => ({ price: p.price, count: qtyOf(p.id) })));
    const pieces = () => items().reduce((n, p) => n + qtyOf(p.id), 0);
    const has = id => ids.includes(id);
    function changed(keepReview = false) {
      store.set(K_BAG, ids);
      qtys = Object.fromEntries(ids.filter(id => qtys[id] > 1).map(id => [id, qtyOf(id)]));
      store.set(K_QTY, qtys);
      updateUI();
      subs.forEach(f => f());
      if (!keepReview && dlg.open && currentView !== 'order') {
        showOrder('Your bag changed. Review your order again.');
      }
    }

    const dlg = $('#bag'), panel = $('.bag-panel', dlg), form = $('#bag-form');
    const isDelivery = () => form.elements.method.value === 'Delivery';
    let closing = false, currentView = 'order', review = null, activeCheck = null, receipt = null, triedSubmit = false;

    /* ---- public actions ---- */
    function add(id) {
      const p = byId(id);
      if (!p || !isAvail(p) || has(id)) return;
      ids.push(id); changed();
    }
    function remove(id, { undo = true } = {}) {
      const i = ids.indexOf(id);
      if (i < 0) return;
      const count = qtys[id];
      ids.splice(i, 1); changed();
      if (undo) toast('Removed from order', { label: 'Undo', run: () => {
        if (!has(id) && byId(id) && isAvail(byId(id))) {
          ids.splice(i, 0, id);
          if (count) qtys[id] = count;
          changed();
        }
      } });
    }
    function setQty(id, n) {
      const p = byId(id);
      if (!p || !has(id)) return;
      const next = Math.min(stockOf(p), Math.max(1, n));
      if (next === qtyOf(id)) { if (n > stockOf(p)) toast(`Only ${stockOf(p)} available in this size`); return; }
      qtys[id] = next; changed();
    }
    function sync() {
      if (!loadedOk) return;
      const before = ids.length;
      ids = ids.filter(id => { const p = byId(id); return p && isAvail(p); });
      if (ids.length !== before) {
        const n = before - ids.length;
        toast(`${n} item${n > 1 ? 's' : ''} in your order ${n > 1 ? 'are' : 'is'} no longer available`);
      }
      changed();
    }

    // the total on the pill counts up or down to its new value
    const roll = { v: 0 };
    function rollTotal(on) {
      const el = $('#pill-total'), value = total();
      if (!G()) { el.textContent = money(value); return; }
      gsap.killTweensOf(roll);
      if (!on || !roll.v) { roll.v = value; el.textContent = money(value); return; }
      gsap.to(roll, { v: value, duration: .7, delay: .25, ease: 'power2.out',
        onUpdate: () => { el.textContent = money(Math.round(roll.v)); }, onComplete: () => { roll.v = value; el.textContent = money(value); } });
    }

    /* ---- UI sync: nav, pill, cards, drawer ---- */
    function updateUI() {
      const n = pieces();
      $('#nav-bag-n').textContent = `(${pad(n)})`;
      $('#nav-bag').setAttribute('aria-label', `Open your order, ${n} item${n === 1 ? '' : 's'}`);
      $('#pill-count').textContent = n;
      rollTotal(n > 0 && !dlg.open);
      $('#order-pill').classList.toggle('is-on', n > 0 && !dlg.open);
      document.documentElement.classList.toggle('has-bag', n > 0);
      $$('.card-add').forEach(b => {
        const on = has(b.dataset.id), name = byId(b.dataset.id)?.name || 'item';
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${name} ${on ? 'from' : 'to'} your order`);
        $('span', b).textContent = on ? 'Added' : 'Add';
      });
      // card chips only; the product view's size buttons show the chosen size
      $$('#grid .size-chip').forEach(b => b.setAttribute('aria-pressed', String(has(b.dataset.id))));
      if (dlg.open) renderBag();
    }
    function bump() {
      if (!G()) return;
      gsap.fromTo(['#pill-count', '#nav-bag-n'], { scale: 1.8 }, { scale: 1, duration: .9, ease: 'elastic.out(1,.35)' });
    }

    // the piece turns over and drops into the bag (the pill, or the button in the product view)
    function fly(fromEl, { host = document.body, target = $('#order-pill') } = {}) {
      if (!G() || !fromEl) { bump(); return; }
      const r = fromEl.getBoundingClientRect();
      const ghost = document.createElement('div'), copy = fromEl.cloneNode(true);
      ghost.className = 'fly-ghost';
      copy.removeAttribute('class'); copy.removeAttribute('style');
      if (fromEl.matches('.ph')) copy.setAttribute('class', 'ph');
      ghost.appendChild(copy);
      Object.assign(ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      host.appendChild(ghost);
      const to = target.getBoundingClientRect(), pill = target.id === 'order-pill';
      const tx = (to.width ? to.left + to.width / 2 : innerWidth / 2) - (r.left + r.width / 2);
      const ty = (pill ? innerHeight - 46 : to.top + to.height / 2) - (r.top + r.height / 2);
      gsap.timeline({ onComplete: () => { ghost.remove(); if (pill) bump(); } })
        .set(ghost, { transformPerspective: 900 })
        .to(ghost, { x: tx, duration: .8, ease: 'power2.inOut' }, 0)
        .to(ghost, { rotationY: 90, duration: .3, ease: 'power1.in' }, 0)      // half a turn, then the other half,
        .set(ghost, { rotationY: -90 }, .3)                                    // so the print is never mirrored
        .to(ghost, { rotationY: 0, duration: .35, ease: 'power1.out' }, .3)
        .to(ghost, { y: ty, duration: .8, ease: 'back.in(1.1)' }, 0)
        .to(ghost, { scale: .08, duration: .8, ease: 'power3.in' }, 0)
        .to(ghost, { opacity: 0, duration: .12 }, .7);
    }

    /* ---- drawer ---- */
    function renderBag() {
      const list = items();
      const count = pieces();
      $('#bag-n').textContent = `(${pad(count)})`;
      $('#bag-list').innerHTML = list.map((p, i) => `
        <li class="bag-item" data-id="${esc(p.id)}">
          <div class="bag-thumb">${art(p, '64px')}</div>
          <div class="bag-mid">
            <span class="bag-meta mono">${pad(i + 1)} · ${esc(p.brand)}</span>
            <h3>${esc(p.name)}</h3>
            <span class="bag-meta mono">Size ${esc(p.size)}</span>
            ${stockOf(p) > 1 ? `<div class="qty" role="group" aria-label="How many of ${esc(p.name)}">
              <button type="button" data-qty="${esc(p.id)}" data-step="-1" aria-label="One less"${qtyOf(p.id) <= 1 ? ' disabled' : ''}>−</button>
              <output aria-live="polite">${qtyOf(p.id)}</output>
              <button type="button" data-qty="${esc(p.id)}" data-step="1" aria-label="One more"${qtyOf(p.id) >= stockOf(p) ? ' disabled' : ''}>+</button>
            </div>` : ''}
          </div>
          <div class="bag-right">
            <span class="price">${money(Number(p.price) * qtyOf(p.id))}</span>
            <button type="button" class="link-btn bag-remove" data-remove="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button>
          </div>
        </li>`).join('');
      const empty = !list.length;
      $('#bag-empty').hidden = !empty;
      form.hidden = empty;
      $('#bag-foot').hidden = empty;
      $('#bag-clear').hidden = empty || currentView !== 'order';
      $('#sum-label').textContent = `Items subtotal · ${count} piece${count === 1 ? '' : 's'}`;
      $('#sum-sub').textContent = money(total());
      $('#sum-ship').hidden = !isDelivery();
      $('#field-address').hidden = !isDelivery();
    }

    function setView(name, animate = true) {
      if (currentView === 'receipt' && name !== 'receipt') clearReceipt();
      currentView = name;
      $('#bag-clear').hidden = name !== 'order' || !items().length;
      $$('.bag-view', dlg).forEach(v => { v.hidden = v.dataset.view !== name; });
      $$('.bag-steps li', dlg).forEach(li => {
        const on = li.dataset.step === name;
        li.classList.toggle('is-on', on);
        if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      const view = $(`.bag-view[data-view="${name}"]`, dlg);
      $('.bag-body', view).scrollTop = 0;
      if (animate && G()) gsap.fromTo(view.children, { x: name === 'order' ? -30 : 30, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: 'expo.out', stagger: .04 });
    }

    function showOrder(notice = '') {
      review = null;
      activeCheck = null;
      setReviewBusy(false);
      $('#bag-alert').textContent = notice;
      setView('order');
      (notice ? $('#bag-alert') : $('#bag-review')).focus();
    }

    // the order has its own step in the history, so the phone's Back button closes it instead of leaving the shop
    const BAG_HASH = '#order';
    if (location.hash === BAG_HASH) history.replaceState(null, '', location.pathname + location.search);
    addEventListener('hashchange', () => { if (location.hash === BAG_HASH) open(); else if (dlg.open) close(); });
    function open(from) {
      if (dlg.open) return;
      if (location.hash !== BAG_HASH) history[from?.replace === true ? 'replaceState' : 'pushState'](null, '', BAG_HASH);
      $('#bag-alert').textContent = '';
      renderBag();
      setView('order', false);
      dlg.showModal();
      document.documentElement.classList.add('modal-open');
      scrollCtl.lenis?.stop();
      updateUI();
      if (G()) {
        gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: .8, ease: 'expo.out' });
        gsap.fromTo($$('.bag-item, .bag-form > *, .bag-foot > *, .bag-empty > *', dlg), { x: 50, opacity: 0 },
          { x: 0, opacity: 1, duration: .8, ease: 'expo.out', stagger: .035, delay: .12 });
      }
    }
    function close() {
      if (!dlg.open || closing) return;
      closing = true;
      const done = () => {
        dlg.close(); closing = false;
        if (currentView === 'receipt') clearReceipt();
        review = activeCheck = null;
        setReviewBusy(false);
        document.documentElement.classList.remove('modal-open');
        scrollCtl.lenis?.start();
        if (location.hash === BAG_HASH) history.back();
        updateUI();
      };
      if (G()) gsap.to(panel, { xPercent: 100, duration: .45, ease: 'expo.in', onComplete: done });
      else done();
    }

    /* ---- customer details (remembered for next time) ---- */
    const saved = store.get(K_CUS, {});
    ['name', 'contact', 'address'].forEach(k => { if (saved[k]) form.elements[k].value = saved[k]; });
    if (Object.hasOwn(CONFIG.payments, saved.method)) form.elements.method.value = saved.method;
    function updatePayment(preferred = form.elements.payment.value) {
      const payment = form.elements.payment;
      payment.replaceChildren(...CONFIG.payments[form.elements.method.value].map(value => new Option(value, value)));
      if ([...payment.options].some(option => option.value === preferred)) payment.value = preferred;
    }
    updatePayment(saved.payment);
    const saveCustomer = () => {
      const f = form.elements;
      store.set(K_CUS, { name: f.name.value.trim(), contact: f.contact.value.trim(), method: f.method.value, address: f.address.value.trim(), payment: f.payment.value });
    };
    const rules = {
      name: () => form.elements.name.value.trim() ? '' : 'Enter your name',
      contact: () => form.elements.contact.value.trim() ? '' : 'Add a number or FB name so we can reach you',
      address: () => !isDelivery() || form.elements.address.value.trim() ? '' : 'Where should we send it?',
    };
    const check = (k) => {
      const msg = rules[k](), el = form.elements[k];
      el.setAttribute('aria-invalid', String(!!msg));
      $('#e-' + k).textContent = msg;
      return !msg;
    };
    const validate = () => {
      const bad = Object.keys(rules).filter(k => !check(k));
      if (bad.length) {
        const el = form.elements[bad[0]];
        el.focus();
        if (G()) gsap.fromTo(el, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' });
      }
      return !bad.length;
    };
    form.addEventListener('input', e => {
      const k = e.target.name;
      if (rules[k] && (triedSubmit || e.target.getAttribute('aria-invalid') === 'true')) check(k);
      if (k === 'method') {
        updatePayment();
        renderBag();
        if (triedSubmit) check('address');
      }
      saveCustomer();
    });
    form.addEventListener('focusout', e => { const k = e.target.name; if (rules[k] && triedSubmit) check(k); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      triedSubmit = true;
      if (!items().length || !validate()) return;
      $('#bag-alert').textContent = '';
      review = buildReview();
      renderReview(review);
      setView('review');
      $('#review-title').focus({ preventScroll: true });
    });

    /* ---- review and live catalog check ---- */
    const lineItem = p => ({
      id: p.id, brand: p.brand, name: p.name, size: p.size, count: qtyOf(p.id),
      price: Number(p.price), code: String(p.id).replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase(),
    });
    function buildReview() {
      const f = form.elements;
      const lines = items().map(lineItem);
      return {
        name: f.name.value.trim(), contact: f.contact.value.trim(), method: f.method.value,
        address: isDelivery() ? f.address.value.trim() : '', payment: f.payment.value,
        notes: f.notes.value.trim(), items: lines, subtotal: subtotalOf(lines),
      };
    }
    function renderReview(order, changes = []) {
      $('#review-items').innerHTML = order.items.map(item => `
        <li class="review-item">
          <span><strong>${esc(fullName(item))}</strong><small>Size ${esc(item.size)}${item.count > 1 ? ` · ${item.count} × ${money(item.price)}` : ''}</small></span>
          <strong>${money(item.price * item.count)}</strong>
        </li>`).join('');
      $('#review-subtotal').textContent = money(order.subtotal);
      $('#review-shipping').hidden = order.method !== 'Delivery';
      const details = [['Name', order.name], ['Contact', order.contact], ['Method', order.method],
        ['Address', order.address], ['Payment', order.payment], ['Notes', order.notes]];
      $('#review-details').innerHTML = details.filter(([, value]) => value)
        .map(([label, value]) => `<dt>${label}</dt><dd>${esc(value)}</dd>`).join('');
      $('#review-notice').innerHTML = changes.length
        ? `<strong>Review the updated items before continuing.</strong><ul>${changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : '';
    }
    function setReviewBusy(busy) {
      const button = $('#bag-generate');
      button.disabled = busy;
      button.classList.toggle('is-busy', busy);
      $('.btn-label', button).textContent = busy ? 'Checking your items…' : 'Confirm order';
    }
    function applyLatestItems(order, rows) {
      const fresh = new Map(rows.map(row => [row.id, row]));
      const changes = [];
      const checked = new Set(order.items.map(item => item.id));
      const available = new Set();
      for (const old of order.items) {
        const product = fresh.get(old.id);
        if (!product || !isAvail(product) || !(Number(product.price) > 0)) {
          changes.push(`${old.name} is no longer available and was removed.`);
          continue;
        }
        available.add(old.id);
        const left = Math.max(1, Number(product.quantity) || 1);
        if (old.count > left) {
          qtys[old.id] = left;
          changes.push(`Only ${left} of ${old.name} (size ${old.size}) ${left === 1 ? 'is' : 'are'} left, so your order now has ${left}.`);
        }
        if (Number(product.price) !== old.price) {
          changes.push(`${old.name} changed from ${money(old.price)} to ${money(product.price)}.`);
        }
        if (product.name !== old.name || product.brand !== old.brand || product.size !== old.size) {
          changes.push(`${old.name} has updated product details.`);
        }
      }
      if (!changes.length) return changes;
      const updated = PRODUCTS.flatMap(product => {
        if (!checked.has(product.id)) return [product];
        const row = fresh.get(product.id);
        if (!row) return [];
        const { name, brand, size, price, status } = row;
        return [{ ...product, name, brand, size, price, status, qty: row.quantity ?? product.qty, sold: status === 'sold' }];
      });
      ids = ids.filter(id => !checked.has(id) || available.has(id));
      renderProducts(updated, false);
      const brandFilter = $('#f-brand');
      brandFilter.value = view.brand;
      if (brandFilter.selectedIndex === -1) view.brand = brandFilter.value = 'all';
      applyView(false);
      changed(true);
      return changes;
    }
    $('#bag-generate').addEventListener('click', async () => {
      const snapshot = review;
      if (!snapshot || activeCheck) return;
      activeCheck = snapshot;
      setReviewBusy(true);
      const isCurrent = () => activeCheck === snapshot && review === snapshot && dlg.open && !closing && currentView === 'review';
      let refreshed = false;
      try {
        const { loadOrderProducts } = await import('./catalog.js');
        const rows = await loadOrderProducts(snapshot.items.map(item => item.id));
        if (!isCurrent()) return;
        refreshed = true;
        const changes = applyLatestItems(snapshot, rows);
        if (changes.length) {
          if (!items().length) {
            showOrder('The pieces in your bag are no longer available. Browse the rack to choose another piece.');
          } else {
            review = buildReview();
            renderReview(review, changes);
            $('#review-notice').focus();
          }
          return;
        }
        const finalOrder = numberOrder(snapshot);
        $('.btn-label', $('#bag-generate')).textContent = 'Preparing your order…';
        const blob = await drawReceipt(finalOrder);
        if (isCurrent()) showReceipt(finalOrder, blob);
      } catch {
        if (!isCurrent()) return;
        const notice = $('#review-notice');
        notice.textContent = refreshed
          ? 'Something went wrong. Try again.'
          : 'We couldn’t verify prices and stock right now. Your order is still here. Try again.';
        notice.focus();
      } finally {
        if (activeCheck === snapshot) {
          activeCheck = null;
          setReviewBusy(false);
        }
      }
    });
    $('#review-back').addEventListener('click', () => showOrder());

    /* ---- order data ---- */
    const rand4 = () => {
      const a = new Uint32Array(1);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : (a[0] = Math.random() * 2 ** 32);
      return a[0].toString(36).toUpperCase().padStart(4, '0').slice(-4);
    };
    const fmtDate = d => d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    function numberOrder(order) {
      const date = new Date();
      return {
        ...order, date,
        no: `DF-${String(date.getFullYear()).slice(2)}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${rand4()}`,
      };
    }
    const orderText = o => [
      `DRIFT & FLIP · ORDER SUMMARY · PAYMENT PENDING`,
      o.no,
      fmtDate(o.date),
      '',
      ...o.items.map((it, i) => `${pad(i + 1)}. ${fullName(it)} — Size ${it.size}${it.count > 1 ? ` — ${it.count} pcs × ${money(it.price)} = ${money(it.price * it.count)}` : ` — ${money(it.price)}`} (#${it.code})`),
      '',
      `Items subtotal: ${money(o.subtotal)}`,
      o.method === 'Delivery' ? 'Shipping is confirmed in Messenger.' : null,
      '',
      `Name: ${o.name}`,
      `Contact: ${o.contact}`,
      `Method: ${o.method}`,
      o.address ? `Address: ${o.address}` : null,
      `Preferred payment: ${o.payment}`,
      o.notes ? `Notes: ${o.notes}` : null,
    ].filter(l => l !== null).join('\n');
    const chatText = o => `Hi Drift & Flip! I'd like to order:\n\n${orderText(o)}`;

    /* ---- receipt image (canvas → PNG) ---- */
    let logoImg = null;
    const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    async function drawReceipt(o) {
      if (document.fonts) {
        const fonts = ['700 28px "Space Mono"', '400 20px "Space Mono"', '800 72px "Grenze Gotisch"', '800 30px "Archivo"', '700 24px "Archivo"', 'italic 500 28px "Cormorant Garamond"'];
        await Promise.race([
          Promise.all(fonts.map(font => document.fonts.load(font).catch(() => {}))),
          new Promise(resolve => setTimeout(resolve, 1800)),
        ]);
      }
      if (!logoImg) logoImg = await loadImg('assets/logo/logo.webp').catch(() => null);
      const W = 1080;
      const H = paintReceipt(document.createElement('canvas').getContext('2d'), o, W, 0);
      const S = Math.min(2, 4096 / H);
      const c = document.createElement('canvas');
      c.width = Math.ceil(W * S); c.height = Math.ceil(H * S);
      const ctx = c.getContext('2d');
      ctx.scale(S, S);
      paintReceipt(ctx, o, W, H);
      return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('toBlob failed')), 'image/png'));
    }
    // Draws the receipt and returns its height. Called twice: once to measure, once to paint.
    function paintReceipt(ctx, o, W, H) {
      const P = 88, R = W - P, IV = '#ECE8DF', MU = '#A3A09A';
      const MONO = '"Space Mono", ui-monospace, monospace', GOTH = '"Grenze Gotisch", serif',
            WIDE = 'Archivo, "Arial Black", sans-serif', SERIF = '"Cormorant Garamond", Georgia, serif';
      const spacing = v => { if ('letterSpacing' in ctx) ctx.letterSpacing = v + 'px'; };
      const txt = (s, x, y, font, color = IV, align = 'left', ls = 0, maxWidth = R - P) => {
        ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; spacing(ls); ctx.fillText(s, x, y, maxWidth); spacing(0);
      };
      const wrap = (s, maxW, font) => {
        ctx.font = font; spacing(0);
        const out = []; let line = '';
        for (const w of String(s).split(/\s+/)) {
          const t = line ? line + ' ' + w : w;
          if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
        }
        if (line) out.push(line);
        return out;
      };
      const chrome = (y0, y1) => {
        const g = ctx.createLinearGradient(0, y0, 0, y1);
        [[0, '#ffffff'], [.3, '#d6d6d6'], [.5, '#6b6b6b'], [.6, '#f2f2f2'], [.82, '#9a9a9a'], [1, '#ffffff']].forEach(([s, c]) => g.addColorStop(s, c));
        return g;
      };
      const sparkle = (x, y, r, knockout) => {
        if (knockout) { ctx.fillStyle = '#000'; ctx.fillRect(x - r * 2, y - r, r * 4, r * 2); }
        ctx.fillStyle = chrome(y - r, y + r);
        ctx.beginPath(); ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x + r * .12, y - r * .12, x + r, y); ctx.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r);
        ctx.quadraticCurveTo(x - r * .12, y + r * .12, x - r, y); ctx.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r);
        ctx.fill();
      };
      const rule = (y, star) => {
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.lineWidth = 1; ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.moveTo(P, y); ctx.lineTo(R, y); ctx.stroke(); ctx.restore();
        if (star) sparkle(W / 2, y, 10, true);
      };

      if (H) {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        const gl = ctx.createRadialGradient(W / 2, 250, 0, W / 2, 250, 560);
        gl.addColorStop(0, 'rgba(255,255,255,.08)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl; ctx.fillRect(0, 0, W, 820);
        ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1; ctx.strokeRect(28.5, 28.5, W - 57, H - 57);
        [[28.5, 28.5], [W - 28.5, 28.5], [28.5, H - 28.5], [W - 28.5, H - 28.5]].forEach(([x, y]) => sparkle(x, y, 13, true));
      }

      let y = 64;
      if (logoImg) {
        const sx = 150, sy = 250, sw = 954, sh = 700, dw = 430, dh = dw * sh / sw;
        ctx.save(); ctx.globalCompositeOperation = 'screen'; // logo's black background melts into the glow
        ctx.drawImage(logoImg, sx, sy, sw, sh, (W - dw) / 2, y, dw, dh);
        ctx.restore();
        y += dh + 40;
      } else { txt('Drift&Flip', W / 2, y + 100, `800 120px ${GOTH}`, IV, 'center'); y += 160; }

      txt('ORDER SUMMARY · PAYMENT PENDING', W / 2, y, `700 24px ${MONO}`, IV, 'center', 4); y += 56;
      txt(o.no, W / 2, y, `700 42px ${MONO}`, IV, 'center', 2); y += 40;
      txt(fmtDate(o.date).toUpperCase(), W / 2, y, `400 18px ${MONO}`, MU, 'center', 3); y += 48;
      rule(y, true); y += 60;

      const rows = [['NAME', o.name], ['CONTACT', o.contact], ['METHOD', o.method]];
      if (o.address) rows.push(['ADDRESS', o.address]);
      rows.push(['PAYMENT CHOICE', o.payment]);
      const LX = P + 210, VW = R - LX;
      for (const [k, v] of rows) {
        txt(k, P, y, `400 17px ${MONO}`, MU, 'left', 4);
        const lines = wrap(v, VW, `700 24px ${WIDE}`);
        lines.forEach((l, i) => txt(l, LX, y + i * 32, `700 24px ${WIDE}`, IV, 'left', 0, VW));
        y += lines.length * 32 + 16;
      }
      y += 14; rule(y); y += 56;

      txt('ITEM', P, y, `400 17px ${MONO}`, MU, 'left', 4);
      txt('PRICE', R, y, `400 17px ${MONO}`, MU, 'right', 4);
      y += 48;
      const NX = P + 64, NW = R - NX - 240;
      o.items.forEach((it, i) => {
        txt(pad(i + 1), P, y + 34, `700 20px ${MONO}`, MU);
        txt(it.brand.toUpperCase(), NX, y, `400 17px ${MONO}`, MU, 'left', 3, NW);
        y += 36;
        const nl = wrap(it.name.toUpperCase(), NW, `800 28px ${WIDE}`);
        txt(money(it.price * it.count), R, y, `700 28px ${MONO}`, IV, 'right');
        nl.forEach((l, j) => txt(l, NX, y + j * 34, `800 28px ${WIDE}`, IV, 'left', 0, NW));
        y += (nl.length - 1) * 34 + 32;
        txt(`SIZE ${it.size}${it.count > 1 ? ` · ${it.count} × ${money(it.price)}` : ''} · #${it.code}`, NX, y, `400 17px ${MONO}`, MU, 'left', 2, NW);
        y += 48;
      });
      rule(y); y += 56;

      txt('ITEMS SUBTOTAL', P, y, `700 22px ${MONO}`, IV, 'left', 4);
      txt(money(o.subtotal), R, y, `800 45px ${WIDE}`, IV, 'right');
      y += 42;
      if (o.method === 'Delivery') {
        txt('Shipping is confirmed in Messenger.', P, y, `400 21px ${WIDE}`, MU);
        y += 36;
      }

      if (o.notes) {
        rule(y); y += 52;
        txt('NOTES', P, y, `400 17px ${MONO}`, MU, 'left', 4); y += 42;
        wrap(o.notes, R - P, `italic 500 28px ${SERIF}`).forEach(l => { txt(l, P, y, `italic 500 28px ${SERIF}`); y += 36; });
        y += 6;
      }
      rule(y, true); y += 68;

      wrap('Pay only after we confirm your order and final amount.', R - P - 80, `italic 500 32px ${SERIF}`)
        .forEach(l => { txt(l, W / 2, y, `italic 500 32px ${SERIF}`, IV, 'center'); y += 40; });
      return y + 42;
    }

    /* ---- receipt actions ---- */
    function receiptHint(text) {
      const hint = $('#rc-hint');
      hint.textContent = text;
      hint.hidden = !text;
    }
    function clearReceipt() {
      if (!receipt) return;
      const { url } = receipt;
      // Keep the URL available briefly for a download or image tab already opening.
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      receipt = null;
      $('#rc-img').removeAttribute('src');
      $('#rc-print').removeAttribute('src');
      $('#rc-download').removeAttribute('href');
      $('#rc-fallback').hidden = true;
      $('#rc-text').value = '';
    }
    function showReceipt(order, blob) {
      clearReceipt();
      const url = URL.createObjectURL(blob);
      receipt = { order, url };
      $('#rc-img').src = url;
      $('#rc-print').src = url;
      $('#rc-download').href = url;
      $('#rc-download').download = `DriftAndFlip-${order.no}.png`;
      // m.me ?text= opens the chat with the order typed in; the customer only taps Send.
      $('#rc-chat').href = `${CONFIG.messenger || CONFIG.facebook}?text=${encodeURIComponent(chatText(order))}`;
      $('#rc-reference').textContent = `${order.no} · Payment pending`;
      $('#rc-preview').open = false;
      receiptHint('');
      setView('receipt');
      $('#rc-title').focus({ preventScroll: true });
      if (G()) gsap.timeline()
        .fromTo('#rc-print', { y: -230 }, { y: 0, duration: 1, ease: 'steps(16)' }, .15)
        .fromTo('#rc-stamp', { scale: 2.6, opacity: 0, rotation: -26 }, { scale: 1, opacity: 1, rotation: -12, duration: .32, ease: 'power4.in' })
        .fromTo('#rc-slot', { y: 3 }, { y: 0, duration: .3, ease: 'elastic.out(1,.3)' });
    }
    $('#rc-download').addEventListener('click', () => {
      receiptHint('If the picture doesn’t save, open “Preview receipt”, then press and hold the picture and tap Save.');
    });
    // Some Messenger versions ignore the typed-in text, so the order is also copied as a backup.
    $('#rc-chat').addEventListener('click', () => {
      if (!receipt) return;
      const current = receipt;
      const text = chatText(current.order);
      const fallback = () => {
        if (receipt !== current) return;
        $('#rc-text').value = text;
        $('#rc-fallback').hidden = false;
        receiptHint('');
      };
      if (!navigator.clipboard?.writeText) { fallback(); return; }
      navigator.clipboard.writeText(text).then(() => {
        if (receipt === current) receiptHint('If the message in Messenger is empty, press and hold the message box and tap Paste, then Send.');
      }, fallback);
    });
    $('#rc-back').addEventListener('click', () => showOrder());
    $('#rc-chat').href = CONFIG.messenger || CONFIG.facebook;

    /* ---- wiring ---- */
    $('#nav-bag').addEventListener('click', open);
    $('#order-pill').addEventListener('click', open);
    $('#bag-close').addEventListener('click', close);
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dlg.addEventListener('click', e => {
      if (e.target === dlg) { close(); return; }
      const step = e.target.closest('[data-qty]');
      if (step) { setQty(step.dataset.qty, qtyOf(step.dataset.qty) + Number(step.dataset.step)); return; }
      const rm = e.target.closest('[data-remove]');
      if (rm) {
        const row = rm.closest('.bag-item'), id = rm.dataset.remove;
        if (G() && row) gsap.to(row, { x: 60, opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, duration: .45, ease: 'power3.in', onComplete: () => remove(id) });
        else remove(id);
        return;
      }
      const go = e.target.closest('[data-go]');
      if (go) {
        close();
        const target = $(go.dataset.go);
        setTimeout(() => scrollCtl.lenis ? scrollCtl.lenis.scrollTo(target, { duration: 1.4 }) : target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }), 480);
      }
    });
    $('#bag-clear').addEventListener('click', () => {
      const prev = ids.slice(), counts = { ...qtys };
      ids = []; changed();
      toast('Order cleared', { label: 'Undo', run: () => {
        ids = [...new Set([...ids, ...prev.filter(id => byId(id) && isAvail(byId(id)))])];
        qtys = { ...counts, ...qtys };
        changed();
      } });
    });
    // quick add from the grid
    $('#grid').addEventListener('click', e => {
      const b = e.target.closest('.card-add, .size-chip');
      if (!b) return;
      e.preventDefault();
      const id = b.dataset.id;
      if (has(id)) { remove(id); return; }
      add(id);
      const box = $('.turn', b.closest('.card'));
      fly($(box.classList.contains('is-back') ? '.back' : 'img, .ph', box));
      toast('Added to your order', { label: 'View', run: open });
    });
    // keep tabs in sync
    addEventListener('storage', e => {
      if (e.key !== K_BAG && e.key !== K_QTY) return;
      const next = storedIds(), counts = storedQty();
      if (JSON.stringify([next, counts]) === JSON.stringify([ids, qtys])) return;
      ids = next; qtys = counts;
      updateUI();
      subs.forEach(f => f());
      if (dlg.open && currentView !== 'order') showOrder('Your bag changed in another tab. Review your order again.');
    });

    updateUI();
    return { has, add, remove, open, close, sync, fly, onChange: f => subs.push(f) };
  }

  /* ==========================================================================
     MODAL (hash router: #item/<id>)
     ========================================================================== */
  function initModal(lenisRef) {
    const dlg = $('#modal');
    const hasG = typeof gsap !== 'undefined';
    const inner = $('.modal-inner'), wrap = $('.m-media-wrap');
    let activeStyle = null, activeSize = null, openedFromPage = false, closing = false, opening = null, origin = null;
    const selected = () => STYLES.get(activeStyle)?.variants.find(p => p.id === activeSize);
    const displayed = () => selected() || STYLES.get(activeStyle);

    const SIZES = '(min-width:900px) 55vw, 100vw';
    const fill = (style, selectedId) => {
      activeStyle = style.key;
      activeSize = style.variants.length === 1 ? style.variants[0].id : selectedId;
      const chosen = selected();
      const p = chosen || style;
      const n = (p.imgs || []).length;
      $('#m-media').innerHTML = n > 1 ? p.imgs.map((im, i) => `<div class="m-slide">${photo(p, i, SIZES, '', i < 2)}</div>`).join('') : `<div class="m-slide">${n ? photo(p, 0, SIZES, '', true) : art(p, SIZES)}</div>`;
      // the small copy is already on the phone: it fills the space until the large one arrives
      $$('.m-slide', $('#m-media')).forEach((s, i) => { if (p.imgs?.[i]?.small) s.style.backgroundImage = `url("${p.imgs[i].small}")`; });
      glowFor($('#m-glow'), p);
      $('#m-media').scrollLeft = 0;
      showSlide(0, n);
      $('#m-thumbs').innerHTML = n > 1 ? p.imgs.map((im, i) =>
        `<button type="button" class="m-thumb" data-i="${i}" aria-label="Photo ${i + 1}" aria-pressed="${i === 0}" data-cursor="link">${photo(p, i, '72px')}</button>`).join('') : '';
      $('#m-desc').textContent = p.desc || '';
      $('#m-name').textContent = p.name;
      $('#m-brand').innerHTML = esc(p.brand)
        + (p.status !== 'available' ? `<span class="m-sold mono">${p.status === 'sold' ? 'Sold' : 'Reserved'}</span>` : '')
        + (isNew(p) ? '<span class="m-sold m-new mono">New</span>' : '');
      setZoom(false);
      $('#m-price').textContent = chosen ? (chosen.price != null ? money(chosen.price) : 'Sold out') : stylePrice(style);
      $('#m-price').hidden = $('#m-price').textContent === 'Sold out';   // the button already says it
      $('#m-price').classList.toggle('is-long', $('#m-price').textContent.length > 8);
      const hasSizes = style.variants.length > 1;
      $('#m-size').parentElement.hidden = hasSizes;
      $('#m-size').textContent = chosen?.size || '—';
      $('#m-cat').textContent = p.cat;
      if (hasSizes) {
        // one tap per size; sizes that can't be ordered are shown crossed out
        $('#m-size-opts').innerHTML = style.variants.map(variant => {
          const state = variant.status === 'sold' ? ', sold out' : variant.status === 'reserved' ? ', reserved' : '';
          return `<button type="button" class="size-chip m-size-opt" data-size="${esc(variant.id)}" aria-pressed="${variant.id === chosen?.id}" aria-label="Size ${esc(variant.size || 'not listed')}${state}"${isAvail(variant) ? '' : ' disabled'}>${esc(variant.size || '—')}</button>`;
        }).join('');
      }
      const left = chosen && isAvail(chosen) ? stockOf(chosen) : 0;
      $('#m-stock').hidden = left < 2;
      $('#m-stock').textContent = `${left} available`;
      $('#m-size-picker').hidden = !hasSizes && left < 2;
      $('#m-size-label').hidden = $('#m-size-opts').hidden = !hasSizes;
      renderAdd(chosen);
    };

    // "Add to order" button state
    const renderAdd = (p) => {
      const b = $('#m-add');
      const on = p && order.has(p.id), avail = p && isAvail(p);
      b.disabled = !avail;
      b.classList.toggle('btn-primary', Boolean(avail && !on));
      b.classList.toggle('btn-ghost', Boolean(!avail || on));
      b.innerHTML = !p ? 'Choose a size' : p.status === 'sold' ? 'Sold out'
        : p.status === 'reserved' ? 'Reserved'
        : on ? '<svg aria-hidden="true"><use href="#i-check"/></svg>Added · View'
        : '<svg aria-hidden="true"><use href="#i-plus"/></svg>Add to order';
    };

    // zoom: click / tap toggles, move or drag pans
    const media = $('#m-media');
    let zoomed = false, slide = 0;
    const slideArt = () => media.children[slide]?.firstElementChild;
    // photos swipe natively; this keeps the counter and thumbnails in step
    function showSlide(i, n = media.children.length) {
      slide = i;
      $('#m-count').hidden = n < 2;
      $('#m-count').textContent = `${i + 1} / ${n}`;
      $$('.m-thumb').forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
      $('#m-flip').hidden = n < 2;
      $('#m-flip span').textContent = i === 1 ? 'Front' : 'Back';
      $('#m-flip').setAttribute('aria-label', i === 1 ? 'See the front' : 'See the back');
    }
    const jumpTo = i => { media.scrollTo({ left: i * media.clientWidth, behavior: 'instant' }); showSlide(i); };
    // same flip as in the shop: turn away, swap sides, turn back
    let turning = null;
    $('#m-flip').addEventListener('click', () => {
      if (media.children.length < 2 || turning) return;
      const to = slide === 1 ? 0 : 1;
      setZoom(false);
      if (!canMove()) { jumpTo(to); return; }
      turning = gsap.timeline({ onComplete: () => { turning = null; } })
        .to(media, { rotationY: 90, scale: .92, transformPerspective: 1100, duration: .24, ease: 'power2.in' })
        .add(() => jumpTo(to))
        .fromTo(media, { rotationY: -90 }, { rotationY: 0, scale: 1, duration: .42, ease: 'power3.out', clearProps: 'transform' });
    });
    media.addEventListener('scroll', () => {
      const i = Math.round(media.scrollLeft / (media.clientWidth || 1));
      if (i !== slide && media.children[i] && !turning) showSlide(i);
    }, { passive: true });
    $('.m-zoom-hint span').textContent = matchMedia('(pointer: coarse)').matches ? 'Tap to zoom' : 'Click to zoom';
    const pan = (e) => {
      const el = slideArt();
      if (!el || !e) return;
      const r = media.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100));
      const y = Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100));
      if (hasG && !RM) gsap.to(el, { transformOrigin: `${x}% ${y}%`, duration: .35, ease: 'power3', overwrite: 'auto' });
      else el.style.transformOrigin = `${x}% ${y}%`;
    };
    function setZoom(on, e) {
      zoomed = on;
      media.classList.toggle('is-zoom', on);
      media.setAttribute('aria-pressed', String(on));
      const el = slideArt();
      if (!el) return;
      if (on) { if (e) pan(e); else el.style.transformOrigin = '50% 50%'; }
      if (hasG && !RM) gsap.to(el, { scale: on ? 2.2 : 1, duration: .6, ease: 'expo.out', overwrite: 'auto' });
      else el.style.transform = on ? 'scale(2.2)' : '';
    }
    media.addEventListener('click', e => { if (performance.now() > quietUntil) setZoom(!zoomed, e); });
    media.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZoom(!zoomed); } });
    media.addEventListener('pointermove', e => { if (zoomed) pan(e); });
    media.addEventListener('pointerleave', e => { if (zoomed && e.pointerType === 'mouse') setZoom(false); });

    // share: native share sheet on phones, copy link elsewhere
    $('#m-share').addEventListener('click', async () => {
      const p = displayed();
      if (!p) return;
      const variant = STYLES.get(activeStyle)?.variants.length > 1 ? selected()?.id : null;
      // /p/ links show the product's own photo and price when shared (worker/index.js)
      const url = /(^|\.)driftandflip\.store$/.test(location.hostname)
        ? `${location.origin}/p/${[activeStyle, variant].filter(Boolean).map(encodeURIComponent).join('/')}`
        : `${location.origin}${location.pathname}${productHash(activeStyle, variant)}`;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ title: `${p.brand} ${p.name} — Drift&Flip`, text: `${[p.brand, p.name].filter(Boolean).join(' ')} · ${p.price != null ? money(p.price) : 'Sold out'}`, url }); return; }
        catch (e) { if (e.name === 'AbortError') return; }
      }
      try { await navigator.clipboard.writeText(url); toast('Link copied'); }
      catch (e) { toast('Couldn’t copy the link'); }
    });
    order.onChange(() => { if (dlg.open) renderAdd(selected()); });
    $('#m-add').addEventListener('click', () => {
      const p = selected();
      if (!p || !isAvail(p)) return;
      if (order.has(p.id)) { close(order.open); return; }
      order.add(p.id);
      if (!zoomed) order.fly(slideArt(), { host: dlg, target: $('#m-add') });
      if (hasG && !RM) gsap.fromTo('#m-add', { scale: .94 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.45)' });
      toast('Added to your order', { label: 'View', run: () => close(order.open) });
    });

    $('#m-size-opts').addEventListener('click', e => {
      const chip = e.target.closest('.m-size-opt');
      const style = STYLES.get(activeStyle);
      if (!chip || chip.disabled || !style || !style.variants.some(size => size.id === chip.dataset.size)) return;
      history.replaceState(null, '', productHash(style.key, chip.dataset.size));
      fill(style, chip.dataset.size);
      $(`.m-size-opt[data-size="${CSS.escape(chip.dataset.size)}"]`)?.focus({ preventScroll: true });
    });

    /* The tapped photo grows into the product view, and shrinks back into its card on closing.
       A copy of the photo does the travelling, sized like the big view, so it only moves, scales and clips. */
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#item/"]'); if (a) origin = $('.src-box', a); }, true);
    const boxesFor = key => $$('.src-box').filter(b => b.closest('a')?.getAttribute('href') === productHash(key));
    const onScreen = box => {
      const r = box.getBoundingClientRect();
      return r.width > 0 && r.right > r.width * .4 && r.left < innerWidth - r.width * .4 && r.bottom > r.height * .3 && r.top < innerHeight - r.height * .3 && getComputedStyle(box).visibility !== 'hidden';
    };
    const cardFor = key => { const list = boxesFor(key).filter(onScreen); return list.includes(origin) ? origin : list[0]; };
    const place = (r, m) => {
      const s = Math.max(r.width / m.width, r.height / m.height);
      const cx = Math.max(0, (m.width - r.width / s) / 2), cy = Math.max(0, (m.height - r.height / s) / 2);
      return { x: r.left + r.width / 2 - m.left - m.width / 2, y: r.top + r.height / 2 - m.top - m.height / 2, scale: s, clipPath: `inset(${cy.toFixed(1)}px ${cx.toFixed(1)}px)` };
    };
    function travel(img, m) {
      const g = document.createElement('div'), copy = new Image();
      g.className = 'm-ghost';
      copy.src = (img.naturalWidth && img.currentSrc) || STYLES.get(activeStyle)?.imgs[slide]?.small || img.src; copy.alt = '';
      g.appendChild(copy);
      Object.assign(g.style, { left: m.left + 'px', top: m.top + 'px', width: m.width + 'px', height: m.height + 'px' });
      dlg.appendChild(g);
      return g;
    }
    const shownImg = box => { const t = $('.turn', box); return $(t?.classList.contains('is-back') ? '.back' : 'img', box); };

    const toTop = () => { $('.m-body').scrollTop = 0; };      // a new piece always starts at its name
    const open = (key, sizeId) => {
      const direct = STYLES.get(key);
      const legacy = direct ? null : PRODUCTS.find(p => p.id === key);
      const style = direct || (legacy && STYLES.get(styleKey(legacy)));
      if (!style) {
        if (!loadedOk) return;
        history.replaceState(null, '', location.pathname + location.search);
        openedFromPage = false;
        toast('That piece is no longer listed', { label: 'See the rack', run: () => $('.nav-links a[href="#shop"]')?.click() });
        return;
      }
      const wasOpen = dlg.open;
      fill(style, sizeId || legacy?.id);
      if (wasOpen) { toTop(); return; }
      const box = canMove() ? cardFor(style.key) : null, img = box && shownImg(box);
      const from = img?.naturalWidth ? box.getBoundingClientRect() : null;
      dlg.classList.remove('is-closing');
      dlg.showModal();
      toTop();
      document.documentElement.classList.add('modal-open');
      lenisRef?.stop();
      if (box && $('.turn.is-back', box)) jumpTo(1);     // opened from the back: keep showing the back
      if (!canMove()) return;
      const m = media.getBoundingClientRect();
      const ghost = from && travel(img, m);
      const end = () => { opening = null; media.style.visibility = ''; ghost?.remove(); if (box) box.style.visibility = ''; };
      opening = gsap.timeline({ onComplete: end });
      opening.end = end;
      opening.fromTo(inner, { opacity: 0 }, { opacity: 1, duration: .22, ease: 'none', clearProps: 'opacity' }, 0)
        .fromTo('.m-body, .m-buy', { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out', stagger: .05, clearProps: 'transform,opacity' }, .1);
      if (ghost) {
        media.style.visibility = 'hidden';
        box.style.visibility = 'hidden';
        opening.fromTo(ghost, place(from, m), { x: 0, y: 0, scale: 1, clipPath: 'inset(0px 0px)', duration: .48, ease: 'power3.inOut' }, 0);
      } else opening.fromTo(wrap, { y: 40 }, { y: 0, duration: .5, ease: 'power3.out', clearProps: 'transform' }, 0);
    };

    const close = (after) => {
      if (!dlg.open || closing) return;
      closing = true;
      if (opening) { opening.kill(); opening.end(); gsap.set([inner, wrap, '.m-body', '.m-buy'], { clearProps: 'transform,opacity' }); }
      if (turning) { turning.kill(); turning = null; gsap.set(media, { clearProps: 'transform' }); }
      const wasZoomed = zoomed;
      setZoom(false);
      let box = null, ghost = null;
      const done = () => {
        ghost?.remove();
        if (box) box.style.visibility = '';
        media.style.visibility = '';
        if (hasG) gsap.set(inner, { clearProps: 'transform,opacity' });
        dlg.close(); closing = false;
        dlg.classList.remove('is-closing');
        document.documentElement.classList.remove('modal-open');
        lenisRef?.start();
        if (location.hash.startsWith('#item/')) {
          if (!openedFromPage) history.replaceState(null, '', location.pathname + location.search);
          else if (typeof after !== 'function') history.back();
        }
        const replace = openedFromPage;            // the order takes over this step of the history
        openedFromPage = false;
        if (typeof after === 'function') after({ replace });
      };
      if (!canMove()) { done(); return; }
      dlg.classList.add('is-closing');
      const img = slideArt();
      box = typeof after === 'function' ? null : cardFor(activeStyle);
      if (box && !wasZoomed && img?.matches('img')) {
        const m = media.getBoundingClientRect(), side = $('.turn', box);
        if (side && $('.back', side)) { loadBack(side); turnTo(side, slide === 1, { duration: 0 }); }   // the card shows the side you left on
        ghost = travel(img, m);
        media.style.visibility = 'hidden';
        const to = box.getBoundingClientRect();
        box.style.visibility = 'hidden';
        gsap.timeline({ onComplete: done })
          .to(inner, { opacity: 0, duration: .24, ease: 'none' }, 0)
          .fromTo(ghost, { x: 0, y: 0, scale: 1, clipPath: 'inset(0px 0px)' }, { ...place(to, m), duration: .42, ease: 'power3.inOut' }, 0);
      } else { box = null; gsap.to(inner, { y: '+=90', opacity: 0, duration: .28, ease: 'power2.in', onComplete: done }); }
    };

    // phones: pull the photo down to close
    let pull = null, quietUntil = 0;
    wrap.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || pull || zoomed || closing || opening || turning || !canMove() || e.target.closest('button')) return;
      pull = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, d: 0, v: 0, ly: e.clientY, lt: e.timeStamp };
    });
    addEventListener('pointermove', e => {
      if (!pull || e.pointerId !== pull.id) return;
      if (!pull.on) {
        const dy = e.clientY - pull.y;
        if (dy < 10 || dy < Math.abs(e.clientX - pull.x) * 1.3) return;
        pull.on = true; pull.y = e.clientY;
      }
      const dt = e.timeStamp - pull.lt;
      if (dt > 0) { pull.v = pull.v * .6 + (e.clientY - pull.ly) / dt * .4; pull.ly = e.clientY; pull.lt = e.timeStamp; }
      pull.d = Math.max(0, e.clientY - pull.y);
      gsap.set(inner, { y: pull.d, scale: 1 - Math.min(.12, pull.d / 2600) });
    }, { passive: true });
    // the pull is ours: otherwise the browser may treat a quick release as a scroll and ignore the next tap
    wrap.addEventListener('touchmove', e => { if (pull?.on && e.cancelable) e.preventDefault(); }, { passive: false });
    const letGo = e => {
      if (!pull || e.pointerId !== pull.id) return;
      const { on, d, v } = pull;
      pull = null;
      if (!on) return;
      quietUntil = performance.now() + 350;     // letting go must not zoom the photo
      if (e.type === 'pointerup' && (d > 110 || (d > 30 && v > .5))) close();
      else gsap.to(inner, { y: 0, scale: 1, duration: .4, ease: 'power3.out', clearProps: 'transform' });
    };
    addEventListener('pointerup', letGo);
    addEventListener('pointercancel', letGo);

    const step = (d) => {
      if (opening || closing) return;
      // follow what the shopper is browsing: the filtered rack, else the whole rack, else the archive
      const keys = [$$('#grid .card:not(.is-hidden)').map(c => c.dataset.id), $$('#grid .card').map(c => c.dataset.id), [...STYLES.values()].filter(s => s.sold).map(s => s.key)]
        .find(list => list.length > 1 && list.includes(activeStyle));
      if (!keys) return;
      const style = STYLES.get(keys[(keys.indexOf(activeStyle) + d + keys.length) % keys.length]);
      history.replaceState(null, '', productHash(style.key));
      if (hasG && !RM) {
        gsap.timeline()
          .to(['#m-media', '.m-body > *:not(.m-nav)', '.m-price'], { opacity: 0, x: -30 * d, duration: .25, ease: 'power2.in', stagger: .02 })
          .add(() => { fill(style); toTop(); })
          .fromTo(['#m-media', '.m-body > *:not(.m-nav)', '.m-price'], { opacity: 0, x: 30 * d }, { opacity: 1, x: 0, duration: .6, ease: 'expo.out', stagger: .03 });
      } else { fill(style); toTop(); }
    };

    route = () => {
      const m = location.hash.match(/^#item\/([^/]+)(?:\/([^/]+))?$/);
      if (m) {
        try { open(decodeURIComponent(m[1]), m[2] ? decodeURIComponent(m[2]) : null); }
        catch (error) { if (!(error instanceof URIError)) throw error; }
      }
      else if (dlg.open) close();
    };
    addEventListener('hashchange', () => { if (location.hash.startsWith('#item/') && !dlg.open) openedFromPage = true; route(); });

    $('#m-thumbs').addEventListener('click', e => {
      const b = e.target.closest('.m-thumb');
      if (!b) return;
      setZoom(false);
      media.scrollTo({ left: +b.dataset.i * media.clientWidth, behavior: RM ? 'auto' : 'smooth' });
    });
    $('.m-close').addEventListener('click', () => close());
    $('#m-prev').addEventListener('click', () => step(-1));
    $('#m-next').addEventListener('click', () => step(1));
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    if (!hasG) productsReady.then(route);
  }
})();
