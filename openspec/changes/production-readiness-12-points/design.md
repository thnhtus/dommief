# production-readiness-12-points

## Design

- **Approach:** Additive features in packages/core and packages/theme-default. No rewrite of existing pipelines.
- **#1:** New peer check in `packages/core/src/vite/plugin.ts` (reads package.json, semver range check). Emit Vite warnings via `config.logger.warn`.
- **#2:** Add `middlewareOnly?: boolean` to config and to Vite plugin options. When true, return `configResolved` + `configureServer` that only attaches middlewares; do not call `server.listen()`.
- **#3:** New `packages/core/src/presets/library.ts` with LibraryPresetOptions; new remark plugin `remark-api-table.ts` parsing `<API src="..." />` via `ts-morph` Project. ts-morph as devDependency in core.
- **#4:** Change `ConfigSchema` from `.strict()` to `.passthrough()` (or `.strict().catchall(z.unknown())` is not zod v4 compatible; use passthrough). Keep per-key validation intact.
- **#5:** New `ThemeHooks` interface in `packages/core/src/theme/types.ts`. Loader reads `.dommief/theme/hooks.ts`. DocLayout exposes `DocLayoutContext` with sidebar/search state.
- **#6:** Extend `packages/core/src/ssr-guard.ts` with `autoExcludePatterns` and code scanning. rehype-demo wraps client-only demos in SSR placeholder. routesPlugin marks excluded routes `ssg.exclude=true`.
- **#7:** `searchIndexPlugin` emits manifest + chunk JSONs. `search-worker.ts` fetches chunks on demand.
- **#8:** New `packages/core/src/link-check.ts` with cache file at `.dommief/cache/link-check.json`.
- **#9:** New `packages/core/src/i18n.ts` (extract, fallback). routesPlugin injects hreflang. CLI `i18n extract`.
- **#10:** New `packages/core/src/middleware.ts`. Vite plugin injects auth middleware. SSG excludes protected routes.
- **#11:** Template `.github/workflows/dommief.yml`. Add `test:ci` script.
- **#12:** New `packages/core/src/version.ts`. Add `changesets` config.

## Dependency Impact

- Add `ts-morph` (devDependency in core, optional for users not using library preset API table).
- Add `semver` (or use simple range check) for peer validation.

## Risks

- Passthrough config may hide typos in known keys (mitigated by keeping explicit schema for all known keys).
- SSR auto-exclusion may over-exclude; provide opt-out per route.
- Chunked search requires worker refactor; keep fallback to single index.
