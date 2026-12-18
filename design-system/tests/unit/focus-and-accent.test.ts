import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

// A palette that clears RGAA 5 criteria 3.2 and 3.3 buys nothing while the
// components keep reaching past it. These assertions pin the two habits that
// cost the most: painting the bright brand cyan on light ground, where it is
// 1.99:1, and removing a focus outline without drawing one back.
//
// Criterion 10.7 asks that focus stay visible on every focusable element, so
// `outline: none` is only ever half a rule — the other half has to be in the
// same stylesheet.

const __dirname = dirname(fileURLToPath(import.meta.url));
const componentsDir = join(__dirname, '../../src/components');

const read = (component: string) =>
  readFileSync(join(componentsDir, `${component}.lite.tsx`), 'utf8');

// Every component whose stylesheet paints link-coloured text, a focus ring or
// a control fill on a white card or the taupe page background.
const ON_LIGHT_GROUND = [
  'Button',
  'Link',
  'AppHeader',
  'CalendarMonthBar',
  'TextField',
  'PasswordField',
  'EmailField',
  'NewsletterPage',
  'SnapshotsList',
  'Checkbox',
];

describe('focus and accent colours on light ground', () => {
  for (const component of ON_LIGHT_GROUND) {
    it(`${component} does not paint --color-brand-active on light ground`, () => {
      expect(read(component)).not.toMatch(/--color-brand-active/);
    });
  }

  it('TextField draws a focus ring instead of suppressing the outline', () => {
    const source = read('TextField');
    expect(source).not.toMatch(/outline:\s*none/);
    expect(source).toMatch(/:focus-visible/);
    expect(source).toMatch(/--focus-ring/);
  });

  it('PasswordField draws a focus ring instead of suppressing the outline', () => {
    const source = read('PasswordField');
    expect(source).not.toMatch(/outline:\s*none/);
    expect(source).toMatch(/:focus-visible/);
    expect(source).toMatch(/--focus-ring/);
  });

  it('the calendar marks focus on its day links', () => {
    const source = read('DateGrid');
    expect(source).toMatch(/\.rdp-date-grid__link:focus-visible/);
    expect(source).toMatch(/--focus-ring/);
  });

  it('no component suppresses an outline without a focus-visible rule', () => {
    const offenders: string[] = [];
    for (const component of [...ON_LIGHT_GROUND, 'DateGrid', 'SourcesPage', 'BannerAbout']) {
      const source = read(component);
      if (/outline:\s*none/.test(source) && !/:focus-visible/.test(source)) {
        offenders.push(component);
      }
    }
    expect(offenders).toEqual([]);
  });
});
