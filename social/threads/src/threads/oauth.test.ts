import { describe, expect, it } from 'vitest';

import { authorizeUrl, extractCode } from './oauth.ts';

const CALLBACK = 'https://api.revue-de-presse.org/api/threads/oauth/callback';

describe('authorizeUrl', () => {
  it('joins the scopes with a comma, as Threads expects', () => {
    const url = new URL(authorizeUrl({
      appId:       '123',
      redirectUri: CALLBACK,
      scopes:      ['threads_basic', 'threads_content_publish'],
      state:       'st',
    }));

    expect(url.searchParams.get('scope')).toBe('threads_basic,threads_content_publish');
    expect(url.searchParams.get('client_id')).toBe('123');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('redirect_uri')).toBe(CALLBACK);
  });
});

describe('extractCode', () => {
  it('reads the code out of a whole callback URL', () => {
    expect(extractCode(`${CALLBACK}?code=abc&state=xyz`)).toEqual({ code: 'abc', state: 'xyz' });
  });

  it('reads the code out of a query string alone', () => {
    expect(extractCode('?code=abc&state=xyz')).toEqual({ code: 'abc', state: 'xyz' });
  });

  it('accepts a bare code', () => {
    expect(extractCode('abc-123_XYZ')).toEqual({ code: 'abc-123_XYZ' });
  });

  // Threads appends #_ to the redirect. A fragment never reaches the server,
  // but it is in the address bar of whoever copies the URL.
  it('strips the fragment Threads appends', () => {
    expect(extractCode(`${CALLBACK}?code=abc&state=xyz#_`)).toEqual({ code: 'abc', state: 'xyz' });
  });

  it('strips the fragment from a bare code too', () => {
    expect(extractCode('abc#_')).toEqual({ code: 'abc' });
  });

  it('reports a refusal instead of claiming no code was found', () => {
    expect(() => extractCode(`${CALLBACK}?error=access_denied&error_reason=user_denied&error_description=The+user+denied`))
      .toThrow(/access_denied \(user_denied\) — The user denied/);
  });

  it('refuses what holds no code at all', () => {
    expect(() => extractCode('https://example.org/nothing?here=1')).toThrow(/no code found/);
  });
});
