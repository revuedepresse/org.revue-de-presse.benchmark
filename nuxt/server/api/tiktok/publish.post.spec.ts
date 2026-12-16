import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

declare const globalThis: any;

vi.mock('node:fs/promises', () => ({
  stat: vi.fn(),
  readFile: vi.fn(),
}));

import { stat, readFile } from 'node:fs/promises';

const CREATOR_INFO = {
  data: {
    creator_nickname: 'Revue de presse',
    creator_avatar_url: null,
    privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'],
    comment_disabled: false,
    duet_disabled: false,
    stitch_disabled: false,
    max_video_post_duration_sec: 600,
  },
};

const VALID_BODY = {
  date: '2026-12-15',
  caption: 'Les titres du jour',
  privacyLevel: 'PUBLIC_TO_EVERYONE',
  disableComment: false,
  disableDuet: false,
  disableStitch: false,
  commercialContent: false,
  yourBrand: false,
  brandedContent: false,
};

function stubPipeline(options: { creatorInfo?: any } = {}): any {
  return vi
    .fn()
    // 1. token mint
    .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
    // 2. creator info
    .mockResolvedValueOnce(options.creatorInfo ?? CREATOR_INFO)
    // 3. direct init
    .mockResolvedValueOnce({
      data: { publish_id: 'v_pub_id.123', upload_url: 'https://upload.example.test/v1' },
    })
    // 4. upload
    .mockResolvedValueOnce({});
}

function setBody(body: unknown): void {
  globalThis.readBody = vi.fn().mockResolvedValue(body);
}

let headers: Record<string, string> = {};

function setHeaders(overrides: Record<string, string | undefined> = {}): void {
  headers = { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' };
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined) delete headers[k];
    else headers[k] = v;
  }
  globalThis.getHeader = (_event: unknown, name: string) => headers[name.toLowerCase()];
}

beforeEach(() => {
  vi.resetModules();
  vi.mocked(stat).mockResolvedValue({ size: 1_048_576 } as any);
  vi.mocked(readFile).mockResolvedValue(Buffer.alloc(8) as any);
  globalThis.useRuntimeConfig = () => ({
    tiktokClientKey: 'awh4test',
    tiktokClientSecret: 'secret',
    tiktokRefreshToken: 'rft.test',
    tiktokRenderDir: '/renders',
  });
  globalThis.defineEventHandler = (handler: any) => handler;
  globalThis.createError = (e: any) => Object.assign(new Error(e.statusMessage ?? 'err'), e);
  setBody(VALID_BODY);
  setHeaders();
});

afterEach(() => {
  vi.clearAllMocks();
  delete globalThis.useRuntimeConfig;
  delete globalThis.defineEventHandler;
  delete globalThis.createError;
  delete globalThis.readBody;
  delete globalThis.getHeader;
  delete globalThis.$fetch;
});

async function handler() {
  return (await import('./publish.post')).default;
}

describe('POST /api/tiktok/publish', () => {
  it('rejects a body with no privacy level', async () => {
    setBody({ ...VALID_BODY, privacyLevel: undefined });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 400 });
    expect(globalThis.$fetch).not.toHaveBeenCalled();
  });

  it('rejects a date that is not a plain calendar date', async () => {
    // The date names a file on disk, so anything else must not reach a path.
    setBody({ ...VALID_BODY, date: '../../etc/passwd' });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 400 });
    expect(globalThis.$fetch).not.toHaveBeenCalled();
  });

  it('rejects a privacy level the creator cannot use', async () => {
    setBody({ ...VALID_BODY, privacyLevel: 'MUTUAL_FOLLOW_FRIENDS' });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 400 });
    expect(globalThis.$fetch).toHaveBeenCalledTimes(2); // token + creator info, never init
  });

  it('rejects branded content sent as SELF_ONLY', async () => {
    setBody({
      ...VALID_BODY,
      privacyLevel: 'SELF_ONLY',
      commercialContent: true,
      brandedContent: true,
    });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: expect.stringMatching(/branded|marque|sponsoris/i),
    });
  });

  it('rejects a date with no rendered video', async () => {
    vi.mocked(stat).mockRejectedValue(Object.assign(new Error('ENOENT'), { code: 'ENOENT' }));
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({
      statusCode: 404,
      statusMessage: expect.stringContaining('2026-12-15'),
    });

    const initCalls = globalThis.$fetch.mock.calls.filter((c: any[]) =>
      String(c[0]).includes('/post/publish/video/init/'),
    );
    expect(initCalls).toHaveLength(0);
  });

  it('forces disableComment when the creator has comments off', async () => {
    globalThis.$fetch = stubPipeline({
      creatorInfo: { data: { ...CREATOR_INFO.data, comment_disabled: true } },
    });

    await (await handler())({} as any);

    const init = globalThis.$fetch.mock.calls.find((c: any[]) =>
      String(c[0]).includes('/post/publish/video/init/'),
    );
    expect(init[1].body.post_info.disable_comment).toBe(true);
  });

  it('sends the operator choices in post_info', async () => {
    setBody({
      ...VALID_BODY,
      privacyLevel: 'SELF_ONLY',
      disableDuet: true,
      commercialContent: true,
      yourBrand: true,
      brandedContent: false,
    });
    globalThis.$fetch = stubPipeline();

    await (await handler())({} as any);

    const init = globalThis.$fetch.mock.calls.find((c: any[]) =>
      String(c[0]).includes('/post/publish/video/init/'),
    );
    expect(init[1].body.post_info).toMatchObject({
      title: 'Les titres du jour',
      privacy_level: 'SELF_ONLY',
      disable_duet: true,
      disable_stitch: false,
      brand_organic_toggle: true,
      brand_content_toggle: false,
    });
  });

  it('returns the publish_id from init', async () => {
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).resolves.toEqual({
      publishId: 'v_pub_id.123',
      mode: 'direct',
    });
  });
});

describe('POST /api/tiktok/publish — upstream HTTP failures', () => {
  // $fetch throws on a non-2xx. Left unwrapped these surface as a 500 with a
  // FetchError string, which tells the operator nothing about whether the
  // post went out.
  function failingAt(step: 'init' | 'upload'): any {
    const error: any = new Error('upstream refused');
    error.statusCode = 500;

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockResolvedValueOnce(CREATOR_INFO);

    if (step === 'init') {
      return fetchMock.mockRejectedValueOnce(error);
    }

    return fetchMock
      .mockResolvedValueOnce({
        data: { publish_id: 'v_pub_id.123', upload_url: 'https://upload.example.test/v1' },
      })
      .mockRejectedValueOnce(error);
  }

  it('answers 502 when TikTok refuses the init over HTTP', async () => {
    globalThis.$fetch = failingAt('init');

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 502 });
  });

  it('answers 502 when the video upload fails', async () => {
    globalThis.$fetch = failingAt('upload');

    await expect((await handler())({} as any)).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: expect.stringMatching(/téléversement|envoi/i),
    });
  });
});

describe('POST /api/tiktok/publish — who is allowed to ask', () => {
  // The dev server holds live credentials, so any page in the operator's
  // browser can reach this route. A form-encoded cross-origin POST needs no
  // CORS preflight, and every gate below passes with string values
  // (`commercialContent === true` is false for the string "true"), so without
  // these two checks a hostile page could publish publicly with its own
  // caption and no human ever seeing the video.
  it('refuses a form-encoded body, the shape that crosses origins without a preflight', async () => {
    setHeaders({ 'content-type': 'application/x-www-form-urlencoded' });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 415 });
    expect(globalThis.$fetch).not.toHaveBeenCalled();
    expect(globalThis.readBody).not.toHaveBeenCalled();
  });

  it('refuses a request a browser marks as cross-site', async () => {
    setHeaders({ 'sec-fetch-site': 'cross-site' });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 403 });
    expect(globalThis.$fetch).not.toHaveBeenCalled();
  });

  it('accepts the studio page itself', async () => {
    setHeaders();
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).resolves.toEqual({
      publishId: 'v_pub_id.123',
      mode: 'direct',
    });
  });
});

describe('POST /api/tiktok/publish — every page rule enforced again', () => {
  it('refuses commercial content with neither kind declared', async () => {
    // canPublish() refuses this in the page; the route has to refuse it too,
    // or a disclosure that discloses nothing reaches TikTok.
    setBody({ ...VALID_BODY, commercialContent: true, yourBrand: false, brandedContent: false });
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: expect.stringMatching(/marque|sponsoris/i),
    });
  });
});

describe('POST /api/tiktok/publish — the scope hint travels', () => {
  it('answers 401 naming the missing scope, as creator-info does', async () => {
    const upstream: any = new Error('[POST] "creator_info/query": 401');
    upstream.statusCode = 401;
    globalThis.$fetch = vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockRejectedValueOnce(upstream);

    await expect((await handler())({} as any)).rejects.toMatchObject({
      statusCode: 401,
      statusMessage: expect.stringContaining('video.publish'),
    });
  });
});

describe('POST /api/tiktok/publish — what TikTok actually said', () => {
  it('carries TikTok’s own error code, not just the HTTP status', async () => {
    // A bare "403" cannot be acted on. TikTok names the reason in the body,
    // and that name is the difference between "wait for the audit" and
    // "fix the request".
    const upstream: any = new Error('[POST] "video/init/": 403');
    upstream.statusCode = 403;
    upstream.data = {
      error: { code: 'spam_risk_too_many_posts', message: 'try again later' },
    };
    globalThis.$fetch = vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockResolvedValueOnce(CREATOR_INFO)
      .mockRejectedValueOnce(upstream);

    await expect((await handler())({} as any)).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: expect.stringContaining('spam_risk_too_many_posts'),
    });
  });
});

describe('POST /api/tiktok/publish — when Direct Post is not yet permitted', () => {
  // TikTok refuses Direct Post from an unaudited app to a public account,
  // and a Business account cannot be made private. The inbox still accepts
  // the video, so the operator gets a draft to finish in the app rather than
  // a dead end — announced, never silently.
  function unaudited(): any {
    const refusal: any = new Error('[POST] "video/init/": 403');
    refusal.statusCode = 403;
    refusal.data = {
      error: { code: 'unaudited_client_can_only_post_to_private_accounts', message: 'x' },
    };

    return vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockResolvedValueOnce(CREATOR_INFO)
      .mockRejectedValueOnce(refusal)
      .mockResolvedValueOnce({
        data: { publish_id: 'v_inbox.9', upload_url: 'https://upload.example.test/i' },
      })
      .mockResolvedValueOnce({});
  }

  it('delivers the video to the inbox and says that is what it did', async () => {
    globalThis.$fetch = unaudited();

    await expect((await handler())({} as any)).resolves.toEqual({
      publishId: 'v_inbox.9',
      mode: 'inbox',
    });
  });

  it('sends no post_info to the inbox, which has nowhere to put it', async () => {
    globalThis.$fetch = unaudited();

    await (await handler())({} as any);

    const inbox = globalThis.$fetch.mock.calls.find((c: any[]) =>
      String(c[0]).includes('/inbox/video/init/'),
    );
    expect(inbox).toBeDefined();
    expect(inbox[1].body.post_info).toBeUndefined();
  });

  it('reports a real Direct Post as a direct one', async () => {
    globalThis.$fetch = stubPipeline();

    await expect((await handler())({} as any)).resolves.toEqual({
      publishId: 'v_pub_id.123',
      mode: 'direct',
    });
  });

  it('does not fall back for a refusal that falling back would not fix', async () => {
    const other: any = new Error('[POST] "video/init/": 403');
    other.statusCode = 403;
    other.data = { error: { code: 'spam_risk_too_many_posts', message: 'x' } };
    globalThis.$fetch = vi
      .fn()
      .mockResolvedValueOnce({ access_token: 'act.granted', expires_in: 3600 })
      .mockResolvedValueOnce(CREATOR_INFO)
      .mockRejectedValueOnce(other);

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 502 });
  });
});
