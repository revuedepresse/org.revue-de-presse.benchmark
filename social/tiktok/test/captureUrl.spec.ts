import { describe, expect, it } from 'vitest';
import { captureUrlFor } from '../src/render/captureUrl.ts';

describe('captureUrlFor', () => {
  it('leaves the French media address alone, as it has always been', () => {
    expect(captureUrlFor('https://revue-de-presse.org', '2026-12-15', 'fr')).toBe(
      'https://revue-de-presse.org/2026-12-15',
    );
  });

  it('selects another list the way the site does, with ?liste=', () => {
    expect(captureUrlFor('https://revue-de-presse.org', '2026-12-15', 'coop-medias')).toBe(
      'https://revue-de-presse.org/2026-12-15?liste=coop-medias',
    );
  });

  it('does not double the separator when the base carries a trailing slash', () => {
    expect(captureUrlFor('https://revue-de-presse.org/', '2026-12-15', 'fr')).toBe(
      'https://revue-de-presse.org/2026-12-15',
    );
  });
});
