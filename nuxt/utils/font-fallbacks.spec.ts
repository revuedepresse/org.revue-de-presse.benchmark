import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const appVue = read('../app.vue');
const components = read('../../design-system/src/styles/components.css');

/**
 * Each web font, the local face whose metrics stand in for it, and that
 * font's x-height as a fraction of the em — the aspect font-size-adjust
 * equalises, measured from the shipped faces.
 */
const PAIRS = [
  { web: 'Signika', fallback: 'Signika Fallback', aspect: '0.502' },
  { web: 'Roboto', fallback: 'Roboto Fallback', aspect: '0.5176' },
] as const;

describe('metric-matched fallback faces', () => {
  it.each(PAIRS)('declares one for $web', ({ fallback }) => {
    const face = appVue.match(
      new RegExp(`@font-face\\s*\\{[^}]*font-family:\\s*'${fallback}'[^}]*\\}`, 's'),
    );

    expect(face, `no @font-face for ${fallback}`).not.toBeNull();
    // Without these the fallback renders at its own metrics and the swap
    // reflows exactly as it did before.
    expect(face![0]).toMatch(/size-adjust:/);
    expect(face![0]).toMatch(/ascent-override:/);
    expect(face![0]).toMatch(/descent-override:/);
  });

  it.each(PAIRS)('names $fallback wherever $web is used', ({ web, fallback }) => {
    const stacks = [
      ...appVue.matchAll(/font-family:([^;}]+)[;}]/g),
      ...components.matchAll(/font-family:([^;}]+)[;}]/g),
    ]
      .map((m) => (m[1] ?? '').trim())
      .filter((stack) => new RegExp(`(^|[\\s'"(,])${web}([\\s'",)]|$)`).test(stack))
      .filter((stack) => !new RegExp(`^'?${web}( Fallback)?'?$`).test(stack));

    expect(stacks.length, `no stack uses ${web}`).toBeGreaterThan(0);
    for (const stack of stacks) {
      expect(stack, `stack without its fallback: ${stack}`).toContain(fallback);
    }
  });
});

describe('font-size-adjust', () => {
  // local() fails on Android, so the fallback faces above are inert there.
  // font-size-adjust needs no local() and reaches that path too.
  it.each(PAIRS)('is set to $web\'s own aspect wherever it is used', ({ web, aspect }) => {
    const rules = [...appVue.matchAll(/\{[^{}]*\}/g), ...components.matchAll(/\{[^{}]*\}/g)]
      .map((m) => m[0])
      .filter((rule) => new RegExp(`font-family:\\s*${web},`).test(rule));

    expect(rules.length, `no rule sets a ${web} stack`).toBeGreaterThan(0);
    for (const rule of rules) {
      expect(rule, `${web} stack without font-size-adjust: ${rule.slice(0, 90)}`).toContain(
        `font-size-adjust: ${aspect}`,
      );
    }
  });
});
