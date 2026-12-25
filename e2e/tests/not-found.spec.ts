import { test, expect } from '@playwright/test';
import { appShell } from '../support/selectors';

// An address the site does not have keeps its 404 status but shows the
// site's own shell, never Nuxt's default error screen.
test('an unknown address answers 404 inside the site layout', async ({ page, request }) => {
  const response = await request.get('/adresse-inconnue');
  expect(response.status()).toBe(404);
  // The server already renders the site's shell, not the default error screen.
  const html = await response.text();
  expect(html).toContain('Contenu introuvable — Revue de presse');
  expect(html).not.toContain('Go back home');
  // error.vue must never be indexable. It titles itself « Page indisponible »
  // for anything that is not a 404, and Google once captured that title for
  // the home page during a failed crawl and kept it. The meta belongs to the
  // component, so the 404 branch exercised here covers the 5xx branch too.
  expect(html).toMatch(
    /<meta[^>]*name="robots"[^>]*content="[^"]*noindex|<meta[^>]*content="[^"]*noindex[^"]*"[^>]*name="robots"/,
  );

  await page.goto('/adresse-inconnue');
  await expect(appShell(page)).toBeVisible();
  await expect(page.locator('body')).toContainText('Aucun contenu à cette adresse.');
  await expect(page.locator('body')).not.toContainText('Page Not Found');
  await expect(page).toHaveTitle(/Contenu introuvable/);
});

// A segment spelled with a percent escape decodes to the same slug, so it
// names the same reading — and must not stand as a second live address for
// it. The runtime decodes the path before the gate sees it, so the gate reads
// the target as it arrived; without that it compared an address with itself,
// found nothing to correct, and served the escaped spelling under its own URL.
test.describe('an escaped spelling of an address the site has', () => {
  const DAY = '2026-05-01';
  const DATED = `/${DAY}/actualites-du-vendredi-1-mai-2026`;

  const cases: [string, string][] = [
    [`${DATED}/coop%2Dmedias`, `${DATED}/coop-medias`],
    [`${DATED}/co%6Fp-medias`, `${DATED}/coop-medias`],
    [`/${DAY}/actualites%2Ddu%2Dvendredi%2D1%2Dmai%2D2026`, DATED],
    ['/sources/coop%2Dmedias', '/sources/coop-medias'],
  ];

  for (const [from, to] of cases) {
    test(`${from} answers a single 301 to ${to}`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status()).toBe(301);
      expect(response.headers()['location']).toBe(to);
    });
  }

  // An escaped separator is not a separator: it names no segment the site has.
  test('an escaped slash answers 404 rather than resolving to a reading', async ({ request }) => {
    expect((await request.get(`${DATED}/coop%2Fmedias`)).status()).toBe(404);
  });
});
