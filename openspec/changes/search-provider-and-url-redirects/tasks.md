# Tasks

## Implemented — url-redirects
- [x] `packages/core/src/redirects.ts`: `withBase`, `buildRedirectHtml`, `writeRedirectPages`, `clientRedirectTarget`, `pickAcceptLanguageLocale`.
- [x] Config `redirects` + validation + normalize (`config.ts`).
- [x] Emitter `redirects` trong `build.ts`.
- [x] `virtual:dommief/site` mang `redirects` (`siteModule.ts`, `types.ts`, `vite/sitePlugin.ts`).
- [x] Client redirect trước hydrate (`client/entry-client.tsx`).
- [x] Tests: `tests/redirects.test.ts`, `tests/config.test.ts` (redirects config).
- [x] Docs: README (redirect map), bỏ khỏi mục giới hạn.
- [x] Wildcard/prefix redirects (`/old/*`): `matchRedirect` + `wildcardPrefix` trong `redirects.ts`, validation key `/*` (chỉ cuối key, không `/*` rỗng, đích không chứa `*`), client redirect dùng `matchRedirect`, build bỏ qua prefix kèm warning. Tests: `tests/redirects.test.ts`, `tests/config.test.ts`. Docs: README. (Implemented 2026-12-15 without adopter evidence, per user request.)

## Deferred
- [ ] Search provider abstraction (Algolia/Meilisearch) — chờ evidence về index size/latency.
