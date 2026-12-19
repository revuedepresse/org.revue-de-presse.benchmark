import { execa } from 'execa';
import { join } from 'node:path';
import { panFilter, type DockBox } from './panFilter.ts';
import type { PanPlan } from './panPlan.ts';

export interface PanSource {
  columnPath: string;
  dockPath?: string;
  dock?: DockBox;
}

export class RenderPanError extends Error {
  readonly exitCode = 15;
  constructor(message: string) {
    super(message);
    this.name = 'RenderPanError';
  }
}

function pinned(source: PanSource): boolean {
  return (
    source.dockPath !== undefined &&
    source.dock !== undefined &&
    source.dock.width > 0 &&
    source.dock.height > 0
  );
}

function inputs(source: PanSource, fps: number, withAudio: boolean): string[] {
  const rate = String(fps);
  const args = ['-loop', '1', '-framerate', rate, '-i', source.columnPath];
  if (pinned(source)) args.push('-loop', '1', '-framerate', rate, '-i', source.dockPath as string);
  if (withAudio) args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  return args;
}

async function run(args: string[]): Promise<void> {
  try {
    await execa('ffmpeg', args);
  } catch (e) {
    throw new RenderPanError((e as Error).message);
  }
}

export async function renderPan(
  source: PanSource,
  plan: PanPlan,
  mp4Path: string,
  fps: number,
): Promise<void> {
  await run([
    '-y',
    ...inputs(source, fps, true),
    '-filter_complex', panFilter(plan, pinned(source) ? source.dock : undefined),
    '-frames:v', String(plan.totalFrames),
    '-r', String(fps),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '21',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-c:a', 'aac',
    '-b:a', '64k',
    '-shortest',
    mp4Path,
  ]);
}

export async function panFrames(
  source: PanSource,
  plan: PanPlan,
  outDir: string,
  fps: number,
): Promise<string> {
  const pattern = join(outDir, 'frame-%05d.png');
  await run([
    '-y',
    ...inputs(source, fps, false),
    '-filter_complex', panFilter(plan, pinned(source) ? source.dock : undefined),
    '-frames:v', String(plan.totalFrames),
    '-r', String(fps),
    '-c:v', 'png',
    pattern,
  ]);
  return pattern;
}
