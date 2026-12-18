import { readFileSync, writeFileSync, rmSync } from 'node:fs';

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
