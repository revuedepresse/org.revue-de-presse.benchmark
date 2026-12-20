/** What a stamp reads when the build carried no commit reference. */
export const UNKNOWN_COMMIT = 'unknown';

const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;

/**
 * The commit a build came from, as the host or CI reported it.
 *
 * Netlify sets COMMIT_REF, GitHub Actions sets GITHUB_SHA; a local build
 * sets neither and stamps UNKNOWN_COMMIT rather than a misleading value.
 */
export function resolveBuildCommit(env: Record<string, string | undefined>): string {
  const candidate = (env.COMMIT_REF || env.GITHUB_SHA || '').trim().toLowerCase();

  return COMMIT_PATTERN.test(candidate) ? candidate : UNKNOWN_COMMIT;
}

/**
 * HEAD of the checkout being built, or '' when git cannot answer.
 *
 * The runner is injected so this stays testable; callers pass execSync.
 */
export function gitHead(run: (command: string) => string): string {
  try {
    return run('git rev-parse HEAD').trim();
  } catch {
    return '';
  }
}
