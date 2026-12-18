# Extension opportunities outside the v0.3.0 roadmap

**Survey date:** 2026-11-27 · **Scope:** current code + `docs/roadmap-post-0.3.0.md`; the main roadmap is not modified.

> **Status update 2026-12-12:** The production/readiness findings below were handled and verified on HEAD (PR #143; commits `c9a375d`, `e62669b`, `1347c81`): CI keeps `workflow_dispatch` + `concurrency` + docs build + tarball smoke (DM-940), locale-aware landmark/TOC labels (DM-941), title-only search + one title doc per section (DM-942), opt-in build report (DM-943), tarball smoke test on a clean consumer (DM-944). DM-945 (route migration & search use cases) stays **deferred** pending adopter evidence — see `docs/discovery/README.md`.

## Conclusion

Beyond DemoCard/plugins/monorepo/auto-route, the best value is **making release/CI and the default theme more trustworthy**, then improving the docs/search experience from evidence. Do not add large core features before a user confirms the need. A roadmap does not replace bug triage; the findings below are code-backed, but they are only called bugs when a runtime/contract failure can be proven.

## Priorities by group

### P0 — Production readiness: keep CI manual but cover more gates (S, v0.4.x)

**Verified finding:** `.github/workflows/ci.yml` has a single `on: workflow_dispatch`; the typecheck/lint/test/E2E checks never run on push/PR. `.github/workflows/publish.yml` is manual too, which is not necessarily a problem (manual publish is safe).

**DM-940 — Strengthen manual CI instead of auto-running it** — *adjusted from the original proposal: `ci.yml` deliberately only has `workflow_dispatch` and the owner prefers triggering by hand, so do NOT add `pull_request`/`push`.*
- **Scope:** `.github/workflows/ci.yml`; keep `workflow_dispatch`; add the missing coverage (packed-tarball smoke, docs site build) and `concurrency` so manual runs do not stack.
- **AC:** one `gh workflow run CI` runs typecheck, lint, unit, E2E, docs build + tarball smoke; default triggers unchanged; branch protection (if enabled) uses the manual required check.
- **Tests:** workflow syntax/Actions validation; at least one green workflow_dispatch. The publish workflow is not changed.
- **Risks/dependencies:** CI minutes and browser setup grow; branch protection is a repo-settings change that no workflow file can guarantee.

### P0 — Product quality: fix default-theme labels that are not localized (S–M, v0.4.x)

**Verified finding:** `packages/core/theme-default/slots/Navbar.tsx` uses `aria-label="Main"`; `Sidebar.tsx` uses `aria-label="Sidebar"`; `Toc.tsx` uses `aria-label="On this page"` and the text "On this page". The theme ships en-US/vi-VN locales and the `useT` hook is used in SearchBox. On a Vietnamese site the landmark/nav is still announced in English. This is accessibility/localization debt backed by code; it has not been checked with a screen reader/browser.

**DM-941 — Move landmark labels/TOC label into theme locales**
- **Scope:** `packages/core/theme-default/slots/Navbar.tsx`, `Sidebar.tsx`, `Toc.tsx`; `packages/core/theme-default/locales/en-US.json`, `vi-VN.json`; follow `SearchBox.tsx`/`useT`.
- **AC:** aria-label of the main navigation/sidebar/table of contents and the TOC label come from the locale; fallback keeps English if a key is missing; landmark structure and routes unchanged.
- **Tests:** theme tests render both en-US/vi-VN and assert accessible names/text; lint/typecheck.
- **Risks:** key naming/locale resolver must be verified first; avoid adding a new translation system.

### P1 — User value: title search that does not return duplicates (M, v0.5 candidate)

**Finding verified in source:** `packages/core/theme-default/slots/SearchBox.tsx` states that `pageTitle`/`sectionTitle` are part of `SEARCH_FIELDS`, so every fragment in the same page can match the title; the UI currently handles this at the display layer with `groupHits`, preferring hits with a highlight and capping at 3 hits/section. The comment describes a bug observed manually before (a title query returning many meaningless fragment results). This is known quality debt per that comment; reproduce it on the current version before opening an issue/fix.

**DM-942 — Review scoring/index fields for title-only queries**
- **Scope:** `packages/core/src/search-config.ts`, `packages/core/src/search.ts`, `packages/core/theme-default/slots/SearchBox.tsx`, tests `tests/search-index.test.ts`, `tests/search-ui.test.tsx`.
- **AC:** a title query returns one sensible result/section while fragment content is still findable; fuzzy queries are not dropped by mistake; result order is stable. Do not change the public index schema without migration/version handling.
- **Tests:** fixtures with a title matching many fragments, title-only/content-only/fuzzy; check keyboard + active descendant.
- **Risks:** changing fields/boosts may reorder results or require an index rebuild; benchmark/fixture the behavior first.

### P1 — Product quality: build observability and failure diagnosis (S, v0.5 candidate)

**Verified finding:** `packages/core/src/build.ts` already measures per-stage timings and `BuildResult`; build errors carry a `DommiefError` code, but (in the files reviewed) there is no JSON/report output that CI or a budget baseline could use. This is an opportunity, not a proven bug.

**DM-943 — Machine-readable build report mode (only if consumers need it)**
- **Scope:** `packages/core/src/build.ts`, `packages/core/src/cli.ts`, tests `tests/build-e2e.test.ts`; consider a JSON artifact in `outDir` only when there is a use case.
- **AC:** one opt-in switch emits timing/cache stats under a small stable schema; default stdout stays compatible; the file is written atomically; no absolute paths/secrets.
- **Tests:** CLI integration checking exit status/schema/errors; snapshots must not pin exact timings.
- **Risks:** API/schema maintenance is wasted if it only serves us. Only do it when CI users need trends/budgets.

### P1 — Ecosystem: smoke test the package tarball (S, v0.4.x)

**Verified finding:** `packages/core/package.json` publishes `dist`, `src`, `theme-default`; the package exports `.`, `./theme-api`, `./client`; CI builds/tests from the monorepo and the publish workflow builds then runs `npm publish`, but no test installs the tarball into a clean consumer. That leaves a packaging verification gap; there is no evidence the package is broken.

**DM-944 — Test the packed artifact with a minimal consumer**
- **Scope:** `.github/workflows/ci.yml` or a `scripts/` script; `packages/core/package.json`; a temporary consumer fixture.
- **AC:** the `pnpm pack`/`npm pack` artifact is installed into a Node/Vite consumer fixture; root import, theme-api and the CLI resolve; a sample docs build runs from the packed package; no dependency on the source workspace alias.
- **Tests:** a CI job that runs after the build and does not publish; confirm the tarball contains no files outside the real allowlist.
- **Risks:** test harness bloat is easy; keep the fixture minimal and drop it if the publish workflow gains an equivalent smoke test.

### P2 — User value: navigation/search UX validation (S–M, only after evidence)

**Hypothesis needing user evidence:** docs sites may need a redirect/alias map when routes change; the code already has route normalization and link checking, but there is no verified need for migration or 404 analytics. Do not add a redirect subsystem to core yet.

**DM-945 — Discovery: route migration and search use cases**
- **Scope:** ask adopters about URL migration, broken inbound links, search provider/size constraints; survey the repo's docs/examples; no code changes.
- **AC:** ≥2 independent use cases with URL/expected behavior; a clear decision on plugin/user-level vs core; if there is no evidence, defer.
- **Dependencies:** users/adopters, analytics/feedback if available.

## Not proposed / not in the current plan

- Search, SSG, sitemap/robots, link check, cache, i18n base/suffix, the markdown pipeline and routing already exist; only fix bugs with a reproduction, do not re-list them as new features.
- No plugin marketplace/registry, telemetry, cloud hosting, hosted search, auto updater or iframe sandbox: no evidence, and they add significant maintenance/security cost.
- No new CLI subcommands or build-report configuration before there is a concrete consumer.

## Proposed order

1. **DM-940** strengthen manual CI: raise gate coverage while keeping the manual-trigger policy.
2. **DM-941** localize landmark/TOC labels: clear UX/a11y debt, using the existing locale mechanism.
3. **DM-944** package tarball smoke test: make sure what users install matches what the monorepo tests.
4. **DM-942** only after reproducing the title-only behavior on the current head.
5. **DM-943** only when a CI consumer needs build trends/budgets; no hard release target yet.

The v0.3.0 roadmap proposed the v0.4/v0.5 tasks; the DM-940–945 ids here are suggestion codes, **not GitHub issues/milestones that exist yet**. Size: S ≈ 0.5–1 day, M ≈ 1–3 days, excluding review/CI queue; these are assumptions.

## Update 2026-12-10 — DM-942 (title-only search)

The "title query returns many duplicate fragments" bug could not be reproduced on the current HEAD: `SEARCH_FIELDS` is now only `['value']`, and the index adds exactly one title document per section (see `packages/core/src/search.ts`). Regression tests: `tests/search-index.test.ts` — `DM-806/938: query trúng tiêu đề trả đúng 1 hit / section` and `trang không có text fragment vẫn search được theo tiêu đề`. Conclusion: **already fixed / no longer reproducible**; keep the test as a regression guard.
