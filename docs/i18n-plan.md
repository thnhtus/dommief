# Phase 9 plan — complete i18n

Tracking: GitHub issue #97 (epic) + #98–#106 (tasks), milestone **v0.2.0**.
Milestone v0.1.x, Phase 1–8 (DM-001…DM-806) are complete (issues #1–#51 closed).

## Current state (verified 2026-11-17, master @ v0.1.7)

The i18n foundation exists in v0.1.x (Phase 7/#10):

- `LocaleInputSchema` (id BCP-47, `name?`, `base?`, `suffix?` mutually exclusive), `resolveLocales()` — `packages/core/src/config.ts`.
- Route by file name postfix (`guide/intro.vi-VN.md`) — `packages/core/src/routes.ts`.
- `<html lang>` set to the page's locale — `packages/core/src/build.ts` (wrap()).
- Nav/sidebar built per locale, paginate same-locale — `packages/core/src/siteFeatures.ts`.
- Search index per locale, worker drops the old index on locale change — `packages/core/src/search.ts`, `packages/core/src/client/search-client.ts`.
- `<html lang>` covered by a test — `tests/html-lang.test.ts`.

Still missing:

1. **Paired translation model** — `Route.id` keeps the locale postfix, so `guide/intro` and `guide/intro.vi-VN` have no constraint linking them; there is no way to answer "which locale is this page in".
2. **hreflang alternates** in `<head>` (Google requires absolute URLs → only valid when there is a `sitemap.hostname`).
3. **Sitemap alternates** (`xhtml:link` + `x-default`).
4. **UI strings** hardcoded in theme-default ("Skip navigation", "Search…", …) — English-only pages still show Vietnamese; `mergeLocaleStrings` in the theme resolver is never called.
5. **LanguageSwitcher** — no slot, no `useLocale()` / `useT()`.
6. **Markdown links** not locale-aware — `guide/intro.vi-VN.md` writes `[x](./other.md)` → points to the en-US version.
7. **Missing translations silently** — build is green even when every page has only EN.

## Design decisions

| Decision | Value | Reason |
| --- | --- | --- |
| Locale source of truth | Filename postfix | Consistent with DM-204; no `frontmatter.locale` to avoid two sources |
| `Route.key` | Locale-neutral path (root = `''`) | Shared across the pair; independent of base/suffix |
| `alternates` | `Record<localeId, path>` | Enough data for hreflang + sitemap + switcher from one source |
| `byKey` in RouteTable | `Record<key, Record<localeId, Route>>` | O(1) lookup for missing-translation reports |
| `Route.id` | Keep as is (still has the postfix) | Backward compatible with existing tests/theme (DM-204) |
| hreflang / x-default | Emit only when there is a `sitemap.hostname`, skip 404, x-default = locales[0] | Google requires absolute URLs; base locale is the default |
| Switcher | Path-based links only, no redirect, no localStorage | SEO + simplicity for v0.2 |
| Missing translations | Grouped warning once; `i18n.requireParity: true` → build error | Don't spam the log; CI strict opt-in |
| Theme messages | Injected `virtual:dommief/site` (`site.messages`) | Small footprint; no new virtual module |
| Release | Publish manually (workflow_dispatch) | Owner's preference |

## Implementation order

```mermaid
graph LR
  DM-910 --> DM-911 --> DM-912
  DM-910 --> DM-914
  DM-910 --> DM-915
  DM-910 --> DM-916
  DM-913 --> DM-914
  DM-911 --> DM-917
  DM-912 --> DM-917
  DM-914 --> DM-917
  DM-915 --> DM-917
  DM-916 --> DM-917
  DM-917 --> DM-918
```

DM-910 and DM-913 are independent of each other → can be done in parallel.

- [DM-910](https://github.com/thnhtus/dommief/issues/98) Model route↔translation — P0
- [DM-911](https://github.com/thnhtus/dommief/issues/99) hreflang + x-default — P0
- [DM-912](https://github.com/thnhtus/dommief/issues/100) Sitemap alternates — P1
- [DM-913](https://github.com/thnhtus/dommief/issues/101) Theme i18n messages — P1
- [DM-914](https://github.com/thnhtus/dommief/issues/102) LanguageSwitcher — P0
- [DM-915](https://github.com/thnhtus/dommief/issues/103) Link locale-aware — P1
- [DM-916](https://github.com/thnhtus/dommief/issues/104) Missing translations + requireParity — P2
- [DM-917](https://github.com/thnhtus/dommief/issues/105) Example 2 locales + e2e — P0
- [DM-918](https://github.com/thnhtus/dommief/issues/106) Docs + changelog + release 0.2.0 — P0

## Out of scope for v0.2.0

- Automatic content translation (machine translation pipeline).
- Auto-redirect by Accept-Language / cookie locale.
- Locale directory layout (`docs/en/`, `docs/vi/`) — keep the naming convention DM-204.
- Locale-specific slug mapping (e.g. `/guide/intro` vs `/guide/bat-dau`).
