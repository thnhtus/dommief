# Tasks

## Implemented
- [x] `PluginHookHost.addVitePlugins` + `collectVitePlugins()`; wire vào `build.ts` (client+SSR) và `cli.ts` (dev).
- [x] `PluginHookHost.modifySearchDocuments` + `applyModifySearchDocuments()`; wire trong `search.ts` (`hooks` optional).
- [x] Tests: `tests/plugins-contract.test.ts` (collect/flatten, chain theo locale, undefined giữ nguyên).
- [x] Docs: `docs/plugins.md` (hook inventory + ví dụ), README feature list.

## Deferred
- [ ] Hook mới khác (chờ plugin thực tế cần).
- [ ] Hook search cho dev server (tránh CPU mỗi request).
