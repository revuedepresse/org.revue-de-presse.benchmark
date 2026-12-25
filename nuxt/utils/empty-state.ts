// A reading with no posts has two causes a reader must be able to tell apart:
// the day held nothing, or the day could not be read. They are different
// claims, and for an archive the second one said as the first is a lie.
export const EMPTY_DAY_KEY = 'alert.empty.no-content-for-date';
export const UNREADABLE_DAY_KEY = 'alert.empty.could-not-read';

export function emptyMessageKeyFor(failure: unknown): string {
  return failure === null || failure === undefined ? EMPTY_DAY_KEY : UNREADABLE_DAY_KEY;
}
