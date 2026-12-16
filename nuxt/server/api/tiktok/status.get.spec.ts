import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

declare const globalThis: any;

function stubFetch(statusPayload: any): any {
  return vi
    .fn()
    .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
    .mockResolvedValueOnce(statusPayload);
}

function setQuery(query: Record<string, string>): void {
  globalThis.getQuery = () => query;
}

beforeEach(() => {
  vi.resetModules();
  globalThis.useRuntimeConfig = () => ({
    tiktokClientKey: 'awh4test',
    tiktokClientSecret: 'secret',
    tiktokRefreshToken: 'rft.test',
  });
  globalThis.defineEventHandler = (handler: any) => handler;
  globalThis.createError = (e: any) => Object.assign(new Error(e.statusMessage ?? 'err'), e);
  setQuery({ publishId: 'v_pub_id.123' });
});

afterEach(() => {
  delete globalThis.useRuntimeConfig;
  delete globalThis.defineEventHandler;
  delete globalThis.createError;
  delete globalThis.getQuery;
  delete globalThis.$fetch;
});

async function handler() {
  return (await import('./status.get')).default;
}

describe('GET /api/tiktok/status', () => {
  it('requires a publishId', async () => {
    setQuery({});
    globalThis.$fetch = stubFetch({ data: { status: 'PROCESSING_UPLOAD' } });

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 400 });
    expect(globalThis.$fetch).not.toHaveBeenCalled();
  });

  it('returns the status TikTok reports', async () => {
    globalThis.$fetch = stubFetch({ data: { status: 'PROCESSING_UPLOAD' } });

    await expect((await handler())({} as any)).resolves.toEqual({ status: 'PROCESSING_UPLOAD' });
  });

  it('surfaces fail_reason when publishing failed', async () => {
    globalThis.$fetch = stubFetch({
      data: { status: 'FAILED', fail_reason: 'video_pull_failed' },
    });

    await expect((await handler())({} as any)).resolves.toMatchObject({
      status: 'FAILED',
      failReason: 'video_pull_failed',
    });
  });

  it('returns publicaly_available_post_id as postIds', async () => {
    // TikTok's own spelling of the field; the app does not repeat it.
    globalThis.$fetch = stubFetch({
      data: {
        status: 'PUBLISH_COMPLETE',
        publicaly_available_post_id: ['7301234567890123456'],
      },
    });

    await expect((await handler())({} as any)).resolves.toMatchObject({
      status: 'PUBLISH_COMPLETE',
      postIds: ['7301234567890123456'],
    });
  });
});

describe('GET /api/tiktok/status — upstream HTTP failures', () => {
  // A 40-attempt poll runs for two minutes. One non-2xx in the middle must
  // not read as "the post failed": the post is already accepted.
  it('answers 502, not a bare FetchError, when status/fetch refuses', async () => {
    const upstream: any = new Error('[POST] "status/fetch": 503');
    upstream.statusCode = 503;
    globalThis.$fetch = vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockRejectedValueOnce(upstream);

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 502 });
  });
});

describe('GET /api/tiktok/status — enough to tell a stall from a failure', () => {
  it('reports how many bytes TikTok has, so a stuck upload is distinguishable', async () => {
    // PROCESSING_UPLOAD alone cannot say whether the bytes arrived. With
    // uploaded_bytes, a stall on TikTok's side is one query away instead of
    // a throwaway script.
    globalThis.$fetch = vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockResolvedValueOnce({
        data: { status: 'PROCESSING_UPLOAD', uploaded_bytes: 9092699 },
      });

    const result = await (await handler())({} as any);

    expect(result).toMatchObject({ status: 'PROCESSING_UPLOAD', uploadedBytes: 9092699 });
  });
});
