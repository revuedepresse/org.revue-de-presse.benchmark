import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (relative: string): string =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

// Playwright refuses to run against an image built for another release, and
// says so only when a browser launches — on the host, at dawn, long after the
// version moved. This pins the two together where a test can see them.
describe('the publisher image', () => {
  it('is built for the Playwright release the lockfile resolves', () => {
    const tag = read('../Dockerfile').match(/playwright:v([\d.]+)-/)?.[1];
    const resolved = read('../../pnpm-lock.yaml')
      .match(/\n {6}playwright:\n {8}specifier: [^\n]+\n {8}version: ([\d.]+)/)?.[1];

    expect(tag, 'no playwright image tag found in the Dockerfile').toBeDefined();
    expect(resolved, 'no resolved playwright version found in the lockfile').toBeDefined();
    expect(tag).toBe(resolved);
  });
});
