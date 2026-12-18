import type { Highlight, PublisherList } from './types.ts';

export class UpstreamError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
    this.name = 'UpstreamError';
  }
}

type CachedToken = { value: string; expiresAt: number };

type HydraHighlight = {
  '@id': string;
  publicationId: string;
  screenName: string;
  text: string;
  date: string;
  url: string;
};

type HydraCollection = {
  '@type': string;
  'hydra:member'?: HydraHighlight[];
  member?: HydraHighlight[];
};

/** How many items a video shows, and which list it draws them from. */
export const DEFAULT_LIMIT = 3;

export type TopQuery = {
  list?: PublisherList;
  limit?: number;
};

export type RevueDePresseClient = {
  fetchTop: (isoDate: string, query?: TopQuery) => Promise<Highlight[]>;
};

export function createRevueDePresseClient(opts: {
  baseUrl: string;
  clientSecret: string;
}): RevueDePresseClient {
  let cached: CachedToken | null = null;

  async function mintToken(): Promise<string> {
    const url = new URL('/api/token', opts.baseUrl);
    const auth = 'Basic ' + Buffer.from(':' + opts.clientSecret).toString('base64');
    const res = await fetch(url.toString(), {
      method: 'POST',
      headers: { authorization: auth, accept: 'application/json' },
    });
    if (!res.ok) {
      throw new UpstreamError(res.status, `Token mint failed: ${res.status}`);
    }
    const body = (await res.json()) as { access_token: string; expires_in: number; token_type: string };
    if (body.token_type !== 'Bearer' || !body.access_token) {
      throw new UpstreamError(500, 'Malformed token response');
    }
    cached = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  }

  async function getToken(forceRefresh = false): Promise<string> {
    const now = Date.now();
    if (!forceRefresh && cached && cached.expiresAt - 60_000 > now) {
      return cached.value;
    }
    cached = null;
    return mintToken();
  }

  async function callHighlights(
    token: string,
    isoDate: string,
    query: TopQuery,
  ): Promise<Response> {
    const url = new URL('/api/highlights', opts.baseUrl);
    url.searchParams.set('distinctSources', '1');
    url.searchParams.set('includeRetweets', '0');
    url.searchParams.set('excludeMedia', '1');
    url.searchParams.set('startDate', isoDate);
    url.searchParams.set('endDate', isoDate);
    url.searchParams.set('itemsPerPage', String(query.limit ?? DEFAULT_LIMIT));
    // The French media are what the API ranks when no list is named, and
    // the site's own client omits it the same way.
    if (query.list && query.list !== 'fr') {
      url.searchParams.set('list', query.list);
    }
    return fetch(url.toString(), {
      headers: { authorization: `Bearer ${token}`, accept: 'application/ld+json' },
    });
  }

  function adapt(body: HydraCollection): Highlight[] {
    const members = body['hydra:member'] ?? body.member ?? [];
    return members.map((h) => ({
      screenName: h.screenName,
      publicationId: h.publicationId,
      url: h.url,
      text: h.text,
      date: h.date,
    }));
  }

  return {
    async fetchTop(isoDate: string, query: TopQuery = {}): Promise<Highlight[]> {
      let res = await callHighlights(await getToken(), isoDate, query);
      if (res.status === 401) {
        res = await callHighlights(await getToken(true), isoDate, query);
      }
      if (!res.ok) {
        throw new UpstreamError(res.status, `Highlights fetch failed: ${res.status}`);
      }
      return adapt((await res.json()) as HydraCollection);
    },
  };
}
