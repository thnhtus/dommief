# Design

See `proposal.md` for motivation and scope; this document covers how each batch is implemented technically.

## Context

- v0.3.0 released; CI is manual-only (`workflow_dispatch`) and owner wants to keep it that way; `openspec/specs/` is empty and this change sets `skip_specs: true`.
- Affected modules: markdown pipeline (`rehype-text.ts`), theme resolver + slots (`Navbar`/`Sidebar`/`Toc`), locales, search config/core/worker, `client/Demo.tsx`, `build.ts`/`cli.ts`, `vite/plugin.ts`, tests, CI workflows.
- Constraint: no behavior changes to public API; published surface additive only; no new dependencies for quick wins.

## Goals / Non-Goals

**Goals:**
1. Remove code-backed debt with zero behavior change (dedup, unused import, deliberate `any` reduction).
2. Make manual CI cover: packed-tarball smoke into a clean consumer fixture, docs-site build, concurrency for manual runs.
3. Localize landmark/TOC labels through existing locale mechanism; fill/skip nav/sidebar tests.
4. Ship DemoCard additively in v0.4.0 (markdown pipeline + theme slot/layout) without iframe/sandbox or auto-route.
5. Inventory plugin contract + compatibility tests; fix search title-only duplication only if reproduced with a fixture.

**Non-Goals:**
- No auto-route, no monorepo aggregation by default, no telemetry/cloud/hosted search, no CLI subcommands without a consumer.
- No rewrite of the markdown pipeline; no breaking changes to published API.

## Decisions

| Decision | Rationale / Alternatives considered |
|---|---|
| `skip_specs: true` + empty capabilities | `openspec/specs/` is empty; work is triage/roadmap capture, not spec-driven behavior change. Alternatives: invent capability specs — rejected, that would create a registry for unproven behavior and violate YAGNI. |
| Keep CI `workflow_dispatch` only; do not add push/PR | Owner explicitly decided manual trigger (see `docs/roadmap-opportunities.md` DM-940). Alternative rejected because changing the owner's trigger preference is out of scope. |
| Tarball smoke as separate CI job (pack → clean fixture → import + build) | Validates the actual published artifact including `files`/`exports`. Alternative (workspace-link smoke) rejected because it does not catch packaging mistakes. |
| Locale labels via existing `useT` + `locales/{en-US,vi-VN}.json` | Mechanism already exists for `useLocale/useT`. Alternative (new i18n layer) rejected — too heavy for three labels. |
| DemoCard additive on existing rehype-demo + `client/Demo.tsx` | Avoids touching markdown core semantics. Alternative (new standalone directive plugin) rejected — adds surface for little gain. |
| Fix search title-only only after fixture reproduction | `groupHits` band-aid already caps duplicates at UI layer; changing `SEARCH_FIELDS` scoring without evidence risks regressing ranking. |
| Opt-in build report, behind a flag, stdout default unchanged | No consumer requested it; making it mandatory changes CLI output contract. |

## Risks / Trade-offs

- [Risk] `any` hotspot reduction may expose latent type mismatches → mitigate: run `pnpm typecheck` after each file; fix types, never re-cast blindly.
- [Risk] Tarball smoke adds CI runtime → mitigate: keep fixture minimal (one page + one CLI invocation), run only in the new job.
- [Risk] DemoCard SSR interaction with `window` APIs → mitigate: guard client-only code, run E2E on both `preset: 'library'` and `preset: 'docs'`.
- [Risk] Locale key naming collisions → mitigate: prefix `ui.navbar.main`, `ui.sidebar.title`, `ui.toc.label` style consistent with existing flat keys.
- [Risk] Search fix could change ranking silently → mitigate: regression tests with fixture scores before/after; only merge if behavior improves without dropping valid results.

## Migration Plan

- Code changes land on this change branch; CI job runs manually via `gh workflow run CI`.
- Tarball smoke fixture lives in `scripts/` or as an inline workflow step; no publish pipeline change (publish remains manual).
- No data migration; no breaking API changes; no consumer action required.
- Rollback: revert the change branch — all changes are additive or scoped to this repo's CI/tests/docs.

## Open Questions

None. Items deferred to discovery (monorepo adoption evidence, auto-route demand) do not block this plan's tasks.
