import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

declare const globalThis: any;

vi.mock('node:fs/promises', () => ({ readdir: vi.fn() }));

import { readdir } from 'node:fs/promises';

beforeEach(() => {
  vi.resetModules();
  globalThis.useRuntimeConfig = () => ({ tiktokRenderDir: '/renders' });
  globalThis.defineEventHandler = (handler: any) => handler;
});

afterEach(() => {
  vi.clearAllMocks();
  delete globalThis.useRuntimeConfig;
  delete globalThis.defineEventHandler;
});

async function handler() {
  return (await import('./renders.get')).default;
}

describe('GET /api/tiktok/renders', () => {
  it('lists the days that have a render, newest first', async () => {
    vi.mocked(readdir).mockResolvedValue(['2026-12-10.mp4', '2026-12-12.mp4'] as any);

    await expect((await handler())({} as any)).resolves.toEqual({
      dates: ['2026-12-12', '2026-12-10'],
    });
  });

  it('ignores variant renders the publish route would never find', async () => {
    // publish.post.ts opens `<date>.mp4` exactly; offering -framed or -sound
    // would offer a day it cannot post.
    vi.mocked(readdir).mockResolvedValue([
      '2026-12-12.mp4',
      '2026-12-12-framed.mp4',
      '2026-12-12-sound.mp4',
      'notes.txt',
      'audit',
    ] as any);

    await expect((await handler())({} as any)).resolves.toEqual({ dates: ['2026-12-12'] });
  });

  it('reports no days rather than failing when the directory is absent', async () => {
    vi.mocked(readdir).mockRejectedValue(Object.assign(new Error('ENOENT'), { code: 'ENOENT' }));

    await expect((await handler())({} as any)).resolves.toEqual({ dates: [] });
  });
});
