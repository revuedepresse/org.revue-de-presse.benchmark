import { chromium } from '@playwright/test';

const B = process.env.BASE_URL ?? process.argv[2] ?? 'http://127.0.0.1:3021';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow', ignoreHTTPSErrors: true });
const page = await ctx.newPage();

const land = async (path) => {
  await page.goto(B + path, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2500);
};

// Download two days while connected; the reload is what lets the freshly
// installed worker take control of the page.
await land('/en-direct');
await page.reload({ waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2500);
const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
console.log(`worker controlling: ${controlled}`);

await land('/2026-12-21');
await land('/sources');
console.log('downloaded while connected: /en-direct, /2026-12-21, /sources');

await ctx.setOffline(true);

const visit = async (label, path) => {
  try {
    await page.goto(B + path, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(2000);
    const articles = await page.locator('article').count();
    const cue = await page.locator('.rdp-offline-notice').count();
    const fallback = (await page.title()).startsWith('Hors connexion');
    console.log(`${label.padEnd(30)} ${fallback ? 'offline page' : `app: articles=${articles}, cue=${cue}`}`);
  } catch (e) {
    console.log(`${label.padEnd(30)} FAILED — ${e.message.split('\n')[0].slice(0, 46)}`);
  }
};

await visit('downloaded /en-direct', '/en-direct');
await visit('downloaded /2026-12-21', '/2026-12-21');
await visit('downloaded /sources', '/sources');
await visit('never downloaded', '/2026-11-03');

await ctx.setOffline(false);
await browser.close();
