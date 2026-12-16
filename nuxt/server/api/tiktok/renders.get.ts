import { readdir } from 'node:fs/promises';

const RENDER_PATTERN = /^(\d{4}-\d{2}-\d{2})\.mp4$/;

// Which days can actually be posted. The page opens on one of these instead
// of probing the render route per date — a HEAD request does not match a
// Nitro `.get` handler, so probing answered 404 for every day, render or not.
export default defineEventHandler(async (): Promise<{ dates: string[] }> => {
  const renderDir = (useRuntimeConfig().tiktokRenderDir as string) || '';

  let entries: string[];
  try {
    entries = await readdir(renderDir);
  } catch {
    // No directory yet is a day with nothing to post, not a failure.
    return { dates: [] };
  }

  const dates = entries
    // Variants like `<date>-framed.mp4` are deliberately excluded: the
    // publish route opens `<date>.mp4` exactly, so a variant is a day it
    // could not post.
    .map((entry) => RENDER_PATTERN.exec(entry)?.[1])
    .filter((date): date is string => date !== undefined)
    .sort()
    .reverse();

  return { dates };
});
