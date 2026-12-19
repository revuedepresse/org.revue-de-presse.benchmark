import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const componentsDir = join(__dirname, '../../output/vue/src/components');

// A JSX {' '} between a text node and the element or binding that follows it
// is dropped by the Vue generator. Where the generator also puts the two on
// one line, nothing is left to separate them and the words render glued.
const GLUED = /[\p{L}\p{N}'’,:;](\{\{|<a\b|<strong\b|<em\b)/u;

describe('emitted components keep their words apart', () => {
  const files = readdirSync(componentsDir).filter((f) => f.endsWith('.vue'));

  it('finds components to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    it(`${file} glues no text to a binding or an inline element`, () => {
      // &nbsp; is a space; it separates perfectly well.
      const src = readFileSync(join(componentsDir, file), 'utf8').replace(/&nbsp;/g, ' ');
      const offenders = src
        .split('\n')
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(({ line }) => GLUED.test(line))
        .map(({ line, n }) => `${file}:${n}: ${line.trim().slice(0, 90)}`);
      expect(offenders).toEqual([]);
    });
  }
});
