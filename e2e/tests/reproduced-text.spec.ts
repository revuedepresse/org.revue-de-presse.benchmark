import { test, expect } from '@playwright/test';

// Criteria 9.4 and 13.6, on text the site reproduces rather than writes.
//
// Measured against production before this was built: 20 of 50 posts carried a
// short citation between guillemets while the page held no <q> and no
// <blockquote>, and 23 of 50 carried an emoji with neither an alternative nor
// aria-hidden.

test.describe('reproduced post text', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
  });

  test('a short citation is a <q>', async ({ page }) => {
    const quotes = page.locator('.rdp-bsky-post__body q');

    expect(await quotes.count()).toBeGreaterThan(0);
    await expect(quotes.first()).toHaveText('une citation assez longue');
  });

  test('the citation still reads with its guillemets', async ({ page }) => {
    // The marks come from the stylesheet, not the text: stripping them from
    // the text is what let the citation be a <q> without doubling them. A
    // pseudo-element's `content` computes to the keyword `open-quote`, so the
    // pair itself is what there is to assert on.
    const quotes = await page
      .locator('.rdp-bsky-post__body q')
      .first()
      .evaluate((el) => getComputedStyle(el).quotes);

    expect(quotes).toContain('«');
    expect(quotes).toContain('»');
  });

  test('an arrow that only points at the link is hidden from assistive technologies', async ({
    page,
  }) => {
    const hidden = page.locator('.rdp-bsky-post__body [aria-hidden="true"]');

    expect(await hidden.count()).toBeGreaterThan(0);
    await expect(hidden.first()).toHaveText('\u27a1');
  });

  test('an expressive emoji is left to be announced', async ({ page }) => {
    // Its meaning is available by an accessibility-supported method already —
    // every screen reader announces its name — and an alternative invented
    // here would not be the author's.
    const bodies = page.locator('.rdp-bsky-post__body');
    const withHeart = bodies.filter({ hasText: '\u{1f5a4}' });

    expect(await withHeart.count()).toBeGreaterThan(0);
    expect(await withHeart.first().locator('[aria-hidden="true"]').count()).toBe(0);
  });
});
