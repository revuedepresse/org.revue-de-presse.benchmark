import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

// Theme 14 asks a site to document its own accessibility: what it does for
// someone who needs it, where it falls short, and who to tell. Nothing in the
// app said any of that, so the theme was not partly met — it was absent.
//
// The page states conformance honestly rather than flatteringly: there is no
// audit in valid form yet, which makes the state `non conforme` whatever the
// fixes have achieved, and saying otherwise would be the one failure here
// that matters.

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = join(__dirname, '../../src');
const read = (p: string) => readFileSync(join(src, p), 'utf8');

describe('the accessibility statement (theme 14)', () => {
  it('exists as a page component', () => {
    expect(existsSync(join(src, 'components/AccessibilityPage.lite.tsx'))).toBe(true);
  });

  const page = () => read('components/AccessibilityPage.lite.tsx');

  it('leads with a heading of its own', () => {
    expect(page()).toMatch(/<h1>/);
  });

  it('states the conformance level it actually has, not one it would like', () => {
    const source = page();
    expect(source).toMatch(/non conforme/i);
    // A rate or a claim of partial conformance without an audit behind it
    // would be the misrepresentation this page exists to avoid.
    expect(source).not.toMatch(/partiellement conforme|totalement conforme/i);
  });

  it('says what has been done and what has not', () => {
    const source = page();
    expect(source).toMatch(/aria-labelledby="acc-done"|id="acc-done"/);
    expect(source).toMatch(/id="acc-limits"/);
  });

  it('gives a way to report a problem', () => {
    expect(page()).toMatch(/mailto:/);
  });

  it('is reachable from the footer of every page', () => {
    expect(read('components/BannerAbout.lite.tsx')).toMatch(/data-view="accessibility"/);
  });
});
