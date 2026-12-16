# Proposal

## Why

v0.4.0 shipped several opt-in features and dev/build parity behavior in commit `fba1c5f`
("finish deferred openspec changes without evidence gate"), and the corresponding archived
changes checked their tasks, but their OpenSpec deltas were never updated before archive. The
archive sync therefore produced main specs that under-describe released, tested behavior: the new
`SandboxFrame` client export has no spec, `discoverDocDirs({ namespace })`/`prefix` and
`i18n.slugTranslations` are shipped and tested but unspecced, and the `modifySearchDocuments` dev
middleware path is not explicitly covered. Two explicitly **deferred** decisions (automatic
nav/sidebar generation, full playground sandbox runtime) were closed inside archived tasks with no
active record, so they are invisible to `openspec list`.

This change reconciles the specs with the released code and records the deferred decisions with
their rationale and revisit triggers. It is spec/decision reconciliation only: it changes no
runtime behavior.

## What Changes

- **New capability `demo-sandbox`**: spec the opt-in `SandboxFrame` component exported from
  `dommief/client` — a static, self-contained HTML iframe using `srcDoc`, with a restrictive
  default `sandbox="allow-scripts"` (no `allow-same-origin`), overridable `sandbox`/`title`/`height`,
  and no automatic application to existing demos.
- **`workspace-discovery`**: add the opt-in package namespace/prefix behavior
  (`discoverDocDirs({ namespace: true })` → `prefix`, and `docDirs[].prefix` route namespacing that
  prevents cross-package `route_duplicate`). Clarify that a supplied custom `include` filter
  **replaces** the default `.`/`_`/`node_modules` filter, matching the shipped code, its JSDoc, and
  the existing filtering scenario.
- **`i18n-routing`**: add opt-in per-locale `i18n.slugTranslations` — path segments are translated
  by locale after normalization, untranslated segments pass through, and `alternates`/canonical
  grouping stays keyed by the source route so hreflang links remain correct.
- **`plugin-hooks`**: state explicitly that `modifySearchDocuments` runs both when the search index
  is built and in the dev search middleware, with the same registration-order chaining and
  `undefined`-keeps-previous semantics.
- **Record deferred, not-built work** (no code, no active change): (1) fully automatic
  nav/sidebar generation from the content tree / implicit workspace globbing — the opt-in
  `discoverDocDirs()` dynamic `docDirs` path is the current answer, and auto-nav stays deferred
  pending a route-stability/slug/ordering decision and concrete demand; (2) full playground sandbox
  runtime (dependency provisioning, lifecycle, threat model) — the static opaque-origin
  `SandboxFrame` covers current isolated-HTML needs; the larger runtime stays deferred until a real
  interactive playground requires it.

No **BREAKING** changes: every shipped addition is opt-in/additive, and the `include` wording
clarification documents existing behavior rather than changing it.

## Capabilities

### New Capabilities

- `demo-sandbox`: the opt-in sandboxed iframe frame component for isolated demo/playground HTML,
  its public export and props, and its restrictive default security posture.

### Modified Capabilities

- `workspace-discovery`: adds the opt-in namespace/prefix requirement and clarifies the custom
  `include` filter replacement semantics for `discoverDocDirs`.
- `i18n-routing`: adds the opt-in localized route slug translation requirement.
- `plugin-hooks`: clarifies dev-server middleware parity for the `modifySearchDocuments` search
  document hook.

## Impact

- Specs and planning artifacts, plus one test-only regression, with no production runtime code or dependency changes. A small `tests/workspace.test.ts` case pins the custom-`include` replacement semantics that already ship (`opts.include ?? defaultFilter`); this adds coverage, not a behavior change.
- Evidence (already shipped in v0.4.0, commit `fba1c5f`):
  - `packages/core/src/client/SandboxFrame.tsx`, `packages/core/src/client/index.tsx`,
    `tests/sandbox-frame.test.tsx`, `tests/api-surface.test.ts`.
  - `packages/core/src/workspace.ts`, `packages/core/src/routes.ts`,
    `packages/core/src/types.ts`, `tests/workspace.test.ts`, `tests/routes.test.ts`.
  - `packages/core/src/config.ts`, `packages/core/src/routes.ts`, `packages/core/src/types.ts`,
    `tests/routes.test.ts`.
  - `packages/core/src/vite/searchIndexPlugin.ts`, `packages/core/src/search.ts`,
    `tests/vite-plugins.test.ts`, `tests/plugins-contract.test.ts`.
- After the change is applied and archived/synced, `openspec/specs/` gains `demo-sandbox` and
  updated `workspace-discovery`, `i18n-routing`, and `plugin-hooks` specs. The deferred decisions are
  recorded in this change's `design.md`; no zombie active changes are created for them.
