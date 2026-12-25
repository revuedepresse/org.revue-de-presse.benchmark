import { describe, expect, it } from 'vitest';
import { EMPTY_DAY_KEY, UNREADABLE_DAY_KEY, emptyMessageKeyFor } from './empty-state';

describe('what an empty reading says', () => {
  it('says the day is empty when the day really is empty', () => {
    expect(emptyMessageKeyFor(null)).toBe(EMPTY_DAY_KEY);
  });

  it('says the day could not be read when the fetch failed', () => {
    expect(emptyMessageKeyFor(new Error('Upstream highlights fetch failed'))).toBe(
      UNREADABLE_DAY_KEY,
    );
  });

  it('does not call an upstream refusal an empty day', () => {
    // A rate-limited or unreachable API once read as "no news that day", which
    // is a different claim and a wrong one for an archive.
    expect(emptyMessageKeyFor({ statusCode: 429 })).toBe(UNREADABLE_DAY_KEY);
    expect(emptyMessageKeyFor({ statusCode: 500 })).toBe(UNREADABLE_DAY_KEY);
  });
});
