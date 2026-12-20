# @revue-de-presse/design-system

Design system for [revue-de-presse.org](https://revue-de-presse.org): Vue single-file components consumed directly by the Nuxt app.

## Quick start (local dev)

```bash
pnpm install
pnpm build           # tokens parity check
pnpm test            # Vitest unit suite
pnpm story           # Histoire stories
pnpm demo            # Vite + Vue showcase app (port 5173)
```

## Layout

- `src/components/*.vue` — the components. One per file. See `src/components/CONVENTIONS.md` for authoring rules.
- `src/tokens/tokens.css` + `tokens.json` — foundation + component-layer tokens, kept in sync by `scripts/sync-tokens.mjs`.
- `src/locales/{fr-FR,en-GB}.json` — i18n dictionaries with strict key parity (enforced by `tests/unit/i18n.test.ts`).
- `src/utils/` — i18n, Intl, password helpers.
- `src/icons/sprite.svg` — Lucide-derived icon sprite (mount once per page).
- `src/styles/components.css` — the shared per-component sheet, loaded by the app through the `@design-system-css` alias.
- `apps/demo/` — Vite + Vue showcase consuming `src/`.
- `stories/` — Histoire stories.
- `tests/unit/` — Vitest unit suite.

## License

[GNU General Public License v3.0](../LICENSE).
