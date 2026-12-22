import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CADENCE,
  canFetchFeed,
  nextFeedDelay,
  type FeedConditions,
} from '../../src/utils/feed-resumption';

const conditions = (over: Partial<FeedConditions> = {}): FeedConditions => ({
  online: true,
  visible: true,
  installed: false,
  saveData: false,
  consecutiveFailures: 0,
  ...over,
});

describe('nextFeedDelay', () => {
  it('asks for nothing while the network is gone', () => {
    expect(nextFeedDelay(conditions({ online: false }))).toBeNull();
    expect(canFetchFeed(conditions({ online: false }))).toBe(false);
  });

  it('asks for nothing while nobody is looking', () => {
    expect(nextFeedDelay(conditions({ visible: false }))).toBeNull();
  });

  it('keeps the ordinary cadence when nothing was interrupted', () => {
    expect(nextFeedDelay(conditions())).toBe(DEFAULT_CADENCE.steadyMs);
  });

  it('owes an interrupted surface a fetch sooner than a whole interval', () => {
    const resumed = nextFeedDelay(conditions(), DEFAULT_CADENCE, true);

    expect(resumed).toBe(DEFAULT_CADENCE.resumeMs);
    expect(resumed).toBeLessThan(DEFAULT_CADENCE.steadyMs);
  });

  it('never makes a quicker cadence wait longer just because it resumed', () => {
    const brisk = { steadyMs: 5_000, resumeMs: 20_000, ceilingMs: 300_000 };

    expect(nextFeedDelay(conditions(), brisk, true)).toBe(5_000);
  });

  it('spends less on a reader who asked for less data', () => {
    expect(nextFeedDelay(conditions({ saveData: true }))).toBe(DEFAULT_CADENCE.steadyMs * 2);
  });

  it('backs off further with each failure in a row', () => {
    const one = nextFeedDelay(conditions({ consecutiveFailures: 1 })) ?? 0;
    const two = nextFeedDelay(conditions({ consecutiveFailures: 2 })) ?? 0;
    const three = nextFeedDelay(conditions({ consecutiveFailures: 3 })) ?? 0;

    expect(one).toBeLessThan(two);
    expect(two).toBeLessThan(three);
  });

  it('holds the backoff at its ceiling rather than growing without end', () => {
    expect(nextFeedDelay(conditions({ consecutiveFailures: 40 }))).toBe(DEFAULT_CADENCE.ceilingMs);
  });

  it('retries sooner in an installed app, which has no address bar to retry from', () => {
    const inApp = nextFeedDelay(conditions({ consecutiveFailures: 2, installed: true })) ?? 0;
    const inTab = nextFeedDelay(conditions({ consecutiveFailures: 2, installed: false })) ?? 0;

    expect(inApp).toBeLessThan(inTab);
  });

  it('never proposes a delay so short it becomes a spin', () => {
    const brisk = { steadyMs: 1_000, resumeMs: 2, ceilingMs: 10_000 };

    expect(nextFeedDelay(conditions({ consecutiveFailures: 1, installed: true }), brisk)).toBe(1_000);
  });
});
