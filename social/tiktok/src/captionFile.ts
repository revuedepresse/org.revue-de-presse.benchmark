import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export function captionPathFor(outDir: string, fileBase: string): string {
  return join(outDir, `${fileBase}.caption.txt`);
}

export async function writeCaptionFile(
  outDir: string,
  fileBase: string,
  caption: string,
): Promise<string> {
  const path = captionPathFor(outDir, fileBase);
  await writeFile(path, caption.endsWith('\n') ? caption : `${caption}\n`, 'utf8');
  return path;
}
