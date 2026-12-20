# Measuring Core Web Vitals for a page

```sh
node scripts/measure-vitals.mjs --baseline <url>                       # one deployment
node scripts/measure-vitals.mjs --baseline <prod> --candidate <preview> \
  --path /sources --runs 6                                             # A/B, interleaved
adb forward tcp:9333 localabstract:chrome_devtools_remote
node scripts/measure-vitals.mjs --baseline <url> --cdp http://127.0.0.1:9333
```

Per run: CLS with shift sources, FCP, LCP, INP, each against its band; plus
the computed `font-family` and every `@font-face` status.

## Five ways this lies

Each produced a confident wrong answer while this was being built.

- **`page.route()` to differ the arms.** `route.fetch()` bypasses CDP
  throttling, so that arm gets un-throttled bytes. Faked a 2.2 s regression.
  Differ by deployment or build, never by rewriting a response.
- **No throttling.** The font arrives before first paint, every arm reads
  `0.0000`. That is the harness failing, not the page passing. A CLS result
  taken with `--no-throttle` is void.
- **Synthetic clicks.** `page.mouse.down()` leaves `interactionId` unset, so
  INP comes back empty. Only `Input.dispatchTouchEvent` counts.
- **Declared is not applied.** `local()` fails on Android: a correct fallback
  face reports `status: error` and does nothing. Read the face statuses.
- **Applied is not effective.** `font-size-adjust` equalises x-height; a
  swap reflow is an advance-width mismatch. It measured byte-identical to
  omitting it — and any value that moved the fallback rescaled the web font
  and clipped text at 200% zoom. Measure the effect, not the declaration.

Mobile *emulation* resolves the desktop's fonts; for an Android font
question, attach with `--cdp`.

## Limits

Lab, one machine. Field data is CrUX — its API with a key, or Search
Console. A splash screen is outside the document: no metric here sees it.
