#!/usr/bin/env tsx
/**
 * Type a command onto the terminal the way a person would, then run it.
 *
 *   bin/demo-type.ts 'make test-calls VIDEO_URL=…'
 *   DEMO_CMD='echo "quoted"' bin/demo-type.ts
 *   bin/demo-type.ts --dry 'make publish'        type it, run nothing
 *   bin/demo-type.ts --typos 'make publish'      mistype and correct, now and then
 *   bin/demo-type.ts --seed 7 'make bootstrap'   repeat an earlier take's rhythm
 *
 * A pasted command appears in one frame and reads as a machine driving the
 * screen. This types it with the pauses a hand makes, occasionally mistypes a
 * character and corrects it, waits as if re-reading the line, then presses
 * return.
 */
import { spawn } from 'node:child_process';

import {
  beatMs,
  between,
  fragments,
  keystrokes,
  reachForClipboardMs,
  seeded,
  type Random,
} from '../src/studio/pacing.ts';

/** Keys that sit next to each other are the ones a hand confuses. */
const NEIGHBOURS: Record<string, string> = {
  a: 's', c: 'v', d: 'f', e: 'r', g: 'h', i: 'o', k: 'l', l: 'k', m: 'n',
  n: 'm', o: 'p', p: 'o', r: 't', s: 'd', t: 'y', u: 'i', v: 'b', y: 'u',
};

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

function argValue(name: string): string | undefined {
  const at = process.argv.indexOf(name);

  return at >= 0 ? process.argv[at + 1] : undefined;
}

async function typeOut(random: Random, command: string, typoRate: number): Promise<void> {
  for (const fragment of fragments(command)) {
    if (fragment.pasted) {
      await sleep(reachForClipboardMs(random));
      process.stdout.write(fragment.text);
      continue;
    }

    for (const stroke of keystrokes(random, fragment.text)) {
      await sleep(stroke.delay);

      const slip = NEIGHBOURS[stroke.char.toLowerCase()];

      if (slip !== undefined && random() < typoRate) {
        process.stdout.write(slip);
        await sleep(between(random, 160, 480));
        // \b overwrites rather than deletes: the space is what clears the glyph.
        process.stdout.write('\b \b');
        await sleep(between(random, 90, 260));
      }

      process.stdout.write(stroke.char);
    }
  }
}

function run(command: string): Promise<number> {
  return new Promise((done) => {
    const child = spawn(command, { shell: true, stdio: 'inherit' });
    child.on('close', (code) => done(code ?? 1));
  });
}

async function main(): Promise<number> {
  // DEMO_CMD carries the command whole: passing it as an argument through
  // make means a second round of shell quoting, which eats inner quotes.
  const seedArg = argValue('--seed');
  const positional = process.argv
    .slice(2)
    .filter((arg, index, all) => !arg.startsWith('-') && all[index - 1] !== '--seed');
  const command = process.env.DEMO_CMD ?? positional[0];

  if (command === undefined) {
    process.stderr.write("give the command to type, e.g. bin/demo-type.ts 'make bootstrap'\n");

    return 64;
  }

  const random = seeded(seedArg === undefined ? Date.now() % 100000 : Number(seedArg));
  // Off by default: the erase relies on the terminal interpreting \b, which
  // a recording through anything else renders as a stray character that stays
  // on screen for the rest of the take.
  const typoRate = process.argv.includes('--typos') ? 0.015 : 0;

  process.stdout.write(`${process.env.DEMO_PROMPT ?? '$ '}`);
  await typeOut(random, command, typoRate);

  // The pause before return: the line is read back before it is committed.
  await sleep(between(random, 320, 900));
  process.stdout.write('\n');

  if (process.argv.includes('--dry')) {
    return 0;
  }

  await sleep(beatMs(random));

  return run(command);
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
