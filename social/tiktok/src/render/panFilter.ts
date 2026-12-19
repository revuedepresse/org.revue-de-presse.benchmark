import type { PanPlan } from './panPlan.ts';

export const WIDTH = 1080;
export const HEIGHT = 1920;

export interface DockBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ffmpeg splits a filter chain on commas, so a comma inside a function call
// has to be escaped.
const comma = '\\,';

export function panFilter(plan: PanPlan, dock?: DockBox): string {
  const panned = `clip(n-${plan.holdTopFrames}${comma}0${comma}${plan.panFrames})`;
  const offset =
    plan.panFrames === 0 || plan.distancePx === 0
      ? '0'
      : `min(round(${panned}*${plan.distancePx}/${plan.panFrames})${comma}in_h-out_h)`;

  const crop = `crop=${WIDTH}:${HEIGHT}:0:${offset}`;
  const pinned = dock !== undefined && dock.width > 0 && dock.height > 0;

  return pinned
    ? `[0:v]${crop}[col];[col][1:v]overlay=${Math.round(dock.x)}:${Math.round(dock.y)}`
    : `[0:v]${crop}`;
}
