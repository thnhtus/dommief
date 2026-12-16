# Tasks

## 1. CEM extractor module

- [x] 1.1 Create `packages/core/src/markdown/extractors/cem.ts` exporting `cemExtractor` with `id: 'custom-elements-manifest'` and `handles(absPath)` matching `/custom-elements\.json$/i` or `/\.cem\.json$/i`; verify `pnpm typecheck`.
- [x] 1.2 Implement `extract({ absPath, content }, ctx)`: `JSON.parse` content; detect a CEM manifest (`modules` array, optional `schemaVersion`); iterate `modules[].declarations[]` (and `exports` if a toolkit only re-exports), selecting `customElement === true` or entries with a `tagName`; map `tagName || name` to displayName, description, public `attributes`/`members` fields to props (`name`, `type.text`, `defaultValue.value`/`default`, `required`, `description`), dedupe reflected attribute+field, and append events/slots/CSS custom properties/parts to the description markdown; return `ExtractedComponent[]`. On missing/invalid JSON or no elements, call `ctx.warn` with an actionable message and return `null`/`[]` without throwing; verify `pnpm typecheck`.
- [x] 1.3 Register `cemExtractor` in `packages/core/src/markdown/extractors/registry.ts` `builtInExtractors` (after `vueExtractor`); verify `resolveExtractor` routes `custom-elements.json` to it and does not claim generic `.json`.

## 2. Element selector and buildApiTable wiring

- [x] 2.1 Add optional `selector?: string` to `BuildApiTableOptions` in `rehype-api.ts` and an optional `selectorKeys?: string[]` on `ExtractedComponent`/`ApiEntry` in `extractors/types.ts`; the CEM extractor sets `[tagName, name]`; React/Vue leave it unset. Verify `pnpm typecheck`.
- [x] 2.2 In `buildApiTable`, after entries are obtained (cache hit or fresh extract), when `selector` is non-empty filter case-insensitively by `displayName` or `selectorKeys`; on zero matches call `options.warn` listing available tag/element names and return `null`/`[]`, suppressing the generic parse warning via the same `extractorWarned` flag pattern used for extractor warnings. No selector returns all entries (unchanged multi-entry behavior). Verify React/Vue paths and existing warnings are unchanged.
- [x] 2.3 In the `rehypeApi` visit handler, read the optional hast-lowercased `node.properties.element` and pass it as `selector` to `buildApiTable`; keep source resolution, watched files, and `DomApi` node behavior unchanged. Manual `<API>` without `element` behaves exactly as before.
- [x] 2.4 Confirm the library auto-inject path in `markdown/index.ts` still passes the same options shape (`extractors` + `warn`); selector is only relevant to manual `<API>` tags, so auto-inject (React library preset) needs no selector change and `tests/auto-api.test.ts` stays green.

## 3. Tests

- [x] 3.1 Add `tests/cem-extractor.test.ts` with an inline CEM manifest fixture (no external analyzer/compiler): two custom elements; assert mapping of attributes/props, an event, a slot, and a CSS property/part into entry props/description, plus tagName/displayName.
- [x] 3.2 Test selection through `buildApiTable`: `element` selector filters to the chosen element; unknown selector returns `null` and warns listing available tag names; `MY-BUTTON` case-insensitively matches `my-button`; no selector returns all entries.
- [x] 3.3 Test missing file / invalid JSON / empty manifest → `null` + warn without throwing; `handles` returns false for a generic non-CEM `.json` filename.
- [x] 3.4 Run `pnpm vitest run tests/cem-extractor.test.ts tests/api-extractors.test.ts tests/auto-api.test.ts tests/plugins-contract.test.ts`; all green.

## 4. Docs

- [x] 4.1 `docs/plugins.md`: add the CEM/Web Components extractor to the hook/extractor list and a "Web Components (Custom Elements Manifest)" section — dommief reads `custom-elements.json`; generate it at library build time with `@custom-elements-manifest/analyzer` (not a dommief dependency); usage `<API src="./custom-elements.json" element="my-button" />`; supported toolkits (Lit, Stencil, FAST, Ionic, Vaadin, Angular Elements).
- [x] 4.2 Reference ADR 0004 L1 roadmap (no new ADR); note non-React live playground remains deferred (ADR 0003).

## 5. Validation

- [x] 5.1 Run `pnpm vitest run` (full suite), `pnpm typecheck`, and `pnpm lint` (0 errors; pre-existing `any` warnings allowed); `openspec validate custom-elements-manifest-extractor --strict` passes.
- [x] 5.2 Confirm no new runtime dependency and no `pnpm-lock.yaml` change (JSON-only parsing); React/Vue `<API>` output and `tests/auto-api.test.ts` are unchanged; the diff excludes the pre-existing `.pi/taste/taste/taste.md` worktree change.

## Workflow follow-up

- Implementation on a feature branch after explicit apply; archive with `openspec archive custom-elements-manifest-extractor` after review and sync specs.
- Separate future changes (not this one): Angular extractor, Svelte extractor, React Native verification; L2 multi-framework playground only if evidence and resourcing justify reopening ADR 0003.
