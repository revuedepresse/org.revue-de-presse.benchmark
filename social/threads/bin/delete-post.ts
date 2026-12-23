#!/usr/bin/env tsx
/**
 * Take down one post this app published.
 *
 *   pnpm delete-post -- <post_id>
 *
 * Spends threads_delete on its own, so a screencast can show the post live on
 * the profile first and remove it afterwards.
 */
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

import { deletePost, readProfile } from '../src/threads/account.ts';

const HERE = resolve(fileURLToPath(import.meta.url), '..', '..');
const ENV_PATH = resolve(HERE, '.env.local');

const EnvSchema = z.object({
  THREADS_ACCESS_TOKEN: z.string().min(1, 'run `make bootstrap` first'),
});

const POST_ID = /^[0-9]{5,}$/;

async function main(): Promise<number> {
  dotenvConfig({ path: ENV_PATH, quiet: true });
  const env = EnvSchema.parse(process.env);

  const postId = process.argv.slice(2).find((arg) => !arg.startsWith('-'));

  if (postId === undefined) {
    process.stderr.write('give the id of the post to delete\n');

    return 64;
  }

  if (!POST_ID.test(postId)) {
    process.stderr.write(`'${postId}' is not a post id — expected digits only\n`);

    return 64;
  }

  const profile = await readProfile(env.THREADS_ACCESS_TOKEN);
  process.stdout.write(`threads_basic — authenticated as ${profile.username ?? profile.id}\n\n`);

  process.stdout.write(`threads_delete — taking down ${postId}\n`);
  await deletePost(env.THREADS_ACCESS_TOKEN, postId);
  process.stdout.write('  ok: deleted\n');

  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
