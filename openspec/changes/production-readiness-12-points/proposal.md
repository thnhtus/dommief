# production-readiness-12-points

## Why

A senior developer evaluating dommief against a real production project identified 12 concrete pain points: dependency/peer mismatch (React 19 vs project React 18), standalone dev server (no integration with Next.js/Nuxt), incomplete library preset (only parity-phase changes on unmerged branches), strict zod ConfigSchema blocking ad-hoc keys, theme slot limitation (core logic not overridable), SSR guard blank pages for client-only demo code, client-only search index (slow mobile), linkCheck slowing large builds, missing i18n workflow tooling, no auth/private docs support, weak CI integration for the docs project, and unstable v0.1.0 API surface.

## What Changes

Add production-readiness capabilities to the dommief core package:

- #1-#2: Peer dependency policy (warn on React/React Router version mismatch) and dev-server middleware mode (no standalone port) for integration with existing frameworks.
- #3: Library preset enhancements (API table generation via ts-morph, demo SEO, component categorization).
- #4: Config schema passthrough (escape hatch for Vite options) while keeping strict top-level validation.
- #5: Theme hook system (wrapSlot / modifySlotProps / registerSlots) on top of existing slot/layout override model.
- #6: SSR auto-exclusion for client-only code in demo components (window/document/localStorage usage) and safe placeholder rendering during prerender.
- #7: Chunked client search index (manifest + lazy-loaded chunks) to reduce index payload.
- #8: Link check with concurrency, cache (hash + TTL), ignore patterns, and opt-out flag.
- #9: i18n workflow: extract CLI, fallback chain, auto hreflang link tags.
- #10: Auth middleware support (header/cookie/token/custom provider, protected route patterns) plus SSG noEmit for protected routes.
- #11: CI workflow template + test script flags for CI.
- #12: Version stability registry (API_STABILITY, breaking change log) and changesets-based release process.

## Out of Scope

- Full i18n translation platform (only extraction workflow).
- Replacing dommief with Next.js/Nuxt; dommief remains a Vite-native static generator.
- Marketplace for third-party themes beyond slot/layout/hooks extension model.
- Performance benchmark suite beyond link check and search chunking thresholds.

## Impact

12 capability additions, mostly additive. No breaking change to existing config keys. New options are additive and default to current behavior. Requires adding devDependency `ts-morph` (for #3) and updating peer dependency ranges in root package.json.
