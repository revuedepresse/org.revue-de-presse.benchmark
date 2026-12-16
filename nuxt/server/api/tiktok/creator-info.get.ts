import { fetchCreatorInfo, TikTokUpstreamError } from '../../utils/tiktok';
import { getTikTokAccessToken, TikTokAuthUnavailable } from '../../utils/tiktokToken';
import { logger } from '../../utils/logger';
import type { CreatorInfo } from '../../../utils/tiktok';

const log = logger.child({ route: '/api/tiktok/creator-info' });

// What the studio page renders its choices from. Nothing here is hardcoded:
// the privacy levels, and which interactions are even available, are the
// account's own, so a page that offers something TikTok would refuse is not
// possible.
export default defineEventHandler(async (): Promise<CreatorInfo> => {
  let accessToken: string;
  try {
    accessToken = await getTikTokAccessToken();
  } catch (error) {
    if (error instanceof TikTokAuthUnavailable) {
      log.warn({ err: error.message }, 'tiktok authorisation unavailable');
      throw createError({
        statusCode: 401,
        statusMessage: `TikTok authorisation unavailable — run \`make tiktok-bootstrap\` (${error.message})`,
      });
    }
    throw error;
  }

  try {
    return await fetchCreatorInfo(accessToken);
  } catch (error) {
    if (error instanceof TikTokUpstreamError) {
      log.warn({ err: error.message }, 'creator_info refused');
      throw createError({ statusCode: 502, statusMessage: error.message });
    }
    throw error;
  }
});
