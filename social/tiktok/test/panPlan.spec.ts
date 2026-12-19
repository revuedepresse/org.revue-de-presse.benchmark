import { describe, expect, it } from 'vitest';
import { offsetForFrame, planPan } from '../src/render/panPlan.ts';

const choreo = { targetPanMs: 17_200, holdTopMs: 1_000, holdEndMs: 1_800, fps: 60 };

const offsets = (p: ReturnType<typeof planPan>): number[] =>
  Array.from({ length: p.totalFrames }, (_, n) => offsetForFrame(p, n));

describe('planPan', () => {
  it('pans for exactly as long as it was asked to, whatever the distance', () => {
    for (const distancePx of [4106, 4130, 4291, 4322, 999, 12_345]) {
      const p = planPan({ distancePx, ...choreo });
      expect((p.panFrames / choreo.fps) * 1000).toBeCloseTo(choreo.targetPanMs, 6);
    }
  });

  it('travels the distance it was given, to the pixel', () => {
    for (const distancePx of [4106, 4130, 4291, 1, 999, 12_345]) {
      const p = planPan({ distancePx, ...choreo });
      expect(p.travelPx).toBe(distancePx);
      expect(offsetForFrame(p, p.holdTopFrames + p.panFrames)).toBe(distancePx);
    }
  });

  it('places every frame on a whole pixel, moving forward and never back', () => {
    const p = planPan({ distancePx: 4130, ...choreo });
    const seen = offsets(p);
    for (const offset of seen) expect(Number.isInteger(offset)).toBe(true);
    for (let n = 1; n < seen.length; n += 1) {
      expect(seen[n]).toBeGreaterThanOrEqual(seen[n - 1]);
    }
  });

  it('moves by the same amount every frame, give or take the pixel it cannot split', () => {
    for (const distancePx of [4106, 4130, 4322]) {
      const p = planPan({ distancePx, ...choreo });
      const seen = offsets(p).slice(p.holdTopFrames, p.holdTopFrames + p.panFrames + 1);
      const steps = seen.slice(1).map((o, i) => o - seen[i]);
      expect(Math.min(...steps)).toBe(Math.floor(p.pxPerFrame));
      expect(Math.max(...steps)).toBe(Math.ceil(p.pxPerFrame));
    }
  });

  it('keeps the same pace a column a few pixels taller would get', () => {
    // The reason this planner exists: 4106 px and 4130 px used to land on
    // either side of a rounding boundary and pan at 180 and 240 px a second.
    const shorter = planPan({ distancePx: 4106, ...choreo });
    const taller = planPan({ distancePx: 4130, ...choreo });
    const paceOf = (p: ReturnType<typeof planPan>) => p.pxPerFrame * choreo.fps;
    expect(Math.abs(paceOf(taller) - paceOf(shorter)) / paceOf(shorter)).toBeLessThan(0.01);
  });

  it('holds still for a day with nothing to scroll', () => {
    const p = planPan({ distancePx: 0, ...choreo, targetPanMs: 3_000 });
    expect(p.travelPx).toBe(0);
    expect(p.panFrames).toBe(0);
    expect(p.pxPerFrame).toBe(0);
    expect(p.totalFrames).toBeGreaterThan(0);
    expect(offsetForFrame(p, 42)).toBe(0);
  });

  it('counts the holds in whole frames', () => {
    const p = planPan({ distancePx: 4130, ...choreo });
    expect(p.holdTopFrames).toBe(60);
    expect(p.holdEndFrames).toBe(108);
    expect(p.totalFrames).toBe(p.holdTopFrames + p.panFrames + p.holdEndFrames);
  });

  it('never asks for a fractional frame, whatever the frame rate', () => {
    for (const fps of [24, 30, 50, 60]) {
      const p = planPan({ distancePx: 4291, ...choreo, fps });
      expect(Number.isInteger(p.panFrames)).toBe(true);
      expect(Number.isInteger(p.totalFrames)).toBe(true);
      expect(offsets(p).every(Number.isInteger)).toBe(true);
    }
  });
});
