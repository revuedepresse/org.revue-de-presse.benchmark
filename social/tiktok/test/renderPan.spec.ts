import { describe, expect, it, beforeAll } from 'vitest';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execa } from 'execa';
import { planPan } from '../src/render/panPlan.ts';
import { panFrames, renderPan } from '../src/render/renderPan.ts';
import { WIDTH, HEIGHT } from '../src/render/panFilter.ts';

// A column tall enough to pan over, carrying a pattern whose rows differ, so
// that a shift of one row is detectable.
const COLUMN_HEIGHT = 4_000;
const FPS = 60;

describe('renderPan', { timeout: 180_000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pan-'));
  const column = join(dir, 'column.png');

  beforeAll(async () => {
    await execa('ffmpeg', [
      '-y',
      '-f', 'lavfi',
      '-i', `testsrc=size=${WIDTH}x${COLUMN_HEIGHT}:rate=1:duration=1`,
      '-frames:v', '1',
      column,
    ]);
  });

  // Short holds and a short pan: the invariant is about every frame, so a
  // few dozen prove it as well as a few thousand, and far quicker.
  const plan = () =>
    planPan({
      distancePx: COLUMN_HEIGHT - HEIGHT,
      targetPanMs: 500,
      holdTopMs: 100,
      holdEndMs: 100,
      fps: FPS,
    });

  async function greyFrames(path: string, count: number, width: number, height: number) {
    const { stdout } = await execa(
      'ffmpeg',
      ['-v', 'error', '-i', path, '-pix_fmt', 'gray', '-f', 'rawvideo', '-'],
      { encoding: 'buffer', maxBuffer: 1024 * 1024 * 1024 },
    );
    const size = width * height;
    expect(stdout.length).toBe(size * count);
    return Array.from({ length: count }, (_, i) => stdout.subarray(i * size, (i + 1) * size));
  }

  it('shifts by exactly the planned step, every frame, and matches the column it was cut from', async () => {
    const p = plan();
    const sequence = await panFrames({ columnPath: column }, p, dir, FPS);
    const frames = await greyFrames(sequence, p.totalFrames, WIDTH, HEIGHT);

    const source = (await greyFrames(column, 1, WIDTH, COLUMN_HEIGHT))[0];
    const rowsOf = (buf: Uint8Array, offset: number): Uint8Array =>
      buf.subarray(offset * WIDTH, (offset + HEIGHT) * WIDTH);

    // Every frame is the column at the offset the plan says, to the byte.
    for (let n = 0; n < p.totalFrames; n += 1) {
      const expected = Math.min(
        Math.min(Math.max(n - p.holdTopFrames, 0), p.panFrames) * p.stepPx,
        COLUMN_HEIGHT - HEIGHT,
      );
      expect(Buffer.compare(frames[n], rowsOf(source, expected))).toBe(0);
    }
  });

  it('holds still at the top, then at the end, for the frames the plan counted', async () => {
    const p = plan();
    const sequence = await panFrames({ columnPath: column }, p, dir, FPS);
    const frames = await greyFrames(sequence, p.totalFrames, WIDTH, HEIGHT);

    for (let n = 1; n < p.holdTopFrames; n += 1) {
      expect(Buffer.compare(frames[n], frames[0])).toBe(0);
    }
    const last = p.totalFrames - 1;
    for (let n = p.totalFrames - p.holdEndFrames; n < last; n += 1) {
      expect(Buffer.compare(frames[n], frames[last])).toBe(0);
    }
  });

  it('writes an mp4 of the planned length, at the planned frame rate', async () => {
    const p = plan();
    const mp4 = join(dir, 'out.mp4');
    await renderPan({ columnPath: column }, p, mp4, FPS);

    const { stdout } = await execa('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,nb_frames,r_frame_rate',
      '-of', 'csv=p=0',
      mp4,
    ]);
    const [width, height, rate, count] = stdout.trim().split(',');
    expect([Number(width), Number(height)]).toEqual([WIDTH, HEIGHT]);
    expect(rate).toBe(`${FPS}/1`);
    expect(Number(count)).toBe(p.totalFrames);
  });
});
