import { stat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fetchCreatorInfo, TIKTOK_ENDPOINTS, TikTokUpstreamError } from '../../utils/tiktok';
import { getTikTokAccessToken, TikTokAuthUnavailable } from '../../utils/tiktokToken';
import { logger } from '../../utils/logger';
import { isPrivacyLevel, type PrivacyLevel } from '../../../utils/tiktok';

const log = logger.child({ route: '/api/tiktok/publish' });

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type PublishBody = {
  date: string;
  caption: string;
  privacyLevel: PrivacyLevel;
  disableComment: boolean;
  disableDuet: boolean;
  disableStitch: boolean;
  commercialContent: boolean;
  yourBrand: boolean;
  brandedContent: boolean;
};

// Direct Post. Every rule the studio page enforces in the browser is enforced
// again here, because a page is a convenience and this is the gate: a request
// that skipped the page gets the same answers.
export default defineEventHandler(async (event): Promise<{ publishId: string }> => {
  const body = (await readBody(event)) as Partial<PublishBody> | undefined;

  // Shape first, so a malformed request never costs a round trip to TikTok.
  if (!body || !isPrivacyLevel(body.privacyLevel)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Choisissez qui peut voir cette publication avant de publier.',
    });
  }
  // The date names a file, so it is checked before it reaches a path.
  if (typeof body.date !== 'string' || !DATE_PATTERN.test(body.date)) {
    throw createError({ statusCode: 400, statusMessage: 'Date attendue au format AAAA-MM-JJ.' });
  }

  const commercial = body.commercialContent === true;
  const brandedContent = commercial && body.brandedContent === true;
  const yourBrand = commercial && body.yourBrand === true;

  // TikTok refuses branded content that nobody can see. Blocking it here, and
  // not only in the page, is what makes the page's version a convenience
  // rather than the only thing standing between us and a rejected post.
  if (brandedContent && body.privacyLevel === 'SELF_ONLY') {
    throw createError({
      statusCode: 400,
      statusMessage:
        'Un contenu sponsorisé ne peut pas être publié en « Moi uniquement » : choisissez une autre visibilité.',
    });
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

  let creator;
  try {
    creator = await fetchCreatorInfo(accessToken);
  } catch (error) {
    if (error instanceof TikTokUpstreamError) {
      throw createError({ statusCode: 502, statusMessage: error.message });
    }
    throw error;
  }

  // The creator's own options are the authority, not the list the page drew.
  if (!creator.privacyLevelOptions.includes(body.privacyLevel)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Ce compte n'autorise pas la visibilité « ${body.privacyLevel} ».`,
    });
  }

  const renderDir = (useRuntimeConfig().tiktokRenderDir as string) || '';
  const videoPath = join(renderDir, `${body.date}.mp4`);

  let size: number;
  try {
    size = (await stat(videoPath)).size;
  } catch {
    throw createError({
      statusCode: 404,
      statusMessage: `Aucune vidéo rendue pour le ${body.date}.`,
    });
  }

  const postInfo = {
    title: body.caption ?? '',
    privacy_level: body.privacyLevel,
    // An interaction the creator has switched off stays off whatever the
    // request asked for.
    disable_comment: body.disableComment === true || creator.commentDisabled,
    disable_duet: body.disableDuet === true || creator.duetDisabled,
    disable_stitch: body.disableStitch === true || creator.stitchDisabled,
    brand_organic_toggle: yourBrand,
    brand_content_toggle: brandedContent,
  };

  const init = await $fetch<{
    data?: { publish_id?: string; upload_url?: string };
    error?: { code?: string; message?: string };
  }>(TIKTOK_ENDPOINTS.directInit, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json; charset=UTF-8',
    },
    body: {
      post_info: postInfo,
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: size,
        chunk_size: size,
        total_chunk_count: 1,
      },
    },
  });

  const code = init.error?.code;
  if ((code && code !== 'ok') || !init.data?.publish_id || !init.data?.upload_url) {
    log.warn({ err: code }, 'direct init refused');
    throw createError({
      statusCode: 502,
      statusMessage: `TikTok a refusé la publication (${code ?? 'réponse incomplète'}).`,
    });
  }

  const bytes = await readFile(videoPath);
  await $fetch(init.data.upload_url, {
    method: 'PUT',
    headers: {
      'content-type': 'video/mp4',
      'content-range': `bytes 0-${size - 1}/${size}`,
    },
    body: bytes,
  });

  log.info({ publishId: init.data.publish_id, date: body.date }, 'submitted to tiktok');

  return { publishId: init.data.publish_id };
});
