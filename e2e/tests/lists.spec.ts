import { test, expect, type Page } from '@playwright/test';
import { appShell, postCards } from '../support/selectors';

// All three lists are offered on any address: the French media show with no
// variant segment, and a segment names one of the others.
const DAY = '/2026-05-01/actualites-du-vendredi-1-mai-2026';
const LABELS = ['Médias français', 'Coop-médias', 'Médias français + Coop-médias'];

// The entries are links, not buttons and not listbox options. The listbox
// role promised arrow keys that were never implemented, so it went rather
// than gaining a roving-focus implementation to maintain; and choosing a list
// is navigation — it changes the address — so a button could not do it
// without a script, which is what made it a link.
const listOption = (page: Page, label: string) =>
  page.getByRole('link').filter({
    has: page.locator('.rdp-snapshots-list__item-label', { hasText: new RegExp(`^${label.replace(/\+/g, '\\+')}$`) }),
  });

test('offers both lists together and asks the API for list=fr-coop-medias', async ({ page, isMobile }) => {
  await page.goto(DAY);
  await expect(appShell(page)).toBeVisible();

  const openLists = async () => {
    if (isMobile) await page.locator('.rdp-calendar-action-bar__filters').click();
  };
  await openLists();
  for (const label of LABELS) {
    await expect(listOption(page, label)).toBeVisible();
  }

  const highlights = page.waitForRequest(
    (r) => r.url().includes('/api/highlights') && r.url().includes('list=fr-coop-medias'),
  );
  await listOption(page, 'Médias français + Coop-médias').click();
  await highlights;
  // The reading is named by a path segment, and the link goes straight to it:
  // a navigation that landed on a 301 would spend a redirect on every click.
  await expect(page).toHaveURL(new RegExp(`${DAY}/medias-francais-et-coop-medias$`));
  await expect(page).not.toHaveURL(/[?&](liste|classement)=/);

  await openLists();
  await expect(listOption(page, 'Médias français + Coop-médias')).toHaveAttribute('aria-current', 'true');

  // The reading the reader just chose is the reading the page claims to be.
  // A variant segment is a nested route whose component never mounts, so the
  // address the page reports has to come from the router rather than from the
  // page that rendered: without that, this page named the French media's
  // address as its canonical while showing both lists.
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toMatch(
    new RegExp(`${DAY}/medias-francais-et-coop-medias$`),
  );
});

test('the server renders the list the path names, on the very first visit', async ({ request }) => {
  const html = await (await request.get(`${DAY}/coop-medias`)).text();
  expect(html).toContain('[liste coop-medias]');
  expect(html).toContain('Coop-médias');
});

// The spelling this replaced is still out there, on every link published
// before the move. It resolves in one hop, and keeps what a referrer added.
test('the retired query spelling answers a single 301 to the path', async ({ request }) => {
  const response = await request.get(`${DAY}?liste=coop-medias&utm_source=lettre`, {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(301);
  expect(response.headers()['location']).toBe(`${DAY}/coop-medias?utm_source=lettre`);
});

test('the highlights proxy forwards a list other than the French media', async ({ request }) => {
  const body = await (await request.get('/api/highlights?startDate=2026-05-01&endDate=2026-05-01&list=coop-medias')).json();
  expect(body.statuses.length).toBeGreaterThan(0);
  for (const status of body.statuses) expect(status.text).toContain('[liste coop-medias]');
});

test('the French media need no list: the proxy names none', async ({ request }) => {
  const body = await (await request.get('/api/highlights?startDate=2026-05-01&endDate=2026-05-01')).json();
  expect(body.statuses.length).toBeGreaterThan(0);
  for (const status of body.statuses) expect(status.text).not.toContain('[liste ');
});

test('the posts and their sources follow the selected list', async ({ page, isMobile }) => {
  await page.goto(`${DAY}/coop-medias`);
  await expect(appShell(page)).toBeVisible();
  await expect(postCards(page).first()).toContainText('[liste coop-medias]');
  if (isMobile) await page.locator('.rdp-calendar-action-bar__filters').click();
  await expect(listOption(page, 'Coop-médias')).toHaveAttribute('aria-current', 'true');
});
