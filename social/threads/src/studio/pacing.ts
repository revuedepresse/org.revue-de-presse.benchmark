/**
 * The timings that make a driven recording look driven by a person.
 *
 * Deliberately seedable: a take that has to be re-recorded should move the
 * same way as the one it replaces, and a test can assert on the numbers.
 */

export type Random = () => number;

/** Mulberry32: small, seedable, good enough for timing jitter. */
export function seeded(seed: number): Random {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(random: Random, min: number, max: number): number {
  return Math.round(min + random() * (max - min));
}

/**
 * How long a hand takes to cross a distance: Fitts' law in spirit, with a
 * floor so a short hop is not instant and a ceiling so a long one is not a
 * crawl.
 */
export function glideMs(random: Random, distance: number): number {
  const base = 170 + Math.sqrt(Math.max(distance, 1)) * 26;

  return Math.min(1100, Math.round(base * (0.85 + random() * 0.4)));
}

/**
 * A hand does not land on the exact centre of a button, and it rarely lands
 * on the first try: the overshoot is the small correction that follows.
 */
export function approach(
  random: Random,
  x: number,
  y: number,
  width: number,
  height: number,
): { overshoot: { x: number; y: number }; settle: { x: number; y: number } } {
  const spread = (size: number): number => (random() - 0.5) * Math.min(size * 0.3, 14);

  const settle = { x: Math.round(x + spread(width)), y: Math.round(y + spread(height)) };
  const lead = 6 + random() * 12;
  const angle = random() * Math.PI * 2;

  return {
    overshoot: {
      x: Math.round(settle.x + Math.cos(angle) * lead),
      y: Math.round(settle.y + Math.sin(angle) * lead),
    },
    settle,
  };
}

/** The pause between arriving at a control and pressing it. */
export function dwellMs(random: Random): number {
  return between(random, 170, 430);
}

export type Keystroke = { char: string; delay: number };

/**
 * Typing is not metronomic. Letters run fast inside a word, a space invites a
 * short think, punctuation a longer one, and now and then a hand simply
 * stops. `hesitation` is the chance of that stop, per character.
 */
export function keystrokes(
  random: Random,
  text: string,
  hesitation = 0.08,
): Keystroke[] {
  return [...text].map((char, index) => {
    let delay = between(random, 42, 115);

    if (index > 0) {
      const previous = text[index - 1];

      if (previous === ' ') {
        delay += between(random, 40, 170);
      } else if ('.,;:/-_'.includes(previous)) {
        delay += between(random, 60, 210);
      }
    }

    if (random() < hesitation) {
      delay += between(random, 280, 820);
    }

    return { char, delay };
  });
}

/** The beat between one stage of a demonstration and the next. */
export function beatMs(random: Random): number {
  return between(random, 650, 1400);
}

export type Fragment = { text: string; pasted: boolean };

/**
 * Nobody types a 32-character opaque token by hand, and nobody who did would
 * get it right first time. Splitting a command into what a person types and
 * what they paste is what makes a demonstration believable: the prose is
 * typed, the URL and the long id arrive whole.
 */
const PASTED = /(https?:\/\/\S+|\b[0-9]{9,}\b|\b[A-Za-z0-9_-]{24,}\b)/g;

export function fragments(command: string): Fragment[] {
  const parts: Fragment[] = [];
  let at = 0;

  for (const match of command.matchAll(PASTED)) {
    const start = match.index;

    if (start > at) {
      parts.push({ text: command.slice(at, start), pasted: false });
    }

    parts.push({ text: match[0], pasted: true });
    at = start + match[0].length;
  }

  if (at < command.length) {
    parts.push({ text: command.slice(at), pasted: false });
  }

  return parts.length > 0 ? parts : [{ text: command, pasted: false }];
}

/** Finding the value, switching window and pressing paste: not instant. */
export function reachForClipboardMs(random: Random): number {
  return between(random, 520, 1300);
}

/**
 * A terminal in bracketed-paste mode wraps what is pasted in escape markers,
 * and readline hands them back as part of the answer. Stripping control bytes
 * also covers the stray characters a long URL can pick up on its way through
 * a clipboard.
 */
export function cleanPastedAnswer(answer: string): string {
  return answer
    .replace(/\u001b\[20[01]~/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/#_?$/, '');
}


/**
 * MM:SS. Rounds once, to the whole second, and derives both halves from that:
 * rounding the seconds while flooring the minutes separately turns 119.6 into
 * "1:00", a range that then reads as ending before it starts.
 */
export function formatStamp(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));

  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
