# Proposal

## Why

Repo có 362 unit test pass nhưng coverage không đầy đủ: phân tích import-graph cho thấy chỉ 35/79 file nguồn được test chạm tới. Thiếu test ở theme-default slots/layouts, client components (Tabs, NotFound, DemoRegistry, entry-client/server), Vite plugins (site/routes/search-index), một số rehype/remark transformer và vài module tiện ích. Chưa có coverage tooling nên không đo được số %. Không có bằng chứng bug cụ thể nào từ các khoảng trống này, nên mục tiêu là lưới an toàn trước khi refactor thêm, không phải đóng bug.

## What Changes

- Thêm `@vitest/coverage-v8` và script `test:coverage` để đo coverage thật (line/branch) thay vì đánh giá bằng import-graph.
- Đặt ngưỡng coverage tối thiểu có ghi nhận baseline (không gate CI ở v0.1 vì CI là `workflow_dispatch`).
- Viết unit test trực tiếp cho các nhóm chưa có test:
  - theme-default: `Navbar`, `Sidebar`, `Toc`, `Footer`, `LangSwitch`, `Content`, `ColorSwitch`, `NotFound`; layouts `DocLayout`/`GlobalLayout`/`DemoLayout`.
  - client: `Tabs`, `NotFound`, `DemoRegistry`, `entry-client` (redirect + lang preference), `entry-server`.
  - Vite plugins: `sitePlugin`, `routesPlugin`, `searchIndexPlugin` (đặc biệt dev search middleware vừa sửa để chạy `modifySearchDocuments`).
  - markdown transformers: `rehype-slug`, `rehype-img`, `rehype-desc`, `rehype-text`, `remark-meta`, `rehype-demo`, `rehype-link` (hiện chỉ kiểm gián tiếp qua snapshot).
  - tiện ích: `utils/path`, `paths`, `log`, `i18n-parity`, `theme/index`.
- Thêm test cho file mới: `SandboxFrame` (đã có), prefix redirects, provider config.

## Capabilities

### New Capabilities
- `test-coverage`: cách repo đo và duy trì độ phủ unit test (coverage tooling, ngưỡng, nhóm bắt buộc có test trực tiếp).

### Modified Capabilities
- (none)

## Impact

- `package.json` (devDependency + script), `vitest.config.ts` (coverage config/ngưỡng).
- `tests/` (nhiều file mới), có thể cần fixture nhỏ cho plugin/theme test.
- Không đổi hành vi runtime; chỉ thêm test + tooling.
