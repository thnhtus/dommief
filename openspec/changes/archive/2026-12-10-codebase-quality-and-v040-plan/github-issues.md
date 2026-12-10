# GitHub issue plan (for tracking the change)

Repo: `thnhtus/dommief`. Suggested labels: `improvement`, `quality`, `v0.4.0`, `v0.5.0`, `documentation`, `ci`, `a11y`, `i18n`, `search`, `theme`, `discovery`.

Create one issue per group. Copy the title and body, then replace `__OPEN_SPEC_CHANGE__` with the change path.

## Issue 1 — Quick wins cleanup (P0)

Title: `[P0] Quick wins: dedup rehype-text, unused import, reduce any, tidy UI-overhaul docs`

Labels: `improvement`, `quality`, `P0`

Body:
```
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Remove duplicated code-block skip block in `packages/core/src/markdown/rehype-text.ts` (1.1).
- Drop unused `loadThemeManifest` import in `packages/core/src/theme/resolver.ts` (1.2).
- Reduce deliberate `any` at hotspots: rehype-text, vite/plugin, vite/sitePlugin, theme-default/slots/Toc (1.3).
- Replace stale TODO(ui-overhaul) placeholders in docs/ui-overhaul/08-implementation-plan.md and 09-visual-qa.md (1.4).

Acceptance: `pnpm typecheck && pnpm lint && pnpm test` clean; lint warning count down.
```

## Issue 2 — Locale labels + test coverage (P1)

Title: `[P1] Localize landmark/TOC labels and fill nav/sidebar tests`

Labels: `improvement`, `a11y`, `i18n`, `theme`, `P1`

Body:
```
Tasks:
- Add `ui.*` locale keys in en-US and vi-VN (2.1).
- Use `useT` in Navbar/Sidebar/Toc instead of hardcoded "Main"/"Sidebar"/"On this page" (2.2).
- Add theme tests for accessible names in both locales + fallback (2.3).
- Resolve the 8 `it.todo` nav/sidebar cases in tests/routes.test.ts (2.4).

Acceptance: `pnpm test` with 0 todo (or documented skips).
```

## Issue 3 — CI coverage + packaging confidence (P1)

Title: `[P1] Add tarball smoke test and broaden manual CI coverage`

Labels: `improvement`, `ci`, `packaging`, `P1`

Body:
```
Tasks:
- Add packed-tarball smoke check (pack -> clean fixture -> import + build) (3.1).
- Extend `.github/workflows/ci.yml` (keep workflow_dispatch only) with docs build + tarball smoke + concurrency (3.2).
- Verify publish workflow unchanged and `files` allowlist matches tarball (3.3).

Acceptance: `gh workflow run CI` green.
```

## Issue 4 — Search title-only evidence + fix (P1/P2)

Title: `[P1] Reproduce and (if confirmed) fix search title-only duplicate results`

Labels: `improvement`, `search`, `P1`

Body:
```
Tasks:
- Fixture test reproducing title-only duplication (4.1).
- If reproduced, adjust search-config scoring/fields and re-check (4.2).
- Document outcome (fixed vs deferred with evidence) (4.3).

Acceptance: title-only, content-only, fuzzy queries pass via pnpm test.
```

## Issue 5 — v0.4.0 DemoCard + demo labels (P2)

Title: `[P2][v0.4.0] DemoCard contract + implementation + demo i18n`

Labels: `feature`, `v0.4.0`, `P2`

Body:
```
Tasks:
- DemoCard contract (5.1).
- Implement additively (5.2).
- Localize demo labels via theme locale (5.3).
- Dogfood in examples/library + E2E (5.4).

Acceptance: rehype tests + typecheck + build + Playwright green; preset: 'docs' unchanged.
```

## Issue 6 — v0.5.0 plugin contract (P3)

Title: `[P3][v0.5.0] Inventory and freeze plugin contract + docs + compatibility tests`

Labels: `feature`, `v0.5.0`, `documentation`, `P3`

Body:
```
Tasks:
- Inventory hooks (6.1).
- Add docs/plugins.md + README link + example (6.2).
- Add compatibility tests (6.3).

Acceptance: pnpm test, typecheck, preset: 'docs' unchanged.
```

## Issue 7 — Optional build report (P3, gated)

Title: `[P3] Opt-in machine-readable build report (only if consumer exists)`

Labels: `feature`, `P3`

Body:
```
Tasks:
- Opt-in JSON report flag (7.1).
- Document in README/CLI help (7.2).

Acceptance: CLI integration test schema + exit status.
```

## Issue 8 — Discovery (P4)

Title: `[P4] Discovery: adopter workflows, monorepo spike, auto-route decision`

Labels: `discovery`, `P4`

Body:
```
Tasks:
- Collect 3-5 adopter workflows (8.1).
- Conditional monorepo spike (8.2).
- Decide opt-in auto-route + route migration/search use cases (8.3).

Acceptance: evidence-backed decision records.
```
