import { readdir } from 'node:fs/promises';

const RENDER_PATTERN = /^(\d{4}-\d{2}-\d{2})\.mp4$/;

export default defineEventHandler(async (): Promise<{ dates: string[] }> => {
  const renderDir = (useRuntimeConfig().tiktokRenderDir as string) || '';

  let entries: string[];
  try {
    entries = await readdir(renderDir);
  } catch {
    return { dates: [] };
  }

  const dates = entries
    .map((entry) => RENDER_PATTERN.exec(entry)?.[1])
    .filter((date): date is string => date !== undefined)
    .sort()
    .reverse();

  return { dates };
});
