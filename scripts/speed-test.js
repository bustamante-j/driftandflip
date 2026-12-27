// Phone speed test: 390×844 screen, processor slowed 4×, 4G network. Run it with nothing else busy.
// Usage: node scripts/speed-test.js <url> [<url to compare>] [runs]     (needs playwright-core with Chromium)
const { chromium } = require('playwright-core');
const args = process.argv.slice(2), urls = args.filter(a => /^http/.test(a)), runs = Number(args.find(a => /^\d+$/.test(a))) || 3;

async function once(url) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => {
    window.__cls = 0; window.__lcp = 0;
    new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(l => l.getEntries().forEach(e => { window.__lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  let photoBytes = 0; const photos = new Set();
  await cdp.send('Network.enable');
  cdp.on('Network.responseReceived', e => { if (/product-photos|\/img\//.test(e.response.url) && /^image/.test(e.response.mimeType)) photos.add(e.requestId); });
  cdp.on('Network.loadingFinished', e => { if (photos.has(e.requestId)) photoBytes += e.encodedDataLength; });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#grid .card', { timeout: 20000 });
  await page.waitForTimeout(3000);
  const load = await page.evaluate(() => ({ biggestPaint: Math.round(window.__lcp), layoutShift: +window.__cls.toFixed(3) }));
  const scroll = await page.evaluate(async () => {
    const t = [], start = performance.now(), from = document.querySelector('.grid-head').getBoundingClientRect().top + scrollY - 200;
    let last = start;
    await new Promise(done => { const f = now => { t.push(now - last); last = now; scrollTo(0, from + (now - start) * .8); now - start < 4500 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    t.shift();
    return { fps: Math.round(1000 * t.length / t.reduce((a, b) => a + b, 0)), worstFreeze: Math.round(Math.max(...t)) };
  });
  await browser.close();
  return { ...load, ...scroll, photosMB: +(photoBytes / 1048576).toFixed(2) };
}

(async () => {
  const all = new Map(urls.map(u => [u, []]));
  for (let i = 0; i < runs; i++) for (const u of urls) all.get(u).push(await once(u));   // taking turns, so both see the same conditions
  for (const [u, list] of all) {
    const mid = k => list.map(r => r[k]).sort((a, b) => a - b)[Math.floor(list.length / 2)];
    console.log(u, Object.fromEntries(Object.keys(list[0]).map(k => [k, `${mid(k)}  (${list.map(r => r[k]).join(', ')})`])));
  }
})();
