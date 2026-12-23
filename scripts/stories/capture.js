// Takes iPhone-size screenshots of each ordering step on the live site, plus the
// position of the buttons each story points at (rects.json).
// Usage: node scripts/stories/capture.js <outDir>   (needs playwright-core with WebKit)
const { webkit } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const out = path.resolve(process.argv[2] || 'output/stories/shots');
fs.mkdirSync(out, { recursive: true });
const W = 390, H = 844;

(async () => {
  const browser = await webkit.launch();
  const ctx = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  const p = await ctx.newPage();
  const rects = {};
  const rect = async (sel) => p.evaluate(s => {
    const els = [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null || e.getClientRects().length);
    if (!els.length) return null;
    const rs = els.map(e => e.getBoundingClientRect());
    const x = Math.min(...rs.map(r => r.left)), y = Math.min(...rs.map(r => r.top));
    return { x, y, w: Math.max(...rs.map(r => r.right)) - x, h: Math.max(...rs.map(r => r.bottom)) - y };
  }, sel);
  const shot = async (name, marks) => {
    await p.screenshot({ path: path.join(out, `${name}.png`) });
    rects[name] = {};
    for (const [k, sel] of Object.entries(marks)) rects[name][k] = await rect(sel);
  };

  await p.goto('https://driftandflip.store/', { waitUntil: 'load' });
  await p.waitForSelector('.card-hit', { timeout: 30000 });
  await p.waitForTimeout(2500);

  // 01 — the home screen
  await p.waitForTimeout(3500);
  await shot('01-home', {});

  // 02 — the rack, grouped by type
  await p.evaluate(() => { const t = document.querySelector('#shop .sec-head'); scrollTo(0, t.getBoundingClientRect().top + scrollY - 110); });
  await p.waitForTimeout(4000);
  await p.evaluate(() => document.getElementById('msg-fab').classList.remove('is-peek'));
  await shot('02-rack', { chips: '#filters', heading: '.grid-head[data-cat="shirts"]' });

  // 03 — a piece with sizes, size picked
  await p.tap('.card:not(.is-hidden) .card-hit');
  await p.waitForTimeout(2600);
  const chip = await p.$('.m-size-opt:not([disabled])');
  if (chip) { await chip.tap(); await p.waitForTimeout(800); }
  await shot('03-size', { sizes: '#m-size-opts', add: '#m-add' });

  // 04 — added
  await p.tap('#m-add');
  await p.waitForTimeout(1400);
  await shot('04-added', { add: '#m-add', toast: '.toast' });

  // 05 — the order with details filled in
  await p.goBack();
  await p.waitForTimeout(1200);
  await p.tap('#order-pill').catch(() => p.tap('#nav-bag'));
  await p.waitForTimeout(1600);
  await p.fill('#f-name', 'Juan Dela Cruz');
  await p.fill('#f-contact', '0917 123 4567');
  await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('#bag .bag-body')?.scrollTo(0, 0); });
  await p.waitForTimeout(600);
  await shot('05-details', { bag: '#nav-bag', details: '#f-name, #f-contact, label[for="f-meet"], label[for="f-deliver"]', review: '#bag-review' });

  // 06 — review
  await p.tap('#bag-review');
  await p.waitForTimeout(1400);
  await shot('06-review', { items: '#review-items', confirm: '#bag-generate' });

  // 07 — send on Messenger
  await p.tap('#bag-generate');
  await p.waitForSelector('[data-view="receipt"]:not([hidden])', { timeout: 20000 });
  await p.waitForTimeout(1200);
  await shot('07-send', { send: '#rc-chat', help: '.rc-help' });

  fs.writeFileSync(path.join(out, 'rects.json'), JSON.stringify({ viewport: { w: W, h: H }, rects }, null, 2));
  console.log('saved', Object.keys(rects).join(', '));
  await browser.close();
})();
