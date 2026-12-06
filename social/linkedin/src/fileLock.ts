import { open, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * An advisory file lock, so the two scheduled runs — one per publisher list,
 * started at the same minute in the same directory — take turns at the files
 * they share.
 *
 * Two things go wrong without it, and both did on 2026-12-06:
 *
 *  - `.linkedin-token.json` is written by whichever run refreshes last. The
 *    coop-medias run died with `ENOENT: chmod './.linkedin-token.json.tmp'`
 *    because the fr run had renamed that path away mid-write, and it died
 *    before posting anything. A per-process temp name (tokenStore, stateStore)
 *    stops the crash; it does not stop the two runs from refreshing at once.
 *  - LinkedIn rotates the refresh token on every exchange and retires the one
 *    it replaces. Two concurrent refreshes therefore leave one run holding a
 *    token the server has already dropped, and the file keeps whichever landed
 *    last. A lock turns that into a sequence: the first run refreshes, the
 *    second finds a valid access token in the file and spends no exchange.
 *
 * Exclusive create (`wx`) is atomic on POSIX and on Windows, so whoever creates
 * the file owns the lock. Modelled on social/bluesky/src/requestLock.ts, which
 * guards the same hazard on the atproto side.
 */

export type FileLockOptions = {
  /** Directory the lock files live in — the directory of the file they guard. */
  dir: string;
  /** Give up waiting after this long and throw. */
  timeoutMs?: number;
  /** Treat a lock file older than this as abandoned by a crashed process. */
  staleMs?: number;
  /** Poll interval while waiting. */
  pollMs?: number;
};

export class LockTimeoutError extends Error {
  constructor(name: string, timeoutMs: number) {
    super(`Timed out after ${timeoutMs}ms waiting for lock "${name}"`);
    this.name = 'LockTimeoutError';
  }
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function lockFileName(name: string): string {
  return `.lock-${name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
}

export function createFileLock(opts: FileLockOptions) {
  const timeoutMs = opts.timeoutMs ?? 30_000;
  // A token exchange is a single HTTPS round trip; anything older than a
  // minute belongs to a process that died holding the lock.
  const staleMs = opts.staleMs ?? 60_000;
  const pollMs = opts.pollMs ?? 100;

  return async function withLock<T>(name: string, fn: () => T | PromiseLike<T>): Promise<T> {
    const path = join(opts.dir, lockFileName(name));
    const deadline = Date.now() + timeoutMs;

    for (;;) {
      let acquired;
      try {
        acquired = await open(path, 'wx', 0o600);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;

        const info = await stat(path).catch(() => null);
        if (info && Date.now() - info.mtimeMs > staleMs) {
          await unlink(path).catch(() => {});
          continue;
        }

        if (Date.now() >= deadline) throw new LockTimeoutError(name, timeoutMs);
        await sleep(pollMs);
        continue;
      }

      try {
        await acquired.writeFile(`${process.pid}\n`, 'utf8');
      } finally {
        await acquired.close();
      }

      try {
        return await fn();
      } finally {
        // Best effort: a failed unlink would otherwise mask fn()'s own result,
        // and the staleness sweep above reclaims the file on the next run.
        await unlink(path).catch(() => {});
      }
    }
  };
}
