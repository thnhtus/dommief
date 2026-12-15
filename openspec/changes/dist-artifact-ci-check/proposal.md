# Proposal

## Why

CI (`.github/workflows/ci.yml`) builds `packages/core` and then immediately consumes it (`node ../../packages/core/dist/cli.js build`, `scripts/smoke-tarball.mjs`), but no job ever asserts that the build produced the artifacts the published package promises: `dist/index.js`, `dist/cli.js`, `dist/theme-api.js`, their `.d.ts` files and the client/theme sources listed in `files`. A silent missing or empty artifact would only surface later as a broken tarball, a broken `dommief/theme-api` import, or a broken CLI.

## What Changes

- Add a small script `scripts/check-dist.mjs` that verifies the published package surface after `pnpm -C packages/core build`:
  - the entry files referenced by `packages/core/package.json` `exports`/`bin`/`files` exist and are non-empty (`dist/index.js`, `dist/index.d.ts`, `dist/cli.js`, `dist/theme-api.js`, `dist/theme-api.d.ts`, `src/client/index.tsx`, `theme-default/index.ts`);
  - `dist/index.js` actually exports the public API (import it and check the expected export names);
  - `dist/cli.js` runs (`--help` exits 0) and `dist/theme-api.js` imports cleanly.
- Run it in the CI `build-and-test` job right after `pnpm -C packages/core build`, before anything consumes `dist`.
- Add a `check:dist` script at the repo root so the same check runs locally.

This is tooling/CI only: no runtime behavior of the docs generator changes.

## Capabilities

### New Capabilities
- `dist-artifact-check`: the published `packages/core` artifact surface (entry files, public exports, CLI, theme-api) is verified as non-empty and importable after every build.

### Modified Capabilities
(none)

## Impact

- New: `scripts/check-dist.mjs`, `check:dist` root script.
- Modified: `.github/workflows/ci.yml` (one step in `build-and-test`).
- No change to `packages/core` source, public API, or the generated site.
