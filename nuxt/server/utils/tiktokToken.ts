import { TIKTOK_ENDPOINTS } from './tiktok';

// Access tokens for the studio routes, minted from the long-lived refresh
// token the bootstrap persisted. Mirrors apiToken.ts: cached in module scope,
// renewed a minute before expiry, one in-flight mint shared by concurrent
// callers.
//
// The refresh token is the one credential the operator can invalidate by
// doing nothing (TikTok expires it), so an unusable one is a named failure
// rather than a generic one: the routes turn it into a 401 that tells the
// operator to run the bootstrap again, instead of a 500 that tells them
// nothing.

type CachedToken = { value: string; expiresAt: number };

let cached: CachedToken | null = null;
let inFlight: Promise<CachedToken> | null = null;

const REFRESH_LEAD_MS = 60_000;

export class TikTokAuthUnavailable extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TikTokAuthUnavailable';
  }
}

export async function getTikTokAccessToken(): Promise<string> {
  const now = Date.now();
  if (cached && cached.expiresAt - REFRESH_LEAD_MS > now) {
    return cached.value;
  }
  if (inFlight) {
    return (await inFlight).value;
  }

  inFlight = mintToken().finally(() => {
    inFlight = null;
  });
  cached = await inFlight;
  return cached.value;
}

// Test-only hook to clear module state between specs.
export function __resetTikTokTokenForTesting(): void {
  cached = null;
  inFlight = null;
}

type RefreshResponse = {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

async function mintToken(): Promise<CachedToken> {
  // Provided by Nitro at runtime; under test, stubbed on globalThis.
  const config = useRuntimeConfig();
  const clientKey = config.tiktokClientKey as string;
  const clientSecret = config.tiktokClientSecret as string;
  const refreshToken = config.tiktokRefreshToken as string;

  if (!clientKey || !clientSecret || !refreshToken) {
    throw new TikTokAuthUnavailable(
      'TikTok credentials are not configured; run `make tiktok-bootstrap` and set NUXT_TIKTOK_*',
    );
  }

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  let response: RefreshResponse;
  try {
    // Provided by Nitro at runtime; under test, stubbed on globalThis.
    response = await $fetch<RefreshResponse>(TIKTOK_ENDPOINTS.oauthToken, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  } catch (error) {
    // TikTok answers a dead refresh token with 400, and $fetch throws on a
    // non-2xx. Left unwrapped this reaches the page as "Bad Request" — the
    // one message that must mention the bootstrap instead.
    throw new TikTokAuthUnavailable(
      `TikTok refused the refresh token (${(error as Error).message}); run \`make tiktok-bootstrap\` again`,
    );
  }

  if (response.error || !response.access_token) {
    throw new TikTokAuthUnavailable(
      `TikTok refused the refresh token (${response.error ?? 'no access_token'}); run \`make tiktok-bootstrap\` again`,
    );
  }

  const lifetimeMs = (response.expires_in ?? 0) * 1000;

  return { value: response.access_token, expiresAt: Date.now() + lifetimeMs };
}
