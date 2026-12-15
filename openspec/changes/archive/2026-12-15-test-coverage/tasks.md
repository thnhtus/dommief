# Tasks

## 1. Coverage tooling
- [x] 1.1 Thêm `@vitest/coverage-v8` (devDependency khớp vitest 5) + script `test:coverage`.
- [x] 1.2 Cấu hình coverage trong `vitest.config.ts`: include core source set, exclude `dist`/`*.d.ts`/`tests`/`examples`/`e2e`, reporter text+json-summary.
- [x] 1.3 Chạy coverage, ghi baseline (line/branch) vào README hoặc `docs/`, đặt threshold theo baseline.

## 2. Theme-default slots + layouts
- [x] 2.1 `Navbar`, `Sidebar`, `Toc` (render + i18n labels + active link).
- [x] 2.2 `Footer`, `LangSwitch` (đổi locale, ghi preference), `Content`.
- [x] 2.3 `ColorSwitch` (dark/light/system + persistence), `NotFound` (404 slot).
- [x] 2.4 Layouts `DocLayout`, `GlobalLayout`, `DemoLayout` render đúng slot con.

## 3. Client modules
- [x] 3.1 `Tabs` (keyboard nav, ARIA, active panel).
- [x] 3.2 `NotFound` (client) và `DemoRegistry` (register/get, id trùng).
- [x] 3.3 `entry-client`: unit test các hàm đã export trong JSDOM — `stripBase`, `shouldIntercept` (modifier/button/target/download/origin/hash-only), `normalizeTrailingSlash`; phần hydrate thật để e2e (`e2e/`).
- [x] 3.4 `entry-server`: `render(url)` trả string trong Node cho route fixture, qua SSR bundle thật (`tests/entry-server.test.ts`): trang chủ, trang lồng, và lỗi không làm hỏng lần gọi sau (ssr guard gỡ trong finally).

## 4. Vite plugins
- [x] 4.1 `sitePlugin`: `load` virtual:dommief/site + invalidate khi config đổi.
- [x] 4.2 `routesPlugin`: `load` virtual:dommief/routes.
- [x] 4.3 `searchIndexPlugin`: `load` manifest (enabled/disabled/provider ngoài) + dev middleware phục vụ `search-index/<locale>.json` và chạy `modifySearchDocuments`.

## 5. Markdown transformers (trực tiếp, không chỉ snapshot)
- [x] 5.1 `rehype-slug`, `rehype-img`, `rehype-desc`, `rehype-text`.
- [x] 5.2 `remark-meta`, `rehype-demo`, `rehype-link`.

## 6. Utilities
- [x] 6.1 `utils/path`, `paths`, `log`, `i18n-parity`, `theme/index`.

## 7. Validation
- [x] 7.1 `npx tsc --noEmit`, `pnpm lint`, `pnpm test` (415 tests / 61 files), `pnpm test:coverage` (81.66% lines / 68.47% branches) pass và coverage ≥ threshold.
- [x] 7.2 Danh sách module còn thiếu test trực tiếp + lý do + chỗ phủ thay thế:

| Module | Lý do không có unit test trực tiếp | Phủ thay thế |
|---|---|---|
| `cli.ts` | Entry CLI: parse argv + spawn build/dev, gần như toàn bộ là wiring I/O | `build-e2e.test.ts` chạy CLI thật qua `dist/cli.js` |
| `client/entry-client.tsx` | Entry browser thật (start/hydrate); logic thuần đã tách sang `entry-logic.ts` và có test | `e2e/` Playwright (hydrate, base path, i18n) + `tests/client-modules.test.tsx` cho logic |
| `client/entry-server.tsx` | Cần `virtual:dommief/*` resolve bởi Vite plugin thật | SSG build test (`build-e2e`, `hydrate-ssr.test.tsx`) |
| `client/search-worker.ts` | Plumbing `self.onmessage` chỉ chạy trong dedicated worker | `search-worker.test.ts` test `SearchCore` cùng logic; `search-worker-bundle.test.ts` bundle thật |
| `client/Api.tsx` | Component docgen API render từ AST sinh lúc build | `auto-api.test.ts` (sinh API table) + markdown snapshot |
| `build.ts` (18.8%) | Orchestrator: phần lớn đường dẫn chỉ chạy qua build thật với fixture đầy đủ | `build-e2e`, `cache-build`, `build-report`, `ssr-safety-build`, `link-check-build` |
| `client/ClientOnly.tsx` (25%) | Nhánh SSR/hydrate phụ thuộc môi trường trình duyệt | `hydrate-ssr.test.tsx` |
| `markdown/rehype-api.ts` (31%) | Đọc component file thật cho docgen | `auto-api.test.ts` |
| `prefers-color.ts` (60%) | Inline boot script chạy trước React trong `<head>` | `theme/dark-mode.test.ts` (assert HTML tĩnh) + e2e |
| `vite/plugin.ts` (66%) | Plugin tổng hợp wiring alias/transform trong dev server thật | `dev-server.test.ts` + e2e |
