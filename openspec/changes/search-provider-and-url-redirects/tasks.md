# Tasks

## Implemented — url-redirects
- [x] `packages/core/src/redirects.ts`: `withBase`, `buildRedirectHtml`, `writeRedirectPages`, `clientRedirectTarget`, `pickAcceptLanguageLocale`.
- [x] Config `redirects` + validation + normalize (`config.ts`).
- [x] Emitter `redirects` trong `build.ts`.
- [x] `virtual:dommief/site` mang `redirects` (`siteModule.ts`, `types.ts`, `vite/sitePlugin.ts`).
- [x] Client redirect trước hydrate (`client/entry-client.tsx`).
- [x] Tests: `tests/redirects.test.ts`, `tests/config.test.ts` (redirects config).
- [x] Docs: README (redirect map), bỏ khỏi mục giới hạn.

## Deferred
- [ ] Search provider abstraction (Algolia/Meilisearch) — chờ evidence về index size/latency.
- [ ] Wildcard/prefix redirects — chờ evidence.
