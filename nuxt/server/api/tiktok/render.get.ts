import { stat, open } from 'node:fs/promises';
import { join } from 'node:path';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

// The day's rendered video, so the studio page can show what is about to be
// published. The renders live outside public/ — they are build output of the
// publisher, not site assets — so they are served deliberately, by date, and
// by nothing else.
//
// Range requests are answered properly: a <video> asks for a small range
// first and starts playing from it, so without this the browser has to buffer
// the whole file (9 MB for a typical day) before the first frame appears, and
// seeking does nothing at all.
export default defineEventHandler(async (event): Promise<Buffer> => {
  const date = (getQuery(event).date as string | undefined) ?? '';
  if (!DATE_PATTERN.test(date)) {
    throw createError({ statusCode: 400, statusMessage: 'Date attendue au format AAAA-MM-JJ.' });
  }

  const renderDir = (useRuntimeConfig().tiktokRenderDir as string) || '';
  const videoPath = join(renderDir, `${date}.mp4`);

  let size: number;
  try {
    size = (await stat(videoPath)).size;
  } catch {
    throw createError({ statusCode: 404, statusMessage: `Aucune vidéo rendue pour le ${date}.` });
  }

  setHeader(event, 'content-type', 'video/mp4');
  setHeader(event, 'accept-ranges', 'bytes');
  setHeader(event, 'cache-control', 'no-store');

  const requested = parseRange(getHeader(event, 'range'), size);
  if (requested === 'unsatisfiable') {
    setHeader(event, 'content-range', `bytes */${size}`);
    throw createError({ statusCode: 416, statusMessage: 'Plage demandée hors du fichier.' });
  }

  const start = requested?.start ?? 0;
  const end = requested?.end ?? size - 1;
  const length = end - start + 1;

  if (requested) {
    setResponseStatus(event, 206);
    setHeader(event, 'content-range', `bytes ${start}-${end}/${size}`);
  }
  setHeader(event, 'content-length', String(length));

  const file = await open(videoPath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await file.read(buffer, 0, length, start);

    return bytesRead === length ? buffer : buffer.subarray(0, bytesRead);
  } finally {
    await file.close();
  }
});

type Range = { start: number; end: number };

function parseRange(header: string | undefined, size: number): Range | 'unsatisfiable' | null {
  if (!header) {
    return null;
  }

  const match = RANGE_PATTERN.exec(header.trim());
  if (!match) {
    // A multi-range or malformed header: answering with the whole file is
    // what the spec allows, and is what every player copes with.
    return null;
  }

  const [, rawStart, rawEnd] = match;

  // `bytes=-500` means the last 500 bytes.
  if (rawStart === '') {
    const suffix = Number(rawEnd);
    if (!rawEnd || suffix <= 0) {
      return 'unsatisfiable';
    }
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }

  const start = Number(rawStart);
  if (start >= size) {
    return 'unsatisfiable';
  }

  const end = rawEnd === '' ? size - 1 : Math.min(Number(rawEnd), size - 1);

  return end < start ? 'unsatisfiable' : { start, end };
}
