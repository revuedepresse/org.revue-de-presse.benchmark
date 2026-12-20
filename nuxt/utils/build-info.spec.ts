import { describe, expect, it } from 'vitest';

import { gitHead, resolveBuildCommit } from './build-info';

describe('resolveBuildCommit', () => {
  const sha = 'a'.repeat(40);

  it("reads the platform's commit reference", () => {
    expect(resolveBuildCommit({ COMMIT_REF: sha })).toBe(sha);
  });

  it('falls back to the CI commit when the platform sets none', () => {
    expect(resolveBuildCommit({ GITHUB_SHA: sha })).toBe(sha);
  });

  it('prefers the platform over CI', () => {
    expect(resolveBuildCommit({ COMMIT_REF: sha, GITHUB_SHA: 'b'.repeat(40) })).toBe(sha);
  });

  it('lowercases, so a stamp always compares equal to git output', () => {
    expect(resolveBuildCommit({ COMMIT_REF: 'A'.repeat(40) })).toBe(sha);
  });

  it('reports unknown rather than a value no commit could have', () => {
    for (const value of [undefined, '', 'HEAD', 'not-a-sha', 'zz'.repeat(20)]) {
      expect(resolveBuildCommit({ COMMIT_REF: value })).toBe('unknown');
    }
  });

  it('keeps an already-shortened reference', () => {
    expect(resolveBuildCommit({ COMMIT_REF: '657a675' })).toBe('657a675');
  });
});


describe('gitHead', () => {
  it("reads the checkout's HEAD, trimmed of the newline git prints", () => {
    expect(gitHead(() => '657a675e8c35c6b229a76320f23da1cfd2a7daa1\n')).toBe(
      '657a675e8c35c6b229a76320f23da1cfd2a7daa1',
    );
  });

  it('yields nothing when git is absent, so the caller falls through', () => {
    expect(
      gitHead(() => {
        throw new Error('git: command not found');
      }),
    ).toBe('');
  });

  it('feeds resolveBuildCommit, which is how a local build gets stamped', () => {
    const head = gitHead(() => '657a675e8c35c6b229a76320f23da1cfd2a7daa1\n');

    expect(resolveBuildCommit({ COMMIT_REF: head })).toBe('657a675e8c35c6b229a76320f23da1cfd2a7daa1');
  });
});
