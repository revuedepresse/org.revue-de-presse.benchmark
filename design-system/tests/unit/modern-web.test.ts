import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { styleSheet } from './_styles';

const tokens = () =>
  readFileSync(fileURLToPath(new URL('../../src/tokens/tokens.css', import.meta.url)), 'utf8');

// Two platform defaults that the stylesheet is the only place to set.
describe('viewport-relative heights', () => {
  it('use dynamic viewport units, not static vh', () => {
    // `100vh` is the largest viewport, so a mobile browser whose toolbar is
    // showing crops the bottom of a full-height section and the page jumps as
    // the toolbar retracts. `dvh` tracks the viewport as it actually is.
    expect(styleSheet()).not.toMatch(/:\s*(?:min-|max-)?[0-9.]+vh\b/);
    expect(styleSheet()).toMatch(/[0-9.]+dvh\b/);
  });
});

describe('colour scheme', () => {
  it('is declared, so the browser paints its own UI to match', () => {
    // Without it, scrollbars and form controls are rendered for whichever
    // scheme the OS prefers, which need not be the one the page paints.
    expect(tokens()).toMatch(/color-scheme:\s*light\b/);
  });
});
