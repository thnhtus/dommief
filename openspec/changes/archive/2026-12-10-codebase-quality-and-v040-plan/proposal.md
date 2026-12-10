# Proposal

## Why

An audit of the v0.3.0 codebase (`pnpm typecheck` clean, `pnpm lint` 0 errors / 175 warnings, `pnpm test` 283 pass / 8 todo) found a set of code-backed debts plus roadmap items that are documented but not tracked anywhere actionable. There is no capability spec registry in this repo yet, so this change exists to turn the audit + `docs/roadmap-*.md` into one ordered, executable plan and matching GitHub issues instead of leaving it as scattered notes.

## What Changes

- **Quick wins (no behavior change):** remove the duplicated code-block skip block in `rehype-text.ts`; drop the unused `loadThemeManifest` import in `theme/resolver.ts`; reduce deliberate `any` hotspots; replace stale UI-overhaul placeholders with an explicit "deferred/not executed" note.
- **Quality gates:** keep CI manual-only (`workflow_dispatch`) but add docs build + packed-tarball consumer smoke + `concurrency`; add a tarball smoke test that installs the packed package into a clean fixture; move hardcoded landmark/TOC labels (`Navbar`, `Sidebar`, `Toc`) into theme locales; fill or explicitly skip the 8 `it.todo` nav/sidebar tests.
- **v0.4.0 product UX:** settle a DemoCard contract, implement it additively on the existing pipeline/theme (no iframe/sandbox), and localize demo labels ("View code" / "Copy"); dogfood in `examples/library` + E2E, with `preset: 'docs'` regression guards.
- **v0.5.0 extensibility/correctness:** inventory and freeze the plugin contract + docs + compatibility tests; add fixture-based evidence for the search title-only duplication and fix it only if reproduced; optional opt-in machine-readable build report only when a consumer exists.
- **Discovery (no commitment):** adopter workflows for monorepo aggregation, opt-in auto-route without markdown, route migration/search use cases.

No breaking changes. Public package API is only added to, never removed.

## Capabilities

### New Capabilities

None. This change is a consolidated quality/roadmap plan over behavior that is not yet captured in `openspec/specs/` (that directory is currently empty). Introducing capability specs here would create a spec registry for work that is still being triaged, so this change sets `skip_specs: true`. Behavior-level items (locale labels, DemoCard, search) are captured as tasks with their own acceptance criteria and tests, and can be promoted to capability specs in a follow-up if the project decides to maintain one.

### Modified Capabilities

None.

## Impact

- **Code:** `packages/core/src/markdown/rehype-text.ts`, `packages/core/src/theme/resolver.ts`, `packages/core/src/vite/{plugin,sitePlugin}.ts`, `packages/core/theme-default/slots/{Navbar,Sidebar,Toc}.tsx`, `packages/core/theme-default/locales/*.json`, `packages/core/src/client/Demo.tsx`, `packages/core/src/{search-config,search}.ts`, `packages/core/src/plugins.ts`, `packages/core/src/build.ts`, `packages/core/src/cli.ts`.
- **Tests:** `tests/search-index.test.ts`, `tests/search-ui.test.tsx`, `tests/routes.test.ts`, theme tests, new tarball smoke fixture, `e2e/library.spec.ts`.
- **Tooling/CI:** `.github/workflows/ci.yml`, `scripts/` (or workflow step) for tarball smoke.
- **Docs:** `docs/ui-overhaul/*` placeholders, `docs/plugins.md`, README links.
- **No dependency or runtime upgrade required.**
