# @revue-de-presse/social-threads

Groundwork for posting the daily 9:16 scroll capture to Threads.

**No publisher yet** — only the env template, and the two API facts that decide
what a publisher here has to look like. Nothing is registered in
`pnpm-workspace.yaml` or the `PUBLISHERS` list, so `make install` and `pnpm -r`
do not see this directory.

## Two constraints to build around

**There is no upload endpoint.** Video is supplied as a public URL Meta
downloads (`video_url`), not as bytes pushed to a presigned destination the way
TikTok's `upload_url` takes them. The rendered MP4 has to be served over public
HTTPS before the post is created, and an unreachable URL fails as
`FAILED_DOWNLOADING_VIDEO` only after the container already exists. Hence
`THREADS_MEDIA_BASE_URL`, which has no default.

**There is no inbox.** The TikTok publisher stops at the account inbox and never
holds the publish scope, so a person finalises every post. Threads publishes
live and offers neither drafts nor scheduling. Hence `PUBLISH_MODE`, left empty
so a publisher must be told to post in so many words.

The renders already satisfy the video specification: 1080×1920, H.264, 4:2:0,
`+faststart`, 30 fps, AAC, inside the 5-minute and 1 GB ceilings.

## Publishing flow

```
POST /{threads-user-id}/threads          media_type=VIDEO, video_url, text
                                          → container id
GET  /{container-id}?fields=status,error_message
                                          poll to FINISHED, 1×/min, ≤5 min
POST /{threads-user-id}/threads_publish   creation_id=<container id>
```

Publishing an already-`PUBLISHED` container returns the existing post id rather
than duplicating it, so a retry is safe. Quota is 250 posts per rolling 24 h,
readable at `/{threads-user-id}/threads_publishing_limit`.

## Getting the credentials

Run `cp .env.local.dist .env.local` and fill it in. The app registration itself
— which Meta app to create, the assets it demands, the tester invitation that
replaces App Review, and the OAuth exchange that yields the long-lived token —
is written up under `org.revue-de-presse.benchmark` in the private
documentation repository, as *Threads API access — required info*.

Reference: [Threads API](https://developers.facebook.com/docs/threads).
