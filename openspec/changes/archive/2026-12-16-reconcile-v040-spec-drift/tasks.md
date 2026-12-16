# Tasks

## 1. demo-sandbox delta verification

- [x] 1.1 Verify `SandboxFrame` props, defaults, and export match `specs/demo-sandbox/spec.md`: `html` renders into `srcDoc`, default `sandbox="allow-scripts"` with no `allow-same-origin`, overridable `sandbox`/`title`/`height`, exported from `dommief/client`. Evidence: `packages/core/src/client/SandboxFrame.tsx`, `packages/core/src/client/index.tsx`, and `pnpm vitest run tests/sandbox-frame.test.tsx`.
- [x] 1.2 Verify the component is opt-in and not auto-applied to the markdown/Demo pipeline: grep shows only the client export and tests reference `SandboxFrame`; `Demo.tsx` and the markdown transform do not import it.

## 2. workspace-discovery delta verification

- [x] 2.1 Verify namespace/prefix behavior matches the ADDED requirement: `discoverDocDirs({ namespace: true })` returns a per-entry `prefix`, and `docDirs[].prefix` is joined onto route ids in `scanRoutes` so two packages with the same relative route (e.g. `index.md`) do not raise `route_duplicate`. Evidence: `packages/core/src/workspace.ts`, `packages/core/src/routes.ts`, `packages/core/src/types.ts`; `pnpm vitest run tests/workspace.test.ts tests/routes.test.ts`.
- [x] 2.2 Add a test-only regression for the MODIFIED scenario "Custom include replaces the default exclusions": with `packages/.hidden/docs` present, `discoverDocDirs({ include: (n) => n.startsWith('.') })` returns the `.hidden` entry while default `discoverDocDirs()` skips it. No production code change (behavior already ships via `opts.include ?? defaultFilter`). Verify with `pnpm vitest run tests/workspace.test.ts`.
- [x] 2.3 Verify the standard-layout, custom-layout, filtering, and missing-root scenarios match the existing cases in `tests/workspace.test.ts`.

## 3. i18n-routing slugTranslations delta verification

- [x] 3.1 Verify segment translation after route normalization, untranslated-segment passthrough, opt-in default-off, and `alternates`/canonical grouping by source route match `specs/i18n-routing/spec.md`. Evidence: `packages/core/src/config.ts`, `packages/core/src/routes.ts`, `packages/core/src/types.ts`; `pnpm vitest run tests/routes.test.ts` (i18n slug translation describe).

## 4. plugin-hooks dev parity delta verification

- [x] 4.1 Verify `modifySearchDocuments` runs in both the dev search middleware and the built index with registration-order chaining and `undefined`-keeps-previous semantics. Evidence: `packages/core/src/vite/searchIndexPlugin.ts` (passes `hooks: state.host()` into the shared index builder), `packages/core/src/search.ts`, `packages/core/src/plugins.ts`; `pnpm vitest run tests/vite-plugins.test.ts tests/plugins-contract.test.ts`.

## 5. Change validation

- [x] 5.1 `openspec validate reconcile-v040-spec-drift` reports valid and `pnpm vitest run` is fully green; run the repo's typecheck/lint if defined.
- [x] 5.2 Confirm the change contains no production runtime code edits: only `openspec/changes/reconcile-v040-spec-drift/**` planning artifacts plus the test-only addition in task 2.2.

## Workflow follow-up

- After review and explicit approval, run the apply workflow to check off verification tasks and land the 2.2 regression test.
- Archive the change (`openspec archive reconcile-v040-spec-drift`) to sync the deltas into the main specs; confirm `openspec/specs/` gains `demo-sandbox` and updated `workspace-discovery`, `i18n-routing`, and `plugin-hooks`.
- Optional, separate from this change: promote the two deferred decisions (auto-nav generation; full sandbox runtime) to ADR or `docs/backlog`; clean up the stale `packages/core/src/search.ts:29` comment; add a distinct miss reason for non-cacheable `<API>` pages.
