import { describe, expect, it } from 'vitest';
import { planPan } from '../src/render/panPlan.ts';

const choreo = { targetPanMs: 20_000, holdTopMs: 1_000, holdEndMs: 1_800, fps: 60 };

describe('planPan', () => {
  it('advances the same whole number of pixels every frame', () => {
    const p = planPan({ distancePx: 4290, ...choreo });
    expect(Number.isInteger(p.stepPx)).toBe(true);
    expect(p.stepPx).toBeGreaterThanOrEqual(1);
    expect(p.stepPx * p.panFrames).toBe(p.travelPx);
  });

  it('travels within one step of the distance it was asked for', () => {
    for (const distancePx of [4290, 4291, 1, 999, 12_345]) {
      const p = planPan({ distancePx, ...choreo });
      expect(Math.abs(p.travelPx - distancePx)).toBeLessThan(p.stepPx);
    }
  });

  it('picks the step whose pan lands closest to the pace it was given', () => {
    // A whole-pixel step cannot land on an arbitrary duration: 4291 px over
    // 1200 frames wants 3.576 px a frame, and the two reachable paces are
    // 1430 frames at 3 px and 1073 at 4. Uniform motion is the requirement;
    // the duration is the target it gets as close to as whole pixels allow.
    const p = planPan({ distancePx: 4291, ...choreo });
    const target = 1200;
    for (const step of [p.stepPx - 1, p.stepPx + 1]) {
      if (step < 1) continue;
      const frames = Math.max(1, Math.round(4291 / step));
      expect(Math.abs(frames - target)).toBeGreaterThanOrEqual(Math.abs(p.panFrames - target));
    }
  });

  it('stays within a quarter of the pace it was given', () => {
    for (const distancePx of [4290, 4291, 2145, 6000]) {
      const p = planPan({ distancePx, ...choreo });
      const panMs = (p.panFrames / choreo.fps) * 1000;
      expect(Math.abs(panMs - choreo.targetPanMs) / choreo.targetPanMs).toBeLessThan(0.25);
    }
  });

  it('holds still for a day with nothing to scroll', () => {
    const p = planPan({ distancePx: 0, ...choreo, targetPanMs: 3_000 });
    expect(p.travelPx).toBe(0);
    expect(p.panFrames).toBe(0);
    expect(p.totalFrames).toBeGreaterThan(0);
    expect(Number.isFinite(p.durationMs)).toBe(true);
  });

  it('counts the holds in whole frames', () => {
    const p = planPan({ distancePx: 4290, ...choreo });
    expect(p.holdTopFrames).toBe(60);
    expect(p.holdEndFrames).toBe(108);
    expect(p.totalFrames).toBe(p.holdTopFrames + p.panFrames + p.holdEndFrames);
  });

  it('never asks for a fractional pixel, whatever the frame rate', () => {
    for (const fps of [24, 30, 50, 60]) {
      const p = planPan({ distancePx: 4291, ...choreo, fps });
      expect(Number.isInteger(p.stepPx)).toBe(true);
      expect(Number.isInteger(p.panFrames)).toBe(true);
      expect(Number.isInteger(p.totalFrames)).toBe(true);
    }
  });
});
