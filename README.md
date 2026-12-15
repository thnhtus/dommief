# dommief

Static site generator for documentation and demo sites, built on React, Vite, and Markdown. Aims to replace dumi for component libraries while staying a lightweight Vite-native docs/demo generator.

## Stack

- TypeScript, pnpm (Node >= 22)
- React 19, Vite 8, React Router 8
- unified/remark/rehype markdown pipeline, shiki, minisearch, zod

## Packages

- `packages/core` — core library, CLI, Vite plugins, markdown pipeline
- `packages/core/theme-default` — default theme (bundled in `dommief`)
- `examples/docs` — demo site

## Quick start

Install from npm (published as `dommief`):

```bash
npm install -D dommief
npx dommief dev      # dev server
npx dommief build    # production build + SSG
npx dommief preview  # preview
```

Or work from source:

```bash
pnpm install
pnpm -C packages/core build
npx dommief dev      # dev server
npx dommief build    # production build + SSG
npx dommief preview  # preview
```

Config file `dommief.config.ts`:

```ts
import { defineConfig } from 'dommief';
export default defineConfig({
  title: 'My Docs',
  base: '/',
  srcDir: 'docs',
  preset: 'docs', // 'docs' | 'library'
});
```

## Configuration

| Option | Default | Description |
|---|---|---|
| title | 'Dommief' | Site title |
| description | — | Meta description |
| base | '/' | Base URL path |
| outDir | 'dist' | Output directory |
| srcDir | 'docs' | Source docs directory |
| preset | 'docs' | 'docs' or 'library' (auto-scans src/) |
| library.demoDir | 'demo' | Demo folder name inside a component dir (library preset only) |
| library.api | 'off' | 'auto' injects the API table from the component entry (library preset only) |
| library.importName | — | Package name to alias to `src/index.ts`, so demos import from the package name (library preset only) |
| docDirs | — | Extra doc directories |
| forceKebabCase | true | Force kebab-case routes |
| locales | [{id:'en-US',name:'English'}] | i18n (base or suffix mode, mutually exclusive) |
| theme | 'dommief-theme-default' | Theme package (default is bundled) |
| themeConfig | {} | Theme config |
| ssg.concurrency | 4 | Prerender concurrency |
| ssg.exclude | [] | Skip prerender, still shell |
| ssg.noEmit | [] | No file emitted |
| cache | true | Cache md transforms by hash |
| linkCheck | true | Dead link check at build |
| dev.port | 5173 | Dev server port |
| sitemap | false | false or {hostname, exclude} |
| robots | auto | Write robots.txt |
| markdown.shiki | github themes | Shiki themes or false |
| markdown.lineNumbers | false | Line numbers |
| search.enabled | true | Client search index |
| search.provider | local | `local` (MiniSearch) or an external provider: `algolia` / `meilisearch` |
| search.options | {} | Public provider options (`appId`/`apiKey`/`index` or `host`/`apiKey`/`index`) — never an admin key |
| redirects | {} | Redirect map: `{ '/old': '/new' }` (relative to `base`); a key ending in `/*` is a prefix redirect |
| build.chunking | 'vendor' | `'vendor'` tách react/router/search thành chunk riêng; `'off'` = một entry chunk |
| build.chunkGroups | {} | package name → tên chunk, đè lên nhóm mặc định (vd `{ heavy: ['chart.js'] }`) |
| i18n.acceptLanguageRedirect | false | Redirect lần đầu theo `navigator.languages` (opt-in) |
| plugins | [] | Plugin array |

## CLI

- `dommief dev` — dev server + HMR
- `dommief build` — production build + prerender
- `dommief preview` — preview built site

Flags: `--base`, `--outDir`, `--no-cache`, `--no-link-check`, `--config <path>`, `--report <file>` (ghi build report JSON: timings + cache stats, đường dẫn tương đối).

## Features

- Filesystem routing
- Live demos via `<code src="./Button.tsx" />` (optional `title` heading, real file source shown by "View code")
- Opt-in iframe sandbox for demos/playgrounds: `<SandboxFrame html="…" />` (default `sandbox="allow-scripts"`, no `allow-same-origin`)
- API table via `<API src="./Foo.tsx"/>` (cached by file hash) or `library.api: 'auto'`
- Library preset: component-folder routing, auto API, package-name alias
- Theme override via `.dommief/theme/**`
- i18n (base/suffix modes)
- Client-side search (minisearch, or an external provider: `search.provider`)
- Redirect map (build-time HTML redirects + client redirect in dev)
- Monorepo doc aggregation via `discoverDocDirs()` (opt-in, no implicit globbing); `{ namespace: true }` prefixes each package's routes by package name so same-named pages don't collide
- Plugin hooks: `addVitePlugins`, `modifySearchDocuments` (see `docs/plugins.md`)
- Pluralization in theme messages (`key_one` / `key_other`, via `Intl.PluralRules`)
- SSG with SSR safety guard
- Sitemap & robots.txt
- Link checking
- Content-hash build cache

## Library preset

`preset: 'library'` dogfoods a component library from its source folder. Each component lives in its own folder and gets its own route:

```
```text
src/
  button/
    Button.tsx          ← entry (index.tsx, index.ts, <folder>.tsx, <folder>.ts)
    index.md            ← page: route /button
    demo/
      basic.tsx         ← imported as a demo by <code src="./demo/basic.tsx" />
  index.ts              ← public entry, exported by the package
```
```

```ts
import { defineConfig } from 'dommief';
export default defineConfig({
  preset: 'library',
  library: {
    demoDir: 'demo',
    api: 'auto',
    importName: 'acme-ui',
  },
});
```

- `library.api: 'auto'` — a page placed directly in a component folder gets the API table from its entry, no `<API>` tag needed. Pages outside a component folder (e.g. a guide) are skipped silently.
- `library.importName` — aliases `<importName>` to `src/index.ts`, so demos import from the package name (`import { Button } from 'acme-ui'`). The alias only applies to the library preset and to this folder; it does not resolve other workspace packages.
- `<code src="./demo/basic.tsx" title="Basic" />` — demo source is read from the file (relative to the page), so "View code" shows the real code.
- Demo toolbar labels ("View code", "Copy") are hardcoded in the client runtime and are not translated yet.
- Workspace limitation: only the component-library folder itself is scanned; a monorepo `packages/*/src` layout is not aggregated into one site (DM-924 assumption).

See `examples/library` for a complete dogfood site and `docs/library-preset.md` for the full option list.

## Đa ngôn ngữ (i18n)

`locales` chọn **base mode** hoặc **suffix mode** (không trộn):

```ts
// base mode — mỗi locale một prefix path
locales: [
  { id: 'en-US', name: 'English' },          // base '/', suffix ''
  { id: 'vi-VN', name: 'Tiếng Việt', base: '/vi-VN/' },
]

// suffix mode — mỗi locale không-default thêm hậu tố vào slug
locales: [
  { id: 'en-US', name: 'English', suffix: '' },
  { id: 'vi-VN', name: 'Tiếng Việt', suffix: '.vi-VN' },
]
```

Quy tắc file dịch: đặt `<tên>.<localeId>.md` cạnh file gốc (`getStarted.vi-VN.md` cạnh `getStarted.md`). File không có hậu tố là bản mặc định.

### hreflang & sitemap

Cần `sitemap.hostname` để build có thể viết `<link rel="alternate" hreflang="…">` và `x-default` (URL tuyệt đối):

```ts
sitemap: { hostname: 'https://docs.example.com' },
```

Sitemap sinh thêm `<xhtml:link rel="alternate" …>` cho mọi trang có nhiều bản dịch; trang chỉ có 1 ngôn ngữ giữ nguyên XML cũ.

### Translations of UI strings

Cấu hình theme `locales/<localeId>.json` (mảng nested objects không cần, key phẳng: `search.placeholder`, `search.count`, `locale.switch`, `skipToContent`, `colorSwitch.*`).

Ưu tiên: `dommief-theme-default/locales/*.json` < theme package đang dùng < `.dommief/theme/locales/<id>.json` (cục bộ, thắng mọi thứ). Thiếu key ở một locale thì rơi về `en-US`, không hiển thị key thô. `.dommief/theme/locales/vi-VN.json` chỉ cần đặt key muốn đổi.

### Language switcher

Navbar tự hiện link sang bản dịch của trang (nếu có), ngược lại link về trang chủ của locale đó; site 1 locale không render gì. Override bằng `.dommief/theme/slots/LangSwitch.tsx`.

### Parity giữa các ngôn ngữ

```ts
i18n: {
  requireParity: true,          // build throw code i18n_parity khi thiếu bản dịch
  allowSingleLocale: ['/reference/**'],  // key cố ý chỉ một locale (API ref…)
},
```

Mặc định chỉ cảnh báo (gom nhóm: `Missing translations for N keys`). Trang thiếu bản dịch → route đó không được tạo, không có nội dung fallback.

### Pluralization

Theme messages có thể khai biến thể số nhiều theo hậu tố ICU: `key_one`, `key_other`, `key_zero`, `key_few`, `key_many`.
`t(key, { count })` (hoặc `{ n }`) chọn biến thể bằng `Intl.PluralRules(locale)`; thiếu biến thể → dùng `key` gốc.

```json
{ "search.count_one": "{n} result", "search.count_other": "{n} results" }
```

`{count}` và `{n}` được thay tương đương.

### Redirect lần đầu theo ngôn ngữ (opt-in)

```ts
i18n: { acceptLanguageRedirect: true },
```

Chỉ chạy khi visitor chưa tự chọn ngôn ngữ (localStorage `dommief:lang`) và đang ở locale mặc định; chọn locale theo
tiền tố `navigator.languages` khớp locale có `base` riêng. Bấm vào link ngôn ngữ (có `hreflang`) sẽ ghi nhớ lựa chọn.

Slug translation (opt-in) dịch segment của URL theo locale trong khi canonical/hreflang vẫn trỏ đúng bản dịch:

```ts
i18n: { slugTranslations: { 'vi-VN': { guide: 'huong-dan' } } },
```

### Redirect map (URL migration)

```ts
redirects: { '/guide/getting-started': '/docs/get-started', '/old': '/new' },
```

Build phát `dist/<old>/index.html` chứa `<meta http-equiv="refresh">` + canonical + `noindex` + script
(giữ `?query`/`#hash`), để static host không trả 404 cho link cũ. Ở dev, client tự `location.replace` trước khi hydrate.
Path trùng route thật bị bỏ qua kèm warning; redirect trỏ về chính nó bị từ chối lúc validate config.

Prefix redirect dùng key kết thúc bằng `/*`: phần còn lại của path được nối vào đích, exact key luôn thắng prefix
(và prefix dài nhất thắng trong các prefix):

```ts
redirects: { '/old/*': '/new', '/old/special': '/elsewhere' },
// /old/a/b → /new/a/b, /old/special → /elsewhere
```

Prefix redirect không biết trước path con nào sẽ bị request nên chỉ áp dụng ở client (dev/SPA fallback); build
không phát file tĩnh cho chúng và log warning.

### Search provider (Algolia/Meilisearch)

Mặc định search chạy local (MiniSearch trong worker). Để dùng search engine ngoài:

```ts
search: {
  provider: 'algolia',
  options: { appId: 'XXXX', apiKey: 'search-only-key', index: 'docs' },
},
// hoặc meilisearch: { host: 'https://search.example.com', apiKey: 'search-key', index: 'docs' }
```

Provider ngoài chỉ gọi API search phía client bằng public/search-only key trong `options` — không bao giờ đặt
admin key vào config (admin key chỉ dùng khi upload index ở bước deploy). Với provider ngoài, build không sinh
`search-index/*.json` local nữa; hit được map về cùng shape `SearchHit` (routeId/path/pageTitle/…/value/highlight).
Fail-open như search local: lỗi mạng/provider trả `{ hits: [], error }` thay vì crash UI.

### Giới hạn

- Google Fonts: chỉ dùng subset nếu riêng theme chọn.

## Theme override

Create `.dommief/theme/slots/<Name>/index.tsx` or `.dommief/theme/layouts/<Name>.tsx` to override default theme components. A theme can also ship a `plugin.ts`; the full theme contract (slots, layouts, locales, component data, plugin hooks) is in [docs/theme-api.md](docs/theme-api.md).

## Presets

- `docs` — standard docs site
- `library` — auto-scans `src/` for component demos

## Public API & stability

The public surface is the three entry points `dommief`, `dommief/theme-api` and `dommief/client`.
Everything else under `packages/core/src` is internal.

- Removing or renaming an export is a **breaking** change (major, or minor while the package is `0.x`, with a migration note).
- Additions are minor; fixes without API changes are patch.
- Deprecations use `@deprecated` JSDoc and stay for at least one minor release.

The policy, the full rules and the deprecation flow are in
[ADR 0001](docs/adr/0001-public-api-stability.md); the exported names are recorded and tested in
`tests/api-surface.test.ts`.

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm test:coverage   # V8 coverage (core src + theme-default), text + json-summary
pnpm build
pnpm check:dist      # sau `pnpm -C packages/core build`: entry non-empty, export public, CLI chạy
pnpm lint
```

Coverage baseline (2026-12-15, `vitest run --coverage`): **81.6% lines / 66.7% branches** before the per-module test additions of change `test-coverage`; the enforced thresholds in `vitest.config.ts` are intentionally set below that baseline. `coverage/` is gitignored.

## License

MIT
