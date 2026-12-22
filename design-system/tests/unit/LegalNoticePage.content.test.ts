import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(
  join(__dirname, '../../src/components/LegalNoticePage.vue'),
  'utf8',
);

// The page is the privacy policy a platform review follows a link to. Until
// 2026-12-13 it said, in full, that the site "ne collecte aucune donnée
// concernant les utilisateurs" — while the site took e-mail addresses for the
// daily letter and the editor's account published through the TikTok API. A
// policy that denies collecting anything cannot describe either, and TikTok
// rejected the link. Meta's Threads review follows a link to the same page,
// and its app settings ask for a deletion-instructions URL besides, so the
// scopes each platform grants and the anchor that URL lands on are both held
// here rather than left to a reviewer's goodwill.
describe('LegalNoticePage content', () => {
  it('no longer claims the site collects nothing at all', () => {
    expect(source).not.toContain('ne collecte aucune donnée');
  });

  it('describes what the daily letter takes', () => {
    expect(source).toMatch(/adresse e-mail/i);
    expect(source).toMatch(/désabonn/i);
  });

  it('names each kind of TikTok data the published scopes give access to', () => {
    for (const scope of ['user.info.basic', 'video.list', 'video.upload']) {
      expect(source).toContain(scope);
    }
  });

  it('names each kind of Threads data the requested scopes give access to', () => {
    for (const scope of ['threads_basic', 'threads_content_publish', 'threads_delete']) {
      expect(source).toContain(scope);
    }
  });

  it('anchors the deletion instructions a review form can be pointed at', () => {
    expect(source).toContain('id="suppression-des-donnees"');
  });

  it('says how access is withdrawn and what that erases', () => {
    expect(source).toMatch(/révoqu/i);
    expect(source).toMatch(/supprim/i);
  });

  it('keeps a reachable address for exercising those rights', () => {
    expect(source).toContain('contact@revue-de-presse.org');
  });
});
