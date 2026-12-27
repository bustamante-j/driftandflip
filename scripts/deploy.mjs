// Publish the public site files to Cloudflare (driftandflip.store):  node scripts/deploy.mjs [--dry]
// Test copy (own address, hidden from search engines, same product database):  node scripts/deploy.mjs --preview
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const preview = process.argv.includes('--preview');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'driftandflip-'));
const site = join(work, 'site');
for (const p of ['index.html', 'shop.css', 'shop.js', 'catalog.js', 'admin', 'data', 'assets/logo', 'assets/generated'])
  cpSync(join(root, p), join(site, p), { recursive: true });
writeFileSync(join(site, '_headers'), `/assets/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/admin/*
  X-Frame-Options: DENY
  X-Robots-Tag: noindex
${preview ? '/*\n  X-Robots-Tag: noindex\n' : ''}`);
cpSync(join(root, 'worker/index.js'), join(work, 'worker.js'));
const catalog = readFileSync(join(root, 'catalog.js'), 'utf8');
const setting = name => catalog.match(new RegExp(`${name} = '([^']+)'`))[1];
writeFileSync(join(work, 'wrangler.json'), JSON.stringify({
  name: preview ? 'driftandflip-preview' : 'driftandflip', compatibility_date: '2026-12-01', workers_dev: preview, preview_urls: false,
  main: './worker.js',
  assets: { directory: './site', binding: 'ASSETS' },
  vars: { SUPABASE_URL: setting('SUPABASE_URL'), SUPABASE_KEY: setting('SUPABASE_KEY') },   // public key
  routes: preview ? [] : ['driftandflip.store', 'www.driftandflip.store'].map(pattern => ({ pattern, custom_domain: true })),
}));
console.log('Prepared', site);
if (!process.argv.includes('--dry'))
  execSync('npx --yes wrangler deploy', { cwd: work, stdio: 'inherit', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
