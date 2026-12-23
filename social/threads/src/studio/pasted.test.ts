import { describe, expect, it } from 'vitest';

import { cleanPastedAnswer } from './pacing.ts';

const URL_ = 'https://api.example.org/api/threads/oauth/callback?code=AQIUGjw123&state=xyz';

describe('cleanPastedAnswer', () => {
  it('strips the markers a terminal wraps a paste in', () => {
    expect(cleanPastedAnswer(`\u001b[200~${URL_}\u001b[201~`)).toBe(URL_);
  });

  it('strips the fragment Threads appends', () => {
    expect(cleanPastedAnswer(`${URL_}#_`)).toBe(URL_);
    expect(cleanPastedAnswer(`${URL_}#`)).toBe(URL_);
  });

  it('strips quotes a shell habit adds', () => {
    expect(cleanPastedAnswer(`"${URL_}"`)).toBe(URL_);
    expect(cleanPastedAnswer(`'${URL_}'`)).toBe(URL_);
  });

  it('strips stray control bytes and surrounding space', () => {
    expect(cleanPastedAnswer(`  ${URL_}\r  `)).toBe(URL_);
  });

  it('survives all of it at once', () => {
    expect(cleanPastedAnswer(`\u001b[200~  "${URL_}#_"  \u001b[201~`)).toBe(URL_);
  });

  it('leaves a clean URL alone', () => {
    expect(cleanPastedAnswer(URL_)).toBe(URL_);
  });

  it('reports an empty paste as empty', () => {
    expect(cleanPastedAnswer('\u001b[200~\u001b[201~')).toBe('');
  });
});
