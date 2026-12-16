# Design

## Context

v0.4.0 (commit `fba1c5f`, "finish deferred openspec changes without evidence gate") shipped opt-in
features and dev/build parity behavior, and checked the archived changes' tasks, but never updated
their OpenSpec deltas before archive. The main specs therefore under-describe released, tested
behavior, and two explicitly deferred decisions are buried in archived tasks. This change
reconciles specs with the shipped code and records those decisions. See `proposal.md` for the why
and the evidence file list; this doc covers how the deltas are scoped and the deferred decisions.

## Goals / Non-Goals

**Goals:**

- Make `openspec/specs/` describe released, tested v0.4.0 behavior: `SandboxFrame`, workspace
  namespace/prefix, `i18n.slugTranslations`, and `modifySearchDocuments` dev parity.
- Record the two de-scoped decisions with rationale and revisit triggers so they are not lost in
  the archive.
- Resolve the `include`-filter semantics ambiguity in favor of the documented, shipped behavior.

**Non-Goals:**

- No new runtime feature, no behavior change, no refactor, no dependency change.
- Not implementing automatic nav/sidebar generation or the full playground sandbox runtime.
- Not creating active OpenSpec changes for deferred work (that would re-introduce open changes for
  unapproved speculative work). Decisions live here; optional later promotion to ADR/backlog.
- Not addressing minor observability/comment polish (see Open Questions) — none of it makes the
  current specs false.

## Decisions

1. **One combined reconciliation change, not per-capability changes.** All four deltas share one
   theme (v0.4.0 spec drift from a single commit) and are docs/spec-only with zero code risk.
   Splitting would mean four propose/archive cycles. Alternative — one change per capability — is
   cleaner history but disproportionate for a backfill.

2. **`demo-sandbox` is a new capability, not part of `public-api-stability` or a theme spec.**
   `SandboxFrame` is an isolated iframe runtime with its own security contract (sandbox attribute,
   opaque origin, opt-in). `public-api-stability` governs export governance and the surface
   snapshot, not component behavior; no existing capability owns client components or sandboxing.
   The archived proposal already named the future capability `demo-sandbox`.

3. **Namespace/prefix is an ADDED requirement on existing `workspace-discovery`.** It is the same
   `discoverDocDirs` / `docDirs` aggregation behavior, so it belongs with the existing capability;
   one existing requirement is MODIFIED only to clarify `include` replacement and point at the new
   requirement.

4. **`slugTranslations` is ADDED to existing `i18n-routing`.** It is locale-aware route/path
   generation with alternates grouping; the archived `i18n-gaps` change deltas were `i18n-routing`
   and `i18n-messages`, and this behavior is routing, not message catalogs.

5. **`include` custom filter replaces the default exclusions (spec clarification, no code change).**
   Shipped code is `opts.include ?? defaultFilter`; the JSDoc calls the dot/underscore/`node_modules`
   skip the default, and the existing scenario says a supplied `include` returns "only matching"
   directories. Together these indicate replacement semantics. The spec is clarified to match.
   Alternative — composing the default skip on top of a user `include` — is marginally safer against
   scanning `node_modules`, but it would be an unrequested behavior/code change; adopters who want
   both can compose their filter. If compose is later preferred, it is a separate one-line code
   change plus a test.

6. **Deferred work is recorded as decisions, not active changes.** Both items below were explicitly
   de-scoped in archived proposals/tasks. Creating active proposal changes would make them appear
   as unfinished work the team has not approved. They are recorded here with revisit triggers; the
   durable, non-zombie alternative is an ADR or `docs/backlog/` (`DM-xxx`) record, offered as a
   follow-up.

## Risks / Trade-offs

- **Spec-after-code:** requirements describe what shipped code and tests already do, rather than a
  reviewed-forward design. → Mitigation: every requirement is grounded in existing code/tests
  (paths in proposal.md); the apply phase verifies each scenario against those tests and runs the
  suite; no behavior beyond the cited evidence is asserted.
- **MODIFIED blocks replace whole requirements at archive:** dropping an existing scenario would
  lose detail. → Mitigation: copied the full current requirement blocks (`Opt-in package doc
  discovery`, `Search document hook`) and only clarified/added; untouched requirements (`No implicit
  aggregation`, `Vite plugin hook`, Accept-Language redirect) are not in the deltas.
- **Deferred items remain in change/archive docs rather than active specs.** → Mitigation: explicit
  Deferred Decisions section below plus proposal out-of-scope; optional ADR/backlog promotion.
- **Replacement `include` could let a custom filter accept normally-skipped dirs.** → Mitigation:
  this is explicit, opt-in, caller-controlled, and documented; the default (no `include`) still
  skips `.`/`_`/`node_modules`; practical risk is low because `packagesDir` is normally `packages/`,
  not the repo root where `node_modules` lives.

## Deferred Decisions

### 1. Automatic nav/sidebar generation and implicit workspace globbing

- **Current answer (shipped):** opt-in `[...discoverDocDirs()]` dynamic `docDirs`; core does not
  glob workspace packages implicitly (`workspace-discovery` "No implicit aggregation");
  nav/sidebar stay driven by frontmatter; `i18n.slugTranslations` and `docDirs` `prefix` keep URLs and
  route ids stable when aggregating multiple packages.
- **Deferred:** fully automatic nav/sidebar generation from the content tree and any implicit
  package globbing.
- **Why:** needs an agreed route-stability/slug/nav ordering/visibility/hierarchy decision; no
  adopter request (survey 2026-12-15); frontmatter nav already covers current sites. Source: archived
  `2026-12-15-auto-route-zero-config` (proposal marked defer; tasks record the opt-in path and the
  de-scope).
- **Revisit when:** concrete adopter demand appears together with an agreed route/slug/nav stability
  design.

### 2. Full playground sandbox runtime

- **Shipped:** opt-in static `<SandboxFrame>` (specified in the new `demo-sandbox` capability),
  running isolated HTML with `sandbox="allow-scripts"` and no `allow-same-origin`.
- **Deferred:** runtime dependency provisioning (installing packages in the sandbox), a live
  dev/build server, lifecycle management, and a full security threat model.
- **Why:** large product and security surface; no concrete interactive-playground request; the
  static opaque-origin frame covers current isolated-HTML demos. Source: archived
  `2026-12-15-iframe-playground-sandbox` (proposal marked defer; tasks record the shipped opt-in
  component and the de-scoped runtime).
- **Revisit when:** a real playground needs npm dependencies or a long-lived runtime; do the threat
  model and lifecycle design first.

## Migration Plan

Spec/docs-only; no runtime migration or rollback of code. On apply: verify each delta against the
cited code/tests, run the unit suite (and optionally tsc/eslint), check off tasks, then archive and
sync so `openspec/specs/` updates. Rollback is reverting the archive/sync commit; specs return to
prior text and released code is unaffected.

## Open Questions

- Promote the two deferred decisions to standalone ADR or `docs/backlog/` (`DM-xxx`) records for
  durable visibility outside the OpenSpec archive? Default: keep them in this design unless
  requested.
- Optional minor cleanup, not required for spec truth: stale comment at
  `packages/core/src/search.ts:29` ("dev server hiện không truyền hooks") — dev now passes
  `hooks: state.host()`; add a dedicated test for custom `include` replacement; and give non-cacheable
  `<API>` pages a distinct miss reason instead of `new`. Separate small change if wanted.
