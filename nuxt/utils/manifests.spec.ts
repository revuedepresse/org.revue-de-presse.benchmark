import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (path: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const webManifest = read('../public/manifest.webmanifest');
const twaManifest = read('../twa-manifest.json');

const ORIGIN = 'https://revue-de-presse.org';
describe('launcher shortcuts', () => {
  // One shortcut per list. The two beyond the French media were held back
  // while those lists were still behind ?apercu=1; they are public now, and
  // each has an address of its own that opens it directly.
  it('open each list from the installed web app', () => {
    expect(webManifest.shortcuts.map((s: { url: string }) => s.url)).toEqual([
      '/',
      '/?liste=coop-medias',
      '/?liste=fr-coop-medias',
    ]);
    for (const shortcut of webManifest.shortcuts) {
      // Android launcher limits: long label up to 25 characters, short label up to 10.
      expect(shortcut.name.length).toBeLessThanOrEqual(25);
      expect(shortcut.short_name.length).toBeLessThanOrEqual(10);
      expect(shortcut.icons[0]).toMatchObject({ sizes: '96x96', type: 'image/png' });
    }
  });

  it('are the same in the Android app as in the web manifest', () => {
    expect(
      twaManifest.shortcuts.map((s: { name: string; shortName: string; url: string; chosenIconUrl: string }) => ({
        name: s.name,
        short_name: s.shortName,
        url: s.url,
        icon: s.chosenIconUrl,
      })),
    ).toEqual(
      webManifest.shortcuts.map((s: { name: string; short_name: string; url: string; icons: { src: string }[] }) => ({
        name: s.name,
        short_name: s.short_name,
        url: ORIGIN + s.url,
        icon: ORIGIN + s.icons[0]?.src,
      })),
    );
  });
});

describe('Android app version', () => {
  // Three fields carry it, and Play rejects an upload whose code does not
  // exceed the last one. The bump before this left appVersion behind.
  it('moves to 29, the version of the bundle built for Play', () => {
    expect(twaManifest.appVersionCode).toBe(29);
    expect(twaManifest.appVersionName).toBe('29');
    expect(twaManifest.appVersion).toBe('29');
  });

  it('carries the same number in all three fields', () => {
    expect(String(twaManifest.appVersionCode)).toBe(twaManifest.appVersionName);
    expect(twaManifest.appVersion).toBe(twaManifest.appVersionName);
  });

  // Play's automatic protection (the integrity check it adds to the uploaded
  // bundle) refuses anything below 24, so the floor is Android 7.0 Nougat.
  it('keeps the minimum SDK at the floor Play automatic protection requires', () => {
    expect(twaManifest.minSdkVersion).toBeGreaterThanOrEqual(24);
  });
});

describe('splash screen', () => {
  // The splash shows the icon on background_color, then the page paints its
  // own background. When the two differ the handoff flashes — visible only
  // to installed and Android users, and invisible to every layout metric.
  const pageBackground = readFileSync(
    fileURLToPath(new URL('../../design-system/src/tokens/tokens.css', import.meta.url)),
    'utf8',
  ).match(/--color-taupe-grey:\s*(#[0-9a-f]{6})/i)?.[1];

  it('hands over to the page without a flash', () => {
    expect(pageBackground).toBeDefined();
    expect(webManifest.background_color).toBe(pageBackground);
  });

  // bubblewrap rewrites twa-manifest.json on every build and uppercases the
  // hex it finds there, so these compare case-blind.
  it('is the same colour in the Android app', () => {
    expect(twaManifest.backgroundColor.toLowerCase()).toBe(
      webManifest.background_color.toLowerCase(),
    );
  });

  it('keeps the brand colour on the toolbar, which is not the splash', () => {
    expect(webManifest.theme_color).toBe('#006663');
    expect(twaManifest.themeColor.toLowerCase()).toBe(webManifest.theme_color.toLowerCase());
  });
});
