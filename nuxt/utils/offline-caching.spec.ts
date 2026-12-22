import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (path: string): string => readFileSync(join(here, '..', path), 'utf8');

const config = read('nuxt.config.ts');
const avatars = [...read('../design-system/src/utils/sources.ts').matchAll(/avatar:\s*'([^']+)'/g)].map(
  (match) => match[1]!,
);

const ruleFor = (cacheName: string): string => {
  const at = config.indexOf(`cacheName: '${cacheName}'`);
  expect(at, `no runtime caching rule named ${cacheName}`).toBeGreaterThan(-1);

  const opens = config.lastIndexOf('{', config.lastIndexOf('urlPattern', at));
  let depth = 0;
  for (let i = opens; i < config.length; i += 1) {
    if (config[i] === '{') depth += 1;
    if (config[i] === '}') depth -= 1;
    if (depth === 0) return config.slice(opens, i + 1);
  }

  throw new Error(`unterminated rule for ${cacheName}`);
};

describe('what the worker keeps of another origin', () => {
  it('has avatars to keep in the first place', () => {
    expect(avatars.length).toBeGreaterThan(5);
  });

  it('matches every avatar the sources page names', () => {
    const rule = ruleFor('rdp-avatars');
    const pattern = /urlPattern:\s*(\/(?:\\.|[^/\\])+\/)/.exec(rule)?.[1];

    expect(pattern, `no urlPattern in: ${rule}`).toBeDefined();

    const body = pattern!.slice(1, -1);
    const unmatched = avatars.filter((url) => !new RegExp(body).test(url));

    expect(unmatched, `avatars no rule would keep: ${unmatched.slice(0, 2).join(', ')}`).toEqual([]);
  });

  it('serves them from what it kept, and keeps an opaque answer', () => {
    const rule = ruleFor('rdp-avatars');

    // Another origin may answer without CORS, and such a response reports
    // status 0: refusing it would cache nothing at all.
    expect(rule).toMatch(/handler:\s*'CacheFirst'/);
    expect(rule).toMatch(/statuses:\s*\[\s*0\s*,\s*200\s*\]/);
    // Every publisher the sources page names has to fit, or browsing a few
    // days turns the cache over and the oldest avatars go missing again.
    const cap = Number(/maxEntries:\s*(\d+)/.exec(rule)?.[1]);

    expect(cap).toBeGreaterThanOrEqual(avatars.length);
  });
});

describe('what the worker keeps of our own build', () => {
  // The app that a launcher installed reads its manifest like any other
  // address. Left out of the precache it is simply absent once the network
  // is, which is how an installed app loses its own name and icons.
  it('keeps the manifest it is installed from', () => {
    const globs = /globPatterns:\s*\[([^\]]*)\]/.exec(config)?.[1] ?? '';
    const manifest = readdirSync(join(here, '..', 'public')).find((name) => name.endsWith('.webmanifest'));

    expect(manifest, 'no manifest in public/').toBeDefined();
    expect(globs).toMatch(/webmanifest/);
  });
});
