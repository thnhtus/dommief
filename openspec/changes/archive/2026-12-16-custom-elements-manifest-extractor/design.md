# Design

## Context

After `pluggable-api-extractors`, `<API>` extraction is registry-based: `ApiExtractor { id, handles(absPath), extract({ absPath, content, src }, ctx) }`, built-ins `[reactExtractor, vueExtractor]`, `createApiExtractors(host)` appends plugin extractors, and `buildApiTable(src, filePath, { extractors, warn })` resolves the absolute path, reads + content-hash caches by `abs + hash`, resolves the first matching extractor, stamps `src/hash` onto normalized `ApiEntry[]`, and the `rehypeApi()` rehype plugin visits lowercased `<api>` hast nodes, reads `node.properties.src`, calls `buildApiTable`, and emits the `DomApi` node + warnings + watched files.

There is no extractor for the neutral Web Components standard. `.json` is not claimed by the React (`[mc]?[jt]sx?`) or Vue (`.vue`) `handles`, so a manifest reference currently warns as unsupported. A package `custom-elements.json` is multi-element (unlike the typical one-file-one-component React/Vue case), so a single `<API>` reference also needs an element selector. ADR 0004 (L1 roadmap) names the Custom Elements Manifest as the broad, standards-based metadata track; L2 non-React live playground stays deferred (ADR 0003, `library-preset.md`).

## Goals / Non-Goals

**Goals**

- Built-in CEM extractor reading conventional manifest filenames; pure JSON, no analyzer/compiler runtime dependency.
- Map custom-element declarations to the existing normalized `ApiEntry`/`ApiProp`; events/slots/CSS best-effort in description, consistent with the Vue adapter.
- `element` selector for multi-element manifests: read the hast property, thread `selector` through `buildApiTable`, filter after the content cache, warn with available tag names on unknown selector; no selector = all entries (unchanged multi-entry behavior).
- Deterministic inline-manifest tests; React/Vue/auto-api/plugin tests stay green; strict OpenSpec validation.

**Non-Goals**

- Running `@custom-elements-manifest/analyzer` during `dommief build`, or auto-discovering manifests.
- Live Web Component / multi-framework playground or browser runtime (L2); static API tables + existing `SandboxFrame` only.
- Angular, Svelte, React Native native adapters (separate demand-driven extractors on the same host).
- First-class structured events/slots/CSS fields in the client table; description markdown best-effort, matching Vue.
- Changing React/Vue extraction output or forcing new toolchain deps on existing users.

## Decisions

1. **Built-in `cemExtractor` (`extractors/cem.ts`), registered after `vue`.** `handles`: `/custom-elements\.json$/i` or `/\.cem\.json$/i` — filename convention avoids claiming arbitrary `.json`. `extract`: `JSON.parse(content)`; detect CEM via a `modules` array (and optional `schemaVersion`); iterate `modules[].declarations[]` (and `exports` if a toolkit only re-exports), selecting entries with `customElement === true` or a `tagName`. Missing/invalid JSON/no elements → `ctx.warn(actionable message)` + `null` (soft, like the Vue optional-adapter path); never throw for parse-level problems. No `createRequire`/native dependency.

2. **Defensive normalization to `ApiEntry`/`ApiProp`.** For each declaration: `tagName || name` → `displayName`; `description`; props from `attributes[]` when present, otherwise public `members[]` of kind `field` (privacy public/undefined); collapse a reflected attribute+field pair by name to avoid duplicate rows; map `type.text` → `type`, `defaultValue.value`/`default`, `required`, `description`. `events[]`, `slots[]`, `cssProperties[]`, `cssParts[]` are appended as markdown sections in `description` (same best-effort approach as `vue.ts`). The orchestrator stamps `src`/`hash`; optional `selectorKeys?: string[]` on `ExtractedComponent`/`ApiEntry` lets CEM provide `[tagName, name]` for class-name fallback; React/Vue leave it unset and the extra JSON field is ignored by `client/Api.tsx`.

3. **Selector + post-cache filtering.** `rehypeApi` reads optional `node.properties.element` (hast lowercases attribute names; `element` is already lowercase) and passes `selector` in `BuildApiTableOptions`. `buildApiTable` obtains all entries — cache hit returns cached all-entries; miss extracts + caches all — then, when `selector` is non-empty, filters case-insensitively by `displayName` or `selectorKeys`. Zero matches → `warn` listing available tag/element names and return `null`/`[]`, suppressing the generic parse warning via the same `extractorWarned` flag used by the optional-adapter hint. No selector → return all entries (preserves current multi-component behavior). Filtering after the cache means one manifest read/parse per content hash and independent per-`<API>` selection.

4. **No analyzer runtime / no new dependency.** The Web Components library generates and ships `custom-elements.json` (committed or published); dommief only reads it. Docs explain the one-line analyzer command for library authors, but dommief does not execute or depend on it. Alternative considered: an external `dommief-plugin-cem` package — rejected for the standards track because JSON-only parsing has near-zero dep/toolchain weight and built-in registration gives immediate broad Web Components coverage; the plugin host still allows community overrides and future adapters.

5. **Framework scope boundary (ADR 0004).** L0 static docs are universal; L1 metadata uses the open extractor host with React built-in, Vue optional, and CEM as the neutral web-components track; Angular/Svelte/RN remain incremental; L2 non-React live playground is explicitly deferred (ADR 0003). This change does not reverse those non-goals.

## Risks / Trade-offs

- **CEM dialect variance** (Lit vs Stencil vs FAST/Ionic/Vaadin; `attributes` vs reflected `members`; optional fields) → treat every manifest field as optional, dedupe reflected attribute/field, model the test fixture on a Lit-style manifest, ignore unknown shapes rather than throwing.
- **Selector mismatch** (`my-button` tag vs `MyButton` class) → case-insensitive match over tagName + declaration name via `selectorKeys`; unknown-selector warning lists valid tags to guide authors.
- **Large package manifests** → parse + content-hash cache all entries once; filter per `<API>` call; no per-element reparse (`apiCache` already keyed by abs path + hash).
- **"All frameworks" expectation** → proposal, ADR 0004, and docs state L1 adapters are incremental and L2 playground is not promised; CEM covers the standards-based Web Components ecosystem, not native Vue SFC/Angular/RN deep runtimes.
- **Refactor surface** → selector is optional and default behavior is identical; `tests/auto-api.test.ts` mocks `buildApiTable` (extra options argument is ignored by `vi.fn`), so the library auto-inject contract is unchanged; real CEM behavior is covered by a separate deterministic test file.

## Migration / Plan

Additive; no `package.json`/lock change expected (pure JSON). Library authors generate the manifest with `@custom-elements-manifest/analyzer`, then use `<API src="./custom-elements.json" element="my-button" />`. Existing React/Vue `<API>` references are unchanged. Implementation lands on a feature branch with tests + docs, then archive/sync after review. Rollback is a revert; no cache-format migration (manifest is a new source path; the optional `selectorKeys` field is additive and absent on old entries).

## Open Questions

- Auto-discover `custom-elements.json` without an explicit `<API src>`? Defer; explicit `src` is clearer and avoids monorepo resolution magic.
- First-class events/slots/CSS fields in `ApiEntry` + the client table? Defer until a concrete Web Components consumer needs structured rendering; description markdown suffices now.
- Keep CEM built-in vs externalize adapters if extractor count/dep weight grows? Built-in for now (zero native dep); revisit when Angular/Svelte adapters land.
