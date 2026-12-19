import { describe, expect, it } from 'vitest';
import { renderPostBody } from './clean-text';
import { refinePostText } from '../../design-system/output/vue/src/utils/post-text';

// Two stages transform a post body, and they were written apart: the
// typographic fixers run here, in the composable, and the accessibility pass
// runs inside the card, marking citations as <q> and decorative arrows as
// aria-hidden. The second reads what the first produces, so the first can
// quietly starve it.
//
// It very nearly does. The fixers bind punctuation with a NO-BREAK SPACE, so
// what reaches the card is «\u00a0citation\u00a0» and not « citation », and
// an arrow arrives as word\u00a0➡. A citation parser that knew only the
// ordinary space would find nothing at all here, and no test of either stage
// on its own would go red. These tests hold the seam.

const NBSP = '\u00a0';
const pieces = (raw: string) => refinePostText(renderPostBody(raw));
const quoted = (raw: string) => pieces(raw).filter((p) => p.kind === 'quote').map((p) => p.value);

describe('the typographic pass feeds the accessibility pass', () => {
  it('binds the guillemets with a no-break space, which is the hazard', () => {
    expect(renderPostBody('Il a dit « une citation assez longue » hier.')).toContain(
      `«${NBSP}une citation assez longue${NBSP}»`
    );
  });

  it('marks the citation anyway, and keeps that space out of its text', () => {
    expect(quoted('Il a dit « une citation assez longue » hier.')).toEqual([
      'une citation assez longue',
    ]);
  });

  it('marks one the fixers built out of straight quotes', () => {
    // The fixers turn "..." into guillemets, so a post written with straight
    // quotes gains a citation the card must mark.
    expect(renderPostBody('Il a dit "une citation assez longue" hier.')).toContain('«');
    expect(quoted('Il a dit "une citation assez longue" hier.')).toEqual([
      'une citation assez longue',
    ]);
  });

  it('hides the arrow alone, not the space binding it to its word', () => {
    const out = pieces('Enquête \u27a1 https://example.org/a');
    const decoration = out.filter((p) => p.kind === 'decoration');
    expect(decoration.map((p) => p.value)).toEqual(['\u27a1']);
    // The bound space stays in the text, where it belongs.
    expect(out.some((p) => p.kind === 'text' && p.value.includes(NBSP))).toBe(true);
  });

  it('leaves a one-word quotation alone, fixers or not', () => {
    expect(quoted('Ah, ça pique : « Libération » révèle les images.')).toEqual([]);
  });
});
