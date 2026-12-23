import { describe, expect, it } from 'vitest';

import { cleanPastedAnswer, formatStamp } from './pacing.ts';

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

describe('formatStamp', () => {
  it('rounds once, so a value just under a minute does not lose it', () => {
    expect(formatStamp(119.6)).toBe('2:00');
    expect(formatStamp(59.7)).toBe('1:00');
    expect(formatStamp(179.9)).toBe('3:00');
  });

  it('formats the ordinary cases', () => {
    expect(formatStamp(0)).toBe('0:00');
    expect(formatStamp(9)).toBe('0:09');
    expect(formatStamp(61)).toBe('1:01');
    expect(formatStamp(125.2)).toBe('2:05');
  });

  it('never prints a negative stamp', () => {
    expect(formatStamp(-3)).toBe('0:00');
  });

  it('keeps a range in order across a minute boundary', () => {
    const [from, to] = [103.4, 119.6];

    expect(formatStamp(from) < formatStamp(to)).toBe(true);
    expect(formatStamp(to)).toBe('2:00');
  });
});
