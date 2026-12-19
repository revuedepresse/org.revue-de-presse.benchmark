# Revue de presse — benchmark

Open-source companion app for [Revue de presse](https://revue-de-presse.org),
a daily curated digest of the 10 French press publications most relayed on
Bluesky. A framework-agnostic **design system** (Mitosis compiled to Vue), a
**Nuxt 3 app** consuming that output and proxying the upstream Bluesky
highlights API, and a **Trusted Web Activity** wrapper shipping it on Google
Play via Bubblewrap.

## Repository layout

```
design-system/   Mitosis source + emitted Vue output + tests
nuxt/            Nuxt 3 app, TWA tooling, Netlify deploy config
e2e/             Playwright suite exercising the Nuxt app via a single webServer
social/bluesky/  daily Bluesky thread CLI (lead + 3 replies, top 3 publications)
social/linkedin/ daily LinkedIn auto-post CLI (top 10, organization page)
Makefile         top-level orchestration (delegates to per-workspace Makefiles)
LICENSE          GNU GPL v3.0
```

## Quick start

[pnpm](https://pnpm.io/) on PATH — the Makefiles delegate every install to it.
Node is pinned per workspace in `<workspace>/.nvmrc`.

```bash
make install            # nuxt + e2e + social/* deps
make nuxt-dev           # http://localhost:3000
```

Copy `nuxt/.env.example` to `nuxt/.env` and fill in `NUXT_API_BASE_URL` and
`NUXT_API_CLIENT_SECRET` first; `make help` lists every target. The design
system has no Makefile yet, and the Nuxt app reads its pre-emitted Vue
components straight from `../design-system/output/vue/src` — no publish step:

```bash
cd design-system && pnpm install
pnpm build:mitosis      # regenerate the Vue output
pnpm test               # Vitest unit suite
```

## Testing

Unit tests sit next to each app; the Playwright suite in `e2e/` drives the Nuxt
app through a `webServer` config. CI (`.github/workflows/test.yml`) runs the
unit, functional and perf suites on every push.

```bash
make test                  # nuxt unit + full e2e
make e2e-install-browsers  # one-time; chromium + system deps
make e2e-test-functional   # functional specs against nuxt
make e2e-test-perf         # lighthouse + web-vitals projects
make e2e-show-report       # open the last HTML report
```

## Deploy

Netlify, via the Nitro `netlify` preset; the publish directory is `nuxt/dist`
(Nitro's actual public output for that preset). See `nuxt/README.md` for the
full Netlify + TWA workflow.

## Social publishers

Two daily auto-posters consume the same upstream highlights API, each driven by
a daily cron entry.

### Bluesky (`social/bluesky/`)

Posts a 4-post thread — a lead plus one reply per
outlet — of the previous day's top 3 to
[`@revue-de-presse.org`](https://bsky.app/profile/revue-de-presse.org) over the
atproto API (OAuth 2.1 + DPoP + PKCE), mentioning each outlet's verified handle
when resolvable. A per-day `getAuthorFeed` check and a local state file prevent
duplicates. Its README covers bootstrap (interactive and headless), exit codes,
the env-mode workflow and `BLUESKY_ROTATED_STATE_FILE` for CI.

### LinkedIn (`social/linkedin/`)

Posts the previous day's top 10 as a text update
to the
[Revue de Presse organization page](https://www.linkedin.com/company/75720423/)
through the versioned REST API (`/rest/posts`). Its README covers the crontab
entry, local bootstrap, the required `LINKEDIN_CLIENT_ID`,
`LINKEDIN_CLIENT_SECRET` and `API_CLIENT_SECRET`, and the annual re-auth.

## Contributing

Issues and pull requests welcome. Run `make test` — or at least `pnpm test`
inside `design-system/` — before sending changes.

## License

[GNU General Public License v3.0](LICENSE) — the same license the legacy Revue
de presse site has used since 2019.

## Third-party licenses

This repository redistributes the following third-party assets:

- **Roboto** (`*/public/fonts/roboto-regular.woff2`) — © Google, licensed under
  the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).
- **Signika** (`*/public/fonts/signika-regular.woff2`) — © Anna Giedryś,
  licensed under the [SIL Open Font License 1.1](https://openfontlicense.org/).
  "Signika" is a Reserved Font Name under the OFL; modified versions must not
  use that name.
- **Bluesky butterfly logo** (`design-system/assets/bluesky-logo.png`) —
  trademark of Bluesky Social PBC, displayed unmodified as nominative
  attribution for the upstream data source. This project is not affiliated with
  or endorsed by Bluesky Social PBC.
- **IANA Link Relations Registry** (`nuxt/utils/iana-link-relations.ts`) — the
  registered relation names, vendored from
  [the IANA registry](https://www.iana.org/assignments/link-relations/link-relations.xhtml)
  so the check on the site's `rel` attributes runs offline. Registry data,
  published for implementation; the file header records the retrieval date.
- **specification.website** — the agent-readiness conventions the Markdown
  variants and `llms.txt` follow, quoted in the comments of
  `nuxt/utils/agent-surface.ts`, `nuxt/utils/addresses.ts`,
  `nuxt/utils/markdown-digest.ts` and `nuxt/server/routes/llms.txt.get.ts`.
  © Joost de Valk and contributors, licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Reuse of the daily selection

The code is GPL v3. The press extracts belong to the outlets that published
them and are reproduced as short citations with their source. The daily
selection itself — which ten publications, in what order, on what measure — is
a database compiled by this project, and commercial text and data mining on it
is reserved: see
[`/conditions-utilisation`](https://revue-de-presse.org/conditions-utilisation)
and the machine-readable reservation at
[`/.well-known/tdmrep.json`](https://revue-de-presse.org/.well-known/tdmrep.json).
Individual reading, citation and non-commercial use stay free — that is what
the Markdown variants and `/llms.txt` are for.
