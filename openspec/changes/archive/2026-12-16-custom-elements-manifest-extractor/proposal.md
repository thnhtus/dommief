# Proposal

## Why

The extractor host (`pluggable-api-extractors`) opened `<API>` metadata to frameworks beyond React and shipped the Vue SFC adapter, but the broadest standards-based coverage is still missing: Web Components libraries (Lit, Stencil, FAST, Ionic, Vaadin, Angular Elements, Vue custom elements, and similar) publish a **Custom Elements Manifest** (`custom-elements.json`). dommief currently has no extractor for that neutral JSON format, and a package manifest describes many elements, so one `<API>` reference also needs a way to select a single component. This is the planned CEM/web-components follow-up recorded in ADR 0004.

## What Changes

- Add a **built-in Custom Elements Manifest extractor** for `custom-elements.json` / `*.cem.json`: read the pre-generated static JSON and map each `custom-element` declaration to the normalized component/props shape — public attributes/fields to name, type, default, required, description; events, slots, and CSS custom properties/parts appended to the description best-effort (consistent with the Vue adapter).
- The docs build does **NOT** run `@custom-elements-manifest/analyzer` and adds no native compiler/runtime dependency: the component library generates the manifest; dommief only reads JSON. Missing file, invalid JSON, or a manifest with no elements yields a non-fatal warning and no fabricated table; React/Vue extraction is unaffected.
- Add **multi-element selection**: `<API src="./custom-elements.json" element="my-button" />` renders one element from a package manifest, matched case-insensitively by tag name (then declaration name). An unknown selector warns and lists available tag names; with no selector all entries render (existing multi-component behavior). Selection is applied per reference after content caching, so multiple `<API>` tags share one manifest cache and select independently.
- Register the manifest extractor in the existing built-in extractor registry (`react`, `vue`, `cem`); the `addApiExtractors()` plugin hook and normalized `ApiEntry`/`ApiProp` shape are unchanged. An optional selector identifier on the normalized entry supports tag-vs-class matching without changing the client table schema.
- Deterministic tests with a checked-in manifest fixture (no external analyzer/compiler): mapping of attributes/events/slots/CSS, element selection, unknown-selector warning, case-insensitive match, missing/invalid manifest, and no-selector behavior.
- Document manifest-based Web Components docs in `docs/plugins.md` (or the API docs): that dommief reads `custom-elements.json`, how libraries generate it at build time with `@custom-elements-manifest/analyzer`, and the `<API src="..." element="...">` usage. ADR 0004 already lists this adapter on the L1 roadmap; no new ADR is required.

Explicit non-goals:

- NO live Web Component / multi-framework playground or browser runtime (L2) — static API tables plus the existing static `SandboxFrame` only; deferred per ADR 0003/0004.
- NO Angular, Svelte, or React Native native adapters in this change — separate demand-driven extractors reusing the same host.
- NO first-class structured events/slots/CSS fields in the client table; description markdown is used best-effort, matching the Vue adapter.
- NO manifest auto-discovery or running the analyzer during `dommief build`; an explicit `<API src>` to a checked-in/generated manifest is the supported path.

**No BREAKING changes**: additive extractor + optional `element` attribute; existing `<API>` references without a selector behave exactly as before.

## Capabilities

### New Capabilities

<!-- None: this extends the existing api-extraction capability introduced by pluggable-api-extractors. -->

### Modified Capabilities

- `api-extraction`: adds the built-in Web Components/Custom Elements Manifest extractor and multi-element manifest selection via the `element` attribute.

## Impact

- Code (apply phase): new `packages/core/src/markdown/extractors/cem.ts`; register it in `packages/core/src/markdown/extractors/registry.ts`; read the optional `element` property in `packages/core/src/markdown/rehype-api.ts` and thread a `selector` through `buildApiTable` (`packages/core/src/markdown/rehype-api.ts`) with post-cache entry filtering + available-tag warning; optional selector identifier on `ExtractedComponent`/`ApiEntry` in `extractors/types.ts` (React/Vue leave it unset).
- No new runtime dependency and no `package.json`/lockfile change expected (pure JSON parsing; the analyzer is a build-time tool the documented library runs, not a dommief dependency).
- Tests: new `tests/cem-extractor.test.ts` with an inline manifest fixture; ensure `tests/api-extractors.test.ts`, `tests/auto-api.test.ts`, and plugin tests stay green; `pnpm vitest run`, `pnpm typecheck`, `pnpm lint`, `openspec validate --strict`.
- Docs: `docs/plugins.md` extractor list + Web Components/manifest section; reference ADR 0004.
- Specs: `openspec/changes/custom-elements-manifest-extractor/specs/api-extraction/spec.md` (ADDED requirements to the existing capability).
- Follow-up changes (not this one): Angular/Svelte/RN extractors; L2 playground only if evidence and resourcing justify reopening ADR 0003.
