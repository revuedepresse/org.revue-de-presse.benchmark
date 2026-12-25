import { expect, test } from '@playwright/test';

const LIVE = '/en-direct';

test.describe('the day in progress', () => {
  const rosters: [string, string][] = [
    [LIVE, 'Médias français'],
    [`${LIVE}/coop-medias`, 'Coop-médias'],
    [`${LIVE}/medias-francais-et-coop-medias`, 'Médias français + Coop-médias'],
  ];

  for (const [path, label] of rosters) {
    test(`${path} names itself as its own canonical`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
        `https://revue-de-presse.org${path}`,
      );
      expect(await page.title()).toContain(label);
    });
  }

  test('stays out of an index, whichever roster it shows', async ({ page }) => {
    for (const [path] of rosters) {
      await page.goto(path);
      expect(
        await page.locator('meta[name="robots"]').getAttribute('content'),
        `${path} is indexable`,
      ).toContain('noindex');
    }
  });
});

test.describe('the addresses the day in progress used to answer', () => {
  const cases: [string, string][] = [
    [`${LIVE}?liste=coop-medias`, `${LIVE}/coop-medias`],
    [`${LIVE}?liste=fr-coop-medias`, `${LIVE}/medias-francais-et-coop-medias`],
    [`${LIVE}/`, LIVE],
    [`${LIVE}/coop-medias/`, `${LIVE}/coop-medias`],
    [`${LIVE}/coop%2Dmedias`, `${LIVE}/coop-medias`],
  ];

  for (const [from, to] of cases) {
    test(`${from} answers a single 301 to ${to}`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status()).toBe(301);
      expect(response.headers()['location']).toBe(to);

      const landed = await request.get(from);
      expect(landed.status(), `${from} does not land on a page`).toBe(200);
    });
  }

  test('carries what a referrer added through the redirect', async ({ request }) => {
    const response = await request.get(`${LIVE}?liste=coop-medias&utm_source=lettre`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers()['location']).toBe(`${LIVE}/coop-medias?utm_source=lettre`);
  });

  for (const path of [`${LIVE}/inconnu`, `${LIVE}/fr`, `${LIVE}/coop-medias/premiere-mesure`]) {
    test(`${path} answers 404`, async ({ request }) => {
      expect((await request.get(path)).status()).toBe(404);
    });
  }
});
