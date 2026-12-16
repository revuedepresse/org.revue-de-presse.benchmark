import { stat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fetchCreatorInfo, SCOPE_HINT, TIKTOK_ENDPOINTS, TikTokUpstreamError } from '../../utils/tiktok';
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
type PublishResult = { publishId: string; mode: 'direct' | 'inbox' };

export default defineEventHandler(async (event): Promise<PublishResult> => {
  // This route holds live credentials and answers on localhost, so any page
  // open in the operator's browser can reach it. Two checks, before the body
  // is even read:
  //
  // A cross-origin form-encoded POST is a "simple request": no preflight, no
  // readable response, and nothing stopping it. Requiring JSON forces a
  // preflight that no permissive CORS header here will ever answer.
  const contentType = (getHeader(event, 'content-type') ?? '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    throw createError({
      statusCode: 415,
      statusMessage: 'Cette route n’accepte que application/json.',
    });
  }

  // And browsers label the caller. The studio page is same-origin; anything
  // else a browser initiated is not the operator pressing the button.
  const site = getHeader(event, 'sec-fetch-site');
  if (site !== undefined && site !== 'same-origin') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Publication refusée : requête hors de la page studio.',
    });
  }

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

  // Declaring commercial content without saying which kind leaves the
  // disclosure disclosing nothing. canPublish() refuses it in the page; it is
  // refused here too, so the page is a convenience rather than the only gate.
  if (commercial && !brandedContent && !yourBrand) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'Indiquez s’il s’agit de votre marque ou d’un contenu sponsorisé avant de publier.',
    });
  }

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
      // Same cause, same answer as /api/tiktok/creator-info: a 401 here is a
      // grant without video.publish, not a transient upstream fault.
      if (error.upstreamStatus === 401) {
        throw createError({ statusCode: 401, statusMessage: SCOPE_HINT });
      }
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

  type InitResponse = {
    data?: { publish_id?: string; upload_url?: string };
    error?: { code?: string; message?: string };
  };

  let init: InitResponse;
  try {
    init = await $fetch<InitResponse>(TIKTOK_ENDPOINTS.directInit, {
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
  } catch (error) {
    // Nothing was uploaded, so the post did not go out. Saying so plainly
    // matters more than the status code: the operator needs to know whether
    // to press the button again. TikTok names the reason in the body, and a
    // bare "403" cannot be acted on, so the code travels with the message.
    const upstream = (error as { data?: { error?: { code?: string; message?: string } } }).data;
    const code = upstream?.error?.code;

    // Direct Post is refused for an unaudited app posting to a public
    // account, and a Business account cannot be made private. The inbox
    // still takes the video, so the operator gets a draft to finish in the
    // TikTok app instead of a dead end. The page says this happened: the
    // choices they made here are applied when they finish the post, so a
    // silent fallback would misrepresent what was done with them.
    if (code === 'unaudited_client_can_only_post_to_private_accounts') {
      log.warn({ date: body.date }, 'direct post not permitted; delivering to inbox');

      return deliverToInbox(accessToken, videoPath, size);
    }
    const detail = code ? `${code}: ${upstream?.error?.message ?? ''}` : (error as Error).message;
    log.warn({ err: (error as Error).message, upstream: upstream?.error }, 'direct init failed');
    throw createError({
      statusCode: 502,
      statusMessage: `TikTok n'a pas accepté la demande de publication ; rien n'a été envoyé (${detail}).`,
    });
  }

  const code = init.error?.code;
  if ((code && code !== 'ok') || !init.data?.publish_id || !init.data?.upload_url) {
    log.warn({ err: code }, 'direct init refused');
    throw createError({
      statusCode: 502,
      statusMessage: `TikTok a refusé la publication (${code ?? 'réponse incomplète'}).`,
    });
  }

  // The post is initialised; if the bytes do not land, TikTok holds a
  // publish_id that will never complete.
  await uploadVideo(init.data.upload_url, videoPath, size);

  log.info({ publishId: init.data.publish_id, date: body.date }, 'submitted to tiktok');

  return { publishId: init.data.publish_id, mode: 'direct' };
});

// The inbox takes the file and nothing else: there is no post_info, because
// the operator finishes the post in the TikTok app, where they set the same
// options again.
async function deliverToInbox(
  accessToken: string,
  videoPath: string,
  size: number,
): Promise<PublishResult> {
  let init: { data?: { publish_id?: string; upload_url?: string } };
  try {
    init = await $fetch(TIKTOK_ENDPOINTS.inboxInit, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json; charset=UTF-8',
      },
      body: {
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: size,
          chunk_size: size,
          total_chunk_count: 1,
        },
      },
    });
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage: `Envoi du brouillon refusé par TikTok (${(error as Error).message}).`,
    });
  }

  if (!init.data?.publish_id || !init.data?.upload_url) {
    throw createError({ statusCode: 502, statusMessage: 'Réponse incomplète de TikTok.' });
  }

  await uploadVideo(init.data.upload_url, videoPath, size);

  // Without this the id of a delivered draft exists only in the browser tab
  // that asked for it, and there is no way to ask TikTok what became of it.
  log.info({ publishId: init.data.publish_id }, 'delivered to tiktok inbox');

  return { publishId: init.data.publish_id, mode: 'inbox' };
}

async function uploadVideo(uploadUrl: string, videoPath: string, size: number): Promise<void> {
  const bytes = await readFile(videoPath);
  try {
    await $fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'content-type': 'video/mp4',
        'content-range': `bytes 0-${size - 1}/${size}`,
      },
      body: bytes,
    });
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage: `Le téléversement de la vidéo a échoué ; la publication n'aboutira pas (${(error as Error).message}).`,
    });
  }
}
