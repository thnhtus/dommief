# production-readiness-12-points

## ADDED Requirements

### #1: Peer dependency policy

- The Vite plugin validates peer dependencies (react, react-dom, react-router) at dev-server startup.
- Mismatch or missing peers produce warnings (not build failures).

### #2: Dev-server middleware mode

- Config option `middlewareOnly: true` makes the Vite server expose only middleware (no standalone HTTP listener), so dommief can be integrated into an existing framework (Next.js rewrites / Nuxt plugin).

### #3: Library preset enhancements

- API table generation from TypeScript component props via ts-morph.
- Demo SEO meta tags.
- Component categorization support.

### #4: Config schema passthrough

- Unknown top-level keys are allowed (passthrough) and can be forwarded to the Vite config; top-level known keys remain strictly validated.

### #5: Theme hooks

- `wrapSlot`, `modifySlotProps`, `registerSlots` hooks in a theme hooks module.

### #6: SSR auto-exclusion

- Client-only code patterns (window, document, localStorage) in demo components cause the route to be excluded from SSG (noEmit) and render a placeholder on the server.

### #7: Chunked search index

- Search index split into chunks (manifest + chunk files), lazily loaded.

### #8: Link check options

- Configurable concurrency, cache (hash + TTL), ignore patterns, internalOnly, failOnError.

### #9: i18n workflow

- CLI command `dommief i18n extract`.
- Fallback chain config.
- hreflang link tags generation.

### #10: Auth middleware

- Provider: header, cookie, token, custom function.
- Protected route patterns.
- Protected routes generate noEmit during SSG.

### #11: CI integration

- Workflow template for GitHub Actions.
- Test script flags for CI (junit reporter).

### #12: Version stability

- Version stability registry: stable | beta | unstable.
- Changesets config for releases.
- Breaking change log.
