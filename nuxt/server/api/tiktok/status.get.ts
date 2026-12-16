import { TIKTOK_ENDPOINTS, TikTokUpstreamError } from '../../utils/tiktok';
import { logger } from '../../utils/logger';
import { getTikTokAccessToken, TikTokAuthUnavailable } from '../../utils/tiktokToken';

const log = logger.child({ route: '/api/tiktok/status' });

type StatusResult = {
  status: string;
  failReason?: string;
  // How much of the file TikTok acknowledges holding. A PROCESSING_UPLOAD
  // that never advances means one of two very different things, and only
  // this number tells them apart: short of the file size, the upload is at
  // fault; equal to it, TikTok has everything and is stalling.
  uploadedBytes?: number;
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

  type StatusPayload = {
    data?: {
      status?: string;
      fail_reason?: string;
      publicaly_available_post_id?: string[];
    uploaded_bytes?: number;
    };
    error?: { code?: string; message?: string };
  };

  let payload: StatusPayload;
  try {
    payload = await $fetch<StatusPayload>(TIKTOK_ENDPOINTS.publishStatus, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json; charset=UTF-8',
      },
      body: { publish_id: publishId },
    });
  } catch (error) {
    // The post is already accepted; a failure to read its status says nothing
    // about whether it will publish. Answering 502 lets the page keep polling
    // instead of declaring the post lost.
    log.warn({ err: (error as Error).message, publishId }, 'status fetch failed');
    throw createError({
      statusCode: 502,
      statusMessage: `Statut indisponible pour le moment (${(error as Error).message}).`,
    });
  }

  const code = payload.error?.code;
  if (code && code !== 'ok') {
    throw createError({ statusCode: 502, statusMessage: `status/fetch refused: ${code}` });
  }

  const result: StatusResult = { status: payload.data?.status ?? 'UNKNOWN' };
  if (payload.data?.fail_reason) {
    result.failReason = payload.data.fail_reason;
  }

  if (typeof payload.data?.uploaded_bytes === 'number') {
    result.uploadedBytes = payload.data.uploaded_bytes;
  }
  if (payload.data?.publicaly_available_post_id?.length) {
    result.postIds = payload.data.publicaly_available_post_id;
  }

  return result;
});
