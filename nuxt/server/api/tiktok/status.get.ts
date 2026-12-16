import { TIKTOK_ENDPOINTS } from '../../utils/tiktok';
import { getTikTokAccessToken, TikTokAuthUnavailable } from '../../utils/tiktokToken';

type StatusResult = {
  status: string;
  failReason?: string;
  postIds?: string[];
};

// What became of a submitted post. The studio page polls this between
// "envoi" and the outcome, so the operator sees the post land rather than
// being told it probably did.
export default defineEventHandler(async (event): Promise<StatusResult> => {
  const publishId = (getQuery(event).publishId as string | undefined) ?? '';
  if (!publishId) {
    throw createError({ statusCode: 400, statusMessage: 'publishId is required' });
  }

  let accessToken: string;
  try {
    accessToken = await getTikTokAccessToken();
  } catch (error) {
    if (error instanceof TikTokAuthUnavailable) {
      throw createError({
        statusCode: 401,
        statusMessage: `TikTok authorisation unavailable — run \`make tiktok-bootstrap\` (${error.message})`,
      });
    }
    throw error;
  }

  const payload = await $fetch<{
    data?: {
      status?: string;
      fail_reason?: string;
      publicaly_available_post_id?: string[];
    };
    error?: { code?: string; message?: string };
  }>(TIKTOK_ENDPOINTS.publishStatus, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json; charset=UTF-8',
    },
    body: { publish_id: publishId },
  });

  const code = payload.error?.code;
  if (code && code !== 'ok') {
    throw createError({ statusCode: 502, statusMessage: `status/fetch refused: ${code}` });
  }

  const result: StatusResult = { status: payload.data?.status ?? 'UNKNOWN' };
  if (payload.data?.fail_reason) {
    result.failReason = payload.data.fail_reason;
  }
  if (payload.data?.publicaly_available_post_id?.length) {
    result.postIds = payload.data.publicaly_available_post_id;
  }

  return result;
});
