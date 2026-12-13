export const HOLD_TOP_MS = 1_000;
export const SCROLL_MS = 20_000;
export const HOLD_END_MS = 2_500;
export const CHOREO_TOTAL_MS = HOLD_TOP_MS + SCROLL_MS + HOLD_END_MS; // 23_500
const TICK_MS = 16;

export interface ChoreoStep {
  atMs: number;
  scrollY: number;
}

export function buildSteps(targetY: number): ChoreoStep[] {
  const steps: ChoreoStep[] = [{ atMs: 0, scrollY: 0 }];
  steps.push({ atMs: HOLD_TOP_MS, scrollY: 0 });
  for (let t = TICK_MS; t < SCROLL_MS; t += TICK_MS) {
    steps.push({
      atMs: HOLD_TOP_MS + t,
      scrollY: Math.round((t / SCROLL_MS) * targetY * 1000) / 1000,
    });
  }
  steps.push({ atMs: HOLD_TOP_MS + SCROLL_MS, scrollY: targetY });
  steps.push({ atMs: CHOREO_TOTAL_MS, scrollY: targetY });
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
