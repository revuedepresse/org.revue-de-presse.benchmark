import { describe, expect, it } from 'vitest';

import { grade, parseArgs } from '../scripts/measure-vitals.mjs';

describe('parseArgs', () => {
  it('measures one deployment when given only a baseline', () => {
    const o = parseArgs(['--baseline', 'https://revue-de-presse.org']);

    expect(o.baseline).toBe('https://revue-de-presse.org');
    expect(o.candidate).toBeUndefined();
  });

  it('defaults to the profile and run count a shift needs to surface', () => {
    const o = parseArgs(['--baseline', 'https://x']);

    // An intermittent shift needs repetition; one run proves nothing.
    expect(o.runs).toBe(6);
    expect(o.profile).toBe('mobile');
    expect(o.throttle).toBe(true);
    expect(o.path).toBe('/');
  });

  it('takes any page of the site, not just the home page', () => {
    expect(parseArgs(['--baseline', 'https://x', '--path', '/sources']).path).toBe('/sources');
  });

  it('can attach to a real device and can drop throttling', () => {
    const o = parseArgs(['--baseline', 'https://x', '--cdp', 'http://127.0.0.1:9333', '--no-throttle']);

    expect(o.cdp).toBe('http://127.0.0.1:9333');
    expect(o.throttle).toBe(false);
  });
});

describe('grade', () => {
  it.each([
    ['cls', 0.05, 'GOOD'],
    ['cls', 0.0362, 'GOOD'],
    ['cls', 0.2, 'needs work'],
    ['cls', 0.3, 'POOR'],
    ['lcp', 768, 'GOOD'],
    ['fcp', 2600, 'needs work'],
    ['inp', 80, 'GOOD'],
    ['inp', 600, 'POOR'],
  ])('puts %s %s in the %s band', (metric, value, expected) => {
    expect(grade(String(metric), Number(value))).toBe(expected);
  });
});
