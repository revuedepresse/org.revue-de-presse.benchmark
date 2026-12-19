import { describe, expect, it } from 'vitest';
import { planPan } from '../src/render/panPlan.ts';
import { panFilter, WIDTH, HEIGHT } from '../src/render/panFilter.ts';

const plan = planPan({ distancePx: 4290, targetPanMs: 17_200, holdTopMs: 1_000, holdEndMs: 1_800, fps: 60 });

describe('panFilter', () => {
  it('crops the frame the output needs', () => {
    expect(panFilter(plan)).toContain(`crop=${WIDTH}:${HEIGHT}:0:`);
    expect([WIDTH, HEIGHT]).toEqual([1080, 1920]);
  });

  it('offsets the crop by the share of the distance the frame has panned', () => {
    expect(panFilter(plan)).toContain(
      `round(clip(n-${plan.holdTopFrames}\\,0\\,${plan.panFrames})*${plan.distancePx}/${plan.panFrames})`,
    );
  });

  it('never reads past the bottom of the column', () => {
    expect(panFilter(plan)).toContain('min(');
    expect(panFilter(plan)).toContain('in_h-out_h');
  });

  it('overlays the dock where the live page pins it', () => {
    const out = panFilter(plan, { x: 60, y: 1786, width: 960, height: 134 });
    expect(out).toContain('overlay=60:1786');
    expect(out).toContain('[col]');
  });

  it('omits the overlay when nothing is pinned', () => {
    expect(panFilter(plan)).not.toContain('overlay');
  });

  it('omits the overlay for a dock with no area', () => {
    expect(panFilter(plan, { x: 0, y: 0, width: 0, height: 0 })).not.toContain('overlay');
  });

  it('holds still when there is nothing to pan', () => {
    const still = planPan({ distancePx: 0, targetPanMs: 3_000, holdTopMs: 1_000, holdEndMs: 1_800, fps: 60 });
    expect(panFilter(still)).toContain(`crop=${WIDTH}:${HEIGHT}:0:0`);
  });
});
