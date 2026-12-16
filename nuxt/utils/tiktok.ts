// Vocabulary shared by the Nitro routes that talk to TikTok and the studio
// page that renders the choices. It lives here, beside publisher-lists.ts,
// rather than under server/, because a Vue component cannot import from the
// server half — and a privacy level the page offers but the route rejects is
// exactly the drift this single source prevents.

export const PRIVACY_LEVELS = [
  'PUBLIC_TO_EVERYONE',
  'MUTUAL_FOLLOW_FRIENDS',
  'FOLLOWER_OF_CREATOR',
  'SELF_ONLY',
] as const;

export type PrivacyLevel = (typeof PRIVACY_LEVELS)[number];

export function isPrivacyLevel(value: unknown): value is PrivacyLevel {
  return typeof value === 'string' && (PRIVACY_LEVELS as readonly string[]).includes(value);
}

// What the creator's own account allows. Every one of these gates something
// the operator can choose, so the page renders from this and never from a
// hardcoded list.
export type CreatorInfo = {
  nickname: string;
  avatarUrl: string | null;
  privacyLevelOptions: PrivacyLevel[];
  commentDisabled: boolean;
  duetDisabled: boolean;
  stitchDisabled: boolean;
  maxVideoPostDurationSec: number;
};

// French labels for the levels TikTok names in English. The page shows these;
// the payload carries the keys.
export const PRIVACY_LABELS: Record<PrivacyLevel, string> = {
  PUBLIC_TO_EVERYONE: 'Tout le monde',
  MUTUAL_FOLLOW_FRIENDS: 'Amis',
  FOLLOWER_OF_CREATOR: 'Abonnés',
  SELF_ONLY: 'Moi uniquement',
};

// What the operator has decided so far. `privacyLevel` is null until they
// choose: TikTok requires that nothing be preselected, so "unchosen" has to
// be a state the model can hold rather than a default standing in for it.
export type PublishChoices = {
  privacyLevel: PrivacyLevel | null;
  commercialContent: boolean;
  yourBrand: boolean;
  brandedContent: boolean;
};

// TikTok refuses branded content nobody can see. The page disables the
// control and shows this; publish.post.ts refuses the same combination, so
// the rule holds whether or not the page was involved.
export function brandedContentBlockedReason(privacyLevel: PrivacyLevel | null): string | null {
  if (privacyLevel !== 'SELF_ONLY') {
    return null;
  }

  return 'Un contenu sponsorisé ne peut pas être publié en « Moi uniquement ».';
}

// Whether the confirm action may be offered. Declaring commercial content
// without saying which kind leaves the disclosure meaningless, so that
// counts as unfinished rather than as a default.
export function canPublish(choices: PublishChoices): boolean {
  if (choices.privacyLevel === null) {
    return false;
  }
  if (choices.commercialContent && !choices.yourBrand && !choices.brandedContent) {
    return false;
  }
  if (choices.brandedContent && brandedContentBlockedReason(choices.privacyLevel) !== null) {
    return false;
  }

  return true;
}
