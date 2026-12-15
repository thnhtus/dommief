# Design

## Context

See proposal.md. The test suite runs in the `node` vitest environment; files that need a DOM build one manually with `JSDOM` before importing `@testing-library/react` (see `tests/search-ui.test.tsx`). `dommief/theme-api` is aliased to `packages/core/src/theme-api.tsx` in `vitest.config.ts`.

## Goals / Non-Goals

**Goals**

- One test per public hook, mounted the way the theme uses it (inside `SiteProvider`).
- A reusable fixture so the provider setup is not copy-pasted again.

**Non-Goals**

- No new runtime feature; no change to the hooks.
- No browser/Playwright assertion (that layer already exists).

## Decisions

1. **Shared helper `tests/helpers/site-fixture.tsx`**: exports `makeSite(overrides)` (a small `SiteData` with 2 locales, 2 routes, nav, sidebar, messages) and `renderWithSite(ui, { site, path })` which sets up JSDOM (once, at module top) and renders inside `MemoryRouter` + `SiteProvider`.
2. **Probe components**: each hook is asserted through a one-line component that writes its return value into the DOM (`<div data-testid="out">{JSON.stringify(...)}</div>`), so the assertion reads what the theme would actually get.
3. **Search without a Worker**: `useSiteSearch` is tested through `SearchRuntimeProvider` with a fake runtime, same pattern as `search-ui.test.tsx` (jsdom has no Worker, so a real one would silently return nothing).
4. **`ClientOnly`**: tested by rendering it in a "server" pass (no `window`) is impractical in the shared module; instead the design asserts the hydrated behavior (children appear after mount via `act`) and the SSR-empty behavior is already covered in `hydrate-ssr.test.tsx`.

## Risks / Trade-offs

- Hook tests that snapshot JSON are brittle to added fields; assertions target specific fields instead.
- The fixture is intentionally minimal: tests that need a full route table keep using the real build fixtures.
