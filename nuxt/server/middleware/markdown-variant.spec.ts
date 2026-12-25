import { describe, expect, it } from 'vitest';
import { variantForMarkdownPath } from './markdown-variant';
import { canonicalForMarkdown, localizeDate } from '../../utils/addresses';

const DAY = '2025-07-06';
const SUFFIX = localizeDate(DAY);
const DATED = `/${DAY}/actualites-du-${SUFFIX}`;

describe('variantForMarkdownPath', () => {
  it('takes the list and ranking from the path, not from a query', () => {
    expect(variantForMarkdownPath(`${DATED}/coop-medias.md`)).toEqual({
      day: DAY,
      list: 'coop-medias',
      ranking: undefined,
    });
    expect(
      variantForMarkdownPath(`${DATED}/medias-francais-et-coop-medias/premiere-mesure.md`),
    ).toEqual({ day: DAY, list: 'medias-francais-et-coop-medias', ranking: 'premiere-mesure' });
  });

  it('reads the default reading from the bare address', () => {
    expect(variantForMarkdownPath(`${DATED}.md`)).toEqual({
      day: DAY,
      list: 'medias-francais',
      ranking: undefined,
    });
  });

  it('declines an address that is not a Markdown day', () => {
    expect(variantForMarkdownPath(DATED)).toBeUndefined();
    expect(variantForMarkdownPath('/llms.txt')).toBeUndefined();
    expect(variantForMarkdownPath(`${DATED}/pas-une-liste.md`)).toBeUndefined();
  });

  it('names the HTML page of the same reading as canonical', () => {
    const variant = variantForMarkdownPath(`${DATED}/coop-medias.md`);
    expect(canonicalForMarkdown(variant!)).toBe(
      `https://revue-de-presse.org${DATED}/coop-medias`,
    );
    expect(canonicalForMarkdown(variant!)).not.toContain('.md');
  });
});
