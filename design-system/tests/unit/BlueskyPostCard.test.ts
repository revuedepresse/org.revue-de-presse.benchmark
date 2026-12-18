import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { TARGETS } from './_targets';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');

describe('BlueskyPostCard (post-Mitosis emit)', () => {
  for (const { name, ext } of TARGETS) {
    it(`emits a ${name} component`, () => {
      const path = join(root, `output/${name}/src/components/BlueskyPostCard.${ext}`);
      expect(existsSync(path)).toBe(true);
    });
  }
});

describe('BlueskyPostCard — the avatar must not compete with first paint', () => {
  const source = readFileSync(
    join(root, 'output/vue/src/components/BlueskyPostCard.vue'),
    'utf8',
  );

  it('defers the avatar until it is needed', () => {
    expect(source).toMatch(/loading="lazy"/);
  });

  it('decodes the avatar off the main thread', () => {
    expect(source).toMatch(/decoding="async"/);
  });

  it('reserves the avatar box so nothing shifts when it lands', () => {
    expect(source).toMatch(/width="48"/);
    expect(source).toMatch(/height="48"/);
  });
});
