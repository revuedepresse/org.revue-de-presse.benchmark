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

export const CHROME_SELECTORS = [
  '.rdp-intro-card',
  '.rdp-banner-about',
  '.rdp-app__column',
] as const;

export interface RecordOpts {
  baseUrl: string;
  list?: PublisherList;
  itemLimit?: number;
  date: string;
  outDir: string;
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

export const DEFAULT_ITEM_LIMIT = 3;

export async function recordScroll(opts: RecordOpts): Promise<{ webmPath: string; leadingMs: number }> {
  const base = opts.fileBase ?? opts.date;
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
      // See captureColumn.ts: the chrome-hiding stylesheet is injected, and
      // an enforced style-src would refuse it.
      bypassCSP: true,
      recordVideo: {
        dir: videoTmpDir,
        size: { width: 540, height: 960 },
      },
    });
    const page = await context.newPage();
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

    await page.addStyleTag({
      content: [
        `${CHROME_SELECTORS.join(',\n')} { display: none !important; }`,
        `body { padding-top: ${CAPTURE_HEADROOM_PX}px !important; }`,
      ].join('\n'),
    });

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

    const geometry = await page.evaluate((shown: number) => {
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

void CHOREO_TOTAL_MS;
