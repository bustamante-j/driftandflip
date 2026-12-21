// Publish the public site files to Cloudflare (driftandflip.store):  node scripts/deploy.mjs [--dry]
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'driftandflip-'));
const site = join(work, 'site');
for (const p of ['index.html', 'catalog.js', 'admin', 'data', 'assets/logo', 'assets/generated'])
  cpSync(join(root, p), join(site, p), { recursive: true });
writeFileSync(join(site, '_headers'), `/assets/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/admin/*
  X-Frame-Options: DENY
  X-Robots-Tag: noindex
`);
writeFileSync(join(work, 'wrangler.json'), JSON.stringify({
  name: 'driftandflip', compatibility_date: '2026-12-01', workers_dev: false, preview_urls: false,
  assets: { directory: './site' },
  routes: ['driftandflip.store', 'www.driftandflip.store'].map(pattern => ({ pattern, custom_domain: true })),
}));
console.log('Prepared', site);
if (!process.argv.includes('--dry'))
  execSync('npx --yes wrangler deploy', { cwd: work, stdio: 'inherit', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
