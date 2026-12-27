// Share links: /p/<product>[/<size>] shows the product's own photo, name and price in
// Messenger/Facebook previews, then sends people to the shop.
// Photos: /img/<s|l>/<photo> is a small or large copy at a permanent address, so browsers keep it.
// Everything else is a static file.
const PRODUCT = /^\/p\/([a-z0-9-]{1,120})(?:\/([a-f0-9-]{36}|photo))?\/?$/i;
const IMAGE = /^\/img\/(s|l)\/([a-f0-9-]{36}\/[a-f0-9-]{36}\.(?:webp|png|jpg))$/i;
const SIZES = { s: { width: 600, quality: 48 }, l: { width: 1200, quality: 70 } };
const UUID = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const peso = n => '₱' + Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 });

const api = (env, path, init = {}) => fetch(env.SUPABASE_URL + path, {
  ...init, headers: { apikey: env.SUPABASE_KEY, ...init.headers }, signal: AbortSignal.timeout(8000),
});

async function findProduct(env, origin, key) {
  if (!UUID.test(key)) {                       // older pieces that only live in the Archive
    const { items = [] } = await (await env.ASSETS.fetch(origin + '/data/sold-out.json')).json();
    const item = items.find(p => p.id === key);
    return item && { name: item.name, brand: item.brand, line: 'Sold out', image: item.imgs?.[0]?.url && `${origin}/${item.imgs[0].url}` };
  }
  const query = new URLSearchParams({
    select: 'name,brand,price,size,status,photo_paths', published_at: 'not.is.null',
    or: `(style_id.eq.${key},id.eq.${key})`, order: 'size_position',
  });
  const response = await api(env, `/rest/v1/products?${query}`);
  if (!response.ok) throw new Error('catalog ' + response.status);
  const sizes = await response.json();
  if (!sizes.length) return null;
  const left = sizes.filter(s => s.status === 'available');
  const prices = left.map(s => Number(s.price)).filter(Boolean);
  const low = Math.min(...prices);
  const line = left.length
    ? [prices.length && (Math.max(...prices) > low ? 'From ' : '') + peso(low), 'Size ' + left.map(s => s.size).join(', ')].filter(Boolean).join(' · ')
    : sizes.some(s => s.status === 'reserved') ? 'Reserved' : 'Sold out';
  const path = sizes[0].photo_paths[0];
  return { name: sizes[0].name, brand: sizes[0].brand, line, path, image: path && `${origin}/p/${key}/photo?v=${encodeURIComponent(path.slice(-14))}` };
}

async function photo(env, path) {
  const safe = path.split('/').map(encodeURIComponent).join('/');
  const signed = await api(env, `/storage/v1/object/sign/product-photos/${safe}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"expiresIn":60}',
  });
  if (!signed.ok) return new Response('Not found', { status: 404 });
  const file = await fetch(env.SUPABASE_URL + '/storage/v1' + (await signed.json()).signedURL);
  if (!file.ok) return new Response('Not found', { status: 404 });
  return new Response(file.body, { headers: {
    'Content-Type': file.headers.get('Content-Type') || 'image/webp', 'Cache-Control': 'public, max-age=86400',
  } });
}

// The original is read with the public key, so only photos of published pieces can be opened.
// Cloudflare's resizer passes on the Authorization header only, and only with origin-auth.
async function image(request, env, ctx, size, path) {
  const accept = request.headers.get('Accept') || '';
  const format = accept.includes('image/webp') ? 'webp' : 'jpeg';
  const key = new Request(`${new URL(request.url).origin}/img/${size}/${path}?${format}-${SIZES[size].width}-${SIZES[size].quality}`);
  const saved = await caches.default.match(key);
  if (saved) return saved;
  const load = (cf, ms) => fetch(`${env.SUPABASE_URL}/storage/v1/object/authenticated/product-photos/${path}`, {
    headers: { Authorization: `Bearer ${env.SUPABASE_KEY}` }, signal: AbortSignal.timeout(ms), cf,
  });
  const shrink = () => load({ image: { ...SIZES[size], fit: 'scale-down', metadata: 'none', format, 'origin-auth': 'share-publicly' } }, 15000).catch(error => ({ ok: false, status: String(error?.message || error).slice(0, 80) }));
  const good = file => Boolean(file.ok && file.headers.get('Content-Type')?.startsWith('image/'));
  let resized = await shrink();
  if (!good(resized)) resized = await shrink();                  // the resizer sometimes misses once
  const ok = good(resized);
  const file = ok ? resized : await load(undefined, 15000);      // resizing failed: send the original, briefly
  if (!file.ok) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const response = new Response(file.body, { headers: {
    'Content-Type': file.headers.get('Content-Type') || 'image/webp',
    'Cache-Control': ok ? 'public, max-age=2592000, immutable' : 'public, max-age=300',
    'X-Photo': ok ? 'resized' : `original (${resized.status} ${resized.headers?.get('cf-resized') || ''})`, Vary: 'Accept', 'X-Content-Type-Options': 'nosniff',
  } });
  if (ok) ctx.waitUntil(caches.default.put(key, response.clone()));
  return response;
}

function page(origin, key, size, product) {
  const title = esc([product.brand, product.name].filter(Boolean).join(' '));
  const shop = `/#item/${key}${size ? '/' + size : ''}`;
  const image = esc(product.image || `${origin}/assets/logo/LOGO.png`);
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Drift &amp; Flip</title>
<meta name="description" content="${esc(product.line)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="Drift &amp; Flip">
<meta property="og:title" content="${title}"><meta property="og:description" content="${esc(product.line)}">
<meta property="og:url" content="${esc(`${origin}/p/${key}`)}"><meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#000000">
<style>html{background:#000;color:#ece8df;font:18px system-ui}body{display:grid;place-items:center;min-height:90vh}a{color:inherit}</style>
<script>location.replace(${JSON.stringify(shop)})</script></head>
<body><a href="${shop}">View ${title}</a></body></html>`, { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300',
  } });
}

export default {
  async fetch(request, env, ctx) {
    const { pathname, origin } = new URL(request.url);
    const photoMatch = request.method === 'GET' && pathname.match(IMAGE);
    if (photoMatch) {
      try { return await image(request, env, ctx, photoMatch[1].toLowerCase(), photoMatch[2]); }
      catch { return new Response('Unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
    }
    const match = pathname.match(PRODUCT);
    if (!match) return env.ASSETS.fetch(request);
    const [, key, extra] = match;
    try {
      const product = await findProduct(env, origin, key);
      if (!product) return Response.redirect(origin + '/', 302);
      if (extra === 'photo') return product.path ? await photo(env, product.path) : new Response('Not found', { status: 404 });
      return page(origin, key, extra, product);
    } catch {                                  // catalog unreachable: still get people to the shop
      return extra === 'photo' ? new Response('Unavailable', { status: 503 }) : Response.redirect(`${origin}/#item/${key}`, 302);
    }
  },
};
