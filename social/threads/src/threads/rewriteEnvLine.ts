import { readFile, writeFile, rename, stat, chmod } from 'node:fs/promises';
import { existsSync } from 'node:fs';

// The file this rewrites holds credentials, and nothing but the owner has
// any business reading them.
const OWNER_ONLY = 0o600;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function rewriteEnvLine(
  path: string,
  key: string,
  value: string,
): Promise<void> {
  const current = existsSync(path) ? await readFile(path, 'utf-8') : '';
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${escapeRegex(key)}=.*$`, 'm');

  let next: string;
  if (pattern.test(current)) {
    next = current.replace(pattern, line);
  } else if (current.length === 0) {
    next = `${line}\n`;
  } else if (current.endsWith('\n')) {
    next = `${current}${line}\n`;
  } else {
    next = `${current}\n${line}\n`;
  }

  const mode = existsSync(path) ? (await stat(path)).mode & 0o777 : OWNER_ONLY;

  const tmp = `${path}.tmp`;
  await writeFile(tmp, next, 'utf-8');
  // Tightened before the rename rather than after: the replacement is the
  // live file from the instant it lands.
  await chmod(tmp, mode);
  await rename(tmp, path);
}
