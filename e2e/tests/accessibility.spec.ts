import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { appShell } from '../support/selectors';

// RGAA 5 transposes WCAG 2.2 and EN 301 549 v4.1.1, and axe can decide maybe
// a third of it: the part that is a fact about the rendered page rather than
// a judgement about its content. It cannot tell whether an alt text is apt,
// whether a heading order makes sense, or whether a process can be finished
// by keyboard — that is what the manual pass is for. What it does catch, it
// catches on every run, which is why it is here and not in a checklist.
//
// Scoped to the tags RGAA 5 actually draws on. wcag22aa is listed explicitly:
// the 2.2 additions (target size, focus appearance, dragging movements) are
// the ones most likely to regress as components move.
const RGAA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Every route the app serves, not only those the perf suite walks: the
// newsletter pages carry the only forms, and the terms page the longest
// prose, so leaving them out would skip the form and reading-order rules.
const ROUTES = [
  { id: 'home', path: '/' },
  { id: 'sources', path: '/sources' },
  { id: 'legal', path: '/mentions-legales' },
  { id: 'terms', path: '/conditions-utilisation' },
  { id: 'contact', path: '/nous-contacter' },
  { id: 'support', path: '/nous-soutenir' },
  { id: 'newsletter', path: '/lettre-quotidienne' },
  { id: 'newsletter-coop-medias', path: '/lettre-quotidienne-coop-medias' },
  { id: 'introuvable', path: '/contenu-introuvable' },
  { id: 'day', path: '/2026-05-01' },
  { id: 'day-localized', path: '/2026-05-01/actualites-du-vendredi-1-mai-2026' },
  { id: 'source', path: '/source/123/abc' },
] as const;

const describeViolations = (violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']) =>
  violations
    .map((violation) => {
      const where = violation.nodes
        .map((node) => `      ${node.target.join(' ')}`)
        .join('\n');
      return `  [${violation.impact ?? 'unknown'}] ${violation.id}: ${violation.help}\n${where}`;
    })
    .join('\n');

for (const route of ROUTES) {
  test(`has no automatically detectable accessibility violation: ${route.id}`, async ({ page }) => {
    await page.goto(route.path);
    await expect(appShell(page)).toBeVisible();
    await page.waitForLoadState('networkidle');

    const { violations } = await new AxeBuilder({ page }).withTags(RGAA_TAGS).analyze();

    expect(
      violations,
      `axe found ${violations.length} violation(s) on ${route.id} (${route.path}):\n${describeViolations(violations)}`,
    ).toEqual([]);
  });
}

test('the skip link is the first thing the keyboard reaches, and it works', async ({ page }) => {
  await page.goto('/');
  await expect(appShell(page)).toBeVisible();

  await page.keyboard.press('Tab');

  const skipLink = page.locator('.rdp-app__skip-link');
  await expect(skipLink).toBeFocused();
  // Criterion 12.7 asks for a link that can be seen once it is reached, not
  // merely one that exists: off-screen until focused, on-screen after.
  await expect(skipLink).toBeVisible();

  await expect(page.locator('#contenu-principal')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#contenu-principal$/);
});

test('every interactive element keeps a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  await expect(appShell(page)).toBeVisible();

  // Walk the first stretch of the tab order and confirm the browser is left
  // something to draw. A component that sets `outline: none` and nothing
  // else fails here even when it passes axe, which does not model focus.
  const bare: string[] = [];
  for (let step = 0; step < 25; step += 1) {
    await page.keyboard.press('Tab');
    const drawn = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const outlined =
        style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      const ringed = style.boxShadow !== 'none' || style.textDecorationLine !== 'none';
      return {
        tag: el.tagName.toLowerCase(),
        label: (el.className || el.id || el.tagName).toString().slice(0, 60),
        visible: outlined || ringed,
      };
    });
    if (drawn && !drawn.visible) bare.push(`${drawn.tag}.${drawn.label}`);
  }

  expect(bare, `focusable elements with nothing to see them by:\n  ${bare.join('\n  ')}`).toEqual([]);
});
