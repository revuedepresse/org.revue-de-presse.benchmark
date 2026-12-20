# Measuring Core Web Vitals for a page

```sh
# one deployment
node scripts/measure-vitals.mjs --baseline https://revue-de-presse.org

# a change against production, interleaved
node scripts/measure-vitals.mjs \
  --baseline https://revue-de-presse.org \
  --candidate https://deploy-preview-400--revue-de-presse-org.netlify.app \
  --path /sources --runs 6

# against real Android Chrome, over adb
adb forward tcp:9333 localabstract:chrome_devtools_remote
node scripts/measure-vitals.mjs --baseline https://revue-de-presse.org --cdp http://127.0.0.1:9333
```

Reports CLS with its shift sources, FCP, LCP and INP per run, each against its
Core Web Vitals band, plus the computed `font-family` and every `@font-face`
status. Arms are interleaved, so machine drift hits both equally.

## Four ways this measurement lies

Each of these produced a confident, wrong answer while this harness was being
built. They are the reason the script works the way it does.

**Rewriting responses invalidates the comparison.** Making the two arms differ
with `page.route()` plus `route.fetch()` sends that request through
Playwright's own stack, which the CDP network emulation does not govern. The
intercepted arm gets un-throttled bytes and looks far faster — once by 2.2
seconds, which read as a regression that did not exist. Differ by deployment
or by build, never by rewriting a response in flight.

**Without throttling, nothing shifts.** A font served from localhost, or over
a fast link, arrives before first paint, so a swap-induced reflow never
happens and every arm reads `0.0000`. That is the harness failing to create
the condition, not the page being clean. `--no-throttle` exists for isolating
other questions; a CLS result taken with it is void.

**Synthetic clicks do not produce INP.** `page.mouse.down()` leaves
`interactionId` unset, so the event never counts as an interaction and INP
comes back empty. Real touch through `Input.dispatchTouchEvent` does count.

**Declared is not applied.** A `@font-face` can be in the CSS, correct, and
inert: `local()` lookups fail on Android, so a metric-matched fallback reports
`status: error` there and the page silently keeps the behaviour it had. The
report prints every face's status for this reason — read it before believing a
font change works. Mobile *emulation* in desktop Chrome resolves the desktop's
fonts, so it cannot answer an Android font question; attach to a device or an
emulator with `--cdp`.

## What it cannot tell you

Lab numbers from one machine. Field data — what users on their own phones and
networks actually get — comes from CrUX, via its API with a key or the Core
Web Vitals report in Search Console, and it is the only arbiter that counts
for ranking. A splash screen is outside the document, so no metric here sees
it; that needs an installed build on a device.
