// The order of events in an audit clip, as data.
//
// TikTok's reviewer watches for specific things: that no visibility was
// preselected, that the creator's own options were loaded before the operator
// chose, that the commercial disclosure was offered, and that a human pressed
// confirm. A clip that shows those in the wrong order proves the opposite of
// what it is submitted to prove, and a clip is expensive to re-shoot — so the
// sequence is checked before the browser opens, not after the upload.

export type PrivacyLevel =
  | 'PUBLIC_TO_EVERYONE'
  | 'MUTUAL_FOLLOW_FRIENDS'
  | 'FOLLOWER_OF_CREATOR'
  | 'SELF_ONLY';

export type StudioStep =
  | { kind: 'open'; caption: string }
  | { kind: 'await-creator'; caption: string }
  | { kind: 'pick-date'; date: string; caption: string }
  | { kind: 'play-preview'; caption: string }
  | { kind: 'write-caption'; text: string; caption: string }
  | { kind: 'show-gate'; caption: string }
  | { kind: 'choose-privacy'; level: PrivacyLevel; caption: string }
  | { kind: 'show-interactions'; caption: string }
  | { kind: 'disclose-commercial'; brandedContent: boolean; caption: string }
  | { kind: 'confirm'; caption: string }
  | { kind: 'await-outcome'; caption: string };

export type ChoreographyOptions = {
  date: string;
  // Visibility is the operator's choice; the clip records one being made, and
  // SELF_ONLY is the one that is easiest to undo after filming.
  level?: PrivacyLevel;
  // Off by default: driving the browser should never post to a live account
  // unless that is the clip being shot.
  confirm?: boolean;
  commercial?: boolean;
  // What the operator types as the post's caption. A clip that leaves the
  // field empty does not show the control working.
  text?: string;
};

export function studioChoreography(options: ChoreographyOptions): StudioStep[] {
  const level = options.level ?? 'SELF_ONLY';

  const steps: StudioStep[] = [
    { kind: 'open', caption: 'Ouverture de la page « Publier sur TikTok »' },
    { kind: 'await-creator', caption: 'Chargement du compte TikTok et de ses options' },
    { kind: 'pick-date', date: options.date, caption: `Journée du ${options.date}` },
    { kind: 'play-preview', caption: 'Aperçu de la vidéo à publier' },
    {
      kind: 'write-caption',
      text: options.text ?? 'Les titres du jour, en une minute. #revuedepresse #presse',
      caption: 'Rédaction de la légende',
    },
    { kind: 'show-gate', caption: 'Aucune visibilité sélectionnée : publication impossible' },
    { kind: 'choose-privacy', level, caption: `Visibilité choisie : ${level}` },
    { kind: 'show-interactions', caption: 'Commentaires, duos et coupes' },
  ];

  if (options.commercial) {
    steps.push({
      kind: 'disclose-commercial',
      // Branded content is refused on a post nobody can see, so the clip
      // declares the operator's own promotion instead.
      brandedContent: level !== 'SELF_ONLY',
      caption: 'Déclaration de contenu commercial',
    });
  }

  if (options.confirm) {
    steps.push({ kind: 'confirm', caption: 'Publication confirmée par l’opérateur' });
    steps.push({ kind: 'await-outcome', caption: 'Envoi, traitement, puis résultat' });
  }

  return steps;
}

export function assertChoreography(steps: StudioStep[]): void {

  const indexOf = (kind: StudioStep['kind']): number => steps.findIndex((s) => s.kind === kind);

  const confirm = indexOf('confirm');
  const privacy = indexOf('choose-privacy');
  const creator = indexOf('await-creator');

  if (privacy >= 0 && (creator < 0 || creator > privacy)) {
    throw new Error(
      'choreography chooses a visibility before the creator (compte) is loaded: the options shown would not be the account’s own',
    );
  }

  if (confirm >= 0) {
    if (privacy < 0 || privacy > confirm) {
      throw new Error(
        'choreography confirms before a visibilité is chosen: the clip would film the app posting without a choice',
      );
    }
    if (indexOf('await-outcome') < confirm) {
      throw new Error('choreography confirms with no outcome step: the clip would stop before the result');
    }
  }

  const chosen = steps.find((s) => s.kind === 'choose-privacy');
  const disclosure = steps.find((s) => s.kind === 'disclose-commercial');
  if (
    disclosure?.kind === 'disclose-commercial' &&
    disclosure.brandedContent &&
    chosen?.kind === 'choose-privacy' &&
    chosen.level === 'SELF_ONLY'
  ) {
    throw new Error(
      'choreography declares contenu sponsorisé (branded content) on a SELF_ONLY post: TikTok refuses that combination',
    );
  }

  const confirms = steps.findIndex((step) => step.kind === 'confirm');
  const captions = steps.findIndex((step) => step.kind === 'write-caption');
  if (confirms !== -1 && (captions === -1 || captions > confirms)) {
    throw new Error(
      'Une légende doit être rédigée avant la confirmation : sinon le clip ne montre pas le champ à l’œuvre.',
    );
  }
}
