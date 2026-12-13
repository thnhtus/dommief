# Proposal

## Why

The markdown transform cache (`.dommief/cache`, DM-406) keys each page by its content, file path,
base, resolved route table, markdown options, user plugin source, and one manual code-pipeline
version. It does **not** include the built-in remark/rehype transformer modules. When core transform
logic changes without a manual `CACHE_VERSION` / `CODE_PIPELINE_VERSION` bump, unchanged pages
produce the same cache key and stale transformed output is served.

This already caused a real failure: the 2026-12-12 e2e run served a stale `.dommief/cache` entry
built before the DemoCard/self-closing fixes (only one demo rendered instead of two), and the
archived `issue-verification.md` recorded the follow-up recommendation that the cache key include
a version/hash of the core transformer. The gap is not only local dev DX. Since `v0.3.0` (14
commits), built-in transform behavior changed — the DemoCard composition, self-closing `<code>` fix
and native `:::demo-card` fence (`2abb3a5`, `229db9b`, `9908718`; PRs #143/#145) — yet
`CACHE_VERSION` is `4` and `CODE_PIPELINE_VERSION` is `shiki4-v1` at both `v0.3.0` and HEAD, and
`git log v0.3.0..HEAD -- packages/core/src/cache.ts packages/core/src/markdown/rehype-code.ts` is
empty. Because `.dommief/cache` is deliberately preserved across builds and the SSR `emptyOutDir`
cleanup (`packages/core/src/build.ts`), the same stale entries can be served to adopters upgrading
`0.3.0 -> 0.4.0`. Cache correctness currently depends on remembering to bump a manual constant;
this change makes core-pipeline invalidation automatic.

## What Changes

- Include the identity/source of the built-in **local** remark/rehype transformer plugins in the
  pipeline cache hash, so a change to core transform logic automatically changes cache keys — in
  monorepo dev and in the packed package — without a manual version bump.
- Derive that identity from the loaded plugin functions (function source), not by reading module
  files at runtime: the package ships as a tsup single-file bundle (`dist/index.js`, no
  `dist/markdown/` directory), and user-plugin hashing already relies on function source. The hash
  is memoized once per build process.
- Keep `CACHE_VERSION` / `CODE_PIPELINE_VERSION` as the explicit escape hatch for what automatic
  source identity cannot observe: stored payload/cache-format changes, external dependency
  (shiki/unified) behavior, and transform-affecting code outside the hashed local plugin set.
  Document the division in `packages/core/src/cache.ts`.
- The new hash input changes every computed pipeline hash/key once, so existing v4
  `.dommief/cache` entries miss and are garbage-collected on the next build; no separate
  `CACHE_VERSION` bump is required. A one-time full rebuild after upgrade is the expected, safe
  user-visible effect; subsequent builds hit cache as before.
- Tests in `tests/cache.test.ts`: built-in pipeline identity participates in the hash; changed
  transformer/plugin source yields a different pipeline hash and cache key; the identity is
  deterministic; existing content/option/user-plugin/version/gc/opt-out/non-cacheable cases stay
  green.
- Start the OpenSpec capability registry — both prior changes set `skip_specs: true` and the empty
  `openspec/specs/` registry was a recorded deferred follow-up. Add the first capability spec,
  `build-cache`, pinning content-addressed reuse, automatic invalidation on core pipeline/version
  change, persistence/safe storage, and the opt-out/non-cacheable behavior.

No cache payload schema change; no public API removal (the added hash input is internal and
optional); no dependency or config change; no release/publish action; no fix for the unrelated
`hydrate-ssr` timing flake (separate change); the deferred discovery items DM-937/938/939/945 and
the deferred UI overhaul remain out of scope.

## Capabilities

### New Capabilities

- `build-cache`: The content-addressed markdown transform cache used by `dommief build` — when
  transformed page output is reused versus recomputed, how core/plugin pipeline and explicit
  version changes invalidate it, persistence and garbage collection of entries, and the
  `--no-cache` / non-cacheable opt-outs.

### Modified Capabilities

None. `openspec/specs/` is empty; this is the first registered capability.

## Impact

- **Code:** `packages/core/src/markdown/index.ts` (expose the local built-in transformer
  identity/hash), `packages/core/src/vite/plugin.ts` (pass it into the pipeline hash at the cache
  input, around the existing `computePipelineHash` call), `packages/core/src/cache.ts` (include the
  extra pipeline identity in `computePipelineHash`; document the automatic-vs-manual version
  division). The `KeyInput` shape and the `CACHE_VERSION` value are unchanged.
- **Tests:** `tests/cache.test.ts` gains invalidation/identity cases; all existing cache tests stay
  green. No e2e spec change; a cold-rebuild e2e run is optional verification.
- **Specs:** new delta
  `openspec/changes/harden-cache-invalidation/specs/build-cache/spec.md`; on archive it syncs to
  `openspec/specs/build-cache/spec.md`, starting the capability registry.
- **User impact:** the first `dommief build` after the upgrade rebuilds all pages once (cache miss)
  and reuses the cache afterward; old cache shards are garbage-collected. No config or CLI change.
- **Gates:** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`; optional cold
  `pnpm test:e2e`.
