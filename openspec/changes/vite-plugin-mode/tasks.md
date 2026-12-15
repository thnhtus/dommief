# Tasks

## 1. Shared preview fallback

- [x] 1.1 Move `spaFallbackPlugin` from `preview.ts` into `packages/core/src/vite/previewFallback.ts`, exported with `{ outDir, base }` options; `preview.ts` imports it (no logic change).
- [x] 1.2 Existing preview tests still pass (`tests/preview*.test.ts` / e2e preview spec).

## 2. Plugin mode

- [x] 2.1 `DommiefPluginOptions.mode?: 'dev' | 'preview' | 'all'` (default `'dev'`); invalid value throws `DommiefError` (`invalid_plugin_mode`, lists the allowed values).
- [x] 2.2 Wire hooks by mode: `'dev'` → `configureServer`; `'preview'` → `configurePreviewServer` (shared fallback with `outDir` from config); `'all'` → both.

## 3. CLI

- [x] 3.1 `dommief preview` keeps using `startPreview`, which now imports the SAME shared `previewFallbackPlugin`; `dommief dev` uses the default `'dev'` mode. No CLI flag change.

## 4. Tests + docs

- [x] 4.1 Unit tests: mode filtering (dev only / preview only / all), invalid mode error, preview fallback serving `<dir>/index.html` for a route without a trailing slash and 404.html for an unknown route.
- [x] 4.2 Update `docs/plugins.md` (or README CLI section) with the `mode` option and the preview behavior.
- [x] 4.3 `npx tsc --noEmit`, `pnpm lint`, `pnpm test`, `openspec validate vite-plugin-mode --strict` pass.
