import { captureUrlFor } from './captureUrl.ts';
import type { PublisherList } from '../types.ts';
import { chromium } from 'playwright';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  buildSteps,
  CAPTURE_HEADROOM_PX,
  scrollTargetFor,
  CHOREO_TOTAL_MS,
  type ChoreoStep,
} from './scrollChoreo.ts';

// Everything the 9:16 capture leaves out, so the frame holds the list and
// nothing else.
export const CHROME_SELECTORS = [
  '.rdp-intro-card',
  '.rdp-banner-about',
  '.rdp-app__column',
] as const;

export interface RecordOpts {
  baseUrl: string;
  /** Which list the video covers; selects the page the capture scrolls. */
  list?: PublisherList;
  /** How many posts the video shows; the scroll stops on the last of them. */
  itemLimit?: number;
  date: string;
  outDir: string;
  // Output base name (no extension). Defaults to `date`. Set this when two
  // invocations share an outDir (test parallelism) so each lands in its own
  // tempdir and its own final webm/mp4 path.
  fileBase?: string;
}

export class RenderInvariantError extends Error {
  readonly exitCode = 10;
  constructor(message: string) {
    super(message);
    this.name = 'RenderInvariantError';
  }
}

export class RenderNavigationError extends Error {
  readonly exitCode = 11;
  constructor(message: string) {
    super(message);
    this.name = 'RenderNavigationError';
  }
}

export class RenderArtifactError extends Error {
  readonly exitCode = 12;
  constructor(message: string) {
    super(message);
    this.name = 'RenderArtifactError';
  }
}

/** How many posts a video shows unless the caller says otherwise. */
export const DEFAULT_ITEM_LIMIT = 3;

export async function recordScroll(opts: RecordOpts): Promise<{ webmPath: string; leadingMs: number }> {
  const base = opts.fileBase ?? opts.date;
  // Record into a per-invocation subdir so concurrent invocations against
  // the same outDir don't fight over Playwright's random-named .webm output.
  const videoTmpDir = join(opts.outDir, `.video-${base}`);
  await rm(videoTmpDir, { recursive: true, force: true });
  await mkdir(videoTmpDir, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--font-render-hinting=none'],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 2,
      recordVideo: {
        dir: videoTmpDir,
        // Playwright's recordVideo only scales the page render DOWN to fit
        // this size, never up. Asking for 1080x1920 here left the
        // 540x960 (CSS-pixel) screencast pinned to the top-left of a
        // 1080x1920 canvas — content ended up in the top-left quarter,
        // grey everywhere else. Matching the size to the viewport keeps
        // the screencast filling the frame; the transcode step then
        // upscales to TikTok's 1080x1920 with lanczos.
        size: { width: 540, height: 960 },
      },
    });
    const page = await context.newPage();
    // Playwright begins capturing to the .webm here. Time from this point
    // to the first choreo tick is the leading blank/white window we want
    // ffmpeg to drop on transcode.
    const recordStartMs = performance.now();

    const url = captureUrlFor(opts.baseUrl, opts.date, opts.list);
    let resp;
    try {
      resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 });
    } catch (e) {
      throw new RenderNavigationError(`goto failed for ${url}: ${(e as Error).message}`);
    }
    if (!resp || resp.status() >= 400) {
      throw new RenderNavigationError(
        `status ${resp?.status() ?? 'no-response'} for ${url}`,
      );
    }

    // The chrome the capture leaves out: the introduction above the list,
    // the about banner below it, and the desktop sidebar.
    //
    // The site used to do this itself, behind `?capture=tiktok`. That mode
    // was removed in 4c929e79 as dead weight — this recorder was the only
    // thing that ever set it — and with it went the only way to ask the
    // published site for a bare list. Asking by stylesheet needs nothing of
    // the site, so a re-render does not wait on a deploy, and the recorder
    // now states its own framing instead of depending on a flag someone
    // else has to keep alive.
    //
    // The padding on <body> is the opening's headroom: at scroll zero the
    // brand header sat eight device pixels from the top edge — in frame, but
    // flush against it, and flush against whatever a player draws over the
    // top of a 9:16 video. Padding the body needs no knowledge of the site's
    // markup and scrolls away with everything else.
    await page.addStyleTag({
      content: [
        `${CHROME_SELECTORS.join(',\n')} { display: none !important; }`,
        `body { padding-top: ${CAPTURE_HEADROOM_PX}px !important; }`,
      ].join('\n'),
    });

    // Pre-flight invariants. Hidden, not absent: the elements are in the
    // page — it is this stylesheet that takes them out of the picture — so
    // counting them would now count the thing we just suppressed.
    for (const selector of CHROME_SELECTORS) {
      if (await page.locator(selector).first().isVisible()) {
        throw new RenderInvariantError(`expected ${selector} to be hidden, it is visible`);
      }
    }

    const itemsCount = await page.locator('.rdp-app__post-item').count();
    if (itemsCount < 1) {
      throw new RenderInvariantError(
        `expected at least 1 .rdp-app__post-item, got ${itemsCount}`,
      );
    }

    await page.evaluate(() => document.fonts.ready);

    // Measured, not assumed: the page pins a date bar to the bottom of the
    // viewport and paints it over its own content, so the room left for the
    // last post is the viewport minus that bar. Reading its height here means
    // the capture follows the bar if it ever changes, and asks nothing of a
    // page that stops pinning one.
    const geometry = await page.evaluate((shown: number) => {
      // The video promises a top N, so it ends on the Nth post rather than
      // scrolling through everything the page happens to carry.
      const items = Array.from(
        document.querySelectorAll('.rdp-app__post-item'),
      ) as HTMLElement[];
      const last = items[Math.min(shown, items.length) - 1] ?? null;

      let bottomOverlayHeight = 0;
      for (const element of Array.from(document.querySelectorAll('body *')) as HTMLElement[]) {
        const style = getComputedStyle(element);
        if (style.position !== 'fixed' && style.position !== 'sticky') continue;
        if (style.display === 'none' || style.visibility === 'hidden') continue;

        const box = element.getBoundingClientRect();
        // Spanning the viewport and sitting on its floor: that is a bar
        // covering content, not a badge floating in a corner.
        if (box.width < window.innerWidth * 0.5) continue;
        if (box.bottom < window.innerHeight - 2) continue;

        bottomOverlayHeight = Math.max(bottomOverlayHeight, box.height);
      }

      return {
        lastItemBottom: last ? last.getBoundingClientRect().bottom + window.scrollY : 0,
        viewportHeight: window.innerHeight,
        bottomOverlayHeight,
        found: last !== null,
      };
    }, opts.itemLimit ?? DEFAULT_ITEM_LIMIT);

    const targetY = geometry.found ? scrollTargetFor(geometry) : 0;

    const steps: ChoreoStep[] = buildSteps(targetY, Math.min(opts.itemLimit ?? DEFAULT_ITEM_LIMIT, itemsCount));
    const leadingMs = performance.now() - recordStartMs;
    await page.evaluate(async (s: ChoreoStep[]) => {
      const start = performance.now();
      let i = 0;
      await new Promise<void>((resolve) => {
        // Holder pattern: tsx invokes esbuild with keepNames:true, which wraps
        // any named function declaration or `const tick = () => …` arrow with
        // a `__name(...)` helper call. That helper isn't defined in the page
        // sandbox, so the eval throws `ReferenceError: __name is not defined`.
        // Esbuild does not emit `__name` for arrows assigned via property
        // assignment after the holder is initialised to `null`.
        const tickRef: { current: (() => void) | null } = { current: null };
        tickRef.current = () => {
          const now = performance.now() - start;
          while (i < s.length - 1 && s[i + 1].atMs <= now) i++;
          window.scrollTo(0, s[i].scrollY);
          if (now >= s[s.length - 1].atMs) {
            resolve();
            return;
          }
          requestAnimationFrame(tickRef.current!);
        };
        requestAnimationFrame(tickRef.current);
      });
    }, steps);

    await page.waitForTimeout(50);

    await page.close();
    await context.close();  // flush video to disk

    const files = (await readdir(videoTmpDir)).filter((f) => f.endsWith('.webm'));
    if (files.length === 0) {
      throw new RenderArtifactError(`no .webm produced in ${videoTmpDir}`);
    }
    files.sort();
    const newest = files[files.length - 1];
    const finalPath = join(opts.outDir, `${base}.webm`);
    await rename(join(videoTmpDir, newest), finalPath);
    await rm(videoTmpDir, { recursive: true, force: true });
    return { webmPath: finalPath, leadingMs };
  } finally {
    await browser.close();
  }
}

// Silence unused-import warning for the constant when it isn't referenced
// elsewhere in this module (it's exposed so callers can read the canonical
// 23.5s total without importing scrollChoreo themselves).
void CHOREO_TOTAL_MS;
