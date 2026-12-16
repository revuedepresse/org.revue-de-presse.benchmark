// TikTok endpoints the studio routes use. Direct Post lives here rather than
// in the CLI: publishing publicly needs a human looking at the choices, and
// the CLI has no one looking.

import { isPrivacyLevel, type CreatorInfo } from '../../utils/tiktok';

export const TIKTOK_ENDPOINTS = {
  oauthToken: 'https://open.tiktokapis.com/v2/oauth/token/',
  creatorInfo: 'https://open.tiktokapis.com/v2/post/publish/creator_info/query/',
  directInit: 'https://open.tiktokapis.com/v2/post/publish/video/init/',
  // Used only when Direct Post is refused: the draft lands in the creator's
  // TikTok app, where they finish the post themselves.
  inboxInit: 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/',
  publishStatus: 'https://open.tiktokapis.com/v2/post/publish/status/fetch/',
} as const;

// The same cause deserves the same answer wherever it surfaces: a 401 from a
// Content Posting call, with a token that was just minted successfully, is a
// grant missing the Direct Post scope.
export const SCOPE_HINT =
  'TikTok a refusé le jeton : cette autorisation ne couvre pas video.publish. Relancez `make tiktok-bootstrap` avec TIKTOK_SCOPES=user.info.basic,video.upload,video.publish.';

export class TikTokUpstreamError extends Error {
  // The HTTP status TikTok answered with, when it answered with one. A 401
  // here is not our credentials failing — the token mint already succeeded —
  // but the token lacking the scope the call needs.
  readonly upstreamStatus?: number;

  constructor(message: string, upstreamStatus?: number) {
    super(message);
    this.name = 'TikTokUpstreamError';
    this.upstreamStatus = upstreamStatus;
  }
}

function statusOf(error: unknown): number | undefined {
  const candidate = error as { statusCode?: number; status?: number; response?: { status?: number } };

  return candidate?.statusCode ?? candidate?.status ?? candidate?.response?.status;
}

type CreatorInfoPayload = {
  data?: {
    creator_nickname?: string;
    creator_username?: string;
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
  let payload: CreatorInfoPayload;
  try {
    // Provided by Nitro at runtime; under test, stubbed on globalThis.
    payload = await $fetch<CreatorInfoPayload>(TIKTOK_ENDPOINTS.creatorInfo, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json; charset=UTF-8',
      },
    });
  } catch (error) {
    // $fetch throws on a non-2xx, so this is the only place an HTTP-level
    // refusal can be turned into something the operator can act on.
    throw new TikTokUpstreamError(
      `creator_info/query failed: ${(error as Error).message}`,
      statusOf(error),
    );
  }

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
    username: data.creator_username ?? null,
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
