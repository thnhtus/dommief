# ADR 0001 — Public API stability

- **Status:** Accepted
- **Date:** 2026-12-15
- **Context:** OpenSpec change `api-surface-freeze` (roadmap DM-931)

## Context

`packages/core` (published as `dommief`) exposes three entry points. Until now nothing recorded
which names are stable, how they may change between releases, or how a removal is deprecated.

## Decision

### What is public

Only imports from the three package entry points are public:

| Entry | Source |
|---|---|
| `dommief` | `packages/core/src/index.ts` |
| `dommief/theme-api` | `packages/core/src/theme-api.tsx` |
| `dommief/client` | `packages/core/src/client/index.tsx` |

Everything else is internal: deep imports into `packages/core/src/*`, `dist/*` files other than
the declared entries, and the default theme's internal modules may change at any time without a
release note. `dommief/theme-api` and `dommief/client` are part of the public surface because the
default theme and compiled markdown pages import them.

`tests/api-surface.test.ts` records the exported names of the three entries and fails when one
disappears. Additions do not fail; the test prints the new names so the list can be updated in the
same PR.

### Semver rules

| Change | Release |
|---|---|
| Remove or rename a public export | **major** |
| Change a public signature incompatibly (required param added, type narrowed, return changed) | **major** |
| Add a new export, or widen a signature compatibly | **minor** |
| Behavior fix without an API change, docs, internal refactor | **patch** |

`0.x` exception: while the package is `0.x` (currently `0.3.0`), a breaking change bumps the
**minor** version instead of the major, but the release note MUST include a migration note
describing what to change.

### Deprecation flow

1. Mark the export with `@deprecated` JSDoc: what to use instead and since which version.
2. Keep it working for at least one minor release.
3. Document the replacement in the README or the doc page that covers it.
4. Remove it in the next major release (or next minor while `0.x`), with a migration note.

## Consequences

- Every PR that removes or renames an export now fails a test until the recorded list is updated
  deliberately, making the breaking change visible in review.
- Signature changes are governed by policy and review, not by the test (declaration diffs are too
  noisy to snapshot).
