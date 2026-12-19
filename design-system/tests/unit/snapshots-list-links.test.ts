import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

// Switching list is navigation: it changes the address (?liste=, ?classement=)
// and can be linked to, bookmarked and opened in a new tab. It was a <button>,
// which meant it did nothing at all without JavaScript — one of the two
// functions the accessibility statement had to admit still required it.
//
// The calendar had the same problem and solved it already: a real <a href> the
// browser can follow, with a click handler that preventDefault()s and routes
// client-side when there is JavaScript to do it.

const __dirname = dirname(fileURLToPath(import.meta.url));
const read = (p: string) => readFileSync(join(__dirname, '../../src', p), 'utf8');

describe('the list switcher is made of links', () => {
  const list = () => read('components/SnapshotsList.lite.tsx');

  it('takes an hrefFor, as the calendar does', () => {
    expect(list()).toMatch(/hrefFor\?:\s*\(id: string\) => string/);
  });

  it('renders an anchor carrying that address', () => {
    const s = list();
    expect(s).toMatch(/<a/);
    expect(s).toMatch(/href=\{props\.hrefFor/);
  });

  it('still routes client-side when a script is there to do it', () => {
    const s = list();
    expect(s).toMatch(/preventDefault\(\)/);
    expect(s).toMatch(/props\.onSelect\?\.\(item\.id\)/);
  });

  it('keeps the selected item marked for assistive technologies', () => {
    expect(list()).toMatch(/aria-current=/);
  });
});

describe('the shell supplies the addresses', () => {
  const shell = () =>
    readFileSync(join(__dirname, '../../../nuxt/components/AppShell.vue'), 'utf8');

  it('builds one address per list and per ranking', () => {
    const s = shell();
    expect(s).toMatch(/hrefForList/);
    expect(s).toMatch(/hrefForRanking/);
  });

  it('passes them down to the sidebar and the sheet', () => {
    const s = shell();
    expect(s).toMatch(/:href-for-list=/);
    expect(s).toMatch(/:href-for-ranking=/);
  });
});
