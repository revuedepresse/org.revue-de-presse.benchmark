import { describe, expect, it } from 'vitest';
import { dayLeads, digestFor, digestOf, excerptFor, headlineOf, isRefused, leadSentence, leadsFor } from './day-excerpt';

const post = (body: string) => ({ body });

describe('lines', () => {
  it('never glues a headline to the body below it', () => {
    // A headline rarely carries a full stop, so collapsing the post into one
    // string ran it into the paragraph beneath and produced a description
    // made of three unrelated fragments.
    const post =
      '80 ans du 8 mai 1945\nNicolas Patin, historien spécialiste du nazisme, revient sur cette date';
    expect(leadSentence(post)).toBe(
      'Nicolas Patin, historien spécialiste du nazisme, revient sur cette date',
    );
  });

  it('steps over a kicker too short to stand alone', () => {
    const post =
      'EN DIRECT\nDes manifestants envahissent le ministère de l’Economie : «Et Bercy, il est à qui ?»';
    expect(leadSentence(post)).toBe(
      'Des manifestants envahissent le ministère de l’Economie : «Et Bercy, il est à qui ?»',
    );
  });

  it('looks no further than the third line', () => {
    // Deeper in a post sit the house lines — "Une vidéo à retrouver en
    // intégralité sur…" — which read as the site's own voice, not the day's.
    const post = ['🔴', 'INFO', 'Court', 'Une vidéo à retrouver en intégralité sur notre site'].join('\n');
    expect(excerptFor([{ body: post }])).toBeUndefined();
  });

  it('still reads a single-line post as before', () => {
    expect(leadSentence('TotalEnergies condamnée pour pratiques commerciales trompeuses. Le reste suit.')).toBe(
      'TotalEnergies condamnée pour pratiques commerciales trompeuses.',
    );
  });
});

describe('the shape the app passes', () => {
  it('reads a post as useHighlights maps it, not a hand-built object', () => {
    // useHighlights' mapStatus puts the sentence in `body`. A previous version
    // read `text`, which no mapped post carries, so every day fell back.
    const mapped = {
      id: 'at://did:plc:x/y',
      authorName: 'Humanite',
      authorHandle: 'humanite.fr',
      body: 'Mort de Nahel : le parquet requiert un procès pour meurtre contre le policier.',
      publishedAt: new Date('2025-03-04T18:00:00Z'),
      metrics: { replies: 0, reposts: 120, likes: 300 },
    };
    expect(excerptFor([mapped])).toBe(
      'Mort de Nahel : le parquet requiert un procès pour meurtre contre le policier.',
    );
  });
});

describe('excerptFor', () => {
  it('quotes the first whole sentence of the leading post', () => {
    expect(
      excerptFor([post('Brigitte Bardot, trente ans de sympathie pour l’extrême droite. Un portrait.')]),
    ).toBe('Brigitte Bardot, trente ans de sympathie pour l’extrême droite.');
  });

  it('never cuts a sentence to make it fit', () => {
    const long = `${'Mot '.repeat(60)}fin.`;
    expect(excerptFor([post(long)])).toBeUndefined();
  });

  it('walks on to the next post when the first will not fit', () => {
    const long = `${'Mot '.repeat(60)}fin.`;
    expect(
      excerptFor([post(long), post('TotalEnergies condamnée pour pratiques commerciales trompeuses.')]),
    ).toBe('TotalEnergies condamnée pour pratiques commerciales trompeuses.');
  });

  it('looks no further than the posts it is given', () => {
    const long = `${'Mot '.repeat(60)}fin.`;
    expect(excerptFor([post(long), post(long), post(long)])).toBeUndefined();
  });

  it('drops the link and the call to action a newsroom appends', () => {
    expect(
      excerptFor([post('Le gouvernement rattrapé par ses mensonges ➡ <https://example.org/a>')]),
    ).toBe('Le gouvernement rattrapé par ses mensonges');
  });

  it('drops a trailing byline, which is not part of the sentence', () => {
    expect(
      excerptFor([post('Incendies : le gouvernement rattrapé par ses mensonges Par Élina Barbereau et')]),
    ).toBe('Incendies : le gouvernement rattrapé par ses mensonges');
  });

  it('refuses an excerpt whose quotation marks do not close', () => {
    expect(excerptFor([post('« Une citation ouverte qui ne se referme jamais ici.')])).toBeUndefined();
  });

  it('refuses something too short to say anything', () => {
    expect(excerptFor([post('Oui.')])).toBeUndefined();
  });

  it('returns nothing rather than something, when it has nothing', () => {
    expect(excerptFor([])).toBeUndefined();
    expect(excerptFor([post('   ')])).toBeUndefined();
  });
});

// A newsroom reporting racist abuse quotes it. Quoting that quotation into a
// <meta> tag strips away everything that made it reporting, and leaves the
// slur alone in a search result under this site's name. The excerpt is a
// convenience; refusing one costs nothing, because the next post will do.
describe('isRefused', () => {
  it('refuses a slur, whatever its case or accents', () => {
    expect(isRefused('« Sales bougnoules » : deux élèves endurent des semaines de racisme')).toBe(true);
    expect(isRefused('SALE BOUGNOULE lu sur un mur')).toBe(true);
  });

  it('refuses a slur a newsroom has masked, which is still a slur in a snippet', () => {
    expect(isRefused('"Pauvre n*g** mort pour la juiv*r*e" : bienvenue dans le groupe')).toBe(true);
  });

  it('refuses it inside a word boundary only, not as a fragment of another word', () => {
    expect(isRefused('Le négationnisme progresse')).toBe(false);
    expect(isRefused('La péniche a accosté')).toBe(false);
  });

  it('does not list a term the archive never uses as a slur', () => {
    // Each of these occurs in the archive, and never once as an insult.
    for (const text of [
      'Le CNRS veut créer un élevage de macaques pour la recherche biomédicale',
      'Faire reconnaître le génocide des Sintis, Gitans, Manouches et Voyageurs',
      'Des melons du Haut-Poitou IGP sont rappelés partout en France',
      'La fortune du plus riche négrier de France, Antoine Crozat',
      'De la fête de la Morue à Bègles au Festival Littérature en jardin',
      'Médaille de bronze pour les basketteuses françaises',
      'Le documentaire s’attarde sur la dimension impérialiste du chantier',
    ]) {
      expect(isRefused(text), text).toBe(false);
    }
  });

  it('does not refuse the innocent phrases the archive attests', () => {
    for (const text of [
      'Le Parlement italien interdit l’élevage de renards, visons et ratons laveurs',
      'La protection animale dans les eaux du Rio Negro, au Brésil',
      'Un centre commercial installe des pédales à la place des boutons de ses ascenseurs',
      'Depuis dix ans, Juanadil pédale sur son vieux biclou pour offrir du pain',
    ]) {
      expect(isRefused(text), text).toBe(false);
    }
  });

  it('still refuses those same words used as slurs', () => {
    expect(isRefused('« Vive le cochon qui éloigne le raton » : les propos du groupe')).toBe(true);
    expect(isRefused('« Séropositif », « voix de vieille pédale » : Europe 1 a fiché ses auditeurs')).toBe(true);
    expect(isRefused('"Français de merde", "négros", "sale arabe" : le bus pris à partie')).toBe(true);
  });

  it('reads a trailing asterisk as a footnote, not as a mask', () => {
    // Anonymised names and footnote markers. Refusing these would refuse the
    // very reporting that protects someone's identity.
    expect(isRefused('Farid* sera bientôt le seul livreur salarié de Deliveroo')).toBe(false);
    expect(isRefused('Plusieurs députés de Bretagne* ont signé une proposition de loi')).toBe(false);
  });

  it('reads an asterisk inside a word as a mask, whatever it hides', () => {
    expect(isRefused('« Je t’enc*le », « Fils de p*te » : la préfecture saisit l’IGPN')).toBe(true);
    expect(isRefused('RETAILLEAU C’EST LE SAL*UD À L’ÉTAT PUR')).toBe(true);
  });

  it('lets ordinary reporting through, including hard news', () => {
    for (const text of [
      'Mort de Nahel : le parquet de Nanterre requiert un procès pour meurtre',
      'Canicule : 109 morts à Paris en 24 heures, annonce le Samu',
      'TotalEnergies condamnée pour pratiques commerciales trompeuses',
      'Une jeune femme a dénoncé avoir été violée par des fonctionnaires de police',
      'Le racisme en roue libre de la chaîne d’extrême droite',
    ]) {
      expect(isRefused(text), text).toBe(false);
    }
  });

  it('is what excerptFor consults before offering anything', () => {
    const refused = '« Sales bougnoules » : deux élèves endurent des semaines de racisme au lycée';
    expect(excerptFor([post(refused)])).toBeUndefined();
    expect(excerptFor([post(refused), post('Le Pentagone veut imposer son autorisation aux journalistes.')])).toBe(
      'Le Pentagone veut imposer son autorisation aux journalistes.',
    );
  });
});

describe('headlineOf', () => {
  it('keeps a lead that already fits', () => {
    const lead = 'Gaza : Netanyahou brise la trêve et reprend le massacre aérien.';
    expect(headlineOf(lead)).toBe(lead);
  });

  it('cuts a long lead at a word and marks it, never mid-word', () => {
    const lead =
      'Donald Trump gèle brutalement l’aide militaire à l’Ukraine pour soumettre Volodymyr Zelensky à ses conditions de paix';
    const out = headlineOf(lead);
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBeLessThanOrEqual(111);
    // The cut falls on a word boundary: what precedes the ellipsis is a
    // prefix of the sentence, ending on a whole word.
    const kept = out.slice(0, -1);
    expect(lead.startsWith(kept)).toBe(true);
    expect(lead[kept.length]).toBe(' ');
  });

  it('leaves no dangling punctuation before the ellipsis', () => {
    expect(headlineOf(`${'a'.repeat(108)}, suite de la phrase`)).not.toContain(',…');
  });
});

describe('leadsFor', () => {
  const post = (body: string) => ({ body });
  const usable = (n: string) => post(`${n} a fait quelque chose de notable ce jeudi matin`);

  it('takes the leading publications in the order they are given', () => {
    expect(leadsFor([usable('Un'), usable('Deux'), usable('Trois')])).toEqual([
      'Un a fait quelque chose de notable ce jeudi matin',
      'Deux a fait quelque chose de notable ce jeudi matin',
      'Trois a fait quelque chose de notable ce jeudi matin',
    ]);
  });

  it('stops at three even when more are usable', () => {
    const many = ['Un', 'Deux', 'Trois', 'Quatre', 'Cinq'].map(usable);
    expect(leadsFor(many)).toHaveLength(3);
  });

  it('passes over a post whose sentence is already taken', () => {
    const twice = [usable('Un'), usable('Un'), usable('Deux')];
    expect(leadsFor(twice)).toEqual([
      'Un a fait quelque chose de notable ce jeudi matin',
      'Deux a fait quelque chose de notable ce jeudi matin',
    ]);
  });

  it('skips a post with nothing quotable and keeps going', () => {
    expect(leadsFor([post('Trop court'), usable('Deux')])).toEqual([
      'Deux a fait quelque chose de notable ce jeudi matin',
    ]);
  });

  it('gives back what there is when a day holds fewer than three', () => {
    expect(leadsFor([usable('Un')])).toHaveLength(1);
  });
});

describe('digestFor', () => {
  const usable = (n: string) => ({ body: `${n} a fait quelque chose de notable ce jeudi matin` });
  const said = (n: string) => `${n} a fait quelque chose de notable ce jeudi matin`;

  it('starts past the lead the title carries', () => {
    const digest = digestFor([usable('Un'), usable('Deux'), usable('Trois')]);
    expect(digest).toBe(`${said('Deux')} · ${said('Trois')}`);
    expect(digest).not.toContain(said('Un'));
  });

  it('carries three publications of its own', () => {
    const five = ['Un', 'Deux', 'Trois', 'Quatre', 'Cinq'].map(usable);
    expect(digestFor(five)?.split(' · ')).toEqual([said('Deux'), said('Trois'), said('Quatre')]);
  });

  it('falls back to the title’s own sentence when a day is quotable once', () => {
    expect(digestFor([usable('Un'), { body: 'Trop court' }])).toBe(said('Un'));
  });

  it('says nothing at all rather than nothing useful', () => {
    expect(digestFor([{ body: 'Trop court' }])).toBeUndefined();
  });
});

describe('digestOf', () => {
  it('drops the first lead when there is another to take its place', () => {
    expect(digestOf(['un', 'deux', 'trois'])).toBe('deux · trois');
  });

  it('keeps a lone lead rather than leaving a page undescribed', () => {
    expect(digestOf(['un'])).toBe('un');
  });

  it('has nothing to say about nothing', () => {
    expect(digestOf([])).toBeUndefined();
  });
});

describe('dayLeads', () => {
  it('speaks for the first post when its lead ends on a smiley', () => {
    // Seen in production: the title named the second post, because the first
    // closed a parenthesis it never opened and was discarded whole.
    const first = {
      body: 'Notre livre Le RN contre les Français a été vendu à plus de 50 000 exemplaires, un peu plus de deux mois après sa sortie ! 🥳 et ce n’est que le début, Noël arrive ; )\nMERCI MERCI MERCI !',
    };
    const second = {
      body: 'La Caisse alsacienne de l’alimentation est financée uniquement par des cotisations.',
    };

    const { title } = dayLeads([first, second]);

    expect(title).toContain('Notre livre Le RN contre les Français');
    expect(title).not.toContain('Caisse alsacienne');
    expect(title).not.toMatch(/\)\s*$/);
  });

  it('never hands the title to a post that is not first', () => {
    const awkward = { body: '« Une citation qui ne se referme jamais et qui court sur la ligne entière' };
    const tidy = { body: 'Une phrase parfaitement ordinaire qui se tient toute seule sans rien ouvrir.' };

    expect(dayLeads([awkward, tidy]).title ?? '').not.toContain('parfaitement ordinaire');
  });

  it('keeps a long lead, for the title to shorten and mark', () => {
    const long = { body: 'Une phrase qui court bien au-delà de ce que la description accepte et qui ne pose aucun point final avant très longtemps parce qu’elle continue encore' };

    const { title } = dayLeads([long]);

    expect(title).toBeDefined();
    expect(headlineOf(title ?? '')).toMatch(/…$/);
  });

  const said = (n: string) => `${n} a fait quelque chose de notable ce jeudi matin`;
  const post = (n: string) => ({ body: said(n) });
  // Longer than a description will quote, shorter than nothing.
  const long = `Un très long compte rendu de ce qui s’est produit ce jeudi matin dans des circonstances que personne n’avait vues venir et que tout le monde commente depuis`;

  it('gives the title the most relayed post even when its lead runs long', () => {
    const leads = dayLeads([{ body: long }, post('Deux'), post('Trois'), post('Quatre')]);
    expect(leads.title).toBe(long);
  });

  it('keeps that long lead out of the description, which quotes whole sentences', () => {
    const leads = dayLeads([{ body: long }, post('Deux'), post('Trois')]);
    expect(leads.digest).toEqual([said('Deux'), said('Trois')]);
    expect(leads.digest.join(' · ')).not.toContain(long);
  });

  it('skips the title’s post by post, not by sentence', () => {
    const leads = dayLeads([post('Un'), post('Deux'), post('Trois'), post('Quatre')]);
    expect(leads.title).toBe(said('Un'));
    expect(leads.digest).toEqual([said('Deux'), said('Trois'), said('Quatre')]);
  });

  it('leaves the title to the date rather than hand it to the second post', () => {
    expect(dayLeads([{ body: 'Trop court' }, post('Deux')]).title).toBeUndefined();
  });

  it('keeps a lone sentence in both places rather than leaving a page undescribed', () => {
    const leads = dayLeads([post('Un'), { body: 'Trop court' }]);
    expect(leads.title).toBe(said('Un'));
    expect(leads.digest).toEqual([said('Un')]);
  });

  it('has nothing to give when no post says anything', () => {
    expect(dayLeads([{ body: 'Trop court' }])).toEqual({ title: undefined, digest: [] });
  });
});

describe('square brackets', () => {
  const STREETPRESS =
    '[🔴 INFO STREETPRESS] Le fils du directeur général de la police nationale est un cadre d’un groupe néofasciste';

  it('never orphans the closing bracket of a kicker', () => {
    expect(leadSentence(STREETPRESS)).not.toContain(']');
  });

  it('drops the kicker whole and keeps the sentence it labels', () => {
    expect(leadSentence(STREETPRESS)).toBe(
      'Le fils du directeur général de la police nationale est un cadre d’un groupe néofasciste',
    );
  });

  it('drops a kicker whatever decoration precedes it', () => {
    expect(
      leadSentence('🔴 [INFO] Le fils du directeur général de la police est un cadre néofasciste'),
    ).toBe('Le fils du directeur général de la police est un cadre néofasciste');
  });

  it('keeps a bracket the sentence itself needs', () => {
    const lead = 'Le ministre affirme que « [les chiffres] ne disent rien du chômage réel ».';
    expect(leadSentence(lead)).toBe(lead);
  });

  it('refuses a sentence whose brackets do not close', () => {
    expect(
      excerptFor([post('Une phrase avec [un crochet ouvert qui ne se referme jamais ici.')]),
    ).toBeUndefined();
  });

  it('offers the next post rather than a broken bracket', () => {
    expect(
      excerptFor([
        post('Une phrase avec [un crochet ouvert qui ne se referme jamais ici.'),
        post('TotalEnergies condamnée pour pratiques commerciales trompeuses.'),
      ]),
    ).toBe('TotalEnergies condamnée pour pratiques commerciales trompeuses.');
  });

  it('does not let the title’s own cut orphan an opening bracket', () => {
    const lead = `${'a'.repeat(80)} [une précision que la coupe laisse ouverte]`;
    const out = headlineOf(lead);
    expect(out).not.toContain('[');
    expect(out.endsWith('…')).toBe(true);
  });

  it('leaves a bracket the cut keeps whole', () => {
    const lead = `[kicker] ${'a'.repeat(80)} et la suite de la phrase qui dépasse la limite`;
    expect(headlineOf(lead)).toContain('[kicker]');
  });
});

describe('an accented capital opens a sentence like any other letter', () => {
  it('keeps it where a decoration strip once ate it', () => {
    for (const lead of [
      'À Gaza, la famine s’installe durablement selon les observateurs internationaux',
      'Élisabeth Borne annonce une réforme du lycée professionnel pour la rentrée',
      'Édouard Philippe se déclare candidat à l’élection présidentielle de 2027',
    ]) {
      expect(leadSentence(lead)).toBe(lead);
    }
  });

  it('still strips the decoration in front of it', () => {
    expect(
      leadSentence('🔴 À Gaza, la famine s’installe durablement selon les observateurs'),
    ).toBe('À Gaza, la famine s’installe durablement selon les observateurs');
  });
});
