# Proposal

## Why

Khi site đổi URL, link cũ chết. Adopter cần một redirect map khai báo, không cần server runtime.
Phần search provider abstraction chưa có evidence scale nên giữ deferred.

## What Changes

- **Đã implement** `redirects: { '/old': '/new' }` (path tương đối `base`):
  - validate: bắt đầu bằng `/`, không trỏ về chính nó (sau khi bỏ `/` cuối);
  - build: phát `outDir/<from>/index.html` với meta refresh + canonical + `noindex` + script giữ query/hash;
  - bỏ qua kèm warning khi đụng route thật hoặc đích không phải route đã prerender;
  - dev/SPA fallback: client `location.replace` trước hydrate.
- **Deferred** search provider abstraction (Algolia/Meilisearch) — chờ evidence scale.

## Capabilities

### New Capabilities
- `url-redirects`: declarative redirect map + build/dev output.

### Modified Capabilities
- (none)

## Impact

- `packages/core/src/redirects.ts` (mới), `config.ts`, `build.ts` (emitter), `siteModule.ts`, `types.ts`,
  `vite/sitePlugin.ts`, `client/entry-client.tsx`.
- Tests: `tests/redirects.test.ts`, `tests/config.test.ts`.
- Docs: `README.md` (redirect map).
