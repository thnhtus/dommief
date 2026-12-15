# Proposal

## Why

`packages/core` exports a public API from three entry points (`dommief`, `dommief/theme-api`, `dommief/client`) but nothing records which names are stable or how they may change between releases. There is no ADR for semver, no migration note, and no test that fails when an export is accidentally removed or renamed. Before 1.0 (roadmap DM-931) the surface must be frozen and documented.

## What Changes

- Record the current public export surface and add a snapshot test that fails when an export is removed or renamed (additions stay allowed).
- Write an ADR (`docs/adr/0001-public-api-stability.md`) defining:
  - what is public (the three entry points and their exported names), what is internal (`packages/core/src/*` deep imports are not supported);
  - semver policy: removing/renaming an export or changing its signature incompatibly is **major**; additions are **minor**; behavior fixes are **patch**;
  - the deprecation flow: mark deprecated (JSDoc `@deprecated`), keep for at least one minor release, document the replacement, remove in the next major with a migration note.
- Add a short "Public API & stability" section to the README linking the ADR and listing the entry points.
- Note the current version line: `packages/core` is `0.3.0`; while `0.x`, a breaking change still bumps the minor (per the ADR's explicit `0.x` rule) but must ship a migration note.

This is docs + one test; no runtime behavior changes.

## Capabilities

### New Capabilities
- `public-api-stability`: the exported surface of `dommief`, `dommief/theme-api` and `dommief/client` is recorded, tested, and governed by a documented semver/deprecation policy.

### Modified Capabilities
(none)

## Impact

- New: `docs/adr/0001-public-api-stability.md`, `tests/api-surface.test.ts`.
- Modified: `README.md` (stability section).
- No change to `packages/core` source or exports in this change.
