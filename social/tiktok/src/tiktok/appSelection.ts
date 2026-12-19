
export const TIKTOK_APPS = ['production', 'sandbox'] as const;

export type TikTokApp = (typeof TIKTOK_APPS)[number];

export const DEFAULT_TIKTOK_APP: TikTokApp = 'production';

export const CREDENTIAL_KEYS = [
  'TIKTOK_CLIENT_KEY',
  'TIKTOK_CLIENT_SECRET',
  'TIKTOK_REFRESH_TOKEN',
] as const;

export type CredentialKey = (typeof CREDENTIAL_KEYS)[number];

export function variableNameFor(key: CredentialKey, app: TikTokApp): string {
  return app === 'sandbox' ? `${key}_SANDBOX` : key;
}

export function parseApp(value: string | undefined): TikTokApp {
  if (value === undefined || value === '') {
    return DEFAULT_TIKTOK_APP;
  }

  const found = TIKTOK_APPS.find((app) => app === value);
  if (found === undefined) {
    throw new Error(
      `TIKTOK_APP must be one of ${TIKTOK_APPS.join(', ')}; got "${value}"`,
    );
  }

  return found;
}

export type EnvSource = Record<string, string | undefined>;

export function withSelectedApp(source: EnvSource): EnvSource & { TIKTOK_APP: TikTokApp } {
  const app = parseApp(source.TIKTOK_APP);

  const selected: EnvSource = { ...source };

  for (const key of CREDENTIAL_KEYS) {
    const name = variableNameFor(key, app);
    selected[key] = source[name];
  }

  return { ...selected, TIKTOK_APP: app };
}
