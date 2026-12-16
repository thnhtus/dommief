# Proposal

## Why

dommief's component API reference (`<API src="...">`) is hard-wired to React: `rehype-api.ts` lazily loads `react-docgen-typescript` and parses every source through it, and the plugin host exposes no docgen/extractor hook. The product direction is a docs platform usable across the frontend ecosystem. The achievable universal layer is framework-agnostic static documentation (already true — dommief is an independent markdown SSG) plus an OPEN metadata-extraction architecture, rather than one hardcoded parser plus N proprietary runtimes. This change introduces the extractor extension point, keeps the existing React path as the first built-in extractor, and proves third-party framework support with an optional Vue 3 SFC adapter. It also records the framework-scope product boundary that reconciles the "support every FE framework" request with existing non-goals (ADR 0003, `library-preset.md`).

## What Changes

- Add a component API extractor extension point: an `ApiExtractor` interface (`handles`/`extract`), a registry that routes a resolved source file to an extractor by language/extension, and a plugin host hook `addApiExtractors()` (with an `applyApiExtractors` tap), following the existing Hook registration-order and `undefined`-keeps-previous semantics.
- Refactor the current React extraction into the first registered, built-in extractor behind that interface. `<API src="...tsx">` behavior — normalized `ApiEntry`/`ApiProp`, displayName fallback, warnings, content-hash cache, and `addWatchFile` — is unchanged.
- Add a Vue 3 SFC extractor using `vue-docgen-api`, loaded lazily and declared as an OPTIONAL peer dependency. `<API src="./Button.vue">` extracts component description and props (events/slots best-effort) into the same table. A missing optional dependency emits an actionable, non-fatal message in the same style as the existing docgen-unavailable path; it never breaks the React build.
- Reuse the existing external-source watch, content cache, and warning pipeline for extractor-provided sources; API-source pages stay non-cacheable in the markdown transform cache as they are today.
- Document extractor plugin authoring and the optional peer install; add unit/transform tests and `.vue` fixtures.
- Record the framework-scope decision (materialized as `docs/adr/0004-framework-scope.md` during implementation): L0 static docs are framework-agnostic; L1 component metadata goes through the open extractor host with React built-in and Vue as the first external adapter, followed by Custom Elements/web-components, Angular, and React Native adapters on demand; L2 non-React live playground/runtime is explicitly out of scope and deferred (ADR 0003, `library-preset.md` "no dumi-style playground").

Explicit non-goals:

- NO live Vue/Angular/React Native component playground or browser runtime (L2). `SandboxFrame` remains a static web-HTML iframe; a multi-framework runtime stays deferred.
- NO Custom Elements Manifest (`custom-elements.json`) adapter in THIS change — a distinct manifest plus multi-element/selector design; planned as the immediate follow-up change `custom-elements-manifest-extractor`.
- NO Angular or React Native adapter in this change (later, demand-driven). RN may reuse React TSX extraction; a native web playground is not feasible in the iframe model.
- No change to React extraction output; React-only users need no new dependency (`vue-docgen-api` is optional and dynamically imported only when a `.vue` source is encountered).

**No BREAKING changes**: additive hook + optional adapter; existing `<API>` React behavior and configuration are unchanged.

## Capabilities

### New Capabilities

- `api-extraction`: component API metadata extraction — built-in React TypeScript extraction, the pluggable extractor registry/file routing, the Vue SFC optional adapter, and lazy optional-dependency/failure behavior.

### Modified Capabilities

- `plugin-hooks`: adds the `addApiExtractors()` host hook so plugins contribute component metadata extractors, alongside the existing Vite-plugin and search-document hooks.

## Impact

- Code (apply phase): `packages/core/src/markdown/rehype-api.ts` (extract interface + registry, preserve React behavior), built-in React + Vue extractor modules under `packages/core/src/markdown/extractors/`, `packages/core/src/plugins.ts` (`addApiExtractors` hook + `applyApiExtractors` + registration), host wiring where `rehypeApi` is created, and `packages/core/package.json` optional peer `vue-docgen-api` + `peerDependenciesMeta`.
- Tests: extractor registry/routing + hook unit tests, Vue SFC fixture and `<API src=".vue">` transform test, React extraction regression; `pnpm vitest run`, `pnpm typecheck`, `pnpm lint`.
- Docs/decisions: `docs/plugins.md` extractor authoring + optional install; `docs/adr/0004-framework-scope.md`; optional README peer note.
- Specs: new `api-extraction` capability; `plugin-hooks` delta.
- Follow-up changes (not this one): `custom-elements-manifest-extractor` (universal web-components standards track), Angular extractor, React Native verification; L2 playground only if evidence and resourcing justify reopening ADR 0003.
