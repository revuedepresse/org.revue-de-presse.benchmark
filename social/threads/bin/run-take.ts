#!/usr/bin/env tsx
/**
 * Walk the App Review take from end to end, typing each command on camera and
 * standing aside at the two points a person has to act: granting consent in
 * the browser, and showing the profile.
 *
 *   bin/run-take.ts --video-url https://…/media/<token>
 *   bin/run-take.ts --video-url … --seed 42     repeat an earlier take's rhythm
 *
 * It also times each stage from the moment recording starts, and prints the
 * ranges `make cut` needs, so nobody has to watch a clock while presenting.
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

import { beatMs, between, keystrokes, seeded, type Random } from '../src/studio/pacing.ts';

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

const rl = createInterface({ input: process.stdin, output: process.stdout });

function argValue(name: string): string | undefined {
  const at = process.argv.indexOf(name);

  return at >= 0 ? process.argv[at + 1] : undefined;
}

function stamp(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;
}

async function typeOut(random: Random, command: string): Promise<void> {
  process.stdout.write('$ ');

  for (const stroke of keystrokes(random, command)) {
    await sleep(stroke.delay);
    process.stdout.write(stroke.char);
  }

  await sleep(between(random, 320, 900));
  process.stdout.write('\n');
}

/** Runs the command while it stays visible on screen, and keeps its output. */
function run(command: string): Promise<{ code: number; output: string }> {
  return new Promise((done) => {
    const child = spawn(command, { shell: true, stdio: ['inherit', 'pipe', 'pipe'] });
    let output = '';

    for (const stream of [child.stdout, child.stderr]) {
      stream?.on('data', (chunk: Buffer) => {
        output += chunk.toString();
        process.stdout.write(chunk);
      });
    }

    child.on('close', (code) => done({ code: code ?? 1, output }));
  });
}

async function typeAndRun(random: Random, command: string): Promise<string> {
  await typeOut(random, command);
  await sleep(beatMs(random));
  const { output } = await run(command);

  return output;
}

/** Hands the take over. Nothing is typed for the person; they act, then return. */
async function handOver(prompt: string): Promise<string> {
  process.stdout.write('\n');

  // Closed stdin means nobody is there to hand the take to, which is a
  // stopping condition and not the stack trace readline would otherwise give.
  const answer = await rl.question(`  >> your turn — ${prompt}\n  >> `).catch(() => '');
  process.stdout.write('\n');

  return answer.trim();
}

async function main(): Promise<number> {
  // make passes an empty --video-url when VIDEO_URL is unset; an empty value
  // is a missing one, not a reason to sit waiting on stdin.
  const videoUrl = argValue('--video-url')?.trim();

  if (videoUrl === undefined || videoUrl === '') {
    process.stderr.write('give --video-url: mint one with threads:media:offer first\n');

    return 64;
  }

  const seedArg = argValue('--seed');
  const random = seeded(seedArg === undefined ? Date.now() % 100000 : Number(seedArg));

  await rl.question('Start the screen recording, then press return.\n> ').catch(() => '');
  const startedAt = Date.now();
  const since = (): number => (Date.now() - startedAt) / 1000;
  const marks: Record<string, [number, number]> = {};

  const authFrom = since();
  await typeAndRun(random, 'make bootstrap-url');

  const callback = await handOver(
    'open the URL above, grant the three permissions, then paste the address you land on:',
  );

  if (callback === '') {
    process.stderr.write('nothing pasted — the take cannot continue without the callback.\n');

    return 65;
  }

  await typeOut(random, 'make bootstrap-complete CALLBACK="…"');
  await run(`pnpm --silent bootstrap -- --complete ${JSON.stringify(callback)}`);
  marks.authorization = [authFrom, since()];

  const basicFrom = since();
  const calls = await typeAndRun(
    random,
    `make test-calls VIDEO_URL=${JSON.stringify(videoUrl)} KEEP=1`,
  );

  // The profile read is the first thing it prints; publishing follows it.
  const basicEnds = basicFrom + (since() - basicFrom) * 0.25;
  marks.threads_basic = [basicFrom, basicEnds];
  marks.threads_content_publish = [basicEnds, since()];

  const postId = calls.match(/published\s+(\d{5,})/)?.[1];

  if (postId === undefined) {
    process.stderr.write('\nno post id in the output — stopping before the delete.\n');

    return 1;
  }

  await handOver('show the post on the profile, then press return:');

  const deleteFrom = since();
  await typeAndRun(random, `make delete-post POST_ID=${postId}`);
  await handOver('reload the profile to show it gone, then press return:');
  marks.threads_delete = [deleteFrom, since()];

  const [authStart, authEnd] = marks.authorization;
  process.stdout.write('\nTake finished. Stop the recording.\n\n');
  process.stdout.write('Cut the three clips with:\n\n');

  for (const name of ['threads_basic', 'threads_content_publish', 'threads_delete']) {
    const [from, to] = marks[name];
    process.stdout.write(
      `  make cut NAME=${name} FROM=out/review/full.mp4 ` +
        `AUTH=${stamp(authStart)}-${stamp(authEnd)} USE=${stamp(from)}-${stamp(to)}\n`,
    );
  }

  process.stdout.write('\nThe ranges start from the return you pressed, so trim or pad by a\n');
  process.stdout.write('second or two once you have watched the capture back.\n');

  return 0;
}

main().then(
  (code) => {
    rl.close();
    process.exit(code);
  },
  (error: unknown) => {
    rl.close();
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
