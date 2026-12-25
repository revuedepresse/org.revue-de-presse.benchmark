import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { DEFAULT_RANKING } from '@revue-de-presse/addresses/rankings';
import { createRevueDePresseClient } from '../src/revueDePresseClient.ts';

describe('the ranking a publisher asks the API for', () => {
  it('is the end of the day', () => {
    expect(DEFAULT_RANKING).toBe('end-of-day');
  });
});

describe('a run that names no ranking of its own', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (input: string) =>
      String(input).includes('/api/token')
        ? new Response(
            JSON.stringify({ access_token: 'tok', token_type: 'Bearer', expires_in: 3600 }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        : new Response(JSON.stringify({ 'hydra:member': [] }), {
            status: 200,
            headers: { 'content-type': 'application/ld+json' },
          }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('asks for the default rather than leaving the choice to the API', async () => {
    const client = createRevueDePresseClient({
      baseUrl: 'https://api.invalid',
      clientSecret: 'apisec',
    });
    await client.fetchTop('2026-05-21');

    const url = new URL(String(fetchMock.mock.calls[1][0]));
    expect(url.searchParams.get('ranking')).toBe(DEFAULT_RANKING);
  });
});
