#!/usr/bin/env tsx
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

import { refresh } from '../src/threads/oauth.ts';
import { rewriteEnvLine } from '../src/threads/rewriteEnvLine.ts';
import {
  createTextContainer,
  createVideoContainer,
  publishContainer,
  waitForContainer,
  ThreadsContainerTimeout,
  ThreadsPublishError,
} from '../src/threads/publish.ts';

const HERE = resolve(fileURLToPath(import.meta.url), '..', '..');
const ENV_PATH = resolve(HERE, '.env.local');

// The token is not required to check a URL: a dry run is what you reach for
// before the app has ever been authorized, which is exactly when there is
// none. Live mode asserts them instead.
const EnvSchema = z.object({
  THREADS_ACCESS_TOKEN:   z.string().optional(),
  THREADS_USER_ID:        z.string().optional(),
  THREADS_MEDIA_BASE_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
  PUBLISH_MODE:           z.enum(['live', 'dry']).default('dry')
    .or(z.literal('').transform(() => 'dry' as const)),
});

function argValue(name: string): string | undefined {
  const at = process.argv.indexOf(name);

  return at >= 0 ? process.argv[at + 1] : undefined;
}

/** Meta fetches this URL itself, so it must be public HTTPS, not a local path. */
function resolveVideoUrl(env: z.infer<typeof EnvSchema>): string {
  const explicit = argValue('--video-url');
  if (explicit !== undefined) {
    return explicit;
  }

  const name = argValue('--video');
  if (name === undefined) {
    throw new Error('give --video-url <https url>, or --video <filename> with THREADS_MEDIA_BASE_URL set');
  }
  if (env.THREADS_MEDIA_BASE_URL === undefined) {
    throw new Error('--video needs THREADS_MEDIA_BASE_URL in .env.local');
  }

  return new URL(name, `${env.THREADS_MEDIA_BASE_URL.replace(/\/$/, '')}/`).toString();
}

async function main(): Promise<number> {
  dotenvConfig({ path: ENV_PATH, quiet: true });
  const env = EnvSchema.parse(process.env);

  const textOnly = process.argv.includes('--text-only');
  const text = argValue('--text') ?? '';
  const videoUrl = textOnly ? '' : resolveVideoUrl(env);

  if (textOnly && text === '') {
    throw new Error('--text-only needs --text "<something to post>"');
  }
  const live = env.PUBLISH_MODE === 'live' && !process.argv.includes('--dry-run');

  process.stdout.write(
    `Threads user ${env.THREADS_USER_ID ?? '(not authorized yet)'}\n` +
    `kind        ${textOnly ? 'text only' : 'video'}\n` +
    (textOnly ? '' : `video       ${videoUrl}\n`) +
    `text        ${text === '' ? '(none)' : text}\n` +
    `mode        ${live ? 'LIVE — this posts publicly' : 'dry run — nothing is published'}\n\n`,
  );

  // Checked before anything is created: a URL Meta cannot fetch fails only
  // after the container exists, as FAILED_DOWNLOADING_VIDEO.
  const head = textOnly ? undefined : await fetch(videoUrl, { method: 'HEAD' }).catch(() => undefined);
  if (!textOnly) {
    if (head === undefined || !head.ok) {
      process.stderr.write(
        `the video URL is not reachable (${head?.status ?? 'no response'}).\n` +
        `Meta downloads it itself, so a URL only this machine can resolve will fail.\n`,
      );

      return 2;
    }
    process.stdout.write(`video URL reachable: ${head.status} ${head.headers.get('content-type') ?? ''}\n`);
  }

  if (!live) {
    process.stdout.write('\ndry run: stopping before the container is created.\n');

    return 0;
  }

  if (env.THREADS_ACCESS_TOKEN === undefined || env.THREADS_USER_ID === undefined) {
    process.stderr.write('publishing needs THREADS_ACCESS_TOKEN and THREADS_USER_ID: run `make bootstrap` first.\n');

    return 2;
  }
  const accessToken = env.THREADS_ACCESS_TOKEN;
  const userId = env.THREADS_USER_ID;

  // Refreshing first keeps an unattended run alive; the token is good for 60
  // days and this is allowed once it is 24 hours old.
  try {
    const refreshed = await refresh(accessToken);
    await rewriteEnvLine(ENV_PATH, 'THREADS_ACCESS_TOKEN', refreshed.access_token);
    env.THREADS_ACCESS_TOKEN = refreshed.access_token;
    process.stdout.write(`token refreshed, ${Math.round(refreshed.expires_in / 86_400)} days left\n`);
  } catch (e) {
    process.stdout.write(`token not refreshed (${(e as Error).message}); continuing with the current one\n`);
  }

  const containerId = textOnly
    ? await createTextContainer({
        userId:      userId,
        accessToken: env.THREADS_ACCESS_TOKEN ?? accessToken,
        text,
      })
    : await createVideoContainer({
        userId:      userId,
        accessToken: env.THREADS_ACCESS_TOKEN ?? accessToken,
        videoUrl,
        text,
      });
  process.stdout.write(`container ${containerId} created${textOnly ? '' : '; Meta is fetching the video'}\n`);

  if (!textOnly) await waitForContainer({
    containerId,
    accessToken: env.THREADS_ACCESS_TOKEN ?? accessToken,
    onPoll: (status, elapsed) =>
      process.stdout.write(`  ${Math.round(elapsed / 1000)}s  ${status.status}\n`),
  });

  const postId = await publishContainer({
    userId:      userId,
    accessToken: env.THREADS_ACCESS_TOKEN ?? accessToken,
    containerId,
  });

  process.stdout.write(`\npublished: ${postId}\nhttps://www.threads.com/@revue_2_presse\n`);

  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    if (e instanceof ThreadsContainerTimeout) {
      process.stderr.write(`${e.message}\nThe container may still finish; it is not lost.\n`);
      process.exit(3);
    }
    process.stderr.write(`${e instanceof ThreadsPublishError ? e.message : ((e as Error).stack ?? String(e))}\n`);
    process.exit(1);
  });
