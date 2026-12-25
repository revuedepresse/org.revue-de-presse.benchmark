import { describe, expect, it } from 'vitest';
import { PUBLISHER_LISTS } from '../../utils/publisher-lists';
import { markdownPathFor } from '../../utils/addresses';

// llms.txt tells an agent how to build an address. Built here from the same
// declarations the route uses, so a vocabulary that changes in one place and
// not the other fails here rather than sending agents to a 404.
describe('the address grammar llms.txt publishes', () => {
  it('names every list by the slug its path uses', () => {
    expect(PUBLISHER_LISTS.filter((l) => l.slug !== '').map((l) => l.slug)).toEqual([
      'coop-medias',
      'medias-francais-et-coop-medias',
    ]);
  });

  it('describes addresses the builder actually emits', () => {
    for (const list of PUBLISHER_LISTS) {
      const path = markdownPathFor({ day: '2025-03-04', list: list.id });
      expect(path.endsWith('.md')).toBe(true);
      if (list.slug !== '') expect(path).toContain(`/${list.slug}.md`);
    }
  });
});
