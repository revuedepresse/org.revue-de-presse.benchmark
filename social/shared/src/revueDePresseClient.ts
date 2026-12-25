// The API client the publishers share: mint a token, ask for a day's top N,
// adapt the Hydra collection into plain records.
//
// It was three copies — one per publisher — of the same token cache, the same
// retry on 401, the same five query parameters and the same field mapping.
// They had already drifted: one named its method for the number it asked for,
// one sliced the answer and the others trusted it, and one spelled the default
// publisher list in the query while the others left it out. A copy per
// publisher is also three places for a change to the API to land, and the
// publications run unattended at dawn.
//
// What stays per publisher is what each actually asks for: how many
// publications, which list, and on which counts they were ranked. Those are
// arguments.

import type { PublisherListId } from '@revue-de-presse/addresses/publisher-lists';
import type { Ranking } from '@revue-de-presse/addresses/rankings';

export class UpstreamError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
    this.name = 'UpstreamError';
  }
}

// One ranked publication, as a publisher needs it. The API answers with more;
// this is the part every publisher reads.
export type Highlight = {
  screenName: string;
  publicationId: string;
  url: string;
  text: string;
  date: string;
};

export type TopQuery = {
  // Omitted for the French media, which is what the API ranks unasked. The
  // site's own proxy omits it the same way, and has since before the API knew
  // the parameter.
  list?: PublisherListId;
  limit?: number;
  // The counts the day is ranked on. Omitted leaves the choice to the API,
  // which is not the same as asking for the end of the day: a publisher that
  // wants yesterday's settled counts has to say so.
  ranking?: Ranking;
};

export const DEFAULT_LIMIT = 3;

export type RevueDePresseClient = {
  fetchTop: (isoDate: string, query?: TopQuery) => Promise<Highlight[]>;
};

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
    const body = (await res.json()) as {
      access_token: string;
      expires_in: number;
      token_type: string;
    };
    if (body.token_type !== 'Bearer' || !body.access_token) {
      throw new UpstreamError(500, 'Malformed token response');
    }
    cached = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  }

  // A minute of margin: a token that expires while the request is in flight
  // costs a retry, and the retry is the only thing standing between a dawn
  // run and no publication at all.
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
    if (query.list !== undefined && query.list !== 'fr') {
      url.searchParams.set('list', query.list);
    }
    if (query.ranking !== undefined) {
      url.searchParams.set('ranking', query.ranking);
    }
    return fetch(url.toString(), {
      headers: { authorization: `Bearer ${token}`, accept: 'application/ld+json' },
    });
  }

  // Sliced to what was asked for: itemsPerPage is a request, and a page that
  // came back longer would otherwise be published in full.
  function adapt(body: HydraCollection, limit: number): Highlight[] {
    const members = (body['hydra:member'] ?? body.member ?? []).slice(0, limit);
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
      // One retry, with a fresh token: the cached one can expire between two
      // runs, and a 401 is what that looks like from here.
      if (res.status === 401) {
        res = await callHighlights(await getToken(true), isoDate, query);
      }
      if (!res.ok) {
        throw new UpstreamError(res.status, `Highlights fetch failed: ${res.status}`);
      }
      return adapt((await res.json()) as HydraCollection, query.limit ?? DEFAULT_LIMIT);
    },
  };
}
