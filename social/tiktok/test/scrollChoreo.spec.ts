import { describe, expect, it } from 'vitest';
import {
  buildSteps,
  CAPTURE_FOOTROOM_PX,
  scrollTargetFor,
  CHOREO_TOTAL_MS,
  HOLD_TOP_MS,
  SCROLL_MS,
  HOLD_END_MS,
} from '../src/render/scrollChoreo.ts';

describe('buildSteps', () => {
  const targetY = 3000;
  const steps = buildSteps(targetY);

  it('starts at (0, 0)', () => {
    expect(steps[0]).toEqual({ atMs: 0, scrollY: 0 });
  });

  it('CHOREO_TOTAL_MS = HOLD_TOP_MS + SCROLL_MS + HOLD_END_MS = 23500', () => {
    expect(CHOREO_TOTAL_MS).toBe(HOLD_TOP_MS + SCROLL_MS + HOLD_END_MS);
    expect(CHOREO_TOTAL_MS).toBe(23_500);
  });

  it('ends at total = 23500 ms and scrollY = targetY', () => {
    expect(steps[steps.length - 1]?.atMs).toBe(CHOREO_TOTAL_MS);
    expect(steps[steps.length - 1]?.scrollY).toBe(targetY);
  });

  it('exits the top hold at scrollY === 0', () => {
    const exitHoldTop = steps.find((s) => s.atMs === HOLD_TOP_MS);
    expect(exitHoldTop?.scrollY).toBe(0);
  });

  it('reaches scrollY === targetY at the end of the scroll region', () => {
    const endScroll = steps.find((s) => s.atMs === HOLD_TOP_MS + SCROLL_MS);
    expect(endScroll?.scrollY).toBe(targetY);
  });

  it('is monotonic non-decreasing in scrollY', () => {
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]!.scrollY).toBeGreaterThanOrEqual(steps[i - 1]!.scrollY);
    }
  });

  it('has approximately constant velocity inside the scroll region', () => {
    const inside = steps.filter(
      (s) => s.atMs > HOLD_TOP_MS && s.atMs < HOLD_TOP_MS + SCROLL_MS,
    );
    const diffs: number[] = [];
    for (let i = 1; i < inside.length; i++) {
      diffs.push(
        (inside[i]!.scrollY - inside[i - 1]!.scrollY) /
          (inside[i]!.atMs - inside[i - 1]!.atMs),
      );
    }
    const min = Math.min(...diffs);
    const max = Math.max(...diffs);
    expect(max - min).toBeLessThan(0.01);
  });
});

describe('scrollTargetFor', () => {
  // The date bar is pinned to the bottom of the viewport and paints over the
  // content rather than displacing it, so a target that only brings the last
  // post's bottom edge to the bottom of the viewport leaves that post cut off
  // behind the bar — through the whole closing hold, which is the frame a
  // reader is left looking at.
  it('clears the bar the page keeps pinned over its own content', () => {
    const target = scrollTargetFor({
      lastItemBottom: 9000,
      viewportHeight: 960,
      bottomOverlayHeight: 56,
    });

    expect(target).toBe(9000 - 960 + 56 + CAPTURE_FOOTROOM_PX);
  });

  it('matches the old arithmetic when nothing is pinned', () => {
    expect(
      scrollTargetFor({ lastItemBottom: 5000, viewportHeight: 960, bottomOverlayHeight: 0 }),
    ).toBe(5000 - 960 + CAPTURE_FOOTROOM_PX);
  });

  it('does not scroll a day that already fits', () => {
    expect(
      scrollTargetFor({ lastItemBottom: 400, viewportHeight: 960, bottomOverlayHeight: 56 }),
    ).toBe(0);
  });
});
