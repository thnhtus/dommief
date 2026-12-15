# Design

## Context

See proposal.md. Today the three modes are three separate code paths: `cli.ts` builds `createServer` for dev, `build.ts` runs `runBuild`, `preview.ts` runs `vite preview` with a private `spaFallbackPlugin`. The plugin itself (`vite/plugin.ts`) only implements dev hooks (`configureServer`, middleware) and build transforms.

## Goals / Non-Goals

**Goals**

- One `mode` option on the plugin, reused by the CLI, so the SPA fallback is no longer duplicated.
- No behavior change for `dommief dev`, `dommief build` or `dommief preview`.

**Non-Goals**

- No new public package export: `dommiefPlugin` stays internal to the CLI. An adopter-facing Vite integration would be a separate change with its own API review (ADR 0001).
- No `mode: 'build'` in the plugin: build already goes through `runBuild`, and the plugin's build hooks always run in `build` (Vite does not call dev middleware there anyway).

## Decisions

1. **Move `spaFallbackPlugin` from `preview.ts` into `vite/previewFallback.ts`** and export it. `preview.ts` and the plugin both import it; `startPreview` keeps its exact middleware order.
2. **`mode` filters hooks by Vite's `apply`/`configurePreviewServer` semantics**: `'dev'` keeps `configureServer`; `'preview'` installs only `configurePreviewServer` (needs `outDir`); `'all'` installs both. The plugin already knows `opts.root`; the preview fallback takes `base` and `outDir` from the resolved config.
3. **Invalid mode throws `DommiefError`** with code `invalid_plugin_mode` at plugin creation time (fail fast, not at server start).
4. **CLI wiring**: `dommief preview` passes `mode: 'preview'` when it starts the preview server through the plugin path; `dommief dev` keeps `'dev'`. Behavior stays identical because `preview.ts` still uses the same shared fallback.

## Risks / Trade-offs

- `preview` needs `outDir`; the plugin reads it from `opts.config.outDir` (resolved) and falls back to `dist`.
- Middleware order in preview is unchanged because the shared plugin keeps the same `configurePreviewServer` pre-hook.
