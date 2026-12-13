import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const vue = (name: string) => readFileSync(join(root, `output/vue/src/components/${name}.vue`), 'utf8');

// The attributes of a child element, however Mitosis chose to close its tag:
// self-closing for some children, a matching end tag for others.
const tagOf = (src: string, child: string): string => {
  const open = src.indexOf(`<${child}`);
  if (open === -1) return '';
  const ends = [src.indexOf('/>', open), src.indexOf(`></${child}`, open)].filter((i) => i > -1);
  return src.slice(open, Math.min(...ends));
};

// Every selectable day in the calendar has to be a real <a href>. Before this,
// the cells were <td> elements carrying a click handler, which meant that no
// element anywhere on the site linked to a dated page: all 648 days times
// three publisher lists were orphans, reachable only through the sitemap. A
// sitemap reports that a page exists; a link is what says it is worth reading,
// and with neither an internal link nor a title of its own, an archive page
// has nothing arguing for its inclusion in an index.
describe('the calendar renders days as links', () => {
  it('DateGrid wraps a selectable day in an anchor carrying its address', () => {
    const src = vue('DateGrid');
    expect(src).toContain('rdp-date-grid__link');
    expect(src).toMatch(/<a[^>]*:href="hrefFor \? hrefFor\(d\) : undefined"/s);
  });

  it('the anchor holds the day number, so the link has text to be about', () => {
    expect(vue('DateGrid')).toMatch(/rdp-date-grid__link[\s\S]{0,200}d\.getDate\(\)/);
  });

  it('cancels the navigation on click, so choosing a day stays a view swap', () => {
    const src = vue('DateGrid');
    const handler = src.slice(src.indexOf('@click='), src.indexOf('@click=') + 400);
    expect(handler).toContain('event.preventDefault()');
    expect(handler).toContain('onSelect?.(d)');
  });

  it('only offers a link for a day that can be chosen', () => {
    const src = vue('DateGrid');
    const cell = src.slice(src.indexOf('<td'), src.indexOf('</td>'));
    // The anchor sits inside the branch that already hides disabled days.
    expect(cell).toMatch(/v-if="!isDisabled\(d\)"[\s\S]*rdp-date-grid__link/);
  });

  const chain: Array<[string, string]> = [
    ['Calendar', 'DateGrid'],
    ['Sidebar', 'Calendar'],
    ['App', 'Sidebar'],
    ['App', 'Calendar'],
  ];

  for (const [parent, child] of chain) {
    it(`${parent} passes hrefFor down to ${child}`, () => {
      const tag = tagOf(vue(parent), child);
      expect(tag).not.toBe('');
      expect(tag).toContain(':hrefFor="hrefFor"');
    });
  }

  it('declares the prop wherever it is forwarded', () => {
    for (const component of ['DateGrid', 'Calendar', 'Sidebar', 'App']) {
      expect(vue(component)).toContain('hrefFor?: (date: Date) => string');
    }
  });

  it('leaves the month picker alone, which selects a month and not a day', () => {
    const tag = tagOf(vue('Calendar'), 'MonthPicker');
    expect(tag).not.toBe('');
    expect(tag).not.toContain('hrefFor');
  });
});
