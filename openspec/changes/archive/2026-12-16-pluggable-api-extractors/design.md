# Design

## Context

`<API src>` extraction lives in `packages/core/src/markdown/rehype-api.ts`: `loadDocgen()` lazily requires `react-docgen-typescript`, `buildApiTable(src, filePath)` parses one absolute path and maps docs to `ApiEntry { displayName, description, props[] }`, results are content-hash cached per file and watched via `addWatchFile`. The plugin host (`packages/core/src/plugins.ts`) is a small `Hook`/tap registry with additive hooks (`addVitePlugins`, `addRemarkPlugins`, `addRehypePlugins`, `modifySearchDocuments`, `modifyRoutes`, `modifyConfig`, `addHtmlHeadTags`) and an `apply*` method per hook; an `undefined` return keeps the previous value. There is no docgen/extractor hook and no non-React parser. Product direction (owner, 2026-12-16) is to be usable across the frontend ecosystem without promising a deep runtime for every framework; ADR 0003 and `library-preset.md` already defer non-React live playground.

## Goals / Non-Goals

**Goals**

- Open extraction to plugins via a minimal, stable interface and a host hook.
- Preserve React `<API>` behavior, output, cache, and watch exactly.
- Ship one real non-React adapter (Vue 3 SFC) to prove the abstraction, with an optional dependency.
- Record the framework-scope boundary (L0/L1/L2) as ADR 0004.

**Non-Goals (this change)**

- Non-React live playground/browser runtime (L2) — deferred (ADR 0003, `library-preset.md` non-goal).
- Custom Elements Manifest adapter; Angular; React Native adapter — follow-up changes.
- First-class normalized events/slots/CSS-parts beyond best-effort description text.
- Forcing `vue-docgen-api` or any non-React toolchain on React-only installs.

## Decisions

1. **Extractor interface + registry, not per-framework forks.** Define `ApiExtractor { id; handles(filePath): boolean; extract(src, filePath): Promise<ApiEntry[] | null> | ApiEntry[] | null }`. `rehype-api` resolves the source, asks the registry for the first matching extractor, and maps normalized entries to the existing `DomApi` data. The built-in React extractor wraps the exact current `react-docgen-typescript` logic (move, do not rewrite) so output is identical. Alternatives rejected: per-framework PRs into a hardcoded `buildApiTable` (does not scale, merge/maintenance burden); a separate docgen service (too heavy for a build-time SSG).

2. **Plugin hook on the existing host.** Add `addApiExtractors?: () => ApiExtractor | ApiExtractor[] | void` to `DommiefPlugin`, an `apiExtractors` `Hook` tap, loader registration, and `applyApiExtractors()` that flattens built-ins plus plugin contributions in registration order, ignoring `undefined`/empty — same semantics as `applyModifySearchDocuments`. Alternative: a second standalone adapter-plugin loader (two extension systems) — rejected; a config-file extractor array remains possible later if needed.

3. **Vue adapter via `vue-docgen-api`, optional peer.** New `extractors/vue.ts` handles `.vue`, dynamically imports `vue-docgen-api` only on the first `.vue` source, and maps `displayName`/`description`/props (`name`, `type.name`, `required`, `defaultValue.value`, `description`); events/slots are appended to the description best-effort. Declare `vue-docgen-api` under `peerDependencies` + `peerDependenciesMeta.optional = true` (not a hard `dependencies`), with the same lazy-load + friendly `api_docgen_unavailable` warning style. Alternatives: `optionalDependencies` (still fetched by default installs — rejected for toolchain weight); a fully external `dommief-plugin-vue-docgen` package (valid later if decoupled versioning is wanted; built-in optional peer chosen now for one-step UX).

4. **Normalize to the existing `ApiEntry`/`ApiProp`.** Every adapter returns the same shape so the markdown directive, table UI, content cache, `apiSrcFiles` watch, and non-cacheable transform behavior are unchanged. Extractors return `null`/`[]` for "no component"; the existing warning path handles messaging. The boundary catches unexpected runtime errors for one file into a warning instead of fatally aborting the whole build.

5. **Framework scope boundary = ADR 0004** (draft; materialized at `docs/adr/0004-framework-scope.md` during implementation). **L0**: dommief is a framework-agnostic markdown SSG — static docs for any project, no change. **L1**: component metadata via the open extractor host; React built-in, Vue first external adapter; roadmap adapters are Custom Elements/web-components (neutral standard, broad ecosystem), Angular (TS AST/Compodoc-class), and React Native (likely React TSX parse; native playground infeasible in the web iframe). **L2**: non-React live playground/runtime is explicitly out of scope/deferred; `SandboxFrame` stays static web HTML; revisit only with demand and resourcing, reopening ADR 0003. This reconciles "support every FE framework" with recorded non-goals without silently reversing them.

## Risks / Trade-offs

- **vue-docgen-api API/version + Vue 2 vs 3** → scope to Vue 3; lazy import; parse failures caught to a warning; fixture tests pin behavior; missing optional dep is an install hint, not a crash.
- **Interface may not fit CEM/Angular/RN** → keep `ApiExtractor` minimal (`handles`/`extract` + normalized `ApiEntry`); evolve when each adapter lands; do not over-design slots/events/CSS-parts before a concrete consumer. CEM's package-manifest + multi-element/selector model is deliberately a separate change.
- **Two extractors claim one extension** → first match wins; order is built-ins then plugins; document precedence; add explicit priority only if a real conflict appears.
- **React regression from the move/refactor** → React extractor is a code move behind the interface; keep all current tests and add a transform/regression assertion; full `pnpm vitest run`, typecheck, and lint before archive. If the refactor alters the cached payload shape, bump `CACHE_VERSION` per `cache.ts` policy; expected: no shape change, no bump.
- **Expectation that "all frameworks are fully supported"** → proposal, ADR, and docs state L1 adapters are incremental and L2 is not promised; Vue is first, others follow demand.

## Migration / Plan

Additive, no breaking config. React users: no action, identical output. Vue users: `pnpm add -D vue-docgen-api`, then `<API src="./Button.vue">`. Plugin authors return extractor(s) from `addApiExtractors()`. Implementation lands on a feature branch with tests, docs, and ADR 0004, then archive/sync like prior changes. Rollback is a revert; no cache/format migration expected.

## Open Questions

- Long-term: built-in optional Vue peer vs external `dommief-plugin-vue-docgen` package; decide after real Vue usage/feedback. Default now: built-in optional peer.
- CEM manifest element selection: `<API src="./custom-elements.json" element="my-button">` vs path/declaration mapping — resolve in the `custom-elements-manifest-extractor` change.
- First-class events/slots/CSS-parts in the normalized model vs description-only — add fields when a concrete Vue/Angular/web-components consumer needs them.
