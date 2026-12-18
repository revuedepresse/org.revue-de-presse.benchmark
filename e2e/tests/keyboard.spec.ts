import { test, expect } from '@playwright/test';
import { appShell } from '../support/selectors';

// A keyboard trap is the clearest *point bloquant* there is: one is enough to
// make a service `non conforme` whatever its score, because someone who tabs
// into it cannot tab out. Nothing static can rule one out — it only shows when
// you actually walk the tab order — so this walks every route's order to the
// end and checks it comes back round.

const ROUTES = [
  '/',
  '/sources',
  '/accessibilite',
  '/mentions-legales',
  '/conditions-utilisation',
  '/nous-contacter',
  '/nous-soutenir',
  '/lettre-quotidienne',
  '/contenu-introuvable',
  '/2026-05-01/actualites-du-vendredi-1-mai-2026',
] as const;

// Enough to pass the longest page's order (the day page's calendar alone is
// ~40 day links) and come back to the start.
const MAX_STOPS = 400;

type Stop = { key: string; visible: boolean };

async function walk(page: import('@playwright/test').Page): Promise<Stop[]> {
  const stops: Stop[] = [];
  for (let i = 0; i < MAX_STOPS; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const outlined = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      const otherwiseMarked =
        style.boxShadow !== 'none' ||
        style.textDecorationLine !== 'none' ||
        style.backgroundImage !== 'none';
      return {
        // Identity good enough to spot a repeat: tag, classes and the href or
        // label that distinguishes one day link from the next.
        key: [
          el.tagName.toLowerCase(),
          el.className?.toString?.() ?? '',
          el.getAttribute('href') ?? '',
          (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40),
        ].join('|'),
        visible: outlined || otherwiseMarked,
      };
    });
    if (stop === null) break; // focus left the document: the order wrapped
    stops.push(stop);
  }
  return stops;
}

for (const route of ROUTES) {
  test(`the tab order runs to the end and escapes: ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(appShell(page)).toBeVisible();
    await page.waitForLoadState('networkidle');

    const stops = await walk(page);

    expect(
      stops.length,
      `tab order on ${route} never left the document in ${MAX_STOPS} stops — ` +
        `last seen: ${stops.at(-1)?.key}`,
    ).toBeLessThan(MAX_STOPS);
    expect(stops.length, `nothing was focusable on ${route}`).toBeGreaterThan(0);
  });

  test(`every stop in the tab order is visible: ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(appShell(page)).toBeVisible();
    await page.waitForLoadState('networkidle');

    const bare = (await walk(page)).filter((stop) => !stop.visible).map((stop) => stop.key);

    expect(
      [...new Set(bare)],
      `focusable with nothing to see them by on ${route}:\n  ${[...new Set(bare)].join('\n  ')}`,
    ).toEqual([]);
  });
}
