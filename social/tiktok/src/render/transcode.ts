import { execa } from 'execa';

export interface TranscodeOpts {
  // Seconds to skip from the start of the input. Used to drop the leading
  // blank/white frames Playwright records between page creation and the
  // first content paint. Re-encoding makes the seek frame-accurate.
  trimStartSec?: number;
}

export async function transcode(
  inputWebm: string,
  outputMp4: string,
  opts: TranscodeOpts = {},
): Promise<void> {
  const args: string[] = ['-y'];
  // `-ss` before `-i` is input seeking; combined with re-encode below this
  // is both fast and frame-accurate. Threshold avoids passing a negligible
  // value when there's nothing useful to skip.
  if (opts.trimStartSec !== undefined && opts.trimStartSec > 0.05) {
    args.push('-ss', opts.trimStartSec.toFixed(3));
  }
  args.push(
    '-i', inputWebm,
    // A silent audio track, rather than no audio track at all.
    //
    // The capture has nothing to play and `-an` said so honestly, but a
    // file with zero audio streams is not what a short-video platform
    // expects: an upload of one sat in PROCESSING_UPLOAD indefinitely,
    // with no fail_reason to explain itself and no notification ever
    // reaching the account. Silence that is declared costs a few kilobytes
    // and leaves nothing to interpret.
    //
    // anullsrc generates it; -shortest ends it with the video rather than
    // letting an endless source run forever.
    '-f', 'lavfi',
    '-i', 'anullsrc=r=44100:cl=stereo',
    // Recording is at the CSS-viewport size (540x960, 9:16); scale up to
    // TikTok's 1080x1920 with lanczos for sharper text. No padding needed:
    // input and output aspect ratios match exactly.
    '-vf', 'scale=1080:1920:flags=lanczos',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '21',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-r', '30',
    '-c:a', 'aac',
    '-b:a', '64k',
    '-shortest',
    outputMp4,
  );
  await execa('ffmpeg', args);
}
