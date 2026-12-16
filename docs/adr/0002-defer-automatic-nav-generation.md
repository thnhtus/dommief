# ADR 0002 — Defer automatic nav/sidebar generation; keep explicit opt-in doc discovery

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** OpenSpec change `auto-route-zero-config` (archived 2026-12-15), reconciled by `reconcile-v040-spec-drift`
- **Deferred:** implicit workspace globbing and fully automatic nav/sidebar generation from the content tree
- **Revisit when:** a concrete adopter requests zero-config aggregation AND a route-stability/slug/nav ordering decision is agreed

## Context

Zero-config docs requested that routes and navigation be generated automatically from the content
tree, including implicit aggregation of packages in a monorepo. Routing today is explicit: adopters
list `docDirs`, and the opt-in `discoverDocDirs()` helper can build that list from workspace packages.
Core never globs workspace packages on its own (the `workspace-discovery` capability: "No implicit
aggregation").

The archived `auto-route-zero-config` proposal was deferred: there was no adopter request (survey
2026-12-15), and automatic navigation needs unresolved decisions about ordering, visibility,
hierarchy, slug stability, and route collisions.

## Decision

- Keep routing and aggregation explicit and opt-in. The supported monorepo path is
  `[...discoverDocDirs()]` passed to `docDirs`, with optional `{ namespace: true }` package prefixes
  and `i18n.slugTranslations` to keep URLs and alternates stable when aggregating several packages.
- Do NOT add implicit workspace globbing or automatic nav/sidebar generation now. Navigation stays
  driven by page frontmatter.
- The deferred future work (implicit glob, fully generated nav) is not committed to a release. It is
  recorded here so the deferral stays visible outside the archived OpenSpec change.

## Consequences

- Current sites and the default config are unchanged; no route can appear or move implicitly, so
  route and URL stability is predictable.
- Adopters with many packages use the explicit helper; the small amount of boilerplate is the
  trade-off for stability and a clear collision policy.
- If revisited, the prerequisite is a written decision on route stability, slug rules, and nav
  ordering/visibility/hierarchy. Only then should an OpenSpec change propose the behavior.
