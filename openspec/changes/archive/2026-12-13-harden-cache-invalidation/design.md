# Design

## Context

See `proposal.md` for the motivation (the 2026-12-12 stale-cache e2e failure and the unchanged
manual versions since `v0.3.0`). Current mechanics:

- `computePipelineHash` (`packages/core/src/cache.ts`) hashes markdown options (`code`), the
  user-supplied remark/rehype plugin functions (`String(p)`), and the manual `CODE_PIPELINE_VERSION`
  (`packages/core/src/markdown/rehype-code.ts`). It does not see the built-in local transformers.
- The built-in transformers are a fixed, statically imported processor list in
  `transformMarkdown` (`packages/core/src/markdown/index.ts`): local `remarkContainer`, `remarkMeta`,
  `remarkCodeMeta`, `remarkDemoMeta`, and local rehype plugins (`rehypeSlug`, `rehypeLink`,
  `rehypeImg`, `rehypeDesc`, `rehypeTaskList`, `rehypeStrip`, `rehypeText`, `rehypeDemo`,
  `rehypeCode`, `rehypeApi`, ...), plus external unified/remark/rehype/shiki plugins.
- The pipeline hash is computed once per markdown file load in `packages/core/src/vite/plugin.ts`
  and passed as `pipelineHash` into `TransformCache.getOrCompute`. `KeyInput.pipelineHash` is a
  string; the manifest stores that string per file.
- `CACHE_VERSION = 4` is a manual global version used as the default `KeyInput.version`;
  `CODE_PIPELINE_VERSION = 'shiki4-v1'` is a manual code/shiki axis.
- The package builds with **tsup** to a small set of bundles (`dist/index.js`, `dist/cli.js`,
  `dist/theme-api.js`); there is no `dist/markdown/` directory in the packed artifact. The cache
  directory `.dommief/cache` is deliberately outside the SSR output dir that `emptyOutDir` cleans,
  so it persists across builds and package upgrades.

## Goals / Non-Goals

**Goals:**

- Cache keys change automatically when built-in local transformer logic changes, with no manual
  version bump, in both monorepo dev (source via vitest/tsx) and the packed consumer (tsup `dist`).
- No cache payload schema change and no `KeyInput` shape change; negligible added build cost.
- Preserve the existing manual version escape hatches for payload format and external dependency
  behavior, and document when a human still has to bump them.
- Pin the behavior with unit tests and the first capability spec (`build-cache`).

**Non-Goals:**

- Full module-graph/content hashing of every source file or external dependency.
- Runtime filesystem reads of individual transformer module files (incompatible with the tsup
  single-file bundle layout in consumers).
- Changing the `CachePayload` shape, the `CACHE_VERSION` value, CLI flags, or configuration.
- Fixing the unrelated `hydrate-ssr` timing flake; cutting a release; the deferred discovery items
  DM-937/938/939/945; or the deferred UI overhaul.

## Decisions

### D1. Hash the local built-in plugin function sources into the pipeline identity

`markdown/index.ts` already owns the ordered list of local built-in remark/rehype plugin functions
it passes to the processor. Export an identity for that list and feed it into the existing
`computePipelineHash` call.

- **Chosen mechanism:** derive the identity from the loaded function values via `String(fn)`
  (function source), hashed with the existing sha256/stable-stringify helpers, memoized once per
  build process. `vite/plugin.ts` passes this identity as an extra optional input to
  `computePipelineHash`; `cache.ts` includes it in the hashed preimage. `KeyInput.pipelineHash`
  remains a single string, so `KeyInput` and the on-disk manifest shape are unchanged.
- **Local-only boundary:** include the core local remark/rehype modules; exclude external
  unified/remark/rehype/shiki plugins. External behavior is dependency-version governed and partly
  covered by `CODE_PIPELINE_VERSION` plus the markdown options hash; hashing bundled third-party
  code would add cross-version noise and is not the observed incident class.
- **Why `String(fn)` and not reading files:** it works against the actual loaded modules in source
  and bundled form with no `import.meta.url`/extension/path handling, no dev-vs-prod divergence, and
  no new dependency. User-plugin hashing already relies on the same `String(p)` assumption. The
  observed stale-cache incident (DemoCard visitor/self-closing/fence changes) is inside these
  plugin function bodies and nested closures, which `toString()` captures.

**Alternatives considered:**

- *(a2) Read and hash transformer module files from disk at runtime.* Rejected for the packed
  package: tsup emits `dist/index.js` with no `dist/markdown/` tree, so file reads would fail or
  behave differently in consumers versus monorepo dev. It also adds per-process IO and path
  resolution.
- *(b) CI/source-snapshot guard that fails when transformer sources change without a manual
  `CACHE_VERSION` bump.* Considered. It enforces bump discipline on source in-repo and would have
  flagged the miss at PR time, but it does not protect upgraders if a bump is bypassed and is
  largely redundant once runtime automatic identity exists. Keep it as a future option if
  helper-level invalidation misses recur; not built in this change.
- *(c) Only bump `CACHE_VERSION` to 5 now.* Gives a one-time invalidation but no future protection.
  The new hash input already changes every key once (see D3), so a redundant manual bump is not
  required. Maintainers may still bump for an explicit release marker.

### D2. Keep manual versions as the documented escape hatch

Automatic function-source identity covers local transformer function/visitor changes. It does not
see: (1) module-level helpers called by a plugin but defined outside the hashed function values;
(2) external dependency behavior such as shiki/unified internals; (3) transform-affecting code
outside `markdown/`, such as plugin-host collection/ordering in `plugins.ts`; or (4) stored
payload/manifest schema evolution.

Division of responsibility, to be documented in a `cache.ts` comment:

- **Automatic builtin identity** — local remark/rehype transformer function and nested-visitor
  changes.
- **`CODE_PIPELINE_VERSION`** — manual axis for code/shiki pipeline and external highlighting
  behavior not captured by local function source.
- **`CACHE_VERSION`** — manual axis for `CachePayload`/manifest format or global key-semantics
  changes, and an optional deliberate global invalidation marker.

### D3. One-time invalidation via the new hash preimage; no read-path schema change

Adding the builtin identity to the `computePipelineHash` preimage changes every computed
`pipelineHash`, hence every cache key, exactly once. Existing v4 entries therefore miss; the
existing `pipeline-changed` miss reason labels them, and `TransformCache.gc` removes orphaned shards
at `finish()`. No `CACHE_VERSION` bump and no payload migration are needed.

`TransformCache.read()` keeps its current structural check (`code` string + `meta` object);
truncated/unparseable JSON already returns `null` and becomes a miss. We deliberately do **not**
add a required `demos` check: `demos` is an optional `CachePayload` field for historical entries,
existing write/read tests use payloads without it, and the 2026-12-12 stale entry was structurally
valid (it had `demos`) — read validation cannot detect logically stale output, only key
invalidation can. The historical v1-without-`demos` case is already handled by version-derived keys
(see the existing cache test). Stricter read validation would break current tests without
addressing the incident.

## Risks / Trade-offs

- **[Function-source hash can miss module-level helper or external changes]** → Mitigation: the
  documented `CACHE_VERSION` / `CODE_PIPELINE_VERSION` escape hatches; a future CI source-snapshot
  guard (alternative b) if helper-level misses recur. The observed incident is within hashed
  plugin bodies.
- **[Per-page cost of `toString()` + hashing builtins]** → Mitigation: compute the builtin identity
  once per process (memoized) and pass the resulting string into the per-page hash; ~15 small
  functions, negligible relative to markdown transform, and user plugins are already hashed per
  call.
- **[One-time full rebuild after upgrade]** → Expected and safe: only the first build after the
  change/upgrade is a cold miss, then the cache is warm; old shards are GC'd. Note it in release
  notes when maintainers cut v0.4.0/v0.5.0; this change does not publish.
- **[Hash instability across processes or a future minified bundle]** → Plain function references
  return stable source text with no per-process ids (same assumption as existing user-plugin
  hashing). If minification is ever enabled, output remains deterministic per published build and
  still invalidates correctly, possibly at coarser granularity. A unit test pins determinism and
  source-change sensitivity.
- **[Wrong local/external plugin boundary]** → The local list is explicit and owned by
  `markdown/index.ts`; external plugins are deliberately excluded, with `CODE_PIPELINE_VERSION`
  retained for code/shiki behavior.

## Migration Plan

No data migration and no config/CLI change. Ship the code, tests, and spec. On the first
`dommief build` after upgrade, pages miss once, recompute, write new entries, and old shards are
garbage-collected. Rollback is a revert: entries written by the new build are valid v4 payloads, and
a reverted build simply rebuilds against its own keys and rewrites them (cold cache, no corruption).
Release-note the one-time invalidation when the maintainers publish; this change does not tag or
publish.
