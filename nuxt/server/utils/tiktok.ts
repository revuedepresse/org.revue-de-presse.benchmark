// TikTok endpoints the studio routes use. Direct Post lives here rather than
// in the CLI: publishing publicly needs a human looking at the choices, and
// the CLI has no one looking.

import { isPrivacyLevel, type CreatorInfo } from '../../utils/tiktok';

export const TIKTOK_ENDPOINTS = {
  oauthToken: 'https://open.tiktokapis.com/v2/oauth/token/',
  creatorInfo: 'https://open.tiktokapis.com/v2/post/publish/creator_info/query/',
  directInit: 'https://open.tiktokapis.com/v2/post/publish/video/init/',
  publishStatus: 'https://open.tiktokapis.com/v2/post/publish/status/fetch/',
} as const;

export class TikTokUpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TikTokUpstreamError';
  }
}

type CreatorInfoPayload = {
  data?: {
    creator_nickname?: string;
    creator_avatar_url?: string | null;
    privacy_level_options?: unknown[];
    comment_disabled?: boolean;
    duet_disabled?: boolean;
    stitch_disabled?: boolean;
    max_video_post_duration_sec?: number;
  };
  error?: { code?: string; message?: string };
};

// The creator's own posting options. Both the page and the publish route read
// the account's real capabilities from here — the publish route calls this
// function rather than the HTTP route, so there is one path to drift from.
export async function fetchCreatorInfo(accessToken: string): Promise<CreatorInfo> {
  // Provided by Nitro at runtime; under test, stubbed on globalThis.
  const payload = await $fetch<CreatorInfoPayload>(TIKTOK_ENDPOINTS.creatorInfo, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json; charset=UTF-8',
    },
  });

  // TikTok reports refusals in an `error` object with HTTP 200, and `ok` is
  // its one non-failing code.
  const code = payload.error?.code;
  if (code && code !== 'ok') {
    throw new TikTokUpstreamError(`creator_info/query refused: ${code}`);
  }

  const data = payload.data;
  if (!data || typeof data.creator_nickname !== 'string') {
    throw new TikTokUpstreamError('creator_info/query returned no creator');
  }

  return {
    nickname: data.creator_nickname,
    avatarUrl: data.creator_avatar_url ?? null,
    // A level this app cannot render is dropped rather than passed on: the
    // page would have no label for it and no way to send it back safely.
    privacyLevelOptions: (data.privacy_level_options ?? []).filter(isPrivacyLevel),
    commentDisabled: data.comment_disabled === true,
    duetDisabled: data.duet_disabled === true,
    stitchDisabled: data.stitch_disabled === true,
    maxVideoPostDurationSec: data.max_video_post_duration_sec ?? 0,
  };
}
