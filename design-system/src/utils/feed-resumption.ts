export interface FeedConditions {
  online: boolean;
  visible: boolean;
  installed: boolean;
  saveData: boolean;
  consecutiveFailures: number;
}

export interface FeedCadence {
  readonly steadyMs: number;
  readonly resumeMs: number;
  readonly ceilingMs: number;
}

export const DEFAULT_CADENCE: FeedCadence = {
  steadyMs: 60_000,
  resumeMs: 20_000,
  ceilingMs: 300_000,
};

const FLOOR_MS = 1_000;

export const nextFeedDelay = (
  conditions: FeedConditions,
  cadence: FeedCadence = DEFAULT_CADENCE,
  interrupted = false,
): number | null => {
  if (!conditions.online || !conditions.visible) return null;

  if (conditions.consecutiveFailures > 0) {
    const grown = cadence.resumeMs * 2 ** (conditions.consecutiveFailures - 1);
    const eased = conditions.installed ? grown / 2 : grown;

    return Math.min(Math.max(eased, FLOOR_MS), cadence.ceilingMs);
  }

  const base = interrupted ? Math.min(cadence.resumeMs, cadence.steadyMs) : cadence.steadyMs;

  return conditions.saveData ? base * 2 : base;
};

export const canFetchFeed = (conditions: FeedConditions): boolean =>
  conditions.online && conditions.visible;
