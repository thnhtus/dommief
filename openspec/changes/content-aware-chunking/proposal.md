# Proposal

## Why

The client build is one default `vite build`: the example docs site ships a single 280 KB `index-*.js` that contains React, react-dom, react-router and the theme shell together, while only markdown route modules are split by `React.lazy`. A page that never renders a heavy component still downloads its code, and there is no way for an adopter to see or tune what lands in the initial chunk (roadmap DM-938).

## What Changes

- Add a deterministic `manualChunks` to the client build (`packages/core/src/build.ts`) that splits vendor code by package:
  - `react`, `react-dom`, `react/jsx-runtime` (+ scheduler) → `react`;
  - `react-router` (+ its deps) → `router`;
  - `minisearch` (search worker) → `search`;
  - everything else stays in the app chunk.
- Add an opt-in `build.chunking` config (`'off' | 'vendor'`, default `'vendor'`) so an adopter can turn the split off or extend it:
  - `chunkGroups?: Record<string, string[]>`: extra package → chunk name rules merged over the defaults.
- Report the emitted chunks in the build output (log lines `chunk <name> <kb>`), and keep the existing `--report` JSON untouched.
- Content-aware splitting of heavy components stays out of scope: it needs a component-level weight analysis that the current build has no data for; vendor splitting is the measurable step.

## Capabilities

### New Capabilities
- `build-chunking`: the client build splits vendor code into stable named chunks (configurable), and the emitted chunk list is reported.

### Modified Capabilities
(none)

## Impact

- `packages/core/src/build.ts` (rollup `output.manualChunks`), `packages/core/src/config.ts` (`build.chunking`), docs, tests.
- Output file names change (`index-*.js` splits into `react-*.js`, `router-*.js`, ...). This is not a public API change (the HTML references the hashed files), but the `dist` contents differ; the tarball smoke and e2e cover it.
