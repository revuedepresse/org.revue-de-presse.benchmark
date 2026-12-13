import { describe, expect, it, beforeAll } from 'vitest';
import { mkdtempSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execa } from 'execa';
import { transcode } from '../src/render/transcode.ts';

describe('transcode', { timeout: 60_000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'transcode-'));
  const webm = join(dir, 'in.webm');
  const mp4 = join(dir, 'out.mp4');

  beforeAll(async () => {
    // Synthesise a 2-second 540x960 webm with ffmpeg's testsrc: the size
    // Playwright actually records at, so what transcode() is handed here is
    // the shape it is handed in production — and the 1080x1920 asserted
    // below is now genuinely the lanczos upscale doing its work rather than
    // a size that passed straight through.
    //
    // `-deadline realtime -cpu-used 8` because the fixture's only job is to
    // be a valid VP8 file. At the default deadline and 1080x1920 this hook
    // ran past 200 seconds on ffmpeg 8 and timed the suite out; it is under
    // seven here, and nothing in the assertions depends on how well the
    // throwaway input was compressed.
    await execa('ffmpeg', [
      '-y',
      '-f', 'lavfi',
      '-i', 'testsrc=size=540x960:rate=30',
      '-t', '2',
      '-c:v', 'libvpx',
      '-b:v', '500k',
      '-deadline', 'realtime',
      '-cpu-used', '8',
      webm,
    ]);
  }, 60_000);

  it('produces a 1080x1920 H.264 yuv420p mp4 from a webm', async () => {
    await transcode(webm, mp4);
    expect(existsSync(mp4)).toBe(true);
    expect(statSync(mp4).size).toBeGreaterThan(10_000);

    const { stdout } = await execa('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,codec_name,pix_fmt',
      '-of', 'csv=p=0',
      mp4,
    ]);
    expect(stdout.trim()).toBe('h264,1080,1920,yuv420p');
  });

  it('upscales a 540x960 input to 1080x1920 output', async () => {
    const smallWebm = join(dir, 'small.webm');
    const upscaled = join(dir, 'upscaled.mp4');
    await execa('ffmpeg', [
      '-y',
      '-f', 'lavfi',
      '-i', 'testsrc=size=540x960:rate=30',
      '-t', '1',
      '-c:v', 'libvpx',
      '-b:v', '300k',
      smallWebm,
    ]);
    await transcode(smallWebm, upscaled);
    const { stdout } = await execa('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height',
      '-of', 'csv=p=0',
      upscaled,
    ]);
    expect(stdout.trim()).toBe('1080,1920');
  });

  it('trimStartSec drops the leading window from the output', async () => {
    const trimmed = join(dir, 'trimmed.mp4');
    await transcode(webm, trimmed, { trimStartSec: 1 });
    const { stdout } = await execa('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'csv=p=0',
      trimmed,
    ]);
    // Source synth is 2s @ 30fps; trimming 1s should yield ~1s output.
    // Allow a small frame-rounding window around the target duration.
    const duration = Number(stdout.trim());
    expect(duration).toBeGreaterThan(0.85);
    expect(duration).toBeLessThan(1.15);
  });

  it('produces a faststart MP4 (moov atom before mdat)', async () => {
    // ffprobe -show_format reveals the brand; the trustworthy check is
    // that the moov header lands in the first 1MB of the file.
    const { stdout } = await execa('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=format_name',
      '-of', 'csv=p=0',
      mp4,
    ]);
    expect(stdout.trim()).toContain('mp4');

    // Cheap "faststart" sniff: header within the first 1 MiB.
    const { readFileSync } = await import('node:fs');
    const head = readFileSync(mp4).subarray(0, 1024 * 1024);
    expect(head.includes(Buffer.from('moov'))).toBe(true);
  });
});

// A file with zero audio streams is not what a short-video platform
// expects: an upload of one sat in PROCESSING_UPLOAD indefinitely, with no
// fail_reason and no notification ever reaching the account. The capture
// still has nothing to play -- the track is silent -- but silence that is
// declared leaves nothing to interpret.
describe('the audio track', { timeout: 120_000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'transcode-audio-'));
  const webm = join(dir, 'in.webm');
  const mp4 = join(dir, 'out.mp4');

  beforeAll(async () => {
    await execa('ffmpeg', [
      '-y',
      '-f', 'lavfi',
      '-i', 'testsrc=size=540x960:rate=30',
      '-t', '2',
      '-c:v', 'libvpx',
      '-b:v', '500k',
      '-deadline', 'realtime',
      '-cpu-used', '8',
      webm,
    ]);
    await transcode(webm, mp4);
  }, 120_000);

  async function streamField(stream: string, field: string): Promise<string> {
    const { stdout } = await execa('ffprobe', [
      '-v', 'error',
      '-select_streams', stream,
      '-show_entries', `stream=${field}`,
      '-of', 'csv=p=0',
      mp4,
    ]);

    return stdout.trim();
  }

  it('exists at all, where there used to be no audio stream', async () => {
    expect(await streamField('a', 'codec_name')).toContain('aac');
  });

  it('does not outlast the video it accompanies', async () => {
    // -shortest, so the endless generated source cannot run past the frames.
    const video = Number.parseFloat(await streamField('v:0', 'duration'));
    const audio = Number.parseFloat(await streamField('a:0', 'duration'));

    expect(Math.abs(audio - video)).toBeLessThan(1);
  });

  it('is silent', async () => {
    // volumedetect reports -91 dB for digital silence; anything audible
    // would be far above it, and a track that played a sound of its own
    // would be worse than no track at all.
    const { stderr } = await execa('ffmpeg', [
      '-i', mp4,
      '-af', 'volumedetect',
      '-f', 'null',
      '-',
    ]);

    const peak = /max_volume: (-?\d+(?:\.\d+)?) dB/.exec(stderr);
    expect(peak).not.toBeNull();
    expect(Number.parseFloat(peak![1])).toBeLessThan(-80);
  });
});
