#!/usr/bin/env tsx
import { config as dotenvConfig } from 'dotenv';
import { randomBytes } from 'node:crypto';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { z } from 'zod';

import { authorizeUrl, exchangeCode, extractCode, toLongLived } from '../src/threads/oauth.ts';
import { rewriteEnvLine } from '../src/threads/rewriteEnvLine.ts';

const HERE = resolve(fileURLToPath(import.meta.url), '..', '..');
const ENV_PATH = resolve(HERE, '.env.local');
// Keeps the state across two invocations, so the browser half and the
// exchange half can be done by different hands without dropping the check
// that state exists to make.
const SESSION_PATH = resolve(HERE, '.bootstrap-session.json');

const DEFAULT_REDIRECT_URI = 'https://api.revue-de-presse.org/api/threads/oauth/callback';
// A permission not asked for here cannot be spent later: the token carries
// what the authorization granted, and nothing widens it afterwards.
const SCOPES = (process.env.THREADS_SCOPES ?? 'threads_basic,threads_content_publish,threads_delete').split(',');

const EnvSchema = z.object({
  THREADS_APP_ID:       z.string().min(1),
  THREADS_APP_SECRET:   z.string().min(1),
  THREADS_REDIRECT_URI: z
    .string()
    .url()
    .default(DEFAULT_REDIRECT_URI)
    .or(z.literal('').transform(() => DEFAULT_REDIRECT_URI)),
});

function openBrowser(url: string): void {
  const command = process.platform === 'darwin' ? 'open'
    : process.platform === 'win32' ? 'start'
    : 'xdg-open';
  try {
    spawn(command, [url], { stdio: 'ignore', detached: true }).unref();
  } catch {
    // Printing the URL is the contract; opening it is a courtesy.
  }
}

function argValue(name: string): string | undefined {
  const at = process.argv.indexOf(name);

  return at >= 0 ? process.argv[at + 1] : undefined;
}

async function main(): Promise<void> {
  dotenvConfig({ path: ENV_PATH, quiet: true });
  const env = EnvSchema.parse(process.env);

  // Second half: a callback URL pasted back from whoever opened the browser.
  const pastedBack = argValue('--complete');
  if (pastedBack !== undefined) {
    let expected: string | undefined;
    try {
      expected = JSON.parse(await readFile(SESSION_PATH, 'utf8')).state;
    } catch {
      throw new Error('no pending authorization: run `make bootstrap-url` first');
    }

    const got = extractCode(pastedBack);
    if (got.state !== undefined && got.state !== expected) {
      throw new Error(`state mismatch - expected ${expected}, got ${got.state}`);
    }

    await finish(env, got.code);
    await rm(SESSION_PATH, { force: true });

    return;
  }

  const state = randomBytes(16).toString('base64url');
  const url = authorizeUrl({
    appId:       env.THREADS_APP_ID,
    redirectUri: env.THREADS_REDIRECT_URI,
    scopes:      SCOPES,
    state,
  });

  process.stdout.write(
    `\nAuthorizing Threads app ${env.THREADS_APP_ID}.\n` +
    `\nSign in as @revue_2_presse and approve: ${SCOPES.join(', ')}\n\n` +
    `The redirect lands on:\n  ${env.THREADS_REDIRECT_URI}\n\n` +
    `That page renders the code and state. Threads appends "#_" to the URL;\n` +
    `it is harmless and stripped here. The code is single-use and expires in\n` +
    `an hour, so finish this prompt rather than coming back to it.\n\n` +
    `Authorize URL:\n${url}\n\n`,
  );

  if (process.argv.includes('--print-url')) {
    await writeFile(SESSION_PATH, JSON.stringify({ state, at: new Date().toISOString() }), { mode: 0o600 });
    process.stdout.write('Then: make bootstrap-complete CALLBACK="<the url you land on>"\n');

    return;
  }

  openBrowser(url);

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let code: string;
  try {
    const pasted = await rl.question('Paste the callback URL (or just the code): ');
    const got = extractCode(pasted);
    if (got.state !== undefined && got.state !== state) {
      throw new Error(`state mismatch — expected ${state}, got ${got.state}`);
    }
    code = got.code;
  } finally {
    rl.close();
  }

  await finish(env, code);
}

async function finish(env: z.infer<typeof EnvSchema>, code: string): Promise<void> {
  const shortLived = await exchangeCode({
    appId:       env.THREADS_APP_ID,
    appSecret:   env.THREADS_APP_SECRET,
    redirectUri: env.THREADS_REDIRECT_URI,
    code,
  });
  process.stdout.write(`\nShort-lived token obtained for user ${shortLived.user_id}.\n`);

  const longLived = await toLongLived({
    appSecret:       env.THREADS_APP_SECRET,
    shortLivedToken: shortLived.access_token,
  });

  await rewriteEnvLine(ENV_PATH, 'THREADS_ACCESS_TOKEN', longLived.access_token);
  await rewriteEnvLine(ENV_PATH, 'THREADS_USER_ID', shortLived.user_id);

  const days = Math.round(longLived.expires_in / 86_400);
  process.stdout.write(
    `\nTHREADS_ACCESS_TOKEN and THREADS_USER_ID persisted to ${ENV_PATH}\n` +
    `The token lasts ${days} days. A daily run refreshes it, so it only\n` +
    `expires if nothing runs for that long. The permission grant itself\n` +
    `lasts 90 days and auto-extends while the profile stays public.\n`,
  );
}

main().catch((e) => {
  process.stderr.write(`${(e as Error).message}\n`);
  process.exit(1);
});
