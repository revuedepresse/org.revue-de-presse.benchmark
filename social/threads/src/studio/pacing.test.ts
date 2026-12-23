import { describe, expect, it } from 'vitest';

import { approach, beatMs, dwellMs, fragments, glideMs, keystrokes, seeded } from './pacing.ts';

describe('pacing', () => {
  it('repeats a take exactly when the seed is repeated', () => {
    const first = keystrokes(seeded(7), 'make bootstrap').map((k) => k.delay);
    const second = keystrokes(seeded(7), 'make bootstrap').map((k) => k.delay);

    expect(first).toEqual(second);
  });

  it('does not type to a metronome', () => {
    const delays = keystrokes(seeded(3), 'make test-calls VIDEO_URL=https://x.y/z').map((k) => k.delay);

    expect(new Set(delays).size).toBeGreaterThan(delays.length / 2);
  });

  it('keeps every keystroke in a plausible range', () => {
    for (const { delay } of keystrokes(seeded(11), 'the quick brown fox jumps over it')) {
      expect(delay).toBeGreaterThanOrEqual(42);
      expect(delay).toBeLessThanOrEqual(115 + 210 + 820);
    }
  });

  it('types the text it was given, unchanged', () => {
    const text = 'make delete-post POST_ID=12345678901234567';

    expect(keystrokes(seeded(5), text).map((k) => k.char).join('')).toBe(text);
  });

  it('pauses longer after a space than mid-word, on average', () => {
    const random = seeded(23);
    const sample = Array.from({ length: 400 }, () => keystrokes(random, 'ab cd', 0)).flat();
    const afterSpace = sample.filter((_, i) => i % 5 === 3).map((k) => k.delay);
    const midWord = sample.filter((_, i) => i % 5 === 1).map((k) => k.delay);
    const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

    expect(mean(afterSpace)).toBeGreaterThan(mean(midWord));
  });

  it('takes longer to cross a longer distance', () => {
    const random = seeded(2);

    expect(glideMs(random, 900)).toBeGreaterThan(glideMs(random, 20));
  });

  it('aims near a control, not at its exact centre, and overshoots first', () => {
    const { overshoot, settle } = approach(seeded(9), 400, 300, 120, 40);

    expect(settle).not.toEqual({ x: 400, y: 300 });
    expect(Math.abs(settle.x - 400)).toBeLessThanOrEqual(18);
    expect(overshoot).not.toEqual(settle);
  });

  it('dwells and beats within human bounds', () => {
    const random = seeded(13);

    expect(dwellMs(random)).toBeGreaterThanOrEqual(170);
    expect(dwellMs(random)).toBeLessThanOrEqual(430);
    expect(beatMs(random)).toBeGreaterThanOrEqual(650);
    expect(beatMs(random)).toBeLessThanOrEqual(1400);
  });
});

describe('fragments', () => {
  it('pastes a media URL rather than typing it', () => {
    const parts = fragments('make test-calls VIDEO_URL=https://api.example.org/api/threads/media/exampleMediaToken0123456789abcdef KEEP=1');

    expect(parts.filter((p) => p.pasted).map((p) => p.text)).toEqual([
      'https://api.example.org/api/threads/media/exampleMediaToken0123456789abcdef',
    ]);
  });

  it('pastes a long numeric id', () => {
    expect(fragments('make delete-post POST_ID=12345678901234567')).toEqual([
      { text: 'make delete-post POST_ID=', pasted: false },
      { text: '12345678901234567', pasted: true },
    ]);
  });

  it('types a command that holds nothing opaque', () => {
    expect(fragments('make bootstrap-url')).toEqual([{ text: 'make bootstrap-url', pasted: false }]);
  });

  it('types short words and numbers, which a hand would', () => {
    expect(fragments('make take SEED=42').every((p) => !p.pasted)).toBe(true);
  });

  it('loses nothing: the fragments rebuild the command', () => {
    const command = 'make test-calls VIDEO_URL=https://x.example/abcdefghijklmnopqrstuvwxyz TEXT="a b" KEEP=1';

    expect(fragments(command).map((p) => p.text).join('')).toBe(command);
  });
});
