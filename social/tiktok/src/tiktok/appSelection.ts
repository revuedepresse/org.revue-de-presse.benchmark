// Which registered TikTok application a run acts as.
//
// An app that has not passed TikTok's audit cannot post publicly, so the
// way to exercise the integration before then is a sandbox -- which TikTok
// models as a separate application, with its own client key, its own
// secret, and its own list of accounts allowed to authorise it. Two apps
// means two credential sets, and the one a run uses has to be a decision
// rather than whatever happens to be in the file.
//
// The refresh token is why this is worth more than a swap of two values.
// A refresh token belongs to the app that issued it: a sandbox token
// presented by the production app fails at refresh time, with an error
// that does not mention the app. Keeping the token under the same suffix
// as the credentials that minted it makes that confusion impossible,
// rather than merely unlikely.

export const TIKTOK_APPS = ['production', 'sandbox'] as const;

export type TikTokApp = (typeof TIKTOK_APPS)[number];

export const DEFAULT_TIKTOK_APP: TikTokApp = 'production';

// The three variables that differ between the two applications. Everything
// else -- the capture URL, the API credentials, the publish mode -- is a
// property of this worker, not of the app it posts through.
export const CREDENTIAL_KEYS = [
  'TIKTOK_CLIENT_KEY',
  'TIKTOK_CLIENT_SECRET',
  'TIKTOK_REFRESH_TOKEN',
] as const;

export type CredentialKey = (typeof CREDENTIAL_KEYS)[number];

// Production keeps the unsuffixed names, so a file that predates the
// sandbox keeps working untouched and the common case stays the short one.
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

// Returns the source with the selected app's credentials under the
// canonical names, so that everything downstream -- the schema, the token
// refresh, the publisher -- goes on reading TIKTOK_CLIENT_KEY and knows
// nothing about which app it belongs to. One decision, made once, in one
// place.
export function withSelectedApp(source: EnvSource): EnvSource & { TIKTOK_APP: TikTokApp } {
  const app = parseApp(source.TIKTOK_APP);

  const selected: EnvSource = { ...source };

  for (const key of CREDENTIAL_KEYS) {
    const name = variableNameFor(key, app);
    // An absent suffixed variable resolves to undefined rather than
    // falling back to the production value: a sandbox run that silently
    // authorised as production would be the exact failure this exists to
    // prevent.
    selected[key] = source[name];
  }

  return { ...selected, TIKTOK_APP: app };
}
