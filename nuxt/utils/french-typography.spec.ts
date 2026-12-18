import { describe, expect, it } from 'vitest';
import { frenchTypography } from './french-typography.ts';

const NBSP = ' ';
const NNBSP = ' ';

describe('frenchTypography — spacing before punctuation', () => {
  it('puts a no-break space before a colon', () => {
    expect(frenchTypography('Titre: le sous-titre')).toBe(`Titre${NBSP}: le sous-titre`);
  });

  it('puts a narrow no-break space before the high punctuation', () => {
    expect(frenchTypography('Vraiment?')).toBe(`Vraiment${NNBSP}?`);
    expect(frenchTypography('Enfin!')).toBe(`Enfin${NNBSP}!`);
    expect(frenchTypography('Donc; puis')).toBe(`Donc${NNBSP}; puis`);
  });

  it('replaces a space that is already there rather than adding a second', () => {
    expect(frenchTypography('Vraiment ?')).toBe(`Vraiment${NNBSP}?`);
    expect(frenchTypography(`Vraiment${NNBSP}?`)).toBe(`Vraiment${NNBSP}?`);
  });

  it('leaves the colon inside a URL alone', () => {
    const url = 'https://revue-de-presse.org/2026-12-17';
    expect(frenchTypography(`Voir: ${url}`)).toBe(`Voir${NBSP}: ${url}`);
  });

  it('leaves a time of day alone', () => {
    expect(frenchTypography('à 18:30')).toBe('à 18:30');
  });
});

describe('frenchTypography — guillemets', () => {
  it('glues each guillemet to the words it encloses', () => {
    expect(frenchTypography('Il a dit «bonjour».')).toBe(`Il a dit «${NBSP}bonjour${NBSP}».`);
  });

  it('normalises a space that is already there', () => {
    expect(frenchTypography('« bonjour »')).toBe(`«${NBSP}bonjour${NBSP}»`);
  });

  it('turns a straight double quote pair into guillemets', () => {
    expect(frenchTypography('Il a dit "bonjour".')).toBe(`Il a dit «${NBSP}bonjour${NBSP}».`);
  });
});

describe('frenchTypography — marks and glyphs', () => {
  it('replaces three dots with an ellipsis', () => {
    expect(frenchTypography('Attendez...')).toBe('Attendez…');
  });

  it('curls the apostrophe', () => {
    expect(frenchTypography("L'Espagne")).toBe('L’Espagne');
  });

  it('sets a dimension with a multiplication sign', () => {
    expect(frenchTypography('12 x 123')).toBe('12×123');
  });

  it('binds a unit to its number', () => {
    expect(frenchTypography('12 h')).toBe(`12${NBSP}h`);
    expect(frenchTypography('88 %')).toBe(`88${NBSP}%`);
  });

  it('sets a range with an en dash bound by narrow spaces', () => {
    expect(frenchTypography('1964 - 2009')).toBe(`1964${NNBSP}–${NNBSP}2009`);
  });

  it('sets a double hyphen as an em dash', () => {
    expect(frenchTypography('oui -- non')).toContain('—');
  });

  it('sets the trademark marks', () => {
    expect(frenchTypography('(c) 2026')).toContain('©');
    expect(frenchTypography('Marque (r)')).toContain('®');
    expect(frenchTypography('Marque (TM)')).toContain('™');
  });

  it('removes a space before a comma and keeps one after', () => {
    expect(frenchTypography('oui , non')).toBe('oui, non');
  });

  it('binds a closing emoji to the word before it', () => {
    expect(frenchTypography('Enfin 🎉')).toBe(`Enfin${NBSP}🎉`);
  });
});

describe('frenchTypography — what it must not touch', () => {
  it('leaves a bare URL entirely alone', () => {
    const url = 'https://example.org/a-b?x=1&y=2#frag';
    expect(frenchTypography(url)).toBe(url);
  });

  it('leaves an apostrophe inside a URL alone', () => {
    const url = "https://example.org/l'histoire";
    expect(frenchTypography(url)).toBe(url);
  });

  it('leaves a handle and a hashtag alone', () => {
    expect(frenchTypography('@mediapart.fr #Presse')).toBe('@mediapart.fr #Presse');
  });

  it('is idempotent, so re-rendering changes nothing', () => {
    const once = frenchTypography('Il a dit «bonjour»: vraiment? 12 x 3...');
    expect(frenchTypography(once)).toBe(once);
  });

  it('returns empty for empty', () => {
    expect(frenchTypography('')).toBe('');
  });

  it('normalises combining accents to composed form', () => {
    expect(frenchTypography('été')).toBe('été');
  });
});

describe('frenchTypography — multi-line post bodies', () => {
  it('keeps a line break inside a quotation', () => {
    const quoted = 'Il écrit :\n« une citation\nsur deux lignes »';

    expect(frenchTypography(quoted)).toContain('citation\nsur deux');
  });

  it('keeps a paragraph break between sentences', () => {
    expect(frenchTypography('Premier paragraphe.\n\nSecond paragraphe.')).toContain('\n\n');
  });

  it('does not pull punctuation onto the line above', () => {
    expect(frenchTypography('Une ligne\n! Une autre')).toContain('ligne\n!');
  });
});
