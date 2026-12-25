import { describe, expect, it } from 'vitest';
import { carriesRetiredParam, survivingQuery } from './retired-query';

describe('carriesRetiredParam', () => {
  it('recognises either retired spelling, whatever it names', () => {
    expect(carriesRetiredParam({ liste: 'fr' })).toBe(true);
    expect(carriesRetiredParam({ classement: 'premiere-mesure' })).toBe(true);
    expect(carriesRetiredParam({ utm_source: 'lettre' })).toBe(false);
    expect(carriesRetiredParam({})).toBe(false);
  });
});

describe('survivingQuery', () => {
  it('keeps what a referrer added and drops only the two retired spellings', () => {
    expect(survivingQuery({ liste: 'coop-medias', utm_source: 'lettre' })).toBe('?utm_source=lettre');
    expect(survivingQuery({ utm_source: 'x', gclid: 'y' })).toBe('?utm_source=x&gclid=y');
  });

  it('says nothing when the request said nothing', () => {
    expect(survivingQuery({})).toBe('');
  });

  it('keeps an empty query rather than no query when every parameter was retired', () => {
    expect(survivingQuery({ liste: 'coop-medias' })).toBe('?');
    expect(survivingQuery({ classement: 'premiere-mesure' })).toBe('?');
    expect(survivingQuery({ liste: 'fr', classement: 'fin-de-journee' })).toBe('?');
  });
});
