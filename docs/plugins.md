# Plugins

Dommief plugins are plain objects (or a setup function) registered through `plugins` in
`dommief.config.ts`. Hooks are synchronous to register and run in **registration order**.

```ts
import { defineConfig, definePlugin } from 'dommief';

const banner = definePlugin({
  name: 'banner',
  addHtmlHeadTags: () => '<meta name="x-banner" content="1">',
  modifyRoutes: (routes) => routes.filter((r) => r.path !== '/draft'),
});

export default defineConfig({ plugins: [banner] });
```

## Hook inventory

| Hook | Input | Output | When it runs |
| --- | --- | --- | --- |
| `setup(host)` | `PluginHookHost` | — | while the plugin host is created; **must be synchronous** |
| `modifyConfig(config)` | resolved config | replacement config or `void` | before the build/dev pipeline starts |
| `modifyRoutes(routes)` | `Route[]` | replacement routes or `void` | after the filesystem route table is built |
| `addRemarkPlugins()` | — | one plugin or an array | when the markdown pipeline is assembled |
| `addRehypePlugins()` | — | one plugin or an array | when the markdown pipeline is assembled |
| `addHtmlHeadTags()` | — | one tag or an array of tags | while transforming `index.html` |
| `addVitePlugins()` | — | one Vite plugin or an array (nested arrays flattened) | when the Vite plugin list is assembled for client + SSR builds and the dev server |
| `modifySearchDocuments(docs, ctx)` | `SearchDocument[]`, `{ locale }` | replacement docs or `void` | before a locale's search index is built (build and dev server) |
| `addApiExtractors()` | — | one `ApiExtractor` or an array (nested flattened) | when the `<API>` docgen registry is assembled for markdown transforms (build + dev) |
| `onBuildEnd(ctx)` | `{ config, outDir, routes }` | — (may be async) | once, after SSG/emitters finish |

`setup(host)` can also tap any hook manually via `host.modifyRoutes.tap(name, fn)`.

## Semantics

- A hook that returns `undefined` keeps the previous value. `modifyRoutes` and
  `modifyConfig` chain: each plugin receives the previous plugin's result.
- `addRemarkPlugins`/`addRehypePlugins`/`addHtmlHeadTags` are additive; returning an array
  flattens into the list.
- `addVitePlugins` is additive and flattened; returned plugins are appended after the built-in
  Dommief plugin for both the client and SSR builds and the dev server.
- `modifySearchDocuments` chains per locale: each plugin receives the previous plugin's result;
  returning `undefined` keeps it. Use it to drop, reorder, or rewrite indexed documents
  (e.g. strip boilerplate, boost section titles) without forking the search pipeline.
- `addApiExtractors` is additive and flattened; returned extractors join the built-in React/TypeScript
  and Vue SFC extractors and are routed by source file extension, built-ins first. Return
  `undefined`/empty to contribute nothing. Use it to support additional component frameworks
  without forking the `<API>` extraction pipeline.
- `onBuildEnd` hooks are awaited sequentially in registration order. A throw fails the build.
- `setup` returning a Promise throws `plugin_setup_async` (a tapped hook would otherwise never run).

## Component API extractors (`<API>`)

`<API src="./Comp.tsx">` extracts a props table from a component source. Built-in extractors:

- **React / TypeScript** (`.ts/.tsx/.js/.jsx`) via `react-docgen-typescript` (required dependency).
- **Vue 3 SFC** (`.vue`) via the OPTIONAL peer `vue-docgen-api`. Install it only when you document
  Vue components:

  ```bash
  pnpm add -D vue-docgen-api
  ```

  If a `.vue` source is referenced without `vue-docgen-api`, the build records an install-hint
  warning and continues; React-only sites never load Vue tooling.

Plugins add extractors for other frameworks through `addApiExtractors()`. An extractor declares
`handles(absPath)` and a synchronous `extract({ absPath, content, src }, ctx)` returning normalized
`{ displayName, description, props[] }` entries, or `null` to decline. Use `ctx.warn(message)` for an
actionable, non-fatal problem such as a missing optional adapter. Extractors run after the
built-ins; the first whose `handles()` matches the file wins.

> Non-React live component playgrounds are not provided; `<SandboxFrame>` is a static web-HTML
> iframe. See ADR 0003 and ADR 0004.

---

## Example: search documents + extra Vite plugin

```ts
import { defineConfig, definePlugin } from 'dommief';

const tweak = definePlugin({
  name: 'tweak',
  addVitePlugins: () => ({ name: 'my-virtual', resolveId: (id) => (id === 'virtual:mine' ? id : null), load: (id) => (id === 'virtual:mine' ? 'export default 1' : null) }),
  modifySearchDocuments: (docs) => docs.filter((d) => !d.path.startsWith('/changelog')),
});

export default defineConfig({ plugins: [tweak] });
```

## Theme plugins

A theme in the resolved chain (local `.dommief/theme`, theme package, default fallback) may ship a
`plugin.ts`; it is loaded in Node during config resolution and registered on the same host as the
plugins above, local override first. See [theme-api.md](./theme-api.md#theme-plugin).

## Vite plugin modes

The Dommief Vite plugin declares which mode it runs in (`packages/core/src/vite/plugin.ts`):

| `mode` | Installs | Used by |
| --- | --- | --- |
| `dev` (default) | dev middleware + theme-alias hot reload in `serve` | `dommief dev` |
| `preview` | SPA fallback in `vite preview` (same middleware as `dommief preview`) | preview tooling |
| `all` | both hooks | embedders that run dev and preview from one setup |

An unsupported value throws `DommiefError` with code `invalid_plugin_mode`. The SPA fallback lives
in `packages/core/src/vite/previewFallback.ts` and is shared with `dommief preview`, so preview
behavior cannot drift between the two paths.

## Limits

- No plugin registry, sandbox, or compatibility matrix beyond the tests in
  `tests/plugins-contract.test.ts`.
- Plugins share the process with the build; a plugin error is reported as a build error.
- `addHtmlHeadTags` runs for dev and build; SSR output is not rewritten by plugins.

Relevant source: `packages/core/src/plugins.ts`.
