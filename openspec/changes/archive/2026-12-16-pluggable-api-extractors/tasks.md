# Tasks

## 1. Extractor interface, registry, and React refactor

- [x] 1.1 Define the `ApiExtractor` interface (`id`, `handles(filePath)`, `extract(src, filePath)`) and reuse/export the normalized `ApiEntry`/`ApiProp` types in `packages/core/src/markdown/`; verify `pnpm typecheck`.
- [x] 1.2 Add an extractor registry that resolves a source file to the first matching extractor (built-ins, then plugin-contributed), and wire `rehype-api.ts` to parse through the registry instead of calling `react-docgen-typescript` directly; verify `pnpm typecheck`.
- [x] 1.3 Move the existing `buildApiTable`/`loadDocgen` react-docgen-typescript logic into a built-in React/TS extractor with unchanged mapping (`displayName`, `description`, props name/type/required/defaultValue/description), lazy docgen load, and the existing actionable warning + non-fatal parse-failure behavior; verify `pnpm vitest run tests/auto-api.test.ts` and the existing API/docgen tests pass.
- [x] 1.4 Preserve external-source `addWatchFile`, content-hash caching, and the non-cacheable transform behavior for `<API>` sources through the new registry path; verify cache/API tests (`tests/cache.test.ts`, `tests/cache-build.test.ts`, `tests/auto-api.test.ts`) stay green.

## 2. Plugin host hook `addApiExtractors`

- [x] 2.1 Add `addApiExtractors?: () => ApiExtractor | ApiExtractor[] | void` to `DommiefPlugin` in `packages/core/src/plugins.ts`, an `apiExtractors` `Hook`, loader registration, and an `applyApiExtractors()` tap that flattens built-ins + plugin extractors in registration order and ignores `undefined`/empty contributions (same semantics as `applyModifySearchDocuments`); verify `pnpm typecheck`.
- [x] 2.2 Add unit tests in `tests/plugins-contract.test.ts` (and/or `tests/vite-plugins.test.ts`): a plugin-contributed extractor is registered/routed in order; no hook or `undefined`/empty result leaves the built-in extractor list unchanged; verify `pnpm vitest run tests/plugins-contract.test.ts tests/vite-plugins.test.ts`.

## 3. Vue 3 SFC adapter and optional dependency

- [x] 3.1 Add `packages/core/src/markdown/extractors/vue.ts` handling `.vue`: dynamically/lazily load `vue-docgen-api` via `createRequire` only when a `.vue` source is encountered, parse/`parseSource`, and map component `displayName`/`description`/props (`name`, `type.name`, `required`, `defaultValue.value`, `description`) to normalized entries; append events/slots to the description best-effort; return empty/`null` on no component; verify `pnpm typecheck`.
- [x] 3.2 Handle a missing `vue-docgen-api` module as an actionable install-hint warning (non-fatal, via the extractor `ctx.warn` sink), without affecting React extraction; covered by the optional-adapter warn contract test in `tests/api-extractors.test.ts`.
- [x] 3.3 Declare `vue-docgen-api` under `peerDependencies` + `peerDependenciesMeta.optional = true` in `packages/core/package.json` (NOT a hard dependency); add it as a devDependency for local tests; verify `pnpm install` and `pnpm typecheck`, and that React-only code paths do not statically import Vue tooling.
- [x] 3.4 Add a Vue SFC fixture and a transform/extractor test (`.vue` with props + description); verify `pnpm vitest run` for the new test file. **Integration caveat — ACCEPTED contract-only coverage (owner decision 2026-12-16, option 1); live SFC parse deferred to a Vue-toolchain follow-up:** deterministic contract/routing/optional-warn tests are delivered in `tests/api-extractors.test.ts` (`handles('.vue')`, registry order, `addApiExtractors`, missing-adapter warn). The live `vue-docgen-api` SFC parse returns empty props in this React-only dev/CI tree because the Vue compiler/framework peer (`vue`/`@vue/compiler-sfc`) is not installed; the adapter code + optional peer are complete. Live SFC props extraction is integration-verified in a Vue project / Vue-toolchain example fixture as a separate follow-up change.

## 4. Docs and framework-scope decision record

- [x] 4.1 Document extractor plugin authoring in `docs/plugins.md`: the `addApiExtractors()` hook, `ApiExtractor` interface/normalized entries, registration order, and the optional `vue-docgen-api` install (`pnpm add -D vue-docgen-api`).
- [x] 4.2 Create `docs/adr/0004-framework-scope.md` from `design.md` Decision 5: L0 framework-agnostic static docs; L1 open extractor host with React built-in + Vue first and the CEM/web-components, Angular, React Native adapter roadmap; L2 non-React live playground explicitly out of scope/deferred (refs ADR 0003 and `library-preset.md` "no dumi-style playground"). Add a short README optional-peer note if the maintainer wants it.

## 5. Full validation

- [x] 5.1 Run `pnpm vitest run` (full suite — 69 files / 453 passed on the merged tree; affected extractor/plugin/auto-api tests re-run green after the exactOptionalPropertyTypes fixes), `pnpm typecheck` (exit 0), and `pnpm lint` (0 errors; pre-existing `any` warnings allowed); `openspec validate pluggable-api-extractors --strict` valid.
- [x] 5.2 Confirm the change contains no React `<API>` output regression (React extractor is a behavior-preserving move; `tests/auto-api.test.ts` + extractor/plugin tests green) and no forced vue-docgen-api dependency for React-only users (optional peer + lazy require); the diff contains only intended files and excludes the pre-existing `.pi/taste/taste/taste.md` worktree change (nothing committed yet).

## Workflow follow-up

- Implementation landed on branch `feat/pluggable-api-extractors`; review the working-tree diff, then commit/push/PR. Archive via `openspec archive pluggable-api-extractors` (syncs the new `api-extraction` spec and the `plugin-hooks` delta into main specs).
- Separate follow-up changes (not this one): Vue-toolchain fixture/example for the live SFC integration test (3.4); `custom-elements-manifest-extractor` (universal web-components standards track, incl. manifest element selection); Angular extractor; React Native verification; revisit non-React live playground (L2) only if demand + resourcing justify reopening ADR 0003.
