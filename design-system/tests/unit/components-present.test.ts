import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const componentsDir = join(__dirname, '../../src/components');

// One file replaces the thirty that each asserted a single component had been
// emitted. There is no emit step left to assert, so what is worth checking is
// that every component is a single-file component the build can resolve.
describe('components', () => {
  const files = readdirSync(componentsDir).filter((f) => f.endsWith('.vue'));

  it('are all single-file components', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const src = readFileSync(join(componentsDir, file), 'utf8');
      expect(src, file).toContain('<template>');
    }
  });

  it('are the only component sources in the directory', () => {
    const strays = readdirSync(componentsDir).filter(
      (f) => !f.endsWith('.vue') && f !== 'CONVENTIONS.md',
    );
    expect(strays, `unexpected file(s): ${strays.join(', ')}`).toEqual([]);
  });
});
