# Changelog

## 0.5.0

Mở rộng kiến trúc trích xuất API component theo hướng extractor/plugin, thêm adapter cho Vue 3 SFC và Web Components (Custom Elements Manifest); không thay đổi output React hiện có, không có breaking change (theo ADR 0001 + quy ước 0.x: feature mới → minor).

### Trích xuất API đa framework (L1)
- **Extractor host + plugin hook**: registry `ApiExtractor` định tuyến theo loại file và hook `addApiExtractors()` cho plugin đóng góp bộ trích xuất metadata component; thứ tự đăng ký, `undefined`/empty giữ danh sách built-in (cùng ngữ nghĩa các hook khác). Logic `react-docgen-typescript` được tách từ `rehype-api.ts` thành extractor React/TS built-in — hành vi, cache, watch file, warning và bảng props `<API>` giữ nguyên.
- **Vue 3 SFC**: adapter `vue-docgen-api` qua peer dependency tùy chọn (`vue-docgen-api`, nạp lười bằng `createRequire`); chỉ tải khi gặp nguồn `.vue`, thiếu dependency cho cảnh báo cài đặt hành động được, không ảnh hưởng build React. Parse SFC sâu cần toolchain Vue đầy đủ; test hợp đồng/routing/warn chạy trong CI, integration trong dự án Vue là follow-up.
- **Web Components**: extractor đọc Custom Elements Manifest (`custom-elements.json` / `*.cem.json`, định dạng `custom-elements-manifest`) — JSON thuần, không chạy analyzer, không thêm dependency runtime; ánh xạ attributes/fields, events, slots, CSS custom properties/parts vào bảng props; thuộc tính `element` trên `<API src="..." element="my-button">` chọn một thành phần trong manifest nhiều thành phần (không phân biệt hoa thường, cảnh báo kèm danh sách tag nếu chọn sai); không selector thì render tất cả entry.

### Cải tiến sau 0.4.0
- Chẩn đoán lý do cache-miss trong build report (`--report`) và log verbose; dọn comment/tài liệu; ghi các quyết định hoãn qua ADR (auto-route/nav, sandbox runtime, phạm vi framework).
- Đồng bộ/archive OpenSpec và backfill spec; test bao phủ extractor registry, hook plugin, cảnh báo adapter tùy chọn và CEM.

### Tài liệu & quyết định phạm vi
- ADR 0004: phân lớp hỗ trợ framework — L0 docs tĩnh universal; L1 metadata qua host mở (React built-in, Vue optional, CEM/Web Components; Angular/Svelte/RN là adapter tương lai); L2 playground/runtime đa framework tiếp tục hoãn (ADR 0003, `library-preset.md`); `SandboxFrame` vẫn là iframe HTML tĩnh.
- Ghi chú nghiên cứu ngành về tài liệu component đa framework + mục `docs/plugins.md` cho extractor/CEM.

### Giới hạn / còn defer
- Playground/live runtime cho Vue/Angular/Svelte/React Native không được cung cấp; RN không chạy trong iframe web (hướng thực tế là Expo Snack/device). Adapter Angular/Svelte/RN và CEM integration sâu là thay đổi riêng theo nhu cầu/evidence.
- Publish: thủ công qua `workflow_dispatch` **Publish** (`publish.yml`); workflow bỏ qua nếu version đã tồn tại trên npm.

## 0.4.0

Bản mở rộng sau library preset (DM-930…DM-945). Không xoá/bỏ export public nào (có snapshot test `tests/api-surface.test.ts` + ADR 0001); `preset: 'docs'` giữ nguyên hành vi. 57 commit từ v0.3.0.

### Redirect & search
- **URL redirects**: config `redirects` map `{ '/old': '/new' }`, hỗ trợ prefix/wildcard `/old/*` (key chính xác thắng, prefix dài nhất, phần còn lại nối vào đích); phát HTML redirect lúc build + redirect phía client; opt-in `i18n.acceptLanguageRedirect` tự chuyển theo `navigator.languages`.
- **Search provider**: `search.provider` = `local` (MiniSearch mặc định) | `algolia` | `meilisearch`, `search.options` chỉ nhận public/search-only key; provider ngoài không tạo local index/Worker và fail-open `{ hits: [], error }`. Fix: `sitePlugin` trước đây chỉ truyền `search.enabled`, làm mất `provider`/`options` nên provider ngoài không bao giờ chạy ở runtime.

### i18n
- Plural-aware theme messages (`key_one`/`key_other`, `Intl.PluralRules`), fallback tiếng Anh khi thiếu key.
- Opt-in `i18n.slugTranslations` dịch slug theo từng segment; alternates/canonical/hreflang gom theo `keyPath` gốc chưa dịch.
- Nhãn aria của navbar/sidebar/TOC và tiêu đề TOC lấy từ theme locale (DM-941).

### Monorepo, plugin & theme
- `docDirs` nhận `{ dir, prefix }`; `discoverDocDirs({ namespace: true })` tự quét package và gắn prefix theo tên; `scanRoutes` ghép prefix vào id/path, hết route trùng cross-package.
- Plugin hooks: `addVitePlugins`, `modifySearchDocuments`; dev search middleware giờ chạy `modifySearchDocuments` (trước chỉ build mới chạy).
- **Theme plugin**: `plugin.ts` trong theme (thứ tự local `.dommief/theme` → theme package → default) được load và đăng ký cùng host với `config.plugins`; fix local theme trước đây bị hard-code `plugin: null` nên không bao giờ được quét. `dommiefPlugin({ mode: 'dev' | 'preview' | 'all' })`; SPA fallback dùng chung giữa `dommief preview` và plugin. Hợp đồng theme API ghi trong `docs/theme-api.md`.

### Composition primitives
- `DemoCard`: nhóm nhiều demo trong một card có tiêu đề/mô tả (composition wrapper, không iframe/sandbox).
- `SandboxFrame` opt-in: iframe `sandbox="allow-scripts"` mặc định, không `allow-same-origin`; export từ `dommief/client`.

### Build, CI & chất lượng
- Vendor chunk splitting: `build.chunking` (`vendor` mặc định | `off`) + `build.chunkGroups` (package → tên chunk, đè nhóm `react`/`router`/`search`); log size từng chunk (DM-938).
- `--report <file>` ghi build report JSON (timings/cache); tarball smoke test cài package vào consumer sạch; `pnpm check:dist` verify entry/export/CLI sau build; CI giữ `workflow_dispatch` + concurrency.
- Test coverage: 448 unit tests / 68 file (từ 362/56), 81.7% lines / 68.5% branches; snapshot test cho public API surface; ADR 0001 về semver/deprecation. Playwright e2e 29/29.

### Giới hạn / còn defer
- Auto-route zero-config là đường opt-in qua `discoverDocDirs`; nav/sidebar vẫn explicit.
- `SandboxFrame` là primitive, chưa có live editor/provisioning (DM-935).
- DM-934 (tách workspace), DM-937/939/945 (discovery/khảo sát) tiếp tục defer chờ adopter evidence — xem `docs/discovery/README.md`.

Publish: thủ công qua `workflow_dispatch` **Publish** (`publish.yml`); workflow bỏ qua nếu version đã tồn tại trên npm.

## 0.3.0

Library preset hoàn chỉnh (epic DM-920). Không breaking; chỉ thêm config tuỳ chọn, `preset: 'docs'` giữ nguyên hành vi.

- **`library` config** (DM-921): `library.demoDir` (default `'demo'`), `library.api` (`'off' | 'auto'`), `library.importName`. Khai `library.*` với `preset: 'docs'` → cảnh báo, bỏ qua. Thêm `scanComponents()`/`findComponentEntry()` để đọc manifest component.
- **Demo source thật** (DM-922): `<code src="./demo/basic.tsx" />` đọc source từ file (relative theo trang), thêm prop `title` render heading; file thiếu → cảnh báo `demo_src_missing`, không fail build.
- **Auto API** (DM-923): `library.api: 'auto'` tự chèn bảng props từ entry cho trang nằm trực tiếp trong thư mục component; trang doc thường bị bỏ qua im lặng; docgen lỗi cảnh báo một lần mỗi entry.
- **Alias package name** (DM-924): `library.importName` alias tên package → `src/index.ts` để demo `import { Button } from 'acme-ui'`; áp dụng ở config Vite và khi dev server resolve lại alias.
- **Fix**: "View code" của `<code src>` trước đây rỗng vì client không nhận source; giờ source đi kèm demo metadata.
- **Dogfood + E2E** (DM-925): `examples/library` (`acme-ui`) với 2 locale suffix mode, `e2e/library.spec.ts` chạy trên port 4320.
- **Docs** (DM-926): README (bảng config + mục Library preset), `docs/library-preset.md`, `docs/library-plan.md`, và `examples/library` làm ví dụ chạy được.

Giới hạn: không auto-route khi thiếu `.md`, không iframe/playground, không gom monorepo `packages/*/src`, nhãn nút demo chưa dịch, chưa có `<DemoCard>`.

Release ready — publish via `workflow_dispatch` on `publish.yml`.

## 0.2.0

i18n end-to-end (epic DM-900). No breaking changes; new optional config only.

- **Route alternates** (DM-910): every route knows its translations (`route.alternates`), available in `virtual:dommief/site`.
- **hreflang** (DM-911): `<link rel="alternate" hreflang>` + `x-default` in `<head>` when `sitemap.hostname` is set.
- **Sitemap alternates** (DM-912): `<xhtml:link>` per URL; single-locale output unchanged byte-for-byte.
- **Theme UI strings** (DM-913): `useT()` / `useLocale()` in `dommief/theme-api`; theme `locales/*.json`, override via `.dommief/theme/locales/<id>.json`, missing keys fall back to `en-US`. Default strings are now English for `en-US`.
- **Language switcher** (DM-914): `LangSwitch` slot in Navbar (multi-locale sites only).
- **Locale-aware links** (DM-915): `[x](./other.md)` in a translated page points to the same-locale translation when it exists.
- **Parity check** (DM-916): grouped missing-translation warning; `i18n.requireParity` fails the build (`i18n_parity`), `i18n.allowSingleLocale` exempts patterns.
- **Fix**: build-time search index is now split per locale (previously everything went to the first locale).
- E2E coverage for i18n (DM-917); docs in README and `examples/docs/docs/guide/i18n.md` (DM-918).

Limits: no `Accept-Language` redirect, no slug translation, no pluralization.

Release ready — publish via `workflow_dispatch` on `publish.yml`.
