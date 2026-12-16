import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  saveSession,
  loadSession,
  clearSession,
  SESSION_TTL_MS,
} from '../src/tiktok/bootstrapSession.ts';

let dir: string;
let path: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'boot-'));
  path = join(dir, 'session.json');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('bootstrap session', () => {
  it('carries the verifier and state from --begin to --complete', () => {
    saveSession(path, { state: 'st-1', codeVerifier: 'ver-1' });

    expect(loadSession(path, 'st-1')).toMatchObject({ state: 'st-1', codeVerifier: 'ver-1' });
  });

  it('is readable only by its owner, because it holds the PKCE verifier', () => {
    saveSession(path, { state: 'st-1', codeVerifier: 'ver-1' });

    expect(statSync(path).mode & 0o077).toBe(0);
  });

  it('refuses a callback whose state does not match the one it issued', () => {
    // `state` is the CSRF defence of the whole OAuth exchange; accepting a
    // mismatch non-interactively would quietly throw it away.
    saveSession(path, { state: 'st-1', codeVerifier: 'ver-1' });

    expect(() => loadSession(path, 'other')).toThrow(/state/i);
  });

  it('tells you to run --begin when there is no session', () => {
    expect(() => loadSession(path, 'st-1')).toThrow(/--begin/);
  });

  it('refuses a session older than its lifetime', () => {
    saveSession(path, { state: 'st-1', codeVerifier: 'ver-1' });
    const stale = JSON.parse(
      Buffer.from(require('node:fs').readFileSync(path, 'utf8')).toString(),
    );
    stale.createdAt = Date.now() - SESSION_TTL_MS - 1000;
    writeFileSync(path, JSON.stringify(stale), { mode: 0o600 });

    expect(() => loadSession(path, 'st-1')).toThrow(/expir|périm/i);
  });

  it('leaves nothing behind once the exchange is done', () => {
    saveSession(path, { state: 'st-1', codeVerifier: 'ver-1' });
    clearSession(path);

    expect(existsSync(path)).toBe(false);
  });
});
