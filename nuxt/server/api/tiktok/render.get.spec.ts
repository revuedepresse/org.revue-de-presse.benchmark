import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

declare const globalThis: any;

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));

import { readFile } from 'node:fs/promises';

beforeEach(() => {
  vi.resetModules();
  vi.mocked(readFile).mockResolvedValue(Buffer.from('mp4-bytes') as any);
  globalThis.useRuntimeConfig = () => ({ tiktokRenderDir: '/renders' });
  globalThis.defineEventHandler = (handler: any) => handler;
  globalThis.createError = (e: any) => Object.assign(new Error(e.statusMessage ?? 'err'), e);
  globalThis.getQuery = () => ({ date: '2026-12-15' });
  globalThis.setHeader = vi.fn();
});

afterEach(() => {
  vi.clearAllMocks();
  delete globalThis.useRuntimeConfig;
  delete globalThis.defineEventHandler;
  delete globalThis.createError;
  delete globalThis.getQuery;
  delete globalThis.setHeader;
});

async function handler() {
  return (await import('./render.get')).default;
}

describe('GET /api/tiktok/render', () => {
  it('serves the rendered video for a date', async () => {
    const body = await (await handler())({} as any);

    expect(vi.mocked(readFile).mock.calls[0][0]).toBe('/renders/2026-12-15.mp4');
    expect(body.toString()).toBe('mp4-bytes');
  });

  it('refuses a date that is not a plain calendar date', async () => {
    globalThis.getQuery = () => ({ date: '../../etc/passwd' });

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 400 });
    expect(readFile).not.toHaveBeenCalled();
  });

  it('answers 404 when no render exists for that date', async () => {
    vi.mocked(readFile).mockRejectedValue(new Error('ENOENT'));

    await expect((await handler())({} as any)).rejects.toMatchObject({ statusCode: 404 });
  });
});
