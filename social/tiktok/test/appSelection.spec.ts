import { describe, expect, it } from 'vitest';

import {
  DEFAULT_TIKTOK_APP,
  parseApp,
  variableNameFor,
  withSelectedApp,
} from '../src/tiktok/appSelection.ts';

describe('parseApp', () => {
  it('defaults to production, so a file that predates the sandbox still works', () => {
    expect(parseApp(undefined)).toBe('production');
    expect(parseApp('')).toBe(DEFAULT_TIKTOK_APP);
  });

  it('accepts the sandbox', () => {
    expect(parseApp('sandbox')).toBe('sandbox');
  });

  // A typo that fell through to production would authorise the wrong
  // application, and the only sign would be a refresh token that fails
  // weeks later under an error naming neither app.
  it('refuses anything else rather than falling back', () => {
    expect(() => parseApp('Sandbox')).toThrow(/TIKTOK_APP/);
    expect(() => parseApp('staging')).toThrow(/production, sandbox/);
  });
});

describe('variableNameFor', () => {
  it('leaves production on the unsuffixed names', () => {
    expect(variableNameFor('TIKTOK_CLIENT_KEY', 'production')).toBe('TIKTOK_CLIENT_KEY');
  });

  it('suffixes every credential for the sandbox, the token included', () => {
    expect(variableNameFor('TIKTOK_CLIENT_KEY', 'sandbox')).toBe('TIKTOK_CLIENT_KEY_SANDBOX');
    expect(variableNameFor('TIKTOK_CLIENT_SECRET', 'sandbox')).toBe('TIKTOK_CLIENT_SECRET_SANDBOX');
    expect(variableNameFor('TIKTOK_REFRESH_TOKEN', 'sandbox')).toBe('TIKTOK_REFRESH_TOKEN_SANDBOX');
  });
});

describe('withSelectedApp', () => {
  const both = {
    TIKTOK_CLIENT_KEY: 'prod-key',
    TIKTOK_CLIENT_SECRET: 'prod-secret',
    TIKTOK_REFRESH_TOKEN: 'prod-token',
    TIKTOK_CLIENT_KEY_SANDBOX: 'sbaw-key',
    TIKTOK_CLIENT_SECRET_SANDBOX: 'sbaw-secret',
    TIKTOK_REFRESH_TOKEN_SANDBOX: 'sbaw-token',
  };

  it('reads the production set by default', () => {
    const selected = withSelectedApp(both);

    expect(selected.TIKTOK_APP).toBe('production');
    expect(selected.TIKTOK_CLIENT_KEY).toBe('prod-key');
    expect(selected.TIKTOK_REFRESH_TOKEN).toBe('prod-token');
  });

  it('reads the sandbox set under the canonical names', () => {
    const selected = withSelectedApp({ ...both, TIKTOK_APP: 'sandbox' });

    expect(selected.TIKTOK_APP).toBe('sandbox');
    expect(selected.TIKTOK_CLIENT_KEY).toBe('sbaw-key');
    expect(selected.TIKTOK_CLIENT_SECRET).toBe('sbaw-secret');
    expect(selected.TIKTOK_REFRESH_TOKEN).toBe('sbaw-token');
  });

  // The failure this module exists to prevent: a sandbox run that quietly
  // posts through the production application because its own credentials
  // were missing.
  it('does not fall back to production when a sandbox credential is absent', () => {
    const selected = withSelectedApp({
      TIKTOK_CLIENT_KEY: 'prod-key',
      TIKTOK_CLIENT_SECRET: 'prod-secret',
      TIKTOK_REFRESH_TOKEN: 'prod-token',
      TIKTOK_APP: 'sandbox',
    });

    expect(selected.TIKTOK_CLIENT_KEY).toBeUndefined();
    expect(selected.TIKTOK_REFRESH_TOKEN).toBeUndefined();
  });

  it('leaves everything that is not a credential alone', () => {
    const selected = withSelectedApp({ ...both, TIKTOK_APP: 'sandbox', PUBLISH_MODE: 'inbox' });

    expect(selected.PUBLISH_MODE).toBe('inbox');
    expect(selected.TIKTOK_CLIENT_KEY_SANDBOX).toBe('sbaw-key');
  });
});
