# Tasks

## 1. Quick wins (no behavior change)

- [x] 1.1 Remove the duplicated code-block skip block in `packages/core/src/markdown/rehype-text.ts` so only one skip assignment remains; verified with `pnpm test` (303 passed).
- [x] 1.2 Drop the unused `loadThemeManifest` import in `packages/core/src/theme/resolver.ts`; `pnpm lint` reports 0 errors.
- [x] 1.3 Reduce deliberate `any` at the four hotspots (`rehype-text.ts`, `vite/plugin.ts`, `vite/sitePlugin.ts`, `theme-default/slots/Toc.tsx`); `pnpm typecheck` passes and lint warnings dropped 175 → 164 with no errors.
- [x] 1.4 Replace stale `TODO(ui-overhaul)` placeholders in `docs/ui-overhaul/08-implementation-plan.md` and `09-visual-qa.md` with explicit "not executed / deferred (2026-12-10)" notes.

## 2. Locale labels + test coverage

- [x] 2.1 Add `ui.navbar.main`, `ui.sidebar.title`, `ui.toc.label` in `packages/core/theme-default/locales/en-US.json` and `vi-VN.json`.
- [x] 2.2 Replace hardcoded labels in `Navbar.tsx`, `Sidebar.tsx`, `Toc.tsx` with `useT()` (English fallback when key missing).
- [x] 2.3 Theme tests assert en-US + vi-VN labels (`tests/theme-i18n.test.ts`, hydrate/override tests updated).
- [x] 2.4 Replace the 8 `it.todo` nav/sidebar cases in `tests/routes.test.ts` with real `buildNav`/`buildSidebar` assertions — 0 todo.

## 3. CI coverage + packaging confidence

- [x] 3.1 Add `scripts/smoke-tarball.mjs`: pack → install into clean consumer → resolve `dommief`/`dommief/theme-api`/`dommief/client` → `dommief build`.
- [x] 3.2 Extend `.github/workflows/ci.yml` (still `workflow_dispatch` only) with `concurrency`, `pnpm -C examples/docs build`, and the tarball smoke step.
- [x] 3.3 Publish workflow unchanged; `files` allowlist unchanged (`dist`, `src`, `theme-default`).

## 4. Search title-only evidence (DM-942)

- [x] 4.1 Fixture tests in `tests/search-index.test.ts`: title query returns exactly 1 hit per section; content queries still work; page with no text fragments is searchable by title.
- [x] 4.2 Fix applied: `SEARCH_FIELDS` is `['value']`; the index emits one title document per section instead of putting `pageTitle`/`sectionTitle` on every fragment.
- [x] 4.3 Outcome documented below; issue #138 can be closed as "could not reproduce duplicate title hits; regression tests added".

## 5. v0.4.0 DemoCard + demo labels

- [x] 5.1 DemoCard contract + usage in `docs/demo-card.md`; fixture coverage in `tests/demo-card.test.ts`.
- [x] 5.2 DemoCard implemented additively (`client/Demo.tsx`, `remark-container` `:::demo-card`, `rehype-demo` tag normalisation + self-closing `<code>` fix); `examples/library` build verified (2 demos render).
- [x] 5.3 Demo toolbar labels localized via `site.messages` (`demo.viewCode/hideCode/copy`) with English fallbacks; SSR-safe component tests.
- [x] 5.4 `examples/library` button page uses DemoCard; `e2e/library.spec.ts` asserts card + 2 demos. Keyboard/focus remains covered by existing Playwright demo interactions.

## 6. v0.5.0 plugin contract

- [x] 6.1 Hook inventory/table in `docs/plugins.md` (order, input/output, error semantics, sync `setup`).
- [x] 6.2 `docs/plugins.md` with a minimal working plugin example.
- [x] 6.3 `tests/plugins-contract.test.ts`: ordering/chaining, additive hooks, sync setup rejection, `onBuildEnd` sequencing.

## 7. Optional build report (opt-in)

- [x] 7.1 `dommief build --report <file>` writes `{ version: 1, timings, cache }` with relative miss paths only (`tests/build-report.test.ts`, atomic write).
- [x] 7.2 Documented in README CLI flags + CLI help text.

## 8. Discovery (no implementation commitment)

- [x] 8.1 No adopter evidence gathered; recorded as defer with reasoning in `docs/discovery/README.md`.
- [x] 8.2 Monorepo aggregation spike deferred (no demand evidence); decision recorded.
- [x] 8.3 Auto-route without `.md` and route-migration/search use cases deferred; decision recorded.

## Workflow follow-up

- GitHub issues created (2026-12-10) and linked to this change:
  - #135 [P0] Quick wins cleanup
  - #136 [P1] Locale labels + nav/sidebar tests
  - #137 [P1] Tarball smoke + manual CI coverage
  - #138 [P1] Search title-only evidence/fix
  - #139 [P2][v0.4.0] DemoCard + demo i18n
  - #140 [P3][v0.5.0] Plugin contract + docs + tests
  - #141 [P3] Opt-in build report
  - #142 [P4] Discovery
- Archive the change after implementation and CI are green, per the project's review requirements.
