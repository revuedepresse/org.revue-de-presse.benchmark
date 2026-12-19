import { test, expect } from '@playwright/test';

// Criterion 7.2 accepts a page that, without JavaScript, gives access to
// similar content. The ranked publications are server-rendered — they are in
// the HTML whether or not a script runs — but a fallback rule used to blank
// the page so only a warning showed, which gave access to none of it.
//
// These run with JavaScript switched off in the browser, which is the only
// way to see what that reader sees.

test.use({ javaScriptEnabled: false });

const CONTENT_ROUTES = [
  '/',
  '/2026-05-01',
  '/2026-05-01/actualites-du-vendredi-1-mai-2026',
  '/sources',
  '/nous-soutenir',
  '/accessibilite',
  '/plan-du-site',
] as const;

function visibleCounts(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const shown = (el: Element) => {
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    };
    return {
      links: [...document.querySelectorAll('a[href]')].filter(shown).length,
      text: document.body.innerText.replace(/\s+/g, ' ').trim().length,
      headings: [...document.querySelectorAll('h1,h2')].filter(shown).length,
    };
  });
}

for (const route of CONTENT_ROUTES) {
  test(`serves its content without JavaScript: ${route}`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    const seen = await visibleCounts(page);

    expect(seen.text, `${route} shows almost no text without JavaScript`).toBeGreaterThan(400);
    expect(seen.links, `${route} shows no links without JavaScript`).toBeGreaterThan(5);
    expect(seen.headings, `${route} shows no heading without JavaScript`).toBeGreaterThan(0);
  });
}

test('the day page still lists its ranked publications', async ({ page }) => {
  await page.goto('/2026-05-01/actualites-du-vendredi-1-mai-2026', { waitUntil: 'domcontentloaded' });

  const posts = page.locator('[class*="bsky-post__body"]');
  await expect(posts.first()).toBeVisible();
  expect(await posts.count()).toBeGreaterThan(0);
});

test('the day archive stays reachable', async ({ page, isMobile }) => {
  // The desktop layout server-renders the calendar, whose days are links. The
  // mobile layout puts it behind a sheet a script opens, so there the way in
  // is the site map, which lists the recent editions as plain links.
  if (isMobile) {
    await page.goto('/plan-du-site', { waitUntil: 'domcontentloaded' });
    const days = page.locator('.rdp-sitemap-page__days a[href^="/2"]');
    expect(await days.count(), 'the site map lists no editions').toBeGreaterThan(6);
    return;
  }

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const days = page.locator('a.rdp-date-grid__link');
  expect(await days.count(), 'no day links without JavaScript').toBeGreaterThan(10);
});

test('the site map lists the recent editions on every layout', async ({ page }) => {
  await page.goto('/plan-du-site', { waitUntil: 'domcontentloaded' });

  const days = page.locator('.rdp-sitemap-page__days a[href^="/2"]');
  expect(await days.count()).toBeGreaterThan(6);
  await expect(days.first()).toBeVisible();
});

test('the notice warns without covering what it warns about', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const notice = page.locator('.rdp-noscript-banner');
  await expect(notice).toBeVisible();
  // It precedes the content rather than sitting over it.
  const fixed = await notice.evaluate((el) => getComputedStyle(el).position);
  expect(fixed).not.toBe('fixed');
});

test('a legal document carries no notice at all', async ({ page }) => {
  await page.goto('/mentions-legales', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('.rdp-noscript-banner')).toHaveCount(0);
  const seen = await visibleCounts(page);
  expect(seen.text).toBeGreaterThan(1000);
});
