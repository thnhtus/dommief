# Tasks

## 1. Load theme plugins

- [ ] 1.1 `theme/resolver.ts`: `themePluginFiles(chain)` returns the `plugin` paths in priority order (local → pkg → fallback, de-duplicated when `pkg === fallback`).
- [ ] 1.2 `config.ts`: import each theme plugin file and expose `ResolvedConfig.themePlugins: unknown[]`; a failed import throws `DommiefError` (`theme_plugin_failed`, with theme name + file).
- [ ] 1.3 `cli.ts` (dev + build): `createPluginHost([...(config.plugins ?? []), ...config.themePlugins])`.

## 2. Tests

- [ ] 2.1 Theme with a `plugin.ts` tapping `modifyRoutes` → hook runs during build.
- [ ] 2.2 Local `.dommief/theme/plugin.ts` wins order over the theme package plugin.
- [ ] 2.3 Broken theme plugin → build fails with the coded error naming theme + file.
- [ ] 2.4 No theme plugin → behavior unchanged (existing suite passes).

## 3. Docs

- [ ] 3.1 Write `docs/theme-api.md`: slots, layouts, locales, component data (`site`, `ctx`), plugin hooks + example plugin; link it from README and `docs/plugins.md`.

## 4. Validation

- [ ] 4.1 `npx tsc --noEmit`, `pnpm lint`, `pnpm test` pass.
- [ ] 4.2 `openspec validate theme-plugin-api --strict` passes.
