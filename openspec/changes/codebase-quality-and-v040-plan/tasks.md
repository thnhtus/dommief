# Tasks

## 1. Quick wins (no behavior change)

- [ ] 1.1 Remove the duplicated code-block skip block (comment + `if (ancestors.some(a => a?.tagName === 'pre' || a?.tagName === 'code'))`) in `packages/core/src/markdown/rehype-text.ts` so only one skip assignment remains; verify with `pnpm test -- tests/search-index.test.ts tests/markdown.test.ts` and `pnpm test`.
- [ ] 1.2 Drop the unused `loadThemeManifest` import in `packages/core/src/theme/resolver.ts`; verify `pnpm lint` no longer reports `no-unused-vars` for that file.
- [ ] 1.3 Reduce deliberate `any` at the four hotspots (`rehype-text.ts`, `vite/plugin.ts`, `vite/sitePlugin.ts`, `theme-default/slots/Toc.tsx`) by typing hast nodes / virtual-module context / `RouteMeta` shape; verify `pnpm typecheck` passes and `pnpm lint` warning count drops without new errors.
- [ ] 1.4 Replace stale `TODO(ui-overhaul)` placeholders in `docs/ui-overhaul/08-implementation-plan.md` and `09-visual-qa.md` with explicit "not executed / deferred" notes (do not touch `.pi/taste/taste/taste.md`); verify files no longer contain placeholder markers.

## 2. Locale labels + test coverage

- [ ] 2.1 Add locale keys for main navigation, sidebar title and TOC label in `packages/core/theme-default/locales/en-US.json` and `vi-VN.json` (prefix `ui.*` to match existing flat keys); verify JSON parses and keys exist.
- [ ] 2.2 Replace hardcoded `aria-label="Main"` / `aria-label="Sidebar"` / `aria-label="On this page"` + TOC text in `Navbar.tsx`, `Sidebar.tsx`, `Toc.tsx` with the existing `useT` mechanism, keeping the English fallback when a key is missing; verify `pnpm test`.
- [ ] 2.3 Add theme tests asserting accessible names/text for en-US and vi-VN (and fallback behavior); verify the new tests fail on the old hardcoded labels and pass after 2.2 via `pnpm test`.
- [ ] 2.4 Resolve the 8 `it.todo` nav/sidebar cases in `tests/routes.test.ts` — either assert the intended nav/sidebar behavior or replace with an explicit documented skip referencing the decision; verify `pnpm test` reports 0 todo (or documented skips).

## 3. CI coverage + packaging confidence

- [ ] 3.1 Add a packed-tarball smoke check: `pnpm -C packages/core pack`, install into a minimal clean consumer fixture, resolve `dommief`, `dommief/theme-api`, `dommief/client`, and run `dommief build` on a one-page sample; verify it fails against the current package if `exports`/`files` are wrong and passes normally.
- [ ] 3.2 Extend `.github/workflows/ci.yml` (keep `on: workflow_dispatch` only) with the docs-site build (`pnpm -C examples/docs build`) and the tarball smoke step, plus a `concurrency` group for manual runs; verify workflow YAML parses and one `gh workflow run CI` completes green.
- [ ] 3.3 Confirm the publish workflow stays unchanged and `files` allowlist matches the tarball contents; verify `npm pack --dry-run` output contains no stray files.

## 4. Search title-only evidence (fix gated on reproduction)

- [ ] 4.1 Add a fixture test reproducing a query that matches `pageTitle`/`sectionTitle` across many fragments in `tests/search-index.test.ts` / `tests/search-ui.test.tsx`; verify the test demonstrates the documented UI band-aid (`groupHits` cap of 3) or proves the issue no longer exists.
- [ ] 4.2 Only if 4.1 reproduces: adjust `packages/core/src/search-config.ts` scoring/fields (tie title fields to page/section rather than every fragment) and re-check `search-core.ts`/`search.ts`; verify title-only, content-only and fuzzy queries all keep working via `pnpm test`.
- [ ] 4.3 Document the outcome (fixed vs deferred with evidence) in the change notes / `docs/roadmap-opportunities.md`; verify the note names the fixture test.

## 5. v0.4.0 DemoCard + demo labels

- [ ] 5.1 Write a short DemoCard contract (props/semantics/title/source/error/SSR/fallback, additive-only) referencing `rehype-demo.ts`, `client/Demo.tsx`, `markdown/index.ts`, `DemoLayout.tsx`; verify a markdown fixture lists expected output.
- [ ] 5.2 Implement DemoCard additively on the existing rehype-demo + client Demo path (no iframe/sandbox); verify rehype transform tests, `pnpm typecheck`, and `examples/library` build.
- [ ] 5.3 Move demo labels ("View code", "Copy", feedback if present) in `packages/core/src/client/Demo.tsx` onto the theme locale mechanism, adding `en-US`/`vi-VN` keys; verify component tests cover both locales + fallback and SSR has no `window` dependency.
- [ ] 5.4 Extend `examples/library` + `e2e/library.spec.ts` to cover plain demos and DemoCard, EN/VI assertions, and keyboard/focus activation; verify `pnpm test:e2e` and that `preset: 'docs'` behavior is unchanged.

## 6. v0.5.0 plugin contract

- [ ] 6.1 Inventory every hook in `packages/core/src/plugins.ts` (order, input/output, error semantics) and classify public vs internal; verify a table exists and `index.ts` exports match it.
- [ ] 6.2 Add `docs/plugins.md` + README link with a minimal working plugin example; verify the example type-checks and its hooks match 6.1.
- [ ] 6.3 Add compatibility tests for hook ordering, route invariants, and plugin errors carrying context; verify `pnpm test` and that `preset: 'docs'` output is unchanged.

## 7. Optional build report (only with a consumer)

- [ ] 7.1 Add an opt-in flag exporting timing/cache stats as a small JSON schema while keeping default stdout unchanged; verify a CLI integration test covers schema + exit status and no absolute paths/secrets are written.
- [ ] 7.2 Document the flag in README/CLI help; verify the documented command runs as written.

## 8. Discovery (no implementation commitment)

- [ ] 8.1 Collect 3–5 adopter workflows (workspace layout, route expectations, alias/build, scale) and record anonymized decisions; verify each item cites a concrete workflow.
- [ ] 8.2 Only if 8.1 confirms demand, spike monorepo `packages/*/src` aggregation against `routes.ts` + `docDirs` with a fixture/collision/locale/API/alias prototype (no merge); verify prototype output is documented.
- [ ] 8.3 Decide opt-in auto-route without `.md` and route-migration/search use cases with evidence; verify the decision record states "do / defer / not doing" with reasons.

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
