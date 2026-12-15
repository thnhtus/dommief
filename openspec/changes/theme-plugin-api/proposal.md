# Proposal

## Why

A theme can ship a `plugin.ts` (the loader records `ThemeManifest.plugin`, see `packages/core/src/theme/loader.ts`), but nothing ever loads or runs it: a search for `.plugin` outside the loader returns no consumer. The theme plugin API is therefore half-built, and the theme surface (slots, layouts, locales, ctx) is not documented as a stable contract (roadmap DM-933).

## What Changes

- Load and run theme plugins: for each theme in the chain (local override, theme package, default fallback, in that priority order), if `plugin.ts` exists, import it during config resolution and register it with the existing plugin host (`createPluginHost`), so theme plugins get the same hooks as `config.plugins` (modifyConfig, modifyRoutes, addRemarkPlugins, onBuildEnd, ...).
- Theme plugin default export shape: `{ name?: string; setup?(host), ...DommiefPluginObject }` or a `setup(host)` function, same as `DommiefPlugin`.
- A theme plugin must NOT run in the browser: it is loaded in Node at config resolution.
- Document the theme API contract (`docs/theme-api.md`): slots, layouts, locales, the `site`/`ctx` available to components, and the plugin hooks a theme may use. Link it from README and `docs/plugins.md`.

## Capabilities

### New Capabilities
- `theme-plugin-api`: a theme's `plugin.ts` is loaded in priority order and gets the same hooks as a config plugin, and the theme API surface is documented as a contract.

### Modified Capabilities
(none)

## Impact

- `packages/core/src/config.ts` / `packages/core/src/theme/resolver.ts` (collect theme plugin paths), plugin host creation in CLI (`dev`, `build`), docs.
- Tests: theme plugin loading order, hooks running, invalid plugin error.
- No breaking change: a theme without `plugin.ts` behaves exactly as today.
