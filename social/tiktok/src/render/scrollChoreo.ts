export const HOLD_TOP_MS = 1_000;
export const SCROLL_MS = 20_000;
export const HOLD_END_MS = 1_800;
export const CHOREO_TOTAL_MS = HOLD_TOP_MS + SCROLL_MS + HOLD_END_MS; // 23_500
const TICK_MS = 16;

// Reading pace, in CSS pixels a second. A fixed duration made the scroll
// speed depend on how much there was to scroll: three posts crawled and ten
// raced past. Fixing the speed instead is what makes every video feel the
// same, whichever list it covers and however long that day was.
export const SCROLL_SPEED_PX_PER_SEC = 280;
export const MIN_SCROLL_MS = 3_000;
// Seconds a reader needs with one post before it leaves the frame. Three
// dense cards fill barely more than a viewport, so distance alone would end
// the video before any of them could be read.
//
// At 3s this floor decided the duration by itself on every top-3 day, which
// is how the scroll ended up crawling: the speed above became decorative. A
// reader skimming a feed does not study each card, and the opening hold
// already gives the first post a still frame of its own.
export const MS_PER_POST = 2_000;
export const MAX_SCROLL_MS = SCROLL_MS;

/**
 * How long to spend travelling `targetY` pixels, at reading pace and never
 * faster than `itemsShown` posts can be read.
 */
export function scrollMsFor(targetY: number, itemsShown = 1): number {
  const byDistance = (Math.max(0, targetY) / SCROLL_SPEED_PX_PER_SEC) * 1000;
  const byReading = Math.max(1, itemsShown) * MS_PER_POST;

  return Math.min(MAX_SCROLL_MS, Math.max(MIN_SCROLL_MS, byDistance, byReading));
}

/** How long the whole capture runs for a page needing `targetY` of scroll. */
export function totalMsFor(targetY: number, itemsShown = 1): number {
  return HOLD_TOP_MS + scrollMsFor(targetY, itemsShown) + HOLD_END_MS;
}

export interface ChoreoStep {
  atMs: number;
  scrollY: number;
}

export function buildSteps(targetY: number, itemsShown = 1): ChoreoStep[] {
  const scrollMs = scrollMsFor(targetY, itemsShown);
  const steps: ChoreoStep[] = [{ atMs: 0, scrollY: 0 }];
  steps.push({ atMs: HOLD_TOP_MS, scrollY: 0 });
  for (let t = TICK_MS; t < scrollMs; t += TICK_MS) {
    steps.push({
      atMs: HOLD_TOP_MS + t,
      scrollY: Math.round((t / scrollMs) * targetY * 1000) / 1000,
    });
  }
  steps.push({ atMs: HOLD_TOP_MS + scrollMs, scrollY: targetY });
  steps.push({ atMs: totalMsFor(targetY, itemsShown), scrollY: targetY });
  return steps;
}

// Headroom above the brand header on the opening hold, in CSS pixels, added
// as padding on <body> so it needs no knowledge of the site's markup and
// scrolls away with everything else. Without it the logo sits 8 device
// pixels from the top edge of the frame — present, but flush against it,
// and flush against whatever the player draws over the top of a 9:16 video.
export const CAPTURE_HEADROOM_PX = 28;

// Clearance under the last post on the closing hold, in CSS pixels, on top
// of whatever bottom-anchored chrome the page floats over its own content.
export const CAPTURE_FOOTROOM_PX = 24;

export interface ScrollTargetInput {
  // Document-space bottom edge of the last post.
  lastItemBottom: number;
  viewportHeight: number;
  // Height of the bar the page keeps pinned to the bottom of the viewport,
  // which covers content rather than displacing it.
  bottomOverlayHeight: number;
}

// How far to scroll so the last post ends fully in frame.
//
// The previous expression stopped when the post's bottom edge reached the
// bottom of the viewport, plus 24px. The date bar is pinned there and paints
// over the content, so the last post spent the closing hold cut off behind
// it — the one frame a reader is left looking at. Count the bar as part of
// the floor, not part of the room.
export function scrollTargetFor(input: ScrollTargetInput): number {
  const target =
    input.lastItemBottom -
    input.viewportHeight +
    input.bottomOverlayHeight +
    CAPTURE_FOOTROOM_PX;

  // A day with few enough posts to fit the viewport needs no scrolling, and
  // a negative target would scroll the page upwards out of its own content.
  return Math.max(0, Math.round(target * 1000) / 1000);
}
