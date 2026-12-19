export interface PanInput {
  distancePx: number;
  targetPanMs: number;
  holdTopMs: number;
  holdEndMs: number;
  fps: number;
}

export interface PanPlan {
  distancePx: number;
  pxPerFrame: number;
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

  const panFrames = distancePx > 0 ? Math.max(1, framesFor(input.targetPanMs, input.fps)) : 0;
  const pxPerFrame = panFrames > 0 ? distancePx / panFrames : 0;

  const totalFrames = holdTopFrames + panFrames + holdEndFrames;

  return {
    distancePx,
    pxPerFrame,
    panFrames,
    holdTopFrames,
    holdEndFrames,
    totalFrames,
    travelPx: panFrames > 0 ? distancePx : 0,
    durationMs: (totalFrames / input.fps) * 1000,
  };
}

// Where frame `n` sits in the column. The renderer computes this same
// rounding inside ffmpeg; this is what the proof compares it against.
export function offsetForFrame(plan: PanPlan, n: number): number {
  if (plan.panFrames === 0) return 0;
  const panned = Math.min(Math.max(n - plan.holdTopFrames, 0), plan.panFrames);
  return Math.round((panned * plan.distancePx) / plan.panFrames);
}
