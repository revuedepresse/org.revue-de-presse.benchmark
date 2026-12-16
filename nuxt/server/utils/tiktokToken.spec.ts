import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

declare const globalThis: any;

type Config = {
  tiktokClientKey?: string;
  tiktokClientSecret?: string;
  tiktokRefreshToken?: string;
};

function stubConfig(config: Config): void {
  globalThis.useRuntimeConfig = () => ({
    tiktokClientKey: 'awh4test',
    tiktokClientSecret: 'secret',
    tiktokRefreshToken: 'rft.test',
    ...config,
  });
}

beforeEach(() => {
  vi.resetModules();
  stubConfig({});
});

afterEach(() => {
  delete globalThis.useRuntimeConfig;
  delete globalThis.$fetch;
});

describe('getTikTokAccessToken', () => {
  it('throws TikTokAuthUnavailable when no refresh token is configured', async () => {
    stubConfig({ tiktokRefreshToken: '' });
    globalThis.$fetch = vi.fn();

    const { getTikTokAccessToken, TikTokAuthUnavailable } = await import('./tiktokToken');

    await expect(getTikTokAccessToken()).rejects.toBeInstanceOf(TikTokAuthUnavailable);
    expect(globalThis.$fetch).not.toHaveBeenCalled();
  });

  it('throws TikTokAuthUnavailable when TikTok rejects the refresh token', async () => {
    globalThis.$fetch = vi.fn().mockResolvedValue({
      error: 'invalid_grant',
      error_description: 'Refresh token is invalid or expired.',
    });

    const { getTikTokAccessToken, TikTokAuthUnavailable } = await import('./tiktokToken');

    await expect(getTikTokAccessToken()).rejects.toBeInstanceOf(TikTokAuthUnavailable);
  });

  it('returns the access token from the refresh exchange', async () => {
    globalThis.$fetch = vi.fn().mockResolvedValue({
      access_token: 'act.granted',
      expires_in: 3600,
      refresh_token: 'rft.rotated',
    });

    const { getTikTokAccessToken } = await import('./tiktokToken');

    await expect(getTikTokAccessToken()).resolves.toBe('act.granted');
  });

  it('reuses the cached token within its lifetime', async () => {
    globalThis.$fetch = vi.fn().mockResolvedValue({
      access_token: 'act.granted',
      expires_in: 3600,
    });

    const { getTikTokAccessToken } = await import('./tiktokToken');

    await getTikTokAccessToken();
    await getTikTokAccessToken();

    expect(globalThis.$fetch).toHaveBeenCalledTimes(1);
  });

  it('refreshes again once the cached token is within 60s of expiry', async () => {
    globalThis.$fetch = vi.fn().mockResolvedValue({
      access_token: 'act.granted',
      expires_in: 30,
    });

    const { getTikTokAccessToken } = await import('./tiktokToken');

    await getTikTokAccessToken();
    await getTikTokAccessToken();

    expect(globalThis.$fetch).toHaveBeenCalledTimes(2);
  });
});
