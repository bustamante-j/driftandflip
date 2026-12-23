// Builds the "How to order" Facebook stories (1080×1920 PNG) from the screenshots
// taken by capture.js. Each story: step number + title + one-line help, the real
// phone screen, and a spotlight with a label on what to tap.
// Usage: node scripts/stories/compose.js [shotsDir] [outDir]
const { webkit } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const shots = path.resolve(process.argv[2] || path.join(root, 'output/stories/shots'));
const out = path.resolve(process.argv[3] || path.join(root, 'output/stories'));
const build = path.join(out, 'build');
fs.mkdirSync(build, { recursive: true });
const { viewport: VP, rects } = JSON.parse(fs.readFileSync(path.join(shots, 'rects.json'), 'utf8'));
const fileUrl = p => 'file:///' + p.replace(/\\/g, '/');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// place: where the label sits relative to its spotlight
const STEPS = [
  { shot: '01-home', title: 'Open the website', help: 'Open <b>Safari</b> or <b>Chrome</b>. Type <b>driftandflip.store</b> in the address bar, then tap <b>Go</b>.',
    addressBar: true, marks: [{ rect: { x: 14, y: 12, w: 362, h: 58 }, label: 'Type driftandflip.store', place: 'below' }] },
  { shot: '02-rack', title: 'Choose a type', help: 'Tap <b>Shirts</b>, <b>Shorts</b>, <b>Hats</b> or <b>Earrings</b>. Each type has its own section.',
    marks: [{ key: 'chips', label: 'Tap a type', place: 'below', pad: 4 }] },
  { shot: '03-size', title: 'Pick your size', help: 'Tap a piece to see its photos, then tap your size. Crossed-out sizes are sold out.',
    marks: [{ key: 'sizes', label: 'Tap your size', place: 'above' }] },
  { shot: '04-added', title: 'Add to your order', help: 'Tap <b>Add to order</b>. Want more? Close it and add another piece.',
    marks: [{ key: 'add', label: 'Tap Add to order', place: 'above' }] },
  { shot: '05-details', title: 'Fill in your details', help: 'Tap the <b>bag</b> at the top. Enter your name and your number or FB name, then choose <b>Meet-up</b>, <b>Pick-up</b> or <b>Delivery</b>.',
    marks: [{ key: 'details', label: 'Your details', place: 'above', pad: 10 }, { key: 'review', label: 'Then tap Review order', place: 'above' }] },
  { shot: '06-review', title: 'Check and confirm', help: 'Make sure your pieces, sizes and details are right, then tap <b>Confirm order</b>.',
    marks: [{ key: 'confirm', label: 'Tap Confirm order', place: 'above' }] },
  { shot: '07-send', title: 'Send it on Messenger', help: 'Tap <b>Send order on Messenger</b>. Your order is already typed in, so just tap <b>Send</b>. Pay only after we confirm.',
    marks: [{ key: 'send', label: 'Tap here', place: 'above' }] },
];

const SCREEN_W = 500;                       // phone screen width in the story
const S = SCREEN_W / VP.w;                  // screenshot → story scale
const SCREEN_H = Math.round(VP.h * S);

function html(step, i) {
  const n = String(i + 1).padStart(2, '0');
  const total = String(STEPS.length).padStart(2, '0');
  const marks = step.marks.map(m => {
    const r0 = m.rect || rects[step.shot]?.[m.key];
    if (!r0) throw new Error(`no rect for ${step.shot}.${m.key}`);
    const pad = (m.pad ?? 6);
    const r = { x: (r0.x - pad) * S, y: (r0.y - pad) * S, w: (r0.w + pad * 2) * S, h: (r0.h + pad * 2) * S };
    const labelPos = m.place === 'below' ? `top:${r.y + r.h + 22}px` : `top:${r.y - 22}px;transform:translate(-50%,-100%)`;
    return `<div class="spot" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px"></div>
      <div class="tag ${m.place}" style="left:${Math.min(Math.max(r.x + r.w / 2, 140), SCREEN_W - 140)}px;${labelPos}">${esc(m.label)}</div>`;
  });
  // the spotlight dims everything except the marked areas (one SVG mask for all of them)
  const holes = step.marks.map(m => {
    const r0 = m.rect || rects[step.shot][m.key]; const pad = (m.pad ?? 6);
    return `<rect x="${(r0.x - pad) * S}" y="${(r0.y - pad) * S}" width="${(r0.w + pad * 2) * S}" height="${(r0.h + pad * 2) * S}" rx="14" fill="black"/>`;
  }).join('');
  const address = step.addressBar ? `
    <div class="addr" style="top:${12 * S}px">
      <span class="aa">aA</span><span class="url">driftandflip.store</span><span class="go">Go</span>
    </div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&family=Grenze+Gotisch:wght@700;800&family=Space+Mono:wght@400;700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;background:#000;color:#ece6dc;overflow:hidden}
body{font-family:'Archivo',sans-serif;position:relative;
  background:radial-gradient(900px 700px at 50% 62%,#1c1c1c 0%,#060606 60%,#000 100%)}
.top{position:absolute;left:72px;right:72px;top:150px;display:flex;align-items:center;justify-content:space-between}
.logo{width:210px;height:120px;overflow:hidden;display:flex;align-items:center;justify-content:center}
.logo img{width:300px;height:300px;object-fit:contain;margin-top:-28px}
.kicker{font:700 24px 'Space Mono',monospace;letter-spacing:.32em;text-transform:uppercase;color:#a9a39a;text-align:right}
.dots{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
.dots i{width:34px;height:6px;border-radius:3px;background:#333}
.dots i.on{background:#ece6dc}
.head{position:absolute;left:72px;right:72px;top:300px;display:grid;grid-template-columns:auto 1fr;column-gap:30px;align-items:center}
.num{font:800 190px/0.8 'Grenze Gotisch',serif;
  background:linear-gradient(180deg,#fff 0%,#cfcfcf 35%,#6b6b6b 52%,#e9e9e9 70%,#8a8a8a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 6px 18px rgba(0,0,0,.7))}
.title{font-weight:900;font-stretch:125%;text-transform:uppercase;font-size:64px;line-height:.95;letter-spacing:-.01em}
.help{grid-column:1/-1;margin-top:26px;font-size:35px;line-height:1.32;color:#cfc9bf;max-width:900px}
.help b{color:#fff;font-weight:800}
.phone{position:absolute;left:50%;transform:translateX(-50%);bottom:205px;width:${SCREEN_W + 28}px;height:${SCREEN_H + 28}px;
  border-radius:74px;padding:14px;background:linear-gradient(145deg,#3a3a3a,#0d0d0d 40%,#2b2b2b);
  box-shadow:0 0 0 2px #4a4a4a,0 40px 120px rgba(0,0,0,.9),0 0 90px rgba(255,255,255,.05)}
.screen{position:relative;width:${SCREEN_W}px;height:${SCREEN_H}px;border-radius:60px;overflow:hidden;background:#000}
.screen > img{display:block;width:100%;height:100%}
.dim{position:absolute;inset:0}
.spot{position:absolute;border:4px solid #ece6dc;border-radius:16px;box-shadow:0 0 0 3px rgba(0,0,0,.6),0 0 34px rgba(236,230,220,.55)}
.tag{position:absolute;transform:translateX(-50%);white-space:nowrap;padding:14px 24px;border-radius:999px;background:#ece6dc;color:#000;
  font:700 23px 'Space Mono',monospace;letter-spacing:.08em;text-transform:uppercase;box-shadow:0 10px 30px rgba(0,0,0,.6)}
.tag.below::before,.tag.above::after{content:"";position:absolute;left:50%;margin-left:-12px;border:12px solid transparent}
.tag.below::before{top:-22px;border-bottom-color:#ece6dc}
.tag.above::after{bottom:-22px;border-top-color:#ece6dc}
.addr{position:absolute;left:${14 * S}px;right:${14 * S}px;height:${58 * S}px;border-radius:24px;background:#1f1f22;border:2px solid #3b3b3f;
  display:flex;align-items:center;gap:16px;padding:0 18px;font-size:29px;color:#fff}
.addr .aa{color:#9a9aa0;font-size:24px}
.addr .url{flex:1;text-align:center;font-weight:600}
.addr .go{background:#2f6fe4;color:#fff;font-weight:700;font-size:24px;padding:8px 18px;border-radius:12px}
.foot{position:absolute;left:72px;right:72px;bottom:130px;display:flex;align-items:center;gap:26px;font:700 24px 'Space Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:#a9a39a}
.foot .line{flex:1;height:2px;background:linear-gradient(90deg,#444,#ece6dc,#444)}
.foot b{color:#ece6dc}
</style></head><body>
<div class="top">
  <div class="logo"><img src="${fileUrl(path.join(root, 'assets/logo/logo.webp'))}" alt=""></div>
  <div><div class="kicker">How to order</div><div class="dots">${STEPS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div></div>
</div>
<div class="head">
  <div class="num">${n}</div>
  <div class="title">${esc(step.title)}</div>
  <p class="help">${step.help}</p>
</div>
<div class="phone"><div class="screen">
  <img src="${fileUrl(path.join(shots, step.shot + '.png'))}" alt="">
  ${address}
  <svg class="dim" width="${SCREEN_W}" height="${SCREEN_H}"><defs><mask id="m"><rect width="100%" height="100%" fill="white"/>${holes}</mask></defs>
    <rect width="100%" height="100%" fill="rgba(0,0,0,.58)" mask="url(#m)"/></svg>
  ${marks.join('')}
</div></div>
<div class="foot"><b>driftandflip.store</b><span class="line"></span><span>Step ${n} / ${total}</span></div>
</body></html>`;
}

(async () => {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [i, step] of STEPS.entries()) {
    const file = path.join(build, `story-${String(i + 1).padStart(2, '0')}.html`);
    fs.writeFileSync(file, html(step, i));
    await page.goto(fileUrl(file), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const png = path.join(out, `drift-and-flip-how-to-order-${String(i + 1).padStart(2, '0')}.png`);
    await page.screenshot({ path: png });
    console.log('saved', path.basename(png));
  }
  await browser.close();
})();
