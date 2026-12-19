# Accessibility — RGAA 5

Scope: the Nuxt app. The Play Store wrapper inherits the web result rather
than being audited against the mobile référentiel; the social CLIs have no
interface to audit.

RGAA 5 went to public beta on 2026-12-17 and **is not applicable**: the
version in force is 4.1.2, and officialisation by decree is expected early
2027. The DINUM's own tracker carries open numbering inconsistencies, so
criterion numbers will move. Work against WCAG 2.2 AA and EN 301 549 v4.1.1
— what RGAA 5 transposes — and treat the criterion numbers below as a
secondary key that can be re-keyed when the decree lands.

revue-de-presse.org is not within the article 47 scope (public-law bodies,
delegated public-service missions, and companies above 250 M€ average French
turnover). The *obligations légales* volet therefore does not bind it: the
declaration, the téléservice deposit and the schéma pluriannuel are a choice
here, not a requirement. Conformance is being pursued anyway.

The bar for `totalement conforme` is every applicable criterion validated on
every sampled page. A single *point bloquant* — a non-conformity that stops
someone reaching essential information or finishing a process — forces
`non conforme` whatever the rate.

---

## Stage 1 — mechanical sweep (done)

*Seven commits now, not three; the later ones are recorded under stage 2.*

Three commits on `feat/rgaa5-accessibility`. Fixed at the source of truth:
the pages under `nuxt/pages/` are empty shells, so almost everything lands
once in `design-system/src/components/*.lite.tsx` and propagates.

- **Palette (3.2, 3.3).** `--color-brand-active` (#00cdc7) carried link text,
  the primary button's hover fill, every focus ring and the checkbox fill; on
  white that is 1.99:1. It keeps the dark banner (5.82:1); a darkened sibling
  (#007976) works on light ground, reached through `--link-fg-on-light`,
  `--focus-ring`, `--checkbox-accent`, `--button-fg-secondary`.
  `--color-light-grey` #657786 → #596977.
- **Focus (10.5).** The field components swapped `outline: none` for a
  border-colour change that never reached 3:1; the calendar's day links had
  no focus style at all.
- **Skip link (12.5)**, off-screen until focused.
- **Named regions (9.2, 12.6).** The footer's site links sit in a `<nav>`.
- **Errors tied to fields (11.14).** `aria-invalid` and `aria-describedby`
  existed nowhere in the design system before this.
- **The calendar stopped claiming a grid (7.1).** `role="grid"`/`gridcell`
  promised arrow keys and roving focus never written; the days were already
  real links in a real table.
- **Label in name (11.9).** Both calendar pills showed a date or month and
  answered to neither — the `aria-label` named only the purpose.
- **Target size (10.13, new in RGAA 5).** The footer's five site links
  measured ~20px. The prose links keep the inline exception.

- **Honest widget roles (7.1, 7.3).** Both snapshot lists declared
  `role="listbox"` with `role="option"` and a tab stop per item — operable,
  so never blocking, but not the arrow-key contract the role announces. Each
  entry is a real button now, keyboard-correct without a roving-focus
  implementation to maintain, with `aria-current` on the chosen one.
  `e2e/tests/lists.spec.ts` moved from `getByRole('option')` and
  `aria-selected` to `getByRole('button')` and `aria-current`: it was
  encoding the contract that was wrong, and the behaviour it checks is
  unchanged.

Gated by `e2e/tests/accessibility.spec.ts`: axe over twelve routes in both
layouts, plus two assertions axe cannot make (the skip link is the keyboard's
first stop and moves focus; nothing in the first stretch of the tab order is
left with no indicator). It also checks reflow to a 320px
viewport with no sideways scrolling, and text scaled to 200% with nothing
clipped away by an `overflow: hidden` box.
`design-system/tests/unit/contrast.test.ts` asserts the ratio of every pair
the components actually paint.

Two things initially reported as defects that were not: `--color-error`
(#ffaa00) is only ever an Alert background under `--color-content-text`, at
6.07:1; and page titles were never missing — they come from
`nuxt/utils/page-meta-text.ts` via the layout, not from the page files.

## Stage 2 — what the automated gates could reach (done), and what they cannot

Stage 1 does not give conformance, and neither does stage 2. axe decides
maybe a third of the criteria: the part that is a fact about the rendered
page rather than a judgement about its content. What follows is the work
that could be settled by running something and checking the result.

### HTML validity — done (and not the criterion I thought)

RGAA 5 has no source-validity criterion: RGAA 4's 8.2 asked for valid code,
and in RGAA 5 the number belongs to "La langue définie par défaut est
pertinente". The gate still earns its place, because what it found were ARIA
faults that land on 7.1, 9.x and 12.6 — but it is not criterion 8.2, and
earlier commit messages here that said so were working from memory rather
than from the published référentiel.

A validator over the ten served pages found 310 problems, and one family was
ours: dropping `role="gridcell"` left `aria-disabled` on an implicit
`role="cell"`, 216 of them. The metric pills carried `aria-label` on a bare
span, which is dropped — "432" was read with no word beside it. The calendar
and filter sheets were dialogs with no name; the sidebar was an unnamed
complementary region nested inside a second unnamed one, because
`rdp-app__column` was an `<aside>` rather than the grid column it is. The
noscript fallback put a `<style>` under `<body>`, where the content model
forbids one — the rules moved to a `<noscript>` in `<head>`, which the spec
does allow.

21 problems remain and are not defects: 20 are Nuxt's `__nuxt` and
`__NUXT_DATA__` ids, valid under HTML 5 and rejected by an HTML 4 rule, and
one is a title over 70 characters, where 8.6 asks for relevance rather than
brevity. Both rules are off in `e2e/tests/html-validity.spec.ts` with those
reasons written down.

### Keyboard traps and focus (10.5, 10.6, 12.7, 12.8) — done

A keyboard trap is the clearest *point bloquant* there is: one is enough to
make a service non conforme whatever its score. Nothing static can rule one
out. `e2e/tests/keyboard.spec.ts` walks every route's tab order to the end,
confirms it comes back round, and confirms every stop on the way has
something to see it by. No trap on any route, and no bare stop.

The same walk found a real WCAG 2.2 failure on mobile: the fixed 67px dock
entirely hid post links, avatars, author links and footer links when they
took focus, because a browser scrolls a focused element into view without
accounting for an overlay. Each focusable now keeps the dock's height clear
beneath it.

### Documentation (theme 14) — done

`/accessibilite`, linked from the footer of every page. It states the
conformance level as **non conforme**, because no audit in valid form has
been carried out and a service without one is non conforme whatever its
fixes achieved. It lists what was done and what was not, as plainly. The
statement is voluntary: the site is not among the bodies article 47 binds,
so it claims no obligation and offers no recourse it could not honour.

### What is left, and why no tool will close it

1. **The grid now exists** — see `ACCESSIBILITY-GRID.md`, built from the
   criteria as the DISIC/RGAA5 repository keeps them, one directory per
   criterion. Every applicable criterion is now decided — nothing is left
   "à évaluer", and no failure. 126 web criteria: **65 conformes, 0 non
   conformes, 61 non applicables**, 65 applicable.

   **7.2 was failing and is fixed.** The fallback used to blank the page —
   `body > *:not(noscript) { display: none }` — so a reader without
   JavaScript saw a warning and nothing else, while the ranked
   publications sat in the HTML the server had already sent. The rule is
   gone: the warning now precedes the content instead of covering it, and
   `e2e/tests/no-javascript.spec.ts` runs with scripting switched off to
   keep it that way.

   **9.4 and 13.6 were the last two, and both are fixed.** They concerned
   text reproduced verbatim: two posts in five carry a short quotation and
   nothing on the page was a `<q>`; nearly one in two carries an emoji
   with neither an alternative nor `aria-hidden`. The post body is now
   segmented before rendering (`design-system/src/utils/post-text.ts`): a
   guillemet run of four words or more becomes a `<q>`, with the marks
   supplied by the stylesheet so they are not doubled, while a shorter run
   is left alone because `« Le Canard »` is a masthead and not a citation.
   Arrows and pointing hands, which only say "see the link", carry
   `aria-hidden="true"`; every other emoji is left to be announced by name,
   since that is the criterion's own second condition and an alternative
   invented here would not be the author's.

   What this does not amount to is an audit in valid form, and the
   statement page says so rather than claiming a conformance the grid alone
   cannot support.
2. **Aptness, settled.** Heading logic holds: no skipped level on any of
   the nine views. Reading order holds: 47 focusable elements on the day
   page, no inversion between DOM order and visual order. Link wording
   holds: 35 links, 35 distinct names, none pointing two ways; the calendar
   days announce a bare number, but the caption names the month and the
   column header the weekday, which is what criterion 6.2 means by link
   context. Alt text is apt — the three post avatars carry `alt=""`, which
   the outlet name beside them justifies.
3. **No screen-reader pass.** The site has not been navigated with one.
4. **Language of passages (8.3) — not a failure after all.** This was
   recorded as a non-conformity on the strength of an assumption, never a
   measurement. Sampling 197 published posts across twenty days spread over
   the whole archive found no foreign-language passage, whole or embedded:
   the site follows French media accounts, so no change of language occurs
   and the criterion does not apply. The post card now carries `lang` when
   the source states one, so the day that changes the markup is already
   right — the field does not exist upstream yet, since Bluesky records
   carry `langs` and the API does not pass it through. There is no criterion
   8.8 either; theme 8 stops at 8.7.

## What the palette change does and does not touch

The contrast work deliberately diverges from the production palette, so it is
worth recording what consumes it.

- **`social/bluesky` and `social/linkedin`**: no coupling. Neither imports the
  design system or its tokens.
- **The newsletter**: only its signup page lives here, as a design-system
  component. The letter itself is sent by the service behind
  `newsletterSubscribeUrl`; no template in this repo. The signup page gained a
  visible focus ring, readable option hints and errors tied to their fields,
  and behaves as before.
- **The TikTok renderer**: captures the deployed site in a browser and records
  a scroll, so it consumes no tokens. Its choreography is measurement-driven
  (`scrollTargetFor` takes a runtime-measured last-item bottom, viewport
  height and overlay height) and scrolls to the post list, not the footer, so
  taller footer links change nothing. The visible consequence once deployed is
  that link text reads deep green rather than bright cyan and small grey text
  is darker — higher contrast on a phone at scroll speed.
- **The Compose/Android tokens**: `scripts/emit-compose-tokens.mjs` reads
  `research/live-tokens.json`, not `src/tokens/tokens.css`, so the emitted
  `RdpTokens.kt` is unaffected.
- **`e2e/parity/captures/`**: now stale by intent. The capture suite records
  computed styles and screenshots to compare against the legacy site;
  regenerating them would assert parity where there is a deliberate
  divergence, so they are left as the legacy record. Re-capture only
  alongside a decision to treat the new palette as the reference.

Two `package.json` scripts in the design system, `verify:cross-target` and
`verify:visual`, point at `scripts/verify-cross-target.mjs` and
`scripts/visual-regression.mjs`, neither of which exists on `main`. Dead
before this work, left alone.

## Stage 3 — declaration and mention (partly done)

The statement page exists (see theme 14 above). What it cannot yet carry is
a conformance rate or a dated audit result, both of which rest on the grid.

Rests on stage 2's grid; publishing a conformity claim before the audit is the
wrong order. If taken up: the home page carries the state label linking to an
accessibility page reachable from every page, holding the help and the
declaration (annexe 1 model), valid from publication and refreshed on
substantial change or after three years.

## Stage 4 — spoken version of the daily ranking (lowest priority)

**Not a conformance item.** Audio is not an RGAA 5 criterion and a screen
reader already reads the day page. A spoken version serves dyslexic,
low-literacy and hands-free readers — an editorial enhancement that sits
under the conformance work, not among it. Recorded here so it is not
mistaken for a conformance gap.

Scope: one spoken version per daily ranking — 3 publisher lists × 2 rankings
= 6 variants a day.

What the codebase already gives (verified):

- `nuxt/utils/markdown-digest.ts` → `renderMarkdownDigest` (line 110) renders
  each day as French prose from `cleanText`-ed post bodies.
  `nuxt/server/middleware/markdown-variant.ts` serves it per variant. A
  voice-over is TTS over existing, canonical, per-variant text.
- `dayIsClosed` (`markdown-variant.ts:36`) already distinguishes closed days
  from open ones, which still move on a 15-minute TTL. Voice closed days only.
- `nuxt/utils/publisher-lists.ts` puts every list's `firstDay` at
  `[2025, 3, 4]`, so the archive is ~650 days × 6 variants. Backfill is the
  cost driver, not the six-a-day forward rate; lazy population on first
  request avoids it.

The work:

1. **A `spoken-digest.ts` sibling** — same inputs and purity as the Markdown
   renderer, but URLs dropped rather than linkified (`linkifyForMarkdown`,
   line 65, is precisely wrong for speech), handles spoken as outlet names,
   metrics as prose, plus a pronunciation lexicon (*Mediapart*,
   *Coop-médias*, *Bluesky*, `@lemonde.fr`). Highest-leverage piece, needed
   under every option: the quality bar is set by the text handed to the
   engine, not by the voice.
2. **Synthesis produces a file, beside the API.** Browser `speechSynthesis`
   cannot meet a publishable bar — no SSML, no file, playback stops on screen
   lock, and the voice varies per device. It is fine as a separate "lire la
   page" convenience button, not as the product. The Play Store app adds
   nothing: it is a TWA, so it *is* Chrome and gets the same Web Speech API;
   reaching Android's native TTS would mean replacing the TWA with a real
   Android app, far bigger than the voice-over and serving app users only.
   Offline engines on the producing side (Piper or Kokoro beside the API;
   macOS `say` for a one-off backfill) cost nothing per character and let no
   third party touch the content.
3. **Audio is a generated artifact, not a per-request render.** Netlify has no
   persistent disk and `markdown-variant.ts` deliberately re-renders live with
   no purge hook. This is the one genuinely new architectural piece.
4. **Content-address each item's spoken text.** `fr-coop-medias` is the union
   of the other two lists and the API already sets `distinctSources=1`, so the
   same post recurs across most variants: ~60 item-slots a day collapse to
   roughly 20 distinct clips, concatenated per variant.

Two open editorial questions, deliberately unsettled:

- Are the ten metrics lines read aloud at all? Ten rounds of "432 partages,
  89 mentions J'aime" is grim listening.
- Does the archive get backfilled, or do only new days get a voice?

Corrections to the findings this stage was drafted from: `social/tiktok/` is
**not** on `main` — only `social/bluesky` and `social/linkedin` are tracked —
so neither the `displayNames.ts` lexicon precedent nor ffmpeg exists in the
published repo. ffmpeg would be a new dependency for concatenation, not an
existing one. Adding audio also makes theme 4 (multimédia) applicable again,
including its five criteria new in RGAA 5 — a transcript is already covered,
since the Markdown digest is the text the audio is read from.
