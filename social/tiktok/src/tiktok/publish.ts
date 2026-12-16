import { readFile, stat } from 'node:fs/promises';
import { TIKTOK } from './endpoints.ts';
import {
  InitResponseSchema,
  StatusResponseSchema,
  TikTokInitError,
  TikTokUploadError,
  TikTokPublishFailedError,
  TikTokStatusTimeoutError,
} from './types.ts';

// TikTok handle the bootstrap signs in as. The Content Posting API returns
// raw post IDs in `publicaly_available_post_id`; the public video URL is
// reconstructed as `https://www.tiktok.com/@<handle>/video/<id>`.
const TIKTOK_HANDLE = 'revue_2_presse';

export interface PublishOpts {
  accessToken: string;
  mp4Path: string;
  caption: string;
  mode: 'inbox';
  pollIntervalMs?: number;
  pollTimeoutMs?: number;
}

export interface PublishResult {
  publishId: string;
  finalStatus: 'INBOX_DELIVERED' | 'PUBLISHED';
  // Kept for the status shape TikTok returns; the CLI only ever fills the
  // inbox, so a draft has no public URL until the operator finalises it.
  postUrls?: string[];
}

export async function publishVideo(opts: PublishOpts): Promise<PublishResult> {
  const stats = await stat(opts.mp4Path);
  const bytes = stats.size;

  // 1. init — the inbox, always. Direct Post sets visibility, and nothing
  // here can ask the operator what it should be: that happens on
  // /studio/tiktok, where they see the video and choose before confirming.
  const initUrl = TIKTOK.inboxInit;
  const initBody = {
    source_info: {
      source: 'FILE_UPLOAD',
      video_size: bytes,
      chunk_size: bytes,
      total_chunk_count: 1,
    },
  };

  const initRes = await fetch(initUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${opts.accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify(initBody),
  });
  const initText = await initRes.text();
  if (!initRes.ok) {
    throw new TikTokInitError(`init ${initRes.status}: ${initText}`);
  }
  const init = InitResponseSchema.parse(JSON.parse(initText));
  const { publish_id, upload_url } = init.data;

  // 2. upload
  const mp4 = await readFile(opts.mp4Path);
  const upRes = await fetch(upload_url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Range': `bytes 0-${bytes - 1}/${bytes}`,
    },
    body: mp4,
  });
  if (!upRes.ok) {
    throw new TikTokUploadError(`upload ${upRes.status}: ${await upRes.text()}`);
  }

  // 3. poll
  const interval = opts.pollIntervalMs ?? 3000;
  const timeout = opts.pollTimeoutMs ?? 90_000;
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const sRes = await fetch(TIKTOK.publishStatus, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${opts.accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify({ publish_id }),
    });
    const sText = await sRes.text();
    if (!sRes.ok) {
      throw new TikTokPublishFailedError(`status ${sRes.status}: ${sText}`);
    }
    const status = StatusResponseSchema.parse(JSON.parse(sText)).data;
    if (status.status === 'SEND_TO_USER_INBOX') {
      return { publishId: publish_id, finalStatus: 'INBOX_DELIVERED' };
    }
    if (status.status === 'PUBLISH_COMPLETE') {
      const postUrls = status.publicaly_available_post_id?.map(
        (id) => `https://www.tiktok.com/@${TIKTOK_HANDLE}/video/${id}`,
      );
      return { publishId: publish_id, finalStatus: 'PUBLISHED', postUrls };
    }
    if (status.status === 'FAILED') {
      throw new TikTokPublishFailedError(
        `publish FAILED: ${status.fail_reason ?? 'unknown'}`,
      );
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  throw new TikTokStatusTimeoutError(`status poll exceeded ${timeout}ms`);
}
