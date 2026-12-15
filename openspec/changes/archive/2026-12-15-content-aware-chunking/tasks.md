# Tasks

## 1. Config

- [x] 1.1 `build: { chunking: 'off' | 'vendor' (default 'vendor'), chunkGroups: Record<string, string[]> (default {}) }` in `ConfigSchema` + `ResolvedConfig`.
- [x] 1.2 Config test: default value, invalid `chunking` → `config_invalid`, custom `chunkGroups` kept.

## 2. Build

- [x] 2.1 `DEFAULT_CHUNK_GROUPS` (`react`, `router`, `search`) and a `manualChunks(id)` that matches `/node_modules/<pkg>/`, user groups first, then defaults; `undefined` for app code.
- [x] 2.2 Pass it to the client build `rollupOptions.output` only when `chunking !== 'off'`.
- [x] 2.3 Log each emitted JS chunk with its size after the client build.

## 3. Tests

- [x] 3.1 Unit test `manualChunks` mapping: react/react-dom/scheduler → `react`, react-router → `router`, minisearch → `search`, an app file → undefined, a user group overriding a default.
- [x] 3.2 Build e2e on the fixture: default build has `react-*.js` and `router-*.js`; `chunking: 'off'` has neither; a custom group emits `heavy-*.js`.

## 4. Docs

- [x] 4.1 README config table + a short "Build chunking" note; mention `chunking: 'off'`.

## 5. Validation

- [x] 5.1 `npx tsc --noEmit`, `pnpm lint`, `pnpm test`, `openspec validate content-aware-chunking --strict` pass.
- [x] 5.2 Re-run the e2e suite (`pnpm test:e2e`) since the client bundle layout changed.
