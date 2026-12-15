# Design

## Context

See proposal.md. `loadThemeManifest` records `plugin: string | null` (loader.ts:124) but nothing consumes it. `createPluginHost(config.plugins)` is called in `cli.ts` for dev and build.

## Goals / Non-Goals

**Goals**

- A theme plugin runs through the same host as config plugins, in chain priority order.
- Clear errors for a broken theme plugin.

**Non-Goals**

- No theme plugin in the browser bundle (it runs in Node).
- No new hook types: reuse `DommiefPluginObject`.

## Decisions

1. **Collect plugin paths from the chain**: `theme/resolver.ts` gains `themePluginFiles(chain)` returning absolute paths in priority order (local → pkg → fallback, de-duplicated when `pkg === fallback`).
2. **Load and register in `config.ts`**: `resolveConfig` is async already, so it imports each plugin file (`pathToFileURL`) and exposes them as `ResolvedConfig.themePlugins: unknown[]`; the CLI passes `[...(config.plugins ?? []), ...config.themePlugins]` to `createPluginHost`. This keeps `createPluginHost` unchanged.
3. **Errors**: a thrown import is wrapped in `DommiefError` with code `theme_plugin_failed`, carrying the theme name and file path.
4. **Docs**: `docs/theme-api.md` documents slots/layouts/locales, the component data (`useSiteData`, `useRouteMeta`, ...), and the plugin hooks with a minimal example plugin.

## Risks / Trade-offs

- A theme plugin that taps build-end hooks now runs where it previously was silently ignored; that is the intended behavior and is opt-in by shipping a `plugin.ts`.
- Loading user TS in Node relies on the same loader Vite uses for `dommief.config.ts`; the plugin is imported through Vite's `loadConfigFromFile`-resolved config path, not raw `import()` of TS. If a theme ships `.ts`, it is bundled by the config loader; `.js` plugins import directly.
