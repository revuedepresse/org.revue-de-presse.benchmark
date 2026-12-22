#!/usr/bin/env tsx
/**
 * Spends each permission Meta wants exercised before it will accept an App
 * Review submission, once, in the order that leaves nothing behind: read the
 * profile, publish, then take the post down again.
 */
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

import { deletePost, readProfile } from '../src/threads/account.ts';
import {
  createTextContainer,
  createVideoContainer,
  publishContainer,
  waitForContainer,
} from '../src/threads/publish.ts';

const HERE = resolve(fileURLToPath(import.meta.url), '..', '..');
const ENV_PATH = resolve(HERE, '.env.local');

const EnvSchema = z.object({
  THREADS_ACCESS_TOKEN: z.string().min(1, 'run `make bootstrap` first'),
  THREADS_USER_ID:      z.string().optional(),
});

function argValue(name: string): string | undefined {
  const at = process.argv.indexOf(name);

  return at >= 0 ? process.argv[at + 1] : undefined;
}

async function main(): Promise<number> {
  dotenvConfig({ path: ENV_PATH, quiet: true });
  const env = EnvSchema.parse(process.env);
  const token = env.THREADS_ACCESS_TOKEN;

  const videoUrl = argValue('--video-url');
  const text = argValue('--text') ?? 'Test de publication via l’API.';
  const keep = process.argv.includes('--keep');

  process.stdout.write('threads_basic — reading the profile\n');
  const profile = await readProfile(token);
  process.stdout.write(`  ok: ${profile.username ?? '(no username)'} (${profile.id})\n\n`);

  // The id the token exchange hands back is not the id that publishes: they
  // differ, and posting against the wrong one fails as "object does not
  // exist". /me is authoritative, so it is what the rest of the run uses.
  const userId = profile.id;
  if (env.THREADS_USER_ID !== undefined && env.THREADS_USER_ID !== userId) {
    process.stdout.write(`  note: .env.local holds ${env.THREADS_USER_ID}; using ${userId} from /me\n\n`);
  }

  process.stdout.write(`threads_content_publish — publishing ${videoUrl === undefined ? 'text' : 'a video'}\n`);
  const containerId = videoUrl === undefined
    ? await createTextContainer({ userId, accessToken: token, text })
    : await createVideoContainer({ userId, accessToken: token, videoUrl, text });

  // A container is not publishable the instant it exists: Meta answers
  // "the requested resource does not exist" for a few seconds afterwards.
  // Text containers need this as much as video ones, just for less time.
  await waitForContainer({
    containerId,
    accessToken: token,
    intervalMs: 3_000,
    onPoll: (st, ms) => process.stdout.write(`  ${Math.round(ms / 1000)}s ${st.status}\n`),
  });

  const postId = await publishContainer({ userId, accessToken: token, containerId });
  process.stdout.write(`  ok: published ${postId}\n\n`);

  if (keep) {
    process.stdout.write('threads_delete — skipped (--keep), so the post stays up\n');
    process.stdout.write('\nTwo of three permissions exercised.\n');

    return 0;
  }

  process.stdout.write('threads_delete — taking the test post down\n');
  await deletePost(token, postId);
  process.stdout.write('  ok: deleted\n\n');

  process.stdout.write('All three permissions exercised. Meta can take 24 hours to show them,\n');
  process.stdout.write('and each test counts for 30 days.\n');

  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    process.stderr.write(`${(e as Error).message}\n`);
    process.exit(1);
  });
