// Drive the Post-to-TikTok studio page in a visible browser, at a pace a
// screen recording can be read at.
//
//   tsx bin/drive-studio.ts --date 2026-12-12
//   tsx bin/drive-studio.ts --date 2026-12-12 --commercial
//   tsx bin/drive-studio.ts --date 2026-12-12 --confirm   # posts for real
//
// Without --confirm nothing is published: the run stops at the enabled
// button, which is what a rehearsal needs. The checks along the way are the
// point as much as the pacing — if the confirm button is live before a
// visibility has been chosen, this fails rather than filming it.

import { chromium } from 'playwright';
import { execFile } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { promisify } from 'node:util';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertChoreography,
  studioChoreography,
  type PrivacyLevel,
  type StudioStep,
} from '../src/studio/choreography.ts';
import { beat, ensureCursor, humanClick, humanType, installCursor, pause } from '../src/studio/humanInput.ts';

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')
    ? process.argv[i + 1]
    : fallback;
}

const has = (name: string): boolean => process.argv.includes(`--${name}`);

// How long each step is held. 1 is comfortable for a first viewing; 0.5
// halves every pause, for a clip that has to be short. Nothing drops below
// 120ms: faster than that and a viewer cannot see what changed.
const pace = Math.max(0.15, Number(arg('pace', '1')) || 1);
const at = (ms: number): number => Math.max(120, Math.round(ms * pace));

const baseUrl = arg('url', process.env.STUDIO_URL ?? 'http://127.0.0.1:3001')!;
const date = arg('date');
const level = (arg('level', 'SELF_ONLY') as PrivacyLevel)!;

if (!date) {
  process.stderr.write(
    'usage: tsx bin/drive-studio.ts --date YYYY-MM-DD [--level L] [--pace 0.5] [--commercial] [--confirm]\n',
  );
  process.exit(64);
}

const steps = studioChoreography({
  date,
  level,
  commercial: has('commercial'),
  confirm: has('confirm'),
});

// Checked before the browser opens: a bad sequence is cheap to fix now and
// expensive to discover in a clip.
assertChoreography(steps);

// --record captures the page itself rather than the screen. `screencapture`
// films the whole display, which put the operator's own browser — tabs,
// messages, account settings — into a clip meant for a reviewer. Playwright
// records the viewport and nothing else, so there is no desktop to leak and
// no window-focus race to lose.
const recordName = arg('record');
const VIEWPORT = { width: 1280, height: 900 };
const HERE = resolve(fileURLToPath(import.meta.url), '..', '..');
const AUDIT_DIR = resolve(HERE, 'out', 'audit');
const rawDir = resolve(AUDIT_DIR, '.raw');

if (recordName) {
  if (!/^[a-z0-9-]+$/.test(recordName)) {
    throw new Error(`--record name must be lowercase letters, digits and hyphens: got '${recordName}'`);
  }
  mkdirSync(rawDir, { recursive: true });
}

// Recording runs headless: the video is identical, and no window appears to
// steal focus or land in anyone's way.
const browser = await chromium.launch({ headless: Boolean(recordName), slowMo: 90 });
const context = await browser.newContext({
  viewport: VIEWPORT,
  ...(recordName ? { recordVideo: { dir: rawDir, size: VIEWPORT } } : {}),
});
const page = await context.newPage();
await installCursor(page);

async function run(step: StudioStep): Promise<void> {
  switch (step.kind) {
    case 'open': {
      // Not networkidle: the page preloads a 9 MB video, so the network is
      // busy long after the page is usable, and waiting for it put ~18s of
      // a loaded, motionless page at the head of the clip. Every step below
      // waits for the element it needs, so the load event is enough.
      await page.goto(`${baseUrl}/studio/tiktok`, { waitUntil: 'load' });
      await ensureCursor(page);
      await beat(page, step.caption, at(1200));
      return;
    }

    case 'await-creator': {
      // The nickname only appears once creator_info has answered, so this is
      // the page proving it read the account rather than a hardcoded list.
      await page.locator('.creator__name').waitFor({ state: 'visible', timeout: 30_000 });
      const who = await page.locator('.creator__name').innerText();
      await beat(page, `${step.caption} — ${who}`, at(1100));
      return;
    }

    case 'pick-date': {
      // A select, not a free date field: the page only offers days that have
      // a render, so there is no empty state to film.
      const field = page.locator('select');
      await field.waitFor({ state: 'visible', timeout: 20_000 });
      const offered = await field.locator(`option[value="${step.date}"]`).count();
      if (offered === 0) {
        const days = await field.locator('option').allTextContents();
        throw new Error(`no render for ${step.date}; the page offers: ${days.join(', ') || 'none'}`);
      }
      await humanClick(page, field);
      await field.selectOption(step.date);
      await page.waitForTimeout(at(800));
      await beat(page, step.caption, at(900));
      return;
    }

    case 'play-preview': {
      const video = page.locator('.phone__video');
      await video.waitFor({ state: 'visible', timeout: 15_000 });
      await humanClick(page, video);
      await beat(page, step.caption, at(2600));
      return;
    }

    case 'write-caption': {
      const field = page.locator('textarea');
      await field.scrollIntoViewIfNeeded();
      await humanClick(page, field);
      await humanType(page, field, step.text);
      await beat(page, step.caption, at(1200));
      return;
    }

    case 'show-gate': {
      // Evidence, not decoration: nothing is preselected and the button is
      // shut. If it is open here, the page is not compliant and the run stops.
      const button = page.getByRole('button', { name: /Publier sur TikTok/ });
      const disabled = await button.isDisabled();
      if (!disabled) {
        throw new Error('confirm button is enabled before a visibility was chosen — not filming that');
      }
      const checked = await page.locator('input[name="tiktok-privacy"]:checked').count();
      if (checked !== 0) {
        throw new Error(`a visibility is preselected (${checked} checked) — TikTok requires none`);
      }
      await beat(page, step.caption, at(1700));
      return;
    }

    case 'choose-privacy': {
      const radio = page.locator(`input[name="tiktok-privacy"][value="${step.level}"]`);
      if ((await radio.count()) === 0) {
        throw new Error(`this account does not offer ${step.level}; pick another --level`);
      }
      await humanClick(page, radio);
      await beat(page, step.caption, at(1300));
      return;
    }

    case 'show-interactions': {
      await page.locator('.interactions').scrollIntoViewIfNeeded();
      await beat(page, step.caption, at(1500));
      return;
    }

    case 'disclose-commercial': {
      const toggle = page.locator('.disclosure__row input').first();
      await humanClick(page, toggle);
      await pause(page, at(600));
      const kind = page
        .locator('.disclosure__row--nested input')
        .nth(step.brandedContent ? 1 : 0);
      await humanClick(page, kind);
      await beat(page, step.caption, at(1700));
      return;
    }

    case 'confirm': {
      const button = page.getByRole('button', { name: /Publier sur TikTok/ });
      if (await button.isDisabled()) {
        throw new Error('confirm is still disabled: the choices do not satisfy the page');
      }
      await humanClick(page, button);
      await beat(page, step.caption, at(1100));
      return;
    }

    case 'await-outcome': {
      // A private post never gets a public post id, so waiting for the
      // "en ligne" notice alone would hang until the timeout and end the
      // clip on an exception. Any terminal wording will do.
      // An error notice is terminal too. Matching on wording alone meant a
      // refusal sat on screen while this waited out the full timeout.
      const terminal = /terminée|échoué|brouillon|en ligne/i;
      await page.waitForFunction(
        `!!document.querySelector('.notice--error, .notice--done')
         || /terminée|échoué|brouillon|en ligne/i.test(document.querySelector('.studio__form')?.innerText || '')`,
        undefined,
        { timeout: 180_000 },
      );
      const notices = await page.locator('.notice').allInnerTexts();
      const outcome = notices.find((t) => terminal.test(t)) ?? notices.join(' / ');
      // The outcome renders below the fold, so a clip that stops here ends on
      // a spinner. Bring the result on camera and hold it.
      await page
        .locator('.notice--inbox, .notice--done, .notice--error, .notice')
        .last()
        .scrollIntoViewIfNeeded();
      await beat(page, `${step.caption} — ${outcome}`, at(4500));
      return;
    }
  }
}

try {
  for (const step of steps) {
    await run(step);
  }

  if (!has('confirm')) {
    process.stdout.write('\nRehearsal complete: the button is live and nothing was published.\n');
    process.stdout.write('Re-run with --confirm to post, or take the mouse yourself.\n');
  }

  // Left open deliberately: a recording should end on the result, not on a
  // window vanishing.
  await pause(page, at(3000));
} finally {
  const video = page.video();
  await context.close();
  await browser.close();

  if (recordName && video) {
    const webm = await video.path();
    const mp4 = resolve(AUDIT_DIR, `${recordName}.mp4`);
    // H.264 + yuv420p + faststart: the combination every reviewer can open,
    // and what TikTok's upload form accepts.
    await promisify(execFile)('ffmpeg', [
      '-nostdin', '-loglevel', 'error', '-y',
      '-i', webm,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      mp4,
    ]);
    rmSync(rawDir, { recursive: true, force: true });
    process.stdout.write(`\nrecorded ${mp4}\n`);
  }
}
