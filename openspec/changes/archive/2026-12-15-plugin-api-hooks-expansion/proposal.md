# Proposal

## Why

Plugin host đã có modifyConfig/modifyRoutes/markdown/html hooks nhưng thiếu hai điểm mở rộng tự nhiên:
thêm Vite plugin và tinh chỉnh search index — cả hai đều đang phải fork core.

## What Changes

- **Đã implement** `addVitePlugins()`: plugin trả về Vite plugin (hoặc mảng, flatten), được thêm
  sau plugin built-in cho client build, SSR build và dev server.
- **Đã implement** `modifySearchDocuments(docs, { locale })`: chạy trước khi index mỗi locale,
  chain theo thứ tự đăng ký, `undefined` giữ nguyên; stats phản ánh số doc sau khi lọc.
- **Deferred**: hook mới khác (chỉ thêm khi có plugin thực tế cần).

## Capabilities

### New Capabilities
- `plugin-hooks`: hai hook additive mới.

### Modified Capabilities
- (none)

## Impact

- `packages/core/src/plugins.ts` (Hook mới + collect/apply), `build.ts`, `cli.ts`, `search.ts`.
- Tests: `tests/plugins-contract.test.ts` (thêm 3 case).
- Docs: `docs/plugins.md` (hook inventory + ví dụ), README feature list.
