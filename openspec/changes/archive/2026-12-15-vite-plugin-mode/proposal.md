# Proposal

## Why

The repo ships a dev Vite plugin only: `dommief dev` builds its own `createServer` from `dommiefPlugin`, while preview goes through a separate `startPreview` (`vite preview` + SPA fallback) and build through a standalone `runBuild`. There is no single Vite setup that runs all modes, and an adopter who wants to embed dommief in their own Vite config has no supported way to do it (roadmap DM-932).

## What Changes

- Add a `mode` option to the Vite plugin entry (`dommiefPlugin({ mode })`), defaulting to the current behavior:
  - `'dev'`: current dev server behavior (middleware, HMR, virtual modules);
  - `'preview'`: serve the built site with the SPA fallback (the logic currently private to `preview.ts` moves into a reusable plugin);
  - `'all'`: dev in `serve`, preview in `preview`.
- Export a public `dommief/vite`-style helper? **No** — keep `dommiefPlugin` internal to the CLI for now; the CLI gains `dommief dev|build|preview` documented behavior only. (Scope decision: see design.md.)
- CLI: `dommief preview` keeps working unchanged; `dommief dev` unchanged.

## Capabilities

### New Capabilities
- `vite-plugin-mode`: the dommief Vite plugin declares which mode(s) it runs in (`dev`, `preview`, `all`), so one plugin setup can serve dev and preview without duplicating the SPA fallback.

### Modified Capabilities
(none)

## Impact

- `packages/core/src/vite/plugin.ts` (mode option), `packages/core/src/preview.ts` (SPA fallback plugin reused), CLI wiring.
- No change to build output, routes, or the public package exports.
