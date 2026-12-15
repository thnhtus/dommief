# Tasks

## 1. Surface snapshot test

- [x] 1.1 Add `tests/api-surface.test.ts`: import `packages/core/src/index.ts`, `theme-api.tsx`, `client/index.tsx`; assert every recorded export name still exists (sorted inline snapshot); additions pass with a hint to update the list.
- [x] 1.2 Verify it fails when an export is removed (temporarily rename one, run, restore) and passes with the real surface.

## 2. ADR + README

- [x] 2.1 Write `docs/adr/0001-public-api-stability.md`: public vs internal, semver rules (removal/rename/signature = major, `0.x` = minor + migration note, addition = minor, fix = patch), deprecation flow (`@deprecated` JSDoc, ≥1 minor release, documented replacement, removal in next major with a migration note).
- [x] 2.2 Add a "Public API & stability" section to `README.md` linking the ADR and listing the three entry points.

## 3. Validation

- [x] 3.1 `npx tsc --noEmit`, `pnpm lint`, `pnpm test` pass.
- [x] 3.2 `openspec validate api-surface-freeze --strict` passes.
