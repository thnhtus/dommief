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
| `onBuildEnd(ctx)` | `{ config, outDir, routes }` | — (may be async) | once, after SSG/emitters finish |

`setup(host)` can also tap any hook manually via `host.modifyRoutes.tap(name, fn)`.

## Semantics

- A hook that returns `undefined` keeps the previous value. `modifyRoutes` and
  `modifyConfig` chain: each plugin receives the previous plugin's result.
- `addRemarkPlugins`/`addRehypePlugins`/`addHtmlHeadTags` are additive; returning an array
  flattens into the list.
- `onBuildEnd` hooks are awaited sequentially in registration order. A throw fails the build.
- `setup` returning a Promise throws `plugin_setup_async` (a tapped hook would otherwise never run).

## Limits

- No plugin registry, sandbox, or compatibility matrix beyond the tests in
  `tests/plugins-contract.test.ts`.
- Plugins share the process with the build; a plugin error is reported as a build error.
- `addHtmlHeadTags` runs for dev and build; SSR output is not rewritten by plugins.

Relevant source: `packages/core/src/plugins.ts`.
