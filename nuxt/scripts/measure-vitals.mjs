#!/usr/bin/env node
// Core Web Vitals A/B for any page of this site. See measure-vitals.md for
// usage and for the four ways this measurement goes wrong silently.
//
//   node scripts/measure-vitals.mjs --baseline <url> [--candidate <url>]
//        [--runs 6] [--profile mobile|desktop] [--cdp http://127.0.0.1:9333]
//        [--no-throttle] [--path /sources]

import { createRequire } from 'node:module';

/** Where a browser driver already exists, in preference order. */
const DRIVERS = [
  ['../../e2e/package.json', '@playwright/test'],
  ['../../social/tiktok/package.json', 'playwright'],
];

/**
 * Playwright is not a dependency of this app: the packages that drive a
 * browser already pin it, so it is borrowed rather than installed a third
 * time.
 *
 * Resolved when a browser is actually wanted, never at import. The unit
 * tests import this module for its pure helpers, and the job that runs
 * them installs this app alone — a require at module scope failed CI for
 * exactly that reason.
 *
 * @returns {{ chromium: any }}
 */
function playwright() {
  const tried = [];
  for (const [base, specifier] of DRIVERS) {
    try {
      return createRequire(new URL(base, import.meta.url))(specifier);
    } catch {
      tried.push(specifier);
    }
  }
  throw new Error(`no browser driver found; install one of: ${tried.join(', ')}`);
}

const CHROME_FALLBACK = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;

const SAMPLE_TAP_TARGETS = ['.rdp-metrics-bar__pill', 'a[href]', 'button', 'summary', 'nav a'];

/** Mid-range Android on a slow connection: where shifts actually surface. */
const THROTTLE = {
  cpuRate: 4,
  network: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
};

const PROFILES = {
  mobile: {
    viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Mobile Safari/537.36',
  },
  desktop: { viewport: { width: 1440, height: 900 } },
};

/**
 * @typedef {object} VitalsOptions
 * @property {string} [baseline]  deployment to measure, or to compare against
 * @property {string} [candidate] deployment under test
 * @property {number} runs
 * @property {string} profile     mobile | desktop
 * @property {string} [cdp]       attach to a device's Chrome instead
 * @property {string} path        page of the site to measure
 * @property {boolean} throttle
 */

/**
 * @param {string[]} argv
 * @returns {VitalsOptions}
 */
export function parseArgs(argv) {
  const out = { runs: 6, profile: 'mobile', throttle: true, path: '/' };
  for (let i = 0; i < argv.length; i += 1) {
    const [k, v] = [argv[i], argv[i + 1]];
    if (k === '--baseline') { out.baseline = v; i += 1; }
    else if (k === '--candidate') { out.candidate = v; i += 1; }
    else if (k === '--runs') { out.runs = Number(v); i += 1; }
    else if (k === '--profile') { out.profile = v; i += 1; }
    else if (k === '--cdp') { out.cdp = v; i += 1; }
    else if (k === '--path') { out.path = v; i += 1; }
    else if (k === '--no-throttle') { out.throttle = false; }
  }
  return out;
}

/**
 * CWV thresholds, so a number is never reported without its verdict.
 *
 * @param {string} metric cls | lcp | fcp | inp
 * @param {number} value
 * @returns {string}
 */
export function grade(metric, value) {
  const bands = { cls: [0.1, 0.25], lcp: [2500, 4000], fcp: [1800, 3000], inp: [200, 500] };
  const [good, poor] = bands[metric];
  return value <= good ? 'GOOD' : value <= poor ? 'needs work' : 'POOR';
}

const OBSERVE = () => {
  window.__v = { cls: 0, shifts: [], fcp: 0, lcp: 0, interactions: new Map() };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__v.cls += e.value;
      if (e.value > 0.0005) {
        window.__v.shifts.push({
          value: +e.value.toFixed(5),
          at: Math.round(e.startTime),
          sources: (e.sources || []).map((s) => {
            const n = s.node;
            if (!n) return '(detached)';
            const c = typeof n.className === 'string' ? n.className.split(' ').filter(Boolean)[0] : '';
            return `${(n.tagName || '?').toLowerCase()}${c ? '.' + c : ''}`;
          }),
        });
      }
    }
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__v.fcp = Math.round(e.startTime); }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => { const e = l.getEntries().at(-1); if (e) window.__v.lcp = Math.round(e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (!e.interactionId) continue;
      const prev = window.__v.interactions.get(e.interactionId) ?? 0;
      window.__v.interactions.set(e.interactionId, Math.max(prev, Math.round(e.duration)));
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 0 });
};

async function runOnce(url, opts) {
  const { chromium } = playwright();
  const attached = Boolean(opts.cdp);
  const browser = attached
    ? await chromium.connectOverCDP(opts.cdp)
    : await chromium.launch({ executablePath: process.env.CHROME_PATH || CHROME_FALLBACK });
  const context = attached ? browser.contexts()[0] : await browser.newContext(PROFILES[opts.profile]);
  const page = attached ? context.pages()[0] : await context.newPage();
  page.setDefaultNavigationTimeout(180000);

  const cdp = await context.newCDPSession(page);
  if (opts.throttle) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE.cpuRate });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', THROTTLE.network);
  }
  // On an attached browser addInitScript does not apply to the existing page;
  // buffered observers pick the entries up after the fact instead.
  if (!attached) await page.addInitScript(OBSERVE);

  await page.goto(url, { waitUntil: attached ? 'domcontentloaded' : 'load' });
  await page.waitForTimeout(attached ? 9000 : 6000);
  if (attached) await page.evaluate(OBSERVE);
  await page.waitForTimeout(attached ? 2000 : 0);

  // Real touch, not page.mouse: only genuine input mints an interactionId.
  const targets = await page.evaluate((sels) => sels.map((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.top < 0 || r.top > innerHeight - 40) return null;
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + Math.min(r.height / 2, 20)), sel };
  }).filter(Boolean).slice(0, 3), SAMPLE_TAP_TARGETS);

  for (const t of targets) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t.x, y: t.y }] });
    await page.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(1200);

  const v = await page.evaluate(() => ({
    cls: window.__v.cls,
    shifts: window.__v.shifts,
    fcp: window.__v.fcp,
    lcp: window.__v.lcp,
    inp: Math.max(0, ...window.__v.interactions.values()),
    // Declared is not applied: local() faces error on Android.
    faces: [...document.fonts].map((f) => `${f.family}:${f.status}`),
    stack: getComputedStyle(document.body).fontFamily,
  }));
  if (!attached) await browser.close(); else await browser.close();
  return v;
}

function report(rows, label) {
  const cls = rows.map((r) => r.cls);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`\n=== ${label} — ${rows.length} runs ===`);
  rows.forEach((r, i) => console.log(
    `  run ${i + 1}: CLS ${r.cls.toFixed(4)}  FCP ${r.fcp}ms  LCP ${r.lcp}ms  INP ${r.inp || 'n/a'}ms  ${r.shifts.map((s) => `+${s.value}@${s.at}ms`).join(' ') || '(no shift)'}`,
  ));
  console.log(`  shifted ${cls.filter((c) => c > 0.0005).length}/${rows.length} | CLS mean ${mean(cls).toFixed(4)} ${grade('cls', mean(cls))} | FCP mean ${Math.round(mean(rows.map((r) => r.fcp)))}ms | LCP mean ${Math.round(mean(rows.map((r) => r.lcp)))}ms`);
  const inp = rows.map((r) => r.inp).filter(Boolean);
  if (inp.length) console.log(`  INP worst ${Math.max(...inp)}ms ${grade('inp', Math.max(...inp))}`);
  console.log(`  body stack: ${rows[0].stack}`);
  console.log(`  font faces: ${rows[0].faces.join(', ') || '(none)'}`);
  const sources = rows.flatMap((r) => r.shifts.flatMap((s) => s.sources));
  if (sources.length) console.log(`  shift sources: ${[...new Set(sources)].join(', ')}`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.baseline) {
    console.error('  --baseline <url> is required; see scripts/measure-vitals.md');
    process.exit(2);
  }
  const join = (base) => new URL(opts.path, base).toString();
  const arms = [{ key: 'baseline', url: join(opts.baseline), rows: [] }];
  if (opts.candidate) arms.push({ key: 'candidate', url: join(opts.candidate), rows: [] });

  console.log(`  profile ${opts.profile}${opts.cdp ? ' (attached: ' + opts.cdp + ')' : ''} | throttle ${opts.throttle ? 'on' : 'OFF — shifts will not reproduce'} | path ${opts.path}`);
  // Interleaved: any drift in machine state hits both arms equally.
  for (let i = 0; i < opts.runs; i += 1) {
    for (const arm of arms) arm.rows.push(await runOnce(arm.url, opts));
  }
  for (const arm of arms) report(arm.rows, `${arm.key.toUpperCase()}  ${arm.url}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
