import { describe, it, expect } from 'vitest';
import {
  publishBlockedReason,
  postUrlFor,
  statusLabelFor,
  PRIVACY_LABELS,
  PRIVACY_LEVELS,
  isPrivacyLevel,
  brandedContentBlockedReason,
  canPublish,
  type PublishChoices,
} from './tiktok';

const CHOSEN: PublishChoices = {
  privacyLevel: 'PUBLIC_TO_EVERYONE',
  commercialContent: false,
  yourBrand: false,
  brandedContent: false,
};

describe('isPrivacyLevel', () => {
  it('accepts every level TikTok defines', () => {
    for (const level of PRIVACY_LEVELS) {
      expect(isPrivacyLevel(level)).toBe(true);
    }
  });

  it('rejects a level this app has no label for', () => {
    expect(isPrivacyLevel('SOMETHING_NEW')).toBe(false);
  });
});

describe('PRIVACY_LABELS', () => {
  it('labels every level in French', () => {
    for (const level of PRIVACY_LEVELS) {
      expect(PRIVACY_LABELS[level]).toBeTruthy();
    }
    expect(PRIVACY_LABELS.SELF_ONLY).toBe('Moi uniquement');
    expect(PRIVACY_LABELS.PUBLIC_TO_EVERYONE).toBe('Tout le monde');
  });
});

describe('brandedContentBlockedReason', () => {
  it('blocks branded content while the post is private', () => {
    expect(brandedContentBlockedReason('SELF_ONLY')).toMatch(/sponsoris/i);
  });

  it('allows branded content at every other visibility', () => {
    expect(brandedContentBlockedReason('PUBLIC_TO_EVERYONE')).toBeNull();
    expect(brandedContentBlockedReason('FOLLOWER_OF_CREATOR')).toBeNull();
    expect(brandedContentBlockedReason('MUTUAL_FOLLOW_FRIENDS')).toBeNull();
  });

  it('says nothing before a visibility is chosen', () => {
    expect(brandedContentBlockedReason(null)).toBeNull();
  });
});

describe('canPublish', () => {
  it('refuses until a visibility is chosen', () => {
    expect(canPublish({ ...CHOSEN, privacyLevel: null })).toBe(false);
  });

  it('allows a plain post once a visibility is chosen', () => {
    expect(canPublish(CHOSEN)).toBe(true);
  });

  it('refuses commercial content with neither kind chosen', () => {
    expect(canPublish({ ...CHOSEN, commercialContent: true })).toBe(false);
  });

  it('allows commercial content once a kind is chosen', () => {
    expect(canPublish({ ...CHOSEN, commercialContent: true, yourBrand: true })).toBe(true);
  });

  it('refuses branded content on a private post', () => {
    expect(
      canPublish({
        privacyLevel: 'SELF_ONLY',
        commercialContent: true,
        brandedContent: true,
        yourBrand: false,
      }),
    ).toBe(false);
  });
});

describe('statusLabelFor', () => {
  it('reads every status TikTok reports back in French', () => {
    for (const status of [
      'PROCESSING_UPLOAD',
      'PROCESSING_DOWNLOAD',
      'SEND_TO_USER_INBOX',
      'PUBLISH_COMPLETE',
      'FAILED',
    ]) {
      expect(statusLabelFor(status)).not.toMatch(/[A-Z]{3,}_/);
      expect(statusLabelFor(status).length).toBeGreaterThan(3);
    }
  });

  it('never shows a raw enum for a status it has no words for', () => {
    // A reviewer watching the clip must not see SOMETHING_NEW on screen.
    expect(statusLabelFor('SOMETHING_NEW')).not.toContain('SOMETHING_NEW');
    expect(statusLabelFor('')).toBeTruthy();
  });
});

describe('postUrlFor', () => {
  it('builds the public URL of a published post', () => {
    expect(postUrlFor('revue_2_presse', '7301234567890123456')).toBe(
      'https://www.tiktok.com/@revue_2_presse/video/7301234567890123456',
    );
  });

  it('offers no link when the account handle is unknown', () => {
    // Better no link than a guessed one that 404s in front of a reviewer.
    expect(postUrlFor(null, '7301234567890123456')).toBeNull();
    expect(postUrlFor('revue_2_presse', '')).toBeNull();
  });
});

describe('publishBlockedReason', () => {
  it('says nothing when the post is ready', () => {
    expect(publishBlockedReason(CHOSEN)).toBeNull();
  });

  it('names the visibility while none is chosen', () => {
    expect(publishBlockedReason({ ...CHOSEN, privacyLevel: null })).toMatch(/voir/i);
  });

  it('names the missing commercial kind, not the visibility', () => {
    // The old hint said "choose who can see this" while a visibility was
    // already chosen — it pointed at the wrong control, on camera.
    const reason = publishBlockedReason({ ...CHOSEN, commercialContent: true });

    expect(reason).toMatch(/marque|sponsoris/i);
    expect(reason).not.toMatch(/qui peut voir/i);
  });

  it('names the branded-content conflict on a private post', () => {
    const reason = publishBlockedReason({
      privacyLevel: 'SELF_ONLY',
      commercialContent: true,
      brandedContent: true,
      yourBrand: false,
    });

    expect(reason).toMatch(/sponsoris/i);
  });

  it('agrees with canPublish in every case', () => {
    for (const choices of [
      CHOSEN,
      { ...CHOSEN, privacyLevel: null },
      { ...CHOSEN, commercialContent: true },
      { ...CHOSEN, commercialContent: true, yourBrand: true },
      { privacyLevel: 'SELF_ONLY', commercialContent: true, brandedContent: true, yourBrand: false },
    ] as PublishChoices[]) {
      expect(canPublish(choices)).toBe(publishBlockedReason(choices) === null);
    }
  });
});
