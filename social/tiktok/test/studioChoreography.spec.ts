import { describe, expect, it } from 'vitest';
import {
  assertChoreography,
  studioChoreography,
  type StudioStep,
} from '../src/studio/choreography.ts';

describe('studioChoreography', () => {
  it('produces a sequence that satisfies its own rules', () => {
    expect(() => assertChoreography(studioChoreography({ date: '2026-12-12' }))).not.toThrow();
  });

  it('shows the confirm button disabled before any visibility is chosen', () => {
    // The reviewer has to see that nothing was preselected. If the clip picks
    // a visibility before showing the closed gate, it proves nothing.
    const steps = studioChoreography({ date: '2026-12-12' });
    const gate = steps.findIndex((s) => s.kind === 'show-gate');
    const choice = steps.findIndex((s) => s.kind === 'choose-privacy');

    expect(gate).toBeGreaterThanOrEqual(0);
    expect(gate).toBeLessThan(choice);
  });

  it('waits for the creator before offering a visibility', () => {
    const steps = studioChoreography({ date: '2026-12-12' });
    const creator = steps.findIndex((s) => s.kind === 'await-creator');
    const choice = steps.findIndex((s) => s.kind === 'choose-privacy');

    expect(creator).toBeLessThan(choice);
  });

  it('only confirms when asked, and never otherwise', () => {
    const watching = studioChoreography({ date: '2026-12-12' });
    const posting = studioChoreography({ date: '2026-12-12', confirm: true });

    expect(watching.some((s) => s.kind === 'confirm')).toBe(false);
    expect(posting.some((s) => s.kind === 'confirm')).toBe(true);
  });
});

describe('assertChoreography', () => {
  const open: StudioStep = { kind: 'open', caption: 'o' };
  const creator: StudioStep = { kind: 'await-creator', caption: 'c' };
  const privacy: StudioStep = {
    kind: 'choose-privacy',
    level: 'SELF_ONLY',
    caption: 'p',
  };
  const confirm: StudioStep = { kind: 'confirm', caption: 'x' };
  const outcome: StudioStep = { kind: 'await-outcome', caption: 'r' };

  it('rejects confirming before a visibility is chosen', () => {
    expect(() => assertChoreography([open, creator, confirm, outcome])).toThrow(/visibilit|privacy/i);
  });

  it('rejects a confirm with no outcome to film', () => {
    expect(() => assertChoreography([open, creator, privacy, confirm])).toThrow(/outcome/i);
  });

  it('rejects branded content on a post nobody can see', () => {
    // TikTok refuses the combination, so a clip showing it accepted would
    // film the app doing something the app must not do.
    const steps: StudioStep[] = [
      open,
      creator,
      privacy,
      { kind: 'disclose-commercial', brandedContent: true, caption: 'd' },
      confirm,
      outcome,
    ];

    expect(() => assertChoreography(steps)).toThrow(/sponsoris|branded/i);
  });

  it('rejects choosing a visibility before the creator is known', () => {
    expect(() => assertChoreography([open, privacy, confirm, outcome])).toThrow(/creator|compte/i);
  });
});
