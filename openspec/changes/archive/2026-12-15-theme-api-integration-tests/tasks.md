# Tasks

## 1. Fixture helper

- [x] 1.1 Add `tests/helpers/site-fixture.tsx`: `makeSite(overrides)` (2 locales base + suffix, routes, nav, sidebar, messages incl. plural keys) and `renderWithSite(ui, { site, path })` (JSDOM once, `MemoryRouter` + `SiteProvider`).

## 2. Hook tests

- [x] 2.1 `useSiteData` returns the provider value; falls back to `{}` with no provider.
- [x] 2.2 `useRouteMeta` returns the summary of the current route; safe default for an unknown path.
- [x] 2.3 `useT` fallback to the key, `{var}` interpolation, plural `key_one`/`key_other` by locale.
- [x] 2.4 `useLocale` for base mode (`/vi-VN/...`) and suffix mode (`/guide.vi`).
- [x] 2.5 `useNavData` / `useSidebarData` return the configured nav / sidebar.
- [x] 2.6 `usePrefersColor` returns the stored value and updates `data-prefers-color` when set.
- [x] 2.7 `useSiteSearch` returns hits from an injected `SearchRuntimeProvider` runtime.
- [x] 2.8 `ClientOnly` renders children after hydrate.

## 3. Validation

- [x] 3.1 `npx tsc --noEmit`, `pnpm lint`, `pnpm test` pass.
- [x] 3.2 `openspec validate theme-api-integration-tests --strict` passes.
