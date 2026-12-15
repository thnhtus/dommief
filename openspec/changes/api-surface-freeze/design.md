# Design

## Context

See proposal.md. The package exposes three entry points: `dommief` (`packages/core/src/index.ts`), `dommief/theme-api` (`packages/core/src/theme-api.tsx`) and `dommief/client` (`packages/core/src/client/index.tsx`). `packages/core/package.json` is `0.3.0`; `scripts/publish` runs from `publish.yml` on `workflow_dispatch`.

## Goals / Non-Goals

**Goals**

- A failing test when an export disappears, with a one-line update path when a change is intentional.
- A written policy that a reviewer can check a PR against.

**Non-Goals**

- No type-level (signature) snapshot: TypeScript declaration diffs are noisy; the ADR covers signatures as policy, the test covers names.
- No changes to any export in this change.

## Decisions

1. **Import the real modules and sort the export names.** `tests/api-surface.test.ts` imports `packages/core/src/index.ts`, `theme-api.tsx` and `client/index.tsx` and compares the sorted key list against an inline snapshot in the test. Using an inline list (not a generated file) keeps the diff reviewable: a removal shows up as a red line in the PR.
2. **Additions pass.** The test asserts every recorded name still exists; extra names only trigger a snapshot-update hint, so a new export does not fail CI.
3. **`client/index.tsx` is JSX and imports virtual-free modules only**, so it can be imported in the existing JSDOM-based test setup like the theme slots tests.
4. **ADR lives in `docs/adr/`**, numbered `0001`, so later ADRs follow the same path.

## Risks / Trade-offs

- An intentional rename now needs the snapshot updated in the same PR; that is the point.
- Export names from `export *` re-exports are covered automatically because the test reads the module namespace.
