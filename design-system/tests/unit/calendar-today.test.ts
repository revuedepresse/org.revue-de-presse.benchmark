import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const vue = (name: string) => readFileSync(join(root, `output/vue/src/components/${name}.vue`), 'utf8');

// Which days the calendar lets you choose is the site's business, not the
// visitor's. These components are rendered on the server and hydrated in the
// browser, and the two do not share a timezone: read the clock here and a
// visitor far enough west sees the latest published day drawn as unavailable,
// while one far enough east can reach a day that was never published.
//
// Each of these ran `new Date()` directly. They now take the day from a prop,
// falling back to the clock only when no day is supplied.
describe('the calendar takes the current day from the app, not the clock', () => {
  const gated: Array<[string, string]> = [
    ['DateGrid', 'isFuture'],
    ['MonthPicker', 'isFuture'],
    ['Calendar', 'nextDayDisabled'],
    ['Calendar', 'nextMonthDisabled'],
    ['App', 'goHome'],
    ['App', 'nextDayDisabled'],
  ];

  for (const [component, fn] of gated) {
    it(`${component}.${fn} reads props.today`, () => {
      const src = vue(component);
      // The definition, not the template's use of it: Mitosis emits getters as
      // `const x = computed(...)` and methods as `function x(...)`, and both
      // names appear in the template above.
      const defined = new RegExp(`(?:const ${fn} = computed\\(|function ${fn}\\()`);
      const match = defined.exec(src);
      expect(match, `no definition of ${fn} in ${component}.vue`).not.toBeNull();
      const body = src.slice(match!.index, match!.index + 600);
      expect(body).toContain('props.today');
    });
  }

  it('no component in the chain still reaches for the clock to gate a day', () => {
    for (const [component] of gated) {
      const src = vue(component);
      // `new Date()` survives only as the fallback and as initial state that
      // props immediately overwrite — never as the sole source for gating.
      const bare = src.match(/= new Date\(\);/g) ?? [];
      const guarded = src.match(/props\.today \? new Date\(props\.today\) : new Date\(\)/g) ?? [];
      expect(
        bare.length,
        `${component}.vue reads the clock in ${bare.length} place(s) with only ${guarded.length} guarded`,
      ).toBeLessThanOrEqual(guarded.length + 1);
    }
  });
});

describe('the current day reaches every component that gates a choice', () => {
  const chain: Array<[string, string]> = [
    ['Sidebar', 'Calendar'],
    ['Calendar', 'DateGrid'],
    ['Calendar', 'MonthPicker'],
    ['App', 'Sidebar'],
    ['App', 'Calendar'],
  ];

  for (const [parent, child] of chain) {
    it(`${parent} passes it to ${child}`, () => {
      const src = vue(parent);
      const open = src.indexOf(`<${child}`);
      expect(open, `${parent}.vue does not render ${child}`).toBeGreaterThan(-1);
      const tag = src.slice(open, src.indexOf('>', open));
      expect(tag).toMatch(/:today=/);
    });
  }
});
