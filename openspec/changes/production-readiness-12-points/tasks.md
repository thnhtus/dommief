# production-readiness-12-points

## Implementation Tasks

### Task 1: Peer dependency policy (#1) — Critical

- [ ] Add peer check to `packages/core/src/vite/plugin.ts`
- [ ] Add `test/peer-deps.test.ts` verifying warning on mismatch
- [ ] Add semver dep to core

### Task 2: Dev-server middleware mode (#2) — Critical

- [ ] Add `middlewareOnly` to config schema and types
- [ ] Vite plugin: skip `listen()` when middlewareOnly
- [ ] Add test verifying no standalone port

### Task 3: Library preset enhancements (#3) — High

- [ ] Create `packages/core/src/presets/library.ts`
- [ ] Create `packages/core/src/markdown/remark-api-table.ts`
- [ ] Add ts-morph devDependency
- [ ] Add fixture component + test

### Task 4: Config schema passthrough (#4) — High

- [ ] Change ConfigSchema to passthrough in `packages/core/src/config.ts`
- [ ] Add test: unknown key forwarded to vite config

### Task 5: Theme hooks (#5) — High

- [ ] Add `ThemeHooks` interface in `packages/core/src/theme/types.ts`
- [ ] Update theme loader to read hooks module
- [ ] Expose context in DocLayout (sidebar/search state)
- [ ] Add test for wrapSlot/modifySlotProps

### Task 6: SSR auto-exclusion (#6) — Critical

- [ ] Extend `packages/core/src/ssr-guard.ts` with autoExcludePatterns
- [ ] Update rehype-demo to wrap client-only demos in SSR placeholder
- [ ] Update routesPlugin to set ssg.exclude
- [ ] Add fixture with window usage + test

### Task 7: Chunked search index (#7) — Medium

- [ ] Update searchIndexPlugin to emit manifest + chunks
- [ ] Update search-worker to lazy-load chunks
- [ ] Add test

### Task 8: Link check options (#8) — Medium

- [ ] Create `packages/core/src/link-check.ts`
- [ ] Add cache support (hash + TTL)
- [ ] Add CLI flag / config options
- [ ] Add test

### Task 9: i18n workflow (#9) — Medium

- [ ] Create `packages/core/src/i18n.ts`
- [ ] Add CLI command `dommief i18n extract`
- [ ] Add hreflang generation in routesPlugin
- [ ] Add test

### Task 10: Auth middleware (#10) — Medium

- [ ] Create `packages/core/src/middleware.ts`
- [ ] Wire auth middleware into Vite plugin
- [ ] SSG noEmit for protected routes
- [ ] Add test

### Task 11: CI integration (#11) — Medium

- [ ] Create workflow template `.github/workflows/dommief.yml`
- [ ] Add `test:ci` script in root package.json

### Task 12: Version stability (#12) — Medium

- [ ] Create `packages/core/src/version.ts`
- [ ] Add changesets config
- [ ] Create CHANGELOG.md

### Task 13: Final verification

- [ ] Run `pnpm typecheck && pnpm lint && pnpm test` at root
- [ ] Run e2e on examples/docs
