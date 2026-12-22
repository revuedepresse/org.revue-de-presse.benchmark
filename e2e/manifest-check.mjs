import { chromium } from '@playwright/test';

const B = process.env.BASE_URL ?? 'http://127.0.0.1:3010';
const browser = await chromium.launch();
const ctx = await browser.newContext({ serviceWorkers: 'allow', ignoreHTTPSErrors: true });
const page = await ctx.newPage();
await page.goto(`${B}/en-direct`, { waitUntil: 'networkidle', timeout: 60000 });

const href = await page.getAttribute('link[rel=manifest]', 'href');
const res = await page.request.get(new URL(href, B).toString());
console.log(`manifest ${res.status()}  type=${res.headers()['content-type']}`);

const m = await res.json();
console.log(`id=${JSON.stringify(m.id)} scope=${JSON.stringify(m.scope)} start_url=${JSON.stringify(m.start_url)}`);
console.log(`short_name=${JSON.stringify(m.short_name)} (${m.short_name.length} chars)`);
console.log(`description present: ${Boolean(m.description)}   categories: ${(m.categories ?? []).join(', ')}`);

for (const icon of m.icons) {
  const r = await page.request.get(new URL(icon.src, B).toString());
  const buf = await r.body();
  const real = `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
  const ok = r.status() === 200 && real === icon.sizes;
  console.log(`  ${icon.purpose.padEnd(10)} ${icon.sizes.padEnd(8)} ${r.status()} real=${real} ${ok ? 'ok' : 'MISMATCH'}  ${icon.src}`);
}

// What a browser needs before it will offer to install.
const installable = Boolean(m.name && m.short_name && m.start_url && m.display
  && m.icons.some((i) => i.sizes === '192x192') && m.icons.some((i) => i.sizes === '512x512'));
console.log(`installability fields satisfied: ${installable}`);
await browser.close();
