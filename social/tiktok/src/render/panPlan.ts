export interface PanInput {
  distancePx: number;
  targetPanMs: number;
  holdTopMs: number;
  holdEndMs: number;
  fps: number;
}

export interface PanPlan {
  stepPx: number;
  panFrames: number;
  holdTopFrames: number;
  holdEndFrames: number;
  totalFrames: number;
  travelPx: number;
  durationMs: number;
}

const framesFor = (ms: number, fps: number): number => Math.max(0, Math.round((ms / 1000) * fps));

export function planPan(input: PanInput): PanPlan {
  const distancePx = Math.max(0, Math.round(input.distancePx));
  const holdTopFrames = framesFor(input.holdTopMs, input.fps);
  const holdEndFrames = framesFor(input.holdEndMs, input.fps);

  let stepPx = 0;
  let panFrames = 0;
  if (distancePx > 0) {
    const targetPanFrames = Math.max(1, framesFor(input.targetPanMs, input.fps));
    const exact = distancePx / targetPanFrames;
    const candidates = [Math.floor(exact), Math.ceil(exact)]
      .map((step) => Math.max(1, step))
      .map((step) => ({ step, frames: Math.max(1, Math.round(distancePx / step)) }));
    const closest = candidates.reduce((best, c) =>
      Math.abs(c.frames - targetPanFrames) < Math.abs(best.frames - targetPanFrames) ? c : best,
    );
    stepPx = closest.step;
    panFrames = closest.frames;
  }

  const travelPx = stepPx * panFrames;
  const totalFrames = holdTopFrames + panFrames + holdEndFrames;

  return {
    stepPx,
    panFrames,
    holdTopFrames,
    holdEndFrames,
    totalFrames,
    travelPx,
    durationMs: (totalFrames / input.fps) * 1000,
  };
}
