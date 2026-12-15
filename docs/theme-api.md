# Theme API

A theme replaces the default look of a dommief site. It is a directory of React components plus
locale files, resolved per component with a fixed priority:

1. `.dommief/theme/**` in the site (local override, highest priority)
2. the theme package named by `theme` in `dommief.config.ts`
3. `dommief-theme-default` (fallback)

A theme can override a single slot without replacing the rest.

## Structure

```
my-theme/
  slots/        Navbar.tsx Sidebar.tsx Toc.tsx Content.tsx Footer.tsx
                NotFound.tsx ColorSwitch.tsx SearchBox.tsx LangSwitch.tsx
  layouts/      GlobalLayout.tsx DocLayout.tsx DemoLayout.tsx   (all three required)
  builtins/     optional extra components
  locales/      en-US.json vi-VN.json ...
  plugin.ts     optional, see "Theme plugin"
  index.ts      package entry (optional)
```

- **Slots** are the named UI parts; the file name is the specifier (`Toc.tsx` → `Toc`).
- **Layouts** compose the slots for a page kind (global shell, doc page, demo page). A theme
  package must provide all three; a local override may provide only some.
- **Locales** are JSON message tables keyed by locale id (e.g. `en-US.json`), read with `useT()`
  from `dommief/theme-api`.

## What components can use

Import from `dommief/theme-api` (never from deep `packages/core/src` paths):

| Export | Purpose |
| --- | --- |
| `useSiteData()` | whole site payload: title, locales, routes, nav, sidebar, messages, themeConfig |
| `useRouteMeta()` | current route's page summary (title, description, toc, ...) |
| `useNavData()` / `useSidebarData()` | header navigation / sidebar groups |
| `useLocale()` | current locale id |
| `useT()` | `t(key, vars?)` message lookup with plural + `{var}` interpolation |
| `useSiteSearch()` | search state for the current site (query, hits, open/close) |
| `usePrefersColor()` | color mode and setter |
| `SiteProvider`, `SiteContext` | the provider the entry sets up (used by layouts) |
| `ClientOnly` | render children only in the browser |
| `resolveMessage(table, key, vars?, locale)` | pure message resolution (tests) |

## Theme plugin

A theme may ship a `plugin.ts` next to its components. It is loaded in Node during config
resolution, in the same priority order as components (local → package → fallback), and registered
with the same plugin host as `plugins` in `dommief.config.ts`:

```ts
// .dommief/theme/plugin.ts
import type { DommiefPluginObject } from 'dommief';

const plugin: DommiefPluginObject = {
  name: 'my-theme-extra',
  modifyRoutes: (routes) => routes,
  addRehypePlugins: () => [],
  onBuildEnd: ({ outDir }) => console.log('built into', outDir),
};

export default plugin;
```

Available hooks are the ones documented in [plugins.md](./plugins.md) (`modifyConfig`,
`modifyRoutes`, `addRemarkPlugins`, `addRehypePlugins`, `addHtmlHeadTags`, `addVitePlugins`,
`modifySearchDocuments`, `onBuildEnd`, `setup`). A theme plugin runs only in the build process, not
in the browser. A plugin that throws fails the build with `theme_plugin_failed` naming the theme and
file.

## Overriding without a theme package

Drop files into `.dommief/theme/` in the site root:

```
.dommief/theme/slots/Footer.tsx
.dommief/theme/locales/vi-VN.json
.dommief/theme/plugin.ts
```

The dev server watches that directory: adding or removing a file re-registers the aliases and
full-reloads, no restart needed.
