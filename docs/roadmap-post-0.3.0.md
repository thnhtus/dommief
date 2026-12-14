# Roadmap after v0.3.0 — DM-930…DM-939

Scope: the next lines of work after the v0.3.0 library preset baseline. Tracking: one epic issue + 10 task issues; each group gets its own milestone when work starts. Sizes are assumptions (S ≈ 0.5–1 day, M ≈ 1–3 days), not including review/CI queue.

## Baseline verified (2026-11-27, master @ v0.3.0)

Data from `gh issue list --state all` + repo inventory. The decisions here only need open issues, current docs, package capabilities and tests.

- **v0.3.0 iOS feels done enough:** library preset has config/manifest, demo source+title, auto API, package import alias, example + E2E and docs (see `docs/library-plan.md`).
- **Polish Pass 2026-11-3 done:** no unchecked item left in `docs/ui-overhaul/` except items outside scope.
- **The test suite is wide but casual:** about 47 files/283 unit tests + Playwright projects for `docs`/`library`; no test that runs automated tests against the published `dist`.
- **No open issues to date:** no concrete CI complaints/debt recorded anywhere, so the ideas below are opportunity assessments, not fixes for known user pain.

## P0 — polish the published package

- **DM-930 Silent dist CI build**
  - **Problem:** production output `packages/core/dist` is built by `test-e2e.yml` and archived to source; no job ever runs a real build with an output or asserts the artifacts.
  - **Idea:** add a job that runs `pnpm build` in `packages/core`, checks `dist/index.js`, `dist/client/*`, generated pages and search index exist and are non-empty after build.
  - **Acceptance hint:** CI fails when an artifact is missing/empty; local docs build can point `dist` to the artifact.

## P1 — 1.0 safety net

- **DM-931 Core API review before 1.0**
  - **Problem:** public API is still small but there is no ADR or versioning note.
  - **Idea:** freeze the exported surface, write an ADR for semver, notes for what may change and a migration guide if there is a breaking change.
- **DM-932 Full Vite plugin mode (dev + preview)**
  - **Problem:** the repo ships a dev plugin only; preview is via an unexported internal plugin and a standalone build.
  - **Idea:** `dommief` config type gains `mode: 'dev' | 'preview' | 'build' | 'all'`; a single Vite setup runs all modes, including middleware for preview server.
  - **Acceptance hint:** in preview mode the page is served like the build, with a real port, `ctrl+c` stops it.

## P1 — Django

- **DM-933 Theme plugin API + default theme source**
  - **Problem:** the theme package has slots/components but no documented stable theme API; default theme is not public.
  - **Idea:** document a theme kit (slots, renderers, `site`, `ctx`), publish a `theme-default` package as the canonical example, with a real sample repo.
  - **Acceptance hint:** a theme can be replaced without touching core; docs show the full plugin surface.

## P2 — when there is real use

- **DM-934 Optional monorepo workspace**
  - **Problem:** repo is a single package; a Vite docs generator does not yet need a workspace.
  - **Idea:** turn the repo into a workspace only if there is a real need to split theme/plugin out of core; keep `packages/core` as the published package.
- **DM-935 Config-driven docs playground**
  - **Problem:** there is no demo live editor; users can only edit the source and rebuild.
  - **Idea:** optional dev plugin that starts `sandbox` for a component + markdown page; skip if iframe/sandbox is not worth maintaining.
- **DM-936 Integration tests for theme/react == core**
  - **Problem:** React adapter coverage is indirect through Playwright, no direct component test against `react`.
  - **Idea:** add a unit test layer mounting hooks/renderers in a controlled environment; gate when it is stable.
- **DM-937 Discovery: real Vite pain**
  - **Problem:** there is no direct data on the biggest pain for Vite users.
  - **Idea:** short, opted-in survey/interviews; then decide whether to change the preset, plugin or CLI.
- **DM-938 Build-time chart + TS screen lazy loading**
  - **Problem:** current loading is React lazy at route level; charts/TS screens may need build-time chunking.
  - **Idea:** evaluate content-aware chunking: chart pages, heavy components.
- **DM-939 Discovery: CSS preset and TS docs**
  - **Problem:** CSS granularity may be fixed at package level; there is no "main theme CSS + plugin CSS" model.
  - **Idea:** survey CSS users; if needed, split CSS files by theme/plugin and document the cascade.

## Out of scope

No migration of the runtime/event model; no automatic changelog generator; no plugin marketplace; no AI writing.

## Release gates and sequencing

- **v0.4.0:** DM-930 → DM-931/DM-932 → DM-933. Ship when the tests above are green; README/docs/changelog; semver patch/minor based on the real public API. Do not release a breaking change to v0.3.0 without a migration note.
- **v0.5.0 candidate:** DM-934 → DM-935/DM-936; may be merged into v0.4.0 if small, but must not block v0.4.0.
- DM-937 is parallel discovery; DM-938/DM-939 have no release target yet.
- Global checks per the repo scripts: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test:e2e`; run E2E on the configured/in-use port, do not open a duplicate port.

## Risks and dependencies

- **API churn:** DemoCard may freeze the UI API unnecessarily. Reduce by contract/spec first and composition first.
- **Docs preset regression:** changing the transform/client demo may affect the default preset; keep a regression fixture and ensure opt-in where appropriate.
- **Locale consistency:** runtime messages must match the existing format; fallback and SSR must be tested.
- **Plugin API overreach:** the inventory may show hooks are not stable enough; then only document the stable part, do not promise long-term compatibility.
- **Weak evidence:** having no open issues is a current snapshot, it does not prove users do not need a monorepo/playground. Discovery is the condition for moving those ideas to P2.
