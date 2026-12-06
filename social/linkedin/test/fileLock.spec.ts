import { describe, expect, it, beforeEach } from 'vitest';
import { mkdtempSync, existsSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFileLock, lockFileName, LockTimeoutError } from '../src/fileLock.ts';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rdp-linkedin-lock-'));
});

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

describe('fileLock', () => {
  it('returns what the critical section returns', async () => {
    const withLock = createFileLock({ dir });
    await expect(withLock('token', async () => 'done')).resolves.toBe('done');
  });

  it('never runs two critical sections at once', async () => {
    const withLock = createFileLock({ dir, pollMs: 5 });
    let inside = 0;
    let overlapped = false;

    const section = async () => {
      inside += 1;
      if (inside > 1) overlapped = true;
      await sleep(20);
      inside -= 1;
    };

    await Promise.all([
      withLock('token', section),
      withLock('token', section),
      withLock('token', section),
    ]);

    expect(overlapped).toBe(false);
  });

  it('releases the lock when the critical section throws', async () => {
    const withLock = createFileLock({ dir, pollMs: 5 });
    await expect(
      withLock('token', async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(existsSync(join(dir, lockFileName('token')))).toBe(false);
    await expect(withLock('token', async () => 'after')).resolves.toBe('after');
  });

  it('reclaims a lock file left behind by a process that died holding it', async () => {
    const path = join(dir, lockFileName('token'));
    writeFileSync(path, '999999\n');
    const longAgo = new Date(Date.now() - 10 * 60_000);
    utimesSync(path, longAgo, longAgo);

    const withLock = createFileLock({ dir, staleMs: 60_000, pollMs: 5 });
    await expect(withLock('token', async () => 'reclaimed')).resolves.toBe('reclaimed');
  });

  it('gives up with LockTimeoutError rather than waiting forever', async () => {
    const path = join(dir, lockFileName('token'));
    writeFileSync(path, '999999\n');

    const withLock = createFileLock({ dir, timeoutMs: 50, staleMs: 600_000, pollMs: 5 });
    await expect(withLock('token', async () => 'never')).rejects.toBeInstanceOf(LockTimeoutError);
  });
});
