# Issue verification & closure receipt — close-v040-v050-tracking-issues

**Date:** 2026-12-12
**Method:** Mỗi acceptance criterion của #116–#134 được verify trên HEAD bằng lệnh/đọc file đặt tên trong proposal/design; chỉ đóng sau khi check pass. Đóng qua GitHub API với comment receipt `closes:` + `verified by:`; epic đóng sau khi toàn bộ con đã closed; discovery #131–#134 đóng kiểu **deferred**, không phải done.

## Gate evidence (chạy trên cây làm việc hiện tại)

- `pnpm typecheck` — exit 0.
- `pnpm lint` (`eslint .`) — exit 0.
- `pnpm test` (`vitest run`) — **305 passed / 50 files**, exit 0 (lần chạy lại sạch; xem ghi chú flake bên dưới).
- `pnpm test:e2e` (`playwright test`) — **29 passed**, exit 0 (sau khi xoá cache build cũ; xem ghi chú).
- `node scripts/smoke-tarball.mjs` — `[smoke] OK: tarball installs, exports resolve, and dommief build works`, exit 0.
- `node --check scripts/smoke-tarball.mjs` — syntax OK. (`bash -n` trong task 2.5 là không phù hợp với file `.mjs` — `bash -n` parse nhầm JavaScript; dùng `node --check`.)

## Bằng chứng theo issue

| Issue | DM | Evidence (file / commit / test) | Verify command | State |
| --- | --- | --- | --- | --- |
| #119 | DM-930 | `docs/demo-card.md` (rendering/title/source/error/SSR) + fixture `tests/demo-card.test.ts`; commits `2abb3a5`, `229db9b` | `pnpm vitest run tests/demo-card.test.ts` | closed |
| #120 | DM-931 | `DemoCard` export `packages/core/src/client/Demo.tsx:92`; transform `hName: 'DemoCard'` tại `packages/core/src/markdown/remark-container.ts:49` (HEAD); `tests/demo-card.test.ts`; `229db9b` | `pnpm vitest run tests/demo-card.test.ts` | closed |
| #121 | DM-932 | key `demo.viewCode/hideCode/copy` trong `theme-default/locales/{en-US,vi-VN}.json`; nhãn qua `useSiteData()` + `label()` fallback `packages/core/src/client/Demo.tsx:30`; `2abb3a5`, `c9a375d` | `pnpm vitest run tests/demo-card.test.ts tests/theme-i18n.test.ts` | closed |
| #122 | DM-933 | `examples/library/src/button/index.md` dogfood `<DemoCard>`; `e2e/library.spec.ts:33` assert card + 2 demo; `229db9b` | `pnpm test:e2e` (29 passed) | closed |
| #123 | DM-934 | `docs/plugins.md` hook inventory khớp 6 hook trên `PluginHookHost` (`packages/core/src/plugins.ts:52-57`: modifyConfig, modifyRoutes, addRemarkPlugins, addRehypePlugins, addHtmlHeadTags, onBuildEnd) + `setup`; `tests/plugins-contract.test.ts`; `e62669b` | `pnpm vitest run tests/plugins-contract.test.ts` | closed |
| #124 | DM-935 | `docs/plugins.md` example import `defineConfig, definePlugin` từ `dommief`, shape `plugins: [...]` hợp lệ (`defineConfig` `config.ts:117`, `plugins` key `config.ts:106`, `definePlugin` `plugins.ts:129`); `e62669b` | `pnpm typecheck` | closed |
| #125 | DM-936 | `tests/plugins-contract.test.ts`: ordering + modifyRoutes/modifyConfig chaining, route invariants (undefined giữ giá trị; additive hooks), error context (`plugin_setup_async` DommiefError mang tên plugin + code); `tests/plugins-theme.test.ts` setup+onBuildEnd; `e62669b`. Change này thêm 1 case error-context explicit. | `pnpm vitest run tests/plugins-contract.test.ts tests/plugins-theme.test.ts` (8 passed) | closed |
| #126 | DM-941 | `ui.navbar.main`/`ui.sidebar.title`/`ui.toc.label` + `demo.*` trong cả 2 locale; `Navbar.tsx`, `Sidebar.tsx`, `Toc.tsx` dùng `useT()`; `c9a375d` | `pnpm vitest run tests/theme-i18n.test.ts` | closed |
| #127 | DM-942 | `SEARCH_FIELDS = ['value']` (`packages/core/src/search-config.ts:44`); dedupe một title doc/section bằng `seenSections` (`packages/core/src/search.ts:70,89`); `1347c81` | `pnpm vitest run tests/search-index.test.ts` | closed |
| #128 | DM-943 | `dommief build --report <file>` opt-in (`packages/core/src/cli.ts:39` option, `:48` `writeBuildReport` chỉ khi có flag); `tests/build-report.test.ts`; `e62669b` | `pnpm vitest run tests/build-report.test.ts` | closed |
| #129 | DM-944 | `scripts/smoke-tarball.mjs` pack + cài consumer sạch + resolve exports + build; CI step `.github/workflows/ci.yml:31`; `c9a375d` | `node scripts/smoke-tarball.mjs` | closed |
| #130 | DM-940 | `.github/workflows/ci.yml` chỉ `workflow_dispatch`, có `concurrency`, build docs (`:30`) + tarball smoke (`:31`), core build `:29`; `c9a375d` | đọc `ci.yml`; `node --check` | closed |
| #131 | DM-937 | `docs/discovery/README.md` mục DM-937 — **defer**, chưa có adopter evidence | grep DM-937 | closed (deferred) |
| #132 | DM-938 | `docs/discovery/README.md` mục DM-938 — **defer**, không monorepo aggregator khi chưa có cross-repo demand | grep DM-938 | closed (deferred) |
| #133 | DM-939 | `docs/discovery/README.md` mục DM-939 — **defer**, không auto-route khi thiếu adopter signal | grep DM-939 | closed (deferred) |
| #134 | DM-945 | `docs/discovery/README.md` mục DM-945 — **defer** (ghi mới trong change này): route migration / inbound links / search-scale chờ adopter evidence | grep DM-945 | closed (deferred) |
| #116 | Epic v0.4.0 | Con #119,#120,#121,#122,#126,#129,#130 đã closed; receipt comment trên từng issue | API GET states | closed |
| #117 | Epic v0.5.0 | Con #123,#124,#125,#127,#128 đã closed | API GET states | closed |
| #118 | Epic backlog | Con #131,#132,#133,#134 closed kiểu deferred; quyết định trong `docs/discovery/README.md` | API GET states | closed (deferred) |

Xác nhận cuối qua API: toàn bộ #116–#134 `state=closed` (epic `state_reason=completed`); không còn issue mở nào trong khoảng 116–134.

## Ghi chú môi trường / phát sinh khi verify

- **Stale build cache (không phải bug code):** lần `pnpm test:e2e` đầu tiên fail 1 test (`library /button render DemoCard nhóm demos`, chỉ thấy 1 `.dommief-demo` thay vì 2). Chẩn đoán: `examples/library/.dommief/cache` (từ bản build cũ trước self-closing fix) không invalidate khi transformer đổi, nên build SSG dùng lại kết quả cũ. Transform trực tiếp trên source (`transformMarkdown` qua vitest) cho đúng 2 DomDemo; xoá các artifact tái sinh được đã gitignore `examples/library/dist` + `examples/library/.dommief` và build lạnh lại cho 2 demo + Size. Sau đó `pnpm test:e2e` = 29/29. Khuyến nghị riêng (ngoài scope change này): cache key nên gồm version/hash của core transformer để tránh stale cache khi nâng cấp trong monorepo dev.
- **Flaky timing test:** lần chạy full gate đầu có 1 fail `tests/hydrate-ssr.test.tsx` ("unpreloaded route ... expected ... to contain 'X-PAGE'"). Test không đụng markdown/DemoCard; isolated chạy 4/4 pass ×2, full suite chạy lại 305/305. Đây là đợi `setTimeout(30ms)` cho lazy preload/hydrate dưới tải parallel, không phải regression của change.
- **WIP không liên quan được loại khỏi commit:** `packages/core/src/markdown/remark-container.ts` đang có sửa đổi chưa commit trong working tree (`hName: 'DemoCard'` → `hName: 'section'` + `className`), nhiều khả năng là experiment dở từ phiên 2026-12-10 (đổi này làm mất title/description hiển thị của card ở đường dẫn fence `:::demo-card`, và không phải nguyên nhân lỗi e2e — nguyên nhân là cache). Change close-out **không revert cũng không commit** sửa đổi đó; để nguyên cho owner quyết định (hoàn thiện hoặc bỏ). `.pi/taste/taste/taste.md` cũng được loại khỏi commit theo standing preference (agent memory, không commit).
