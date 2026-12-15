# Proposal

## Why

Theme components import from `dommief/theme-api`, but the hook contract is only tested indirectly: `slots.test.tsx` checks rendered output of a few slots, `search-ui.test.tsx` mounts `SearchBox` with a fake runtime, and the rest is covered by Playwright. There is no direct test layer that mounts the hooks themselves (`useSiteData`, `useRouteMeta`, `useT`, `useLocale`, `useNavData`, `useSidebarData`, `usePrefersColor`, `useSiteSearch`, `ClientOnly`) against controlled providers, so a change to a hook's return value or fallback behavior can pass all tests and break the theme at runtime (roadmap DM-936).

## What Changes

- Add `tests/theme/hooks.test.tsx`: mount each public `dommief/theme-api` hook inside `SiteProvider` (+ router / `SearchRuntimeProvider` where needed) with a minimal `SiteData` fixture and assert its contract:
  - `useSiteData` returns the provided site; falls back to `{}` without a provider;
  - `useRouteMeta` returns the summary of the current route (and a safe default for an unknown path);
  - `useT` resolves messages, falls back to the key, interpolates `{var}` and pluralizes via `key_one`/`key_other`;
  - `useLocale` follows the current path (base and suffix locale modes);
  - `useNavData` / `useSidebarData` return the configured nav / sidebar;
  - `usePrefersColor` returns the stored value and updates the attribute when set;
  - `useSiteSearch` returns hits from an injected `SearchRuntimeProvider` runtime;
  - `ClientOnly` renders nothing during SSR and the children after hydrate.
- Add a small test helper `tests/helpers/site-fixture.tsx` with the `SiteData` fixture + `renderWithSite` (JSDOM + MemoryRouter + SiteProvider) so future tests reuse it instead of re-copying the provider setup.

## Capabilities

### New Capabilities
- `theme-api-tests`: the public hooks of `dommief/theme-api` are covered by direct unit tests that mount them with controlled providers.

### Modified Capabilities
(none)

## Impact

- New: `tests/theme/hooks.test.tsx`, `tests/helpers/site-fixture.tsx`.
- No change to `packages/core` source or runtime behavior.
