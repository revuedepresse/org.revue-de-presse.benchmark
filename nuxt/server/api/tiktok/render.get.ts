import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// The day's rendered video, so the studio page can show what is about to be
// published. The renders live outside public/ — they are build output of the
// publisher, not site assets — so they are served deliberately, by date, and
// by nothing else.
export default defineEventHandler(async (event): Promise<Buffer> => {
  const date = (getQuery(event).date as string | undefined) ?? '';
  if (!DATE_PATTERN.test(date)) {
    throw createError({ statusCode: 400, statusMessage: 'Date attendue au format AAAA-MM-JJ.' });
  }

  const renderDir = (useRuntimeConfig().tiktokRenderDir as string) || '';

  let bytes: Buffer;
  try {
    bytes = await readFile(join(renderDir, `${date}.mp4`));
  } catch {
    throw createError({ statusCode: 404, statusMessage: `Aucune vidéo rendue pour le ${date}.` });
  }

  setHeader(event, 'content-type', 'video/mp4');
  setHeader(event, 'cache-control', 'no-store');

  return bytes;
});
