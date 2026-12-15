# Tasks

## Implemented
- [x] `PluginHookHost.addVitePlugins` + `collectVitePlugins()`; wire vào `build.ts` (client+SSR) và `cli.ts` (dev).
- [x] `PluginHookHost.modifySearchDocuments` + `applyModifySearchDocuments()`; wire trong `search.ts` (`hooks` optional).
- [x] Tests: `tests/plugins-contract.test.ts` (collect/flatten, chain theo locale, undefined giữ nguyên).
- [x] Docs: `docs/plugins.md` (hook inventory + ví dụ), README feature list.
- [x] Hook search cho dev server: dev search middleware (`vite/searchIndexPlugin.ts`) giờ truyền `hooks: state.host()` nên `modifySearchDocuments` chạy giống build. Docs cập nhật "build and dev server".
- [x] Hook mới khác: de-scope (không có plugin thực tế cần) — thêm hook khi có request cụ thể, không phải task treo.
