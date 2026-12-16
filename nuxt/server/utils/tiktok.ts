// TikTok endpoints the studio routes use. Direct Post lives here rather than
// in the CLI: publishing publicly needs a human looking at the choices, and
// the CLI has no one looking.

export const TIKTOK_ENDPOINTS = {
  oauthToken: 'https://open.tiktokapis.com/v2/oauth/token/',
  creatorInfo: 'https://open.tiktokapis.com/v2/post/publish/creator_info/query/',
  directInit: 'https://open.tiktokapis.com/v2/post/publish/video/init/',
  publishStatus: 'https://open.tiktokapis.com/v2/post/publish/status/fetch/',
} as const;
