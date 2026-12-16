import type { Locator, Page } from 'playwright';

// Playwright clicks through CDP: the OS cursor never moves, so a screen
// recording of a driven run shows controls responding with no pointer in
// sight. These helpers put a pointer back on screen and give every action a
// human cadence, so a clip is legible rather than uncanny.
//
// The pointer is drawn, not real. That is fine for rehearsal and for proving
// the flow works; a clip submitted as evidence that a person made the choices
// should have a person making them.

const CURSOR_SCRIPT = `
  (() => {
    if (window.__studioCursor) return;
    const dot = document.createElement('div');
    dot.id = 'studio-cursor';
    dot.style.cssText = [
      'position:fixed', 'left:0', 'top:0', 'width:18px', 'height:18px',
      'margin:-9px 0 0 -9px', 'border-radius:50%',
      'background:rgba(0,205,199,.45)', 'border:2px solid #006663',
      'box-shadow:0 1px 6px rgba(0,0,0,.35)',
      'pointer-events:none', 'z-index:2147483647',
      'transform:translate3d(-100px,-100px,0)',
    ].join(';');
    document.documentElement.appendChild(dot);
    window.__studioCursor = dot;

    let at = { x: -100, y: -100 };
    const ease = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

    window.__cursorTo = (x, y, ms) =>
      new Promise((done) => {
        const from = { ...at };
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - start) / ms);
          const e = ease(p);
          const cx = from.x + (x - from.x) * e;
          const cy = from.y + (y - from.y) * e;
          dot.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
          if (p < 1) return requestAnimationFrame(tick);
          at = { x, y };
          done();
        };
        requestAnimationFrame(tick);
      });

    window.__cursorPress = () => {
      dot.style.background = 'rgba(0,102,99,.75)';
      setTimeout(() => { dot.style.background = 'rgba(0,205,199,.45)'; }, 160);
    };
  })();
`;

export async function installCursor(page: Page): Promise<void> {
  await page.addInitScript(CURSOR_SCRIPT);
}

// Re-injected after a navigation, since addInitScript only covers documents
// created after it is registered.
export async function ensureCursor(page: Page): Promise<void> {
  await page.evaluate(CURSOR_SCRIPT);
}

export async function pause(page: Page, ms: number): Promise<void> {
  await page.waitForTimeout(ms);
}

async function glideTo(page: Page, x: number, y: number, ms = 520): Promise<void> {
  await page.evaluate(
    ([px, py, pms]) => (window as any).__cursorTo?.(px, py, pms),
    [x, y, ms] as const,
  );
  await page.mouse.move(x, y, { steps: 12 });
}

// Move, settle, then click — the order a person's hand takes.
export async function humanClick(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) {
    throw new Error('cannot click a target with no box on screen');
  }

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await glideTo(page, x, y);
  await pause(page, 220);
  await page.evaluate(() => (window as any).__cursorPress?.());
  await target.click();
  await pause(page, 320);
}

// Typing at a readable rate, after the field has been clicked into.
export async function humanType(page: Page, target: Locator, text: string): Promise<void> {
  await humanClick(page, target);
  await target.pressSequentially(text, { delay: 55 });
  await pause(page, 280);
}

// Let the viewer read the page before the next action.
export async function beat(page: Page, label: string, ms = 900): Promise<void> {
  process.stdout.write(`  · ${label}\n`);
  await pause(page, ms);
}
