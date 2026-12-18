# Phase 10 plan — complete Library preset

Tracking: GitHub issue [#108](https://github.com/thnhtus/dommief/issues/108) (epic) + [#109–#114](https://github.com/thnhtus/dommief/issues/109), milestone **v0.3.0**.

## Goals

Make `preset: 'library'` complete enough to replace dumi for a component library, while keeping dommief a lightweight, native Vite generator. No new dependencies; the library API is opt-in; `preset: 'docs'` output and behavior do not change.

## Baseline verified (2026-11-27, master @ v0.2.0)

1. **Thin library preset:** `packages/core/src/config.ts:31` only declares the preset enum; `packages/core/src/routes.ts:41` only auto-adds `src/` to `docDirs`. Routes come from markdown, no component registry yet.
2. **Demo source bug:** `packages/core/src/markdown/rehype-demo.ts` gets the source from children; `<code src="..." />` has no children, so `Demo.tsx` has a "View code" button but an empty code frame. The module loader already resolves src and dev-watches files (`packages/core/src/vite/plugin.ts:91-100,135`).
3. **Manual API table:** `<API src="...">` works via `packages/core/src/markdown/rehype-api.ts`; `react-docgen-typescript` is a dependency, cached by mtime. No auto-injection.
4. **Demo import mismatch:** aliases exist only for the theme (`packages/core/src/theme/resolver.ts:95`, `packages/core/src/vite/plugin.ts:69,77,184`); demos cannot import by package name.
5. **Sidebar grouping already there:** `packages/core/src/siteFeatures.ts:69` groups by route segment; no need to regenerate.
6. There are `examples/docs/src/button/{index.md,Button.tsx}` but no dedicated example to exercise the library workflow end-to-end.

## Design and scope

### DM-921 — #109 — Config + component manifest (P0)

Add config `library: { demoDir: 'demo', importName?: string, api: 'off' | 'auto' }` and a typed `ResolvedConfig`. It only applies with `preset: 'library'`; library config on the docs preset warns and does not fail. Add a pure-filesystem scanner for component dirs (depth ≤ 2), finding entry files via `index.tsx`, `index.ts`, `<dir>.tsx`, `<dir>.ts`, or docs Markdown; skip hidden files/dirs, `_`, and `node_modules`. Core exports public types/functions.

### DM-922 — #110 — Demo source file + title (P0)

With `<code src="./demo/basic.tsx" title="Basic" />`, read the source at build/transform so the "View code" frame has content and `title` renders. Children with a value still win. A missing file warns and does not fail the build. Content cache keyed by path + mtime + size. Inline demo fence stays as is.

### DM-923 — #111 — Auto API table (P1)

With `library.api: 'auto'`, inject the API table when a markdown page sits in a component dir with an entry and has no `<API>`/`<DomApi>`/`<DumiApi>`. Do not inject when `api: 'off'` (default). Fallback display name: docgen displayName → folder name. Docgen errors do not fail the build; they are merged into one warning.

### DM-924 — #112 — Package import alias (P1)

In the library preset, map `library.importName` (or `package.json#name`) onto `src/` so demos import like consumers: `import { Button } from 'acme-ui'`. Warn and drop the alias for names that collide with `dommief`, `react`, `react-dom`, `react-router`, `vite`. User aliases in the Vite config must keep precedence. Docs state that monorepo `packages/*/src` layouts are not supported in v0.3.

### DM-925 — #113 — Dogfood + E2E (P0)

Create a standalone `examples/library` with button/card components, demo source + title, import via package alias, auto API, plus a regular guide page. A dedicated Playwright project (own port) confirms demo render/code, API `label`, sidebar grouping and the guide. Do not add the example to the root build by default.

### DM-926 — #114 — Docs + release (P0)

English README + `docs/vi/README.md`, CHANGELOG, bump package to `0.3.0`, full gate, publish via workflow_dispatch, annotated tag `v0.3.0` + GitHub Release. Publishing only runs after the owner approves.

## Implementation order

1. DM-921 — config/manifest.
2. DM-922 — demo file source/title (independent of API).
3. DM-923 and DM-924 — independent after config; can be done in parallel.
4. DM-925 — integration after 921–924.
5. DM-926 — docs/release after QA.

## Exit criteria

- `examples/library` production build and Playwright E2E pass.
- Unit tests for config/scan, missing source, `title`, auto API opt-in/manual override, alias conflict.
- `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` green; no new lint warnings.
- `preset: 'docs'` output/behavior unchanged.
- Publish `dommief@0.3.0`, annotated tag and GitHub Release after approval.

## Out of scope

Auto-generate routes for components without a markdown file; iframe/playground/sandbox; `<DemoCard>`; demo content i18n; auto changelog; monorepo `packages/*/src` layout; i18n runtime for demo button labels ("View code"/"Copy").

## Implementation status

Phase 10 complete as of 2026-11-27 on `master`:

| Task | Issue | Status | Notes |
| --- | --- | --- | --- |
| DM-921 | [#109](https://github.com/thnhtus/dommief/issues/109) | ✅ | `library` config + `scanComponents`/`findComponentEntry` |
| DM-922 | [#110](https://github.com/thnhtus/dommief/issues/110) | ✅ | `<code src>` reads the real file + `title` |
| DM-923 | [#111](https://github.com/thnhtus/dommief/issues/111) | ✅ | `library.api: 'auto'` injects `<DomApi>`; plugin passes `config` into transform |
| DM-924 | [#112](https://github.com/thnhtus/dommief/issues/112) | ✅ | alias `library.importName` → `src/index.ts` (config + dev server) |
| DM-925 | [#113](https://github.com/thnhtus/dommief/issues/113) | ✅ | `examples/library` + `e2e/library.spec.ts` (port 4320) |
| DM-926 | [#114](https://github.com/thnhtus/dommief/issues/114) | ✅ | README + `docs/library-preset.md` + CHANGELOG + release 0.3.0 |

Final gate: `pnpm typecheck` clean, `pnpm test` 47 files / 283 pass, `pnpm lint` 0 errors (175 warning baseline), Playwright 28 pass (docs + library).

## Risks / assumptions to confirm when implementing

- Whether Docgen options parse TSX/React 19 by default: verify with a fixture; adjust in DM-923 if needed.
- `library.demoDir` used as the convention + config/documentation; auto-discovery must not depend on demoDir if the current module resolution already accepts every `src` — verify before use.
- Playwright `webServer` array and new port: verify on a repo-local version; do not open a port if it is already in use.
- Component scanner is a metadata helper, not a replacement for the existing filesystem routing; every route change must keep the docs preset output unchanged.
