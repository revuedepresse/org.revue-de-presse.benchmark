import { describe, it, expect } from 'vitest';
import {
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
