import { readFileSync, writeFileSync, rmSync } from 'node:fs';

// The bootstrap is one OAuth exchange split across two commands, so that a
// human (or a recording) can sit in the middle at the consent screen without
// a process blocking on a prompt. What has to survive between them is the
// PKCE verifier and the `state` nonce — the verifier because the exchange is
// worthless without it, and `state` because it is the only thing tying the
// callback back to the request we made.

export const SESSION_TTL_MS = 15 * 60 * 1000;

export type BootstrapSession = {
  state: string;
  codeVerifier: string;
  createdAt: number;
};

export function saveSession(
  path: string,
  session: Pick<BootstrapSession, 'state' | 'codeVerifier'>,
): void {
  const payload: BootstrapSession = { ...session, createdAt: Date.now() };
  // The verifier is the secret half of PKCE: nobody else on the machine
  // needs to read it.
  writeFileSync(path, JSON.stringify(payload), { mode: 0o600 });
}

export function loadSession(path: string, callbackState: string): BootstrapSession {
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch {
    throw new Error(
      'no bootstrap session in progress — run `make tiktok-bootstrap-begin` (--begin) first',
    );
  }

  const session = JSON.parse(raw) as BootstrapSession;

  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    throw new Error('bootstrap session expirée — relancez --begin');
  }

  // Accepting a mismatch would throw away the CSRF defence that `state`
  // exists to provide, and do it silently.
  if (session.state !== callbackState) {
    throw new Error(
      `state mismatch — expected ${session.state}, the callback carried ${callbackState}`,
    );
  }

  return session;
}

export function clearSession(path: string): void {
  rmSync(path, { force: true });
}
