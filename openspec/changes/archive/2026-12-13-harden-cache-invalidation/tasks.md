# Tasks

## 1. Built-in transform pipeline identity

- [x] 1.1 In `packages/core/src/markdown/index.ts`, export the ordered list of **local** built-in remark/rehype plugin functions already used by `transformMarkdown` (exclude external unified/remark/rehype/shiki plugins) and a memoized identity hash of their sources (`String(fn)` via the existing sha256/stable-stringify helpers, computed once per process). Verify with `pnpm typecheck`.
- [x] 1.2 In `packages/core/src/cache.ts`, extend `computePipelineHash` to include the built-in pipeline identity input, and add a comment documenting the division: automatic identity covers local transformer/visitor changes; `CODE_PIPELINE_VERSION` covers code/shiki external behavior; `CACHE_VERSION` covers payload/manifest format and deliberate global invalidation. Verify with `pnpm typecheck`.
- [x] 1.3 In `packages/core/src/vite/plugin.ts`, pass the built-in identity into the existing `computePipelineHash` call at the transform cache input. Keep the `KeyInput` shape and the `CACHE_VERSION` value unchanged. Verify with `pnpm typecheck && pnpm lint`.
- [x] 1.4 Add unit tests in `tests/cache.test.ts`: the built-in identity participates in the pipeline hash; changing a built-in/plugin function source changes `computePipelineHash` and the resulting `hashKey`; the identity is deterministic across calls; and a hash computed without the built-in identity (the old preimage) differs from one computed with it, proving existing v4 entries invalidate once. Keep all existing cache tests green. Verify with `pnpm vitest run tests/cache.test.ts`.

## 2. Regression, gates, and packed-artifact verification

- [x] 2.1 Run the full unit/type/lint gates `pnpm typecheck && pnpm lint && pnpm test`; verify exit 0 and no cache-related regressions; record the passing test count.
- [x] 2.2 Verify the production bundle and packed consumer still work, and that no runtime filesystem read of transformer modules was introduced (identity comes from loaded functions, compatible with the tsup single-file `dist`): run `pnpm build` then `node scripts/smoke-tarball.mjs`; verify both exit 0.
- [x] 2.3 Optional cold-cache e2e confirmation of the original stale-cache incident: clean the regenerable gitignored build outputs (`examples/library/dist`, `examples/library/.dommief/cache`), run the repo's configured Playwright flow (`pnpm test:e2e`, using the already-configured port — do not start a duplicate dev server), and confirm the library DemoCard/demo spec passes from a cold build; record the pass/skip count. If the known `hydrate-ssr` 30ms timing flake appears under parallel load, rerun that spec in isolation and note it as the separate, already-tracked flake rather than a regression of this change.

## Workflow follow-up

- Implement groups 1–2 only after leaving OpenSpec explore mode; explore captures planning artifacts, not code.
- Commit on a feature/fix branch and open a PR following the repo's branch/PR/review/CI workflow; do not push directly to a protected branch without explicit owner approval.
- After the PR merges and gates are green, archive with `openspec archive harden-cache-invalidation --yes` (post-merge chore pattern) so the delta syncs to `openspec/specs/build-cache/spec.md`; commit the archive per the established chore workflow.
- Release-note the one-time cache invalidation / full rebuild when maintainers cut v0.4.0/v0.5.0; this change does not tag or publish.
