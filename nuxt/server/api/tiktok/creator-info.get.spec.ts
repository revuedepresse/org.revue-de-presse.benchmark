import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

declare const globalThis: any;

const TIKTOK_PAYLOAD = {
  data: {
    creator_nickname: 'Revue de presse',
    creator_avatar_url: 'https://cdn.example.test/avatar.jpg',
    creator_username: 'revue_2_presse',
    privacy_level_options: ['PUBLIC_TO_EVERYONE', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'],
    comment_disabled: false,
    duet_disabled: true,
    stitch_disabled: true,
    max_video_post_duration_sec: 600,
  },
};

beforeEach(() => {
  vi.resetModules();
  globalThis.useRuntimeConfig = () => ({
    tiktokClientKey: 'awh4test',
    tiktokClientSecret: 'secret',
    tiktokRefreshToken: 'rft.test',
  });
  globalThis.defineEventHandler = (handler: any) => handler;
  globalThis.createError = (e: any) => Object.assign(new Error(e.statusMessage ?? 'err'), e);
});

afterEach(() => {
  delete globalThis.useRuntimeConfig;
  delete globalThis.defineEventHandler;
  delete globalThis.createError;
  delete globalThis.$fetch;
});

// Both the token mint and the creator-info query go through $fetch; the mint
// is always first, so the queue mirrors that order.
function stubFetch(creatorInfoResult: any): any {
  return vi
    .fn()
    .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
    .mockImplementationOnce(() =>
      creatorInfoResult instanceof Error
        ? Promise.reject(creatorInfoResult)
        : Promise.resolve(creatorInfoResult),
    );
}

describe('GET /api/tiktok/creator-info', () => {
  it('maps the TikTok payload onto CreatorInfo', async () => {
    globalThis.$fetch = stubFetch(TIKTOK_PAYLOAD);

    const handler = (await import('./creator-info.get')).default;
    const info = await handler({} as any);

    expect(info).toEqual({
      nickname: 'Revue de presse',
      username: 'revue_2_presse',
      avatarUrl: 'https://cdn.example.test/avatar.jpg',
      privacyLevelOptions: ['PUBLIC_TO_EVERYONE', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'],
      commentDisabled: false,
      duetDisabled: true,
      stitchDisabled: true,
      maxVideoPostDurationSec: 600,
    });
  });

  it('passes through only the privacy levels TikTok returned', async () => {
    globalThis.$fetch = stubFetch({
      data: {
        ...TIKTOK_PAYLOAD.data,
        privacy_level_options: ['FOLLOWER_OF_CREATOR', 'SELF_ONLY'],
      },
    });

    const handler = (await import('./creator-info.get')).default;
    const info = await handler({} as any);

    expect(info.privacyLevelOptions).toEqual(['FOLLOWER_OF_CREATOR', 'SELF_ONLY']);
    expect(info.privacyLevelOptions).not.toContain('PUBLIC_TO_EVERYONE');
  });

  it('drops a privacy level the app cannot render', async () => {
    globalThis.$fetch = stubFetch({
      data: {
        ...TIKTOK_PAYLOAD.data,
        privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SOMETHING_NEW'],
      },
    });

    const handler = (await import('./creator-info.get')).default;
    const info = await handler({} as any);

    expect(info.privacyLevelOptions).toEqual(['PUBLIC_TO_EVERYONE']);
  });

  it('answers 401 when the refresh token is unusable', async () => {
    globalThis.useRuntimeConfig = () => ({
      tiktokClientKey: 'awh4test',
      tiktokClientSecret: 'secret',
      tiktokRefreshToken: '',
    });
    globalThis.$fetch = vi.fn();

    const handler = (await import('./creator-info.get')).default;

    await expect(handler({} as any)).rejects.toMatchObject({
      statusCode: 401,
      statusMessage: expect.stringContaining('tiktok-bootstrap'),
    });
  });

  it('answers 502 when TikTok returns an error object', async () => {
    globalThis.$fetch = stubFetch({
      data: {},
      error: { code: 'spam_risk_too_many_posts', message: 'too many posts' },
    });

    const handler = (await import('./creator-info.get')).default;

    await expect(handler({} as any)).rejects.toMatchObject({ statusCode: 502 });
  });
});

describe('GET /api/tiktok/creator-info — upstream HTTP failures', () => {
  // $fetch throws on a non-2xx, so these never reach the `error` object the
  // tests above cover. An operator who sees the raw FetchError learns
  // nothing; these are the messages that tell them what to do.
  function rejectCreatorInfo(status: number): any {
    const error: any = new Error(`[POST] "creator_info/query": ${status}`);
    error.statusCode = status;
    return vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockRejectedValueOnce(error);
  }

  it('answers 401 naming the missing scope when TikTok rejects the token', async () => {
    globalThis.$fetch = rejectCreatorInfo(401);

    const handler = (await import('./creator-info.get')).default;

    await expect(handler({} as any)).rejects.toMatchObject({
      statusCode: 401,
      statusMessage: expect.stringContaining('video.publish'),
    });
  });

  it('answers 502 when TikTok fails for another reason', async () => {
    globalThis.$fetch = rejectCreatorInfo(503);

    const handler = (await import('./creator-info.get')).default;

    await expect(handler({} as any)).rejects.toMatchObject({ statusCode: 502 });
  });
});
