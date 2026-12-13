import { describe, expect, it } from 'vitest';
import { topicFor, topicOf } from './day-topic';

describe('topicOf', () => {
  it('takes what a post names before its colon', () => {
    expect(topicOf('Gaza : Netanyahou brise la trêve et reprend le massacre')).toBe('Gaza');
    expect(topicOf('Procès Sarkozy-Kadhafi : le parquet requiert sept ans')).toBe(
      'Procès Sarkozy-Kadhafi',
    );
  });

  it('takes a proper name of two words when there is no colon', () => {
    expect(topicOf('Nicolas Patin, historien spécialiste du nazisme, revient')).toBe(
      'Nicolas Patin',
    );
    expect(topicOf('Marion Maréchal et Jordan Bardella décrochent la palme')).toBe(
      'Marion Maréchal',
    );
  });

  it('drops a leading article to reach the name', () => {
    expect(topicOf('Le Collège Stanislas conteste les conclusions du rapport')).toBe(
      'Collège Stanislas',
    );
  });

  describe('refuses what only looks like a name', () => {
    // French capitalises the first word of every sentence, so a single
    // capitalised word carries no evidence that it names anything.
    it.each([
      ['Stupeur dans les entreprises françaises après une lettre'],
      ['Articles du jour, à lire sans modération aucune aujourd’hui'],
      ['Soupçonné d’avoir drogué la députée, le sénateur est renvoyé'],
      ['Héroïne d’un documentaire programmé à Cannes, la photographe'],
      ['Dimanche dernier, le cabinet de sécurité a approuvé le plan'],
    ])('%s', (sentence) => {
      expect(topicOf(sentence)).toBeUndefined();
    });

    it('does not cross a comma to glue two separate names', () => {
      expect(topicOf('A Lorient, Pau et Brest, des locaux ont été visités')).toBeUndefined();
    });

    it('refuses an editorial label, which names no subject', () => {
      expect(topicOf('Exclusif : contrairement aux affirmations du ministre')).toBeUndefined();
      expect(topicOf('TRIBUNE. Dans un silence coupable, la proportion monte')).toBeUndefined();
    });
  });
});

describe('topicFor', () => {
  it('reads the subject of the sentence the description quotes', () => {
    expect(
      topicFor([
        { body: 'trop court' },
        { body: 'Loi Duplomb : les députés du groupe RN ont voté contre le texte hier.' },
      ]),
    ).toBe('Loi Duplomb');
  });

  it('has no topic when no post yields a sentence', () => {
    expect(topicFor([{ body: 'trop court' }])).toBeUndefined();
  });
});

describe('a subject naming another date', () => {
  it('is refused, because the title already carries the day', () => {
    expect(topicOf('L’Humanité du 26 mai : à Gaza, un génocide méthodique')).toBeUndefined();
  });
});

describe('a whole-headline subject', () => {
  it('is kept: it is what the day was about, and length is not the test', () => {
    // The sources bound this on their own — what precedes a colon, or four
    // capitalised words — so no separate limit is needed.
    expect(topicOf('Vincent Bolloré giflé à son arrivée au tribunal de Paris : «Vous»')).toBe(
      'Vincent Bolloré giflé à son arrivée au tribunal de Paris',
    );
  });
});
