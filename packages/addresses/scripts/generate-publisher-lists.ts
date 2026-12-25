#!/usr/bin/env tsx
// Writes src/publisher-list-uids.generated.ts from GET /api/publisher-lists.
// Exits 1 only with --strict: without it an unreachable API leaves the
// committed copy in place.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moduleFromCatalogue, parseCatalogue } from '../src/catalogue';

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, '..');
const target = resolve(packageRoot, 'src/publisher-list-uids.generated.ts');
const strict = process.argv.includes('--strict');

const say = (message: string): void => {
  process.stderr.write(`publisher-lists: ${message}\n`);
};

const giveUp = (reason: string): never => {
  say(reason);
  if (strict) {
    say('--strict: refusing to fall back to the committed copy.');
    process.exit(1);
  }
  say('keeping the committed copy.');
  process.exit(0);
};

const baseUrl = process.env.NUXT_API_BASE_URL ?? process.env.API_BASE_URL;
const secret = process.env.NUXT_API_CLIENT_SECRET ?? process.env.API_CLIENT_SECRET;
if (baseUrl === undefined || baseUrl === '') giveUp('no API base URL in the environment (NUXT_API_BASE_URL).');
if (secret === undefined || secret === '') giveUp('no API client secret in the environment (NUXT_API_CLIENT_SECRET).');

const origin = (baseUrl as string).replace(/\/+$/, '');

const ask = async (path: string, init: RequestInit): Promise<unknown> => {
  const response = await fetch(`${origin}${path}`, { ...init, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);

  return response.json();
};

const read = async (): Promise<Record<string, string>> => {
  const minted = (await ask('/api/token', {
    method: 'POST',
    headers: { authorization: `Basic ${Buffer.from(`:${secret as string}`).toString('base64')}` },
  })) as { access_token?: unknown };

  if (typeof minted.access_token !== 'string') throw new Error('/api/token answered no access_token');

  return parseCatalogue(
    await ask('/api/publisher-lists', {
      headers: { authorization: `Bearer ${minted.access_token}`, accept: 'application/ld+json' },
    }),
  );
};

let source: string;
try {
  source = moduleFromCatalogue(await read());
} catch (error) {
  giveUp(`could not read the catalogue (${error instanceof Error ? error.message : String(error)}).`);
}

const current = await readFile(target, 'utf8').catch(() => '');
if (current === source!) {
  say('the committed copy already matches the API.');
  process.exit(0);
}

await writeFile(target, source!, 'utf8');
say(`wrote ${relative(packageRoot, target)} from the API.`);
