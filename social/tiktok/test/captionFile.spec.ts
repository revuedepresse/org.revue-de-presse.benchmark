import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeCaptionFile } from '../src/captionFile.ts';

describe('writeCaptionFile', () => {
  const dir = mkdtempSync(join(tmpdir(), 'caption-'));

  it('writes the caption beside the video it describes', async () => {
    const path = await writeCaptionFile(dir, '2026-12-18', 'Top 10 des publications.\n');
    expect(path).toBe(join(dir, '2026-12-18.caption.txt'));
    expect(readFileSync(path, 'utf8')).toBe('Top 10 des publications.\n');
  });

  it('names the file after the list the video covers', async () => {
    const path = await writeCaptionFile(dir, '2026-12-18-coop-medias', 'Top 10 de Coop-médias.');
    expect(path).toBe(join(dir, '2026-12-18-coop-medias.caption.txt'));
  });

  it('ends the file on a newline, whatever the caption ends on', async () => {
    const path = await writeCaptionFile(dir, 'trailing', '#Presse #Journalisme');
    expect(readFileSync(path, 'utf8')).toBe('#Presse #Journalisme\n');
  });

  it('adds no indentation of its own', async () => {
    const caption = 'Premi\u00e8re ligne.\n\nAu programme : @artefr\n';
    const path = await writeCaptionFile(dir, 'indent', caption);
    expect(readFileSync(path, 'utf8')).toBe(caption);
  });

  it('replaces the caption a previous run left', async () => {
    await writeCaptionFile(dir, 'twice', 'premier');
    const path = await writeCaptionFile(dir, 'twice', 'second');
    expect(readFileSync(path, 'utf8')).toBe('second\n');
  });
});
