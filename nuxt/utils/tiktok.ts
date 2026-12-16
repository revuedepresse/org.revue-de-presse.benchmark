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
  // The account's handle, as TikTok reports it. Null when it does not: the
  // card then shows the nickname alone rather than asserting a handle nobody
  // confirmed.
  username: string | null;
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

// Why the confirm action is not available, in the operator's words, or null
// when it is. One function rather than a boolean and a separate hint: a hint
// that names a different control than the one actually blocking is worse than
// no hint, and that is exactly what drifts when the two are written apart.
export function publishBlockedReason(choices: PublishChoices): string | null {
  if (choices.privacyLevel === null) {
    return 'Choisissez qui peut voir cette publication.';
  }
  // Declaring commercial content without saying which kind leaves the
  // disclosure disclosing nothing.
  if (choices.commercialContent && !choices.yourBrand && !choices.brandedContent) {
    return 'Indiquez s’il s’agit de votre marque ou d’un contenu sponsorisé.';
  }
  if (choices.brandedContent) {
    const blocked = brandedContentBlockedReason(choices.privacyLevel);
    if (blocked !== null) {
      return blocked;
    }
  }

  return null;
}

// Whether the confirm action may be offered at all.
export function canPublish(choices: PublishChoices): boolean {
  return publishBlockedReason(choices) === null;
}


// Every status TikTok reports, in words. A screen recording that shows
// PROCESSING_UPLOAD to a reviewer is showing them the wire format; the point
// of the page is that it speaks to the operator.
const STATUS_LABELS: Record<string, string> = {
  PROCESSING_UPLOAD: 'TikTok reçoit la vidéo…',
  PROCESSING_DOWNLOAD: 'TikTok traite la vidéo…',
  SEND_TO_USER_INBOX: 'Brouillon déposé dans votre boîte de réception TikTok.',
  PUBLISH_COMPLETE: 'Publication terminée.',
  FAILED: 'La publication a échoué.',
};

export function statusLabelFor(status: string): string {
  return STATUS_LABELS[status] ?? 'Traitement en cours chez TikTok…';
}

// The public address of a published post. Null rather than a guess: a link
// that 404s in front of a reviewer is worse than no link.
export function postUrlFor(username: string | null, postId: string): string | null {
  if (!username || !postId) {
    return null;
  }

  return `https://www.tiktok.com/@${username}/video/${postId}`;
}
