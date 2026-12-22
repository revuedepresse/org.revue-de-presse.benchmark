// When the next feed fetch is due, given what the surface around it can see.
//
// Framework-free and free of browser globals on purpose: the page, the
// installed app and the tests all answer the same questions, so they all get
// the same answer. Reading those conditions is the caller's job.

export interface FeedConditions {
  /** The network is reachable, as far as the surface can tell. */
  online: boolean;
  /** Somebody is looking at it. */
  visible: boolean;
  /** Running standalone: the Android app, or an installed web app. */
  installed: boolean;
  /** The reader asked for less data to be spent on their behalf. */
  saveData: boolean;
  /** Fetches that have failed in a row since the last success. */
  consecutiveFailures: number;
}

export interface FeedCadence {
  /** The ordinary wait between fetches. */
  readonly steadyMs: number;
  /** The wait after an interruption, rather than the rest of an interval. */
  readonly resumeMs: number;
  /** The longest a backoff may grow to. */
  readonly ceilingMs: number;
}

export const DEFAULT_CADENCE: FeedCadence = {
  steadyMs: 60_000,
  resumeMs: 20_000,
  ceilingMs: 300_000,
};

const FLOOR_MS = 1_000;

/**
 * The delay before the next fetch, or null when none is due and the surface
 * should wait for a condition to change rather than poll into the dark.
 *
 * `interrupted` marks the first fetch after a gap -- a tab looked at again, a
 * connection regained -- which is owed sooner than the end of an interval that
 * ran while nobody could see it.
 */
export const nextFeedDelay = (
  conditions: FeedConditions,
  cadence: FeedCadence = DEFAULT_CADENCE,
  interrupted = false,
): number | null => {
  if (!conditions.online || !conditions.visible) return null;

  if (conditions.consecutiveFailures > 0) {
    const grown = cadence.resumeMs * 2 ** (conditions.consecutiveFailures - 1);
    // An installed app has no address bar to retry from, so it waits half as
    // long before trying for the reader.
    const eased = conditions.installed ? grown / 2 : grown;

    return Math.min(Math.max(eased, FLOOR_MS), cadence.ceilingMs);
  }

  const base = interrupted ? Math.min(cadence.resumeMs, cadence.steadyMs) : cadence.steadyMs;

  return conditions.saveData ? base * 2 : base;
};

/** Whether a fetch is worth attempting at all right now. */
export const canFetchFeed = (conditions: FeedConditions): boolean =>
  conditions.online && conditions.visible;
