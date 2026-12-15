# Design

## Context

See proposal.md. `build.ts` runs `vite build` for the client with no `rollupOptions`; route modules are already split by `React.lazy` (`routesModule.ts`). The example docs site's entry chunk is ~280 KB (React + react-dom + router + theme shell).

## Goals / Non-Goals

**Goals**

- Deterministic vendor chunks, no behavior change, visible sizes.
- Opt-out and extension through config.

**Non-Goals**

- No automatic per-component analysis (chart/TS screens): no weight data exists today.

## Decisions

1. **Function form of `manualChunks(id)`**: match on the resolved module id (`/node_modules/<pkg>/`), not on import names, so it also works for nested pnpm paths. Order: `react` (react, react-dom, scheduler) → `router` (react-router) → `search` (minisearch) → user groups → undefined (app chunk).
2. **Defaults live in one constant** `DEFAULT_CHUNK_GROUPS` in `build.ts`; `build.chunkGroups` merges over it (user rules checked first so they can override a default package).
3. **`build.chunking: 'off'` omits `manualChunks` entirely** (Vite's own default), so the opt-out is exactly the old behavior.
4. **Report** by reading the rollup `bundle` in `generateBundle`? No: Vite already logs chunk sizes; instead the build's own `timed('client', ...)` result is used to list `output.map(o => o.fileName + size)` through the logger in a compact line. Keep it to JS chunks only.
5. **Config shape**: `build: { chunking: 'off' | 'vendor' = 'vendor', chunkGroups: Record<string, string[]> = {} }` (zod object with defaults, so existing configs are unaffected).

## Risks / Trade-offs

- More requests on first load (3 vendor chunks instead of 1 big one); HTTP/2 and caching across routes make this a win, and `'off'` is available.
- Chunk names are internal but stable; e2e/tarball smoke catch a broken HTML reference.
