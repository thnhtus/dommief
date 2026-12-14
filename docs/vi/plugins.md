# Plugins

Plugin của Dommief là object “thuần” (hoặc một setup function) được đăng ký thông qua `plugins` trong `dommief.config.ts`. Các hook chạy theo thứ tự **registration order** và theo kiểu đồng bộ để đăng ký.

```ts
import { defineConfig, definePlugin } from 'dommief';

const banner = definePlugin({
  name: 'banner',
  addHtmlHeadTags: () => '<meta name="x-banner" content="1">',
  modifyRoutes: (routes) => routes.filter((r) => r.path !== '/draft'),
});

export default defineConfig({ plugins: [banner] });
```

## Danh mục hook

| Hook | Input | Output | Thời điểm chạy |
| --- | --- | --- | --- |
| `setup(host)` | `PluginHookHost` | — | lúc tạo plugin host; **phải đồng bộ** |
| `modifyConfig(config)` | config đã resolve | config thay thế hoặc `void` | trước khi pipeline build/dev bắt đầu |
| `modifyRoutes(routes)` | `Route[]` | routes thay thế hoặc `void` | sau khi filesystem route table được build xong |
| `addRemarkPlugins()` | — | một plugin hoặc mảng | khi assemble markdown pipeline |
| `addRehypePlugins()` | — | một plugin hoặc mảng | khi assemble markdown pipeline |
| `addHtmlHeadTags()` | — | một tag hoặc mảng tag | lúc transform `index.html` |
| `addVitePlugins()` | — | một Vite plugin hoặc mảng (mảng lồng được flatten) | khi assemble danh sách Vite plugins cho client + SSR builds và dev server |
| `modifySearchDocuments(docs, ctx)` | `SearchDocument[]`, `{ locale }` | docs thay thế hoặc `void` | trước khi build search index của từng locale (chỉ build) |
| `onBuildEnd(ctx)` | `{ config, outDir, routes }` | — (có thể async) | chạy 1 lần sau khi SSG/emitters xong |

`setup(host)` cũng có thể tap thủ công bất kỳ hook nào qua `host.modifyRoutes.tap(name, fn)`.

## Ngữ nghĩa

- Hook trả về `undefined` thì giữ nguyên giá trị trước đó.
- `modifyRoutes` và `modifyConfig` chain: mỗi plugin nhận kết quả của plugin trước.
- `addRemarkPlugins`/`addRehypePlugins`/`addHtmlHeadTags` là additive; trả về array sẽ flatten vào list.
- `addVitePlugins` là additive và flatten; plugin trả về được append sau plugin built-in của Dommief cho cả client/SSR builds và dev server.
- `modifySearchDocuments` chain theo locale: mỗi plugin nhận kết quả trước đó; `undefined` thì giữ nguyên.
  Dùng để drop/reorder/rewrite documents được index (ví dụ strip boilerplate, boost title section) mà không cần fork pipeline.
- `onBuildEnd` hooks được await tuần tự theo registration order. Nếu throw sẽ fail build.
- `setup` trả về Promise sẽ throw `plugin_setup_async` (hook tapped sẽ otherwise không chạy).

## Ví dụ: chỉnh documents search + thêm Vite plugin

```ts
import { defineConfig, definePlugin } from 'dommief';

const tweak = definePlugin({
  name: 'tweak',
  addVitePlugins: () => ({
    name: 'my-virtual',
    resolveId: (id) => (id === 'virtual:mine' ? id : null),
    load: (id) => (id === 'virtual:mine' ? 'export default 1' : null),
  }),
  modifySearchDocuments: (docs) => docs.filter((d) => !d.path.startsWith('/changelog')),
});

export default defineConfig({ plugins: [tweak] });
```

## Giới hạn

- Không có plugin registry, sandbox, hoặc compatibility matrix; chỉ kiểm qua tests trong `tests/plugins-contract.test.ts`.
- Plugin chạy chung process với build; lỗi plugin bị report như build error.
- `addHtmlHeadTags` chạy cho cả dev và build; SSR output không bị rewrite bởi plugin.

Relevant source: `packages/core/src/plugins.ts`.
