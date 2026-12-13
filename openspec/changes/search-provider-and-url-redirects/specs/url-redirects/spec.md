# Spec Delta

## Purpose

Sites that migrate URLs keep inbound links working through a declarative redirect map, without a
runtime server.

## ADDED Requirements

### Requirement: Declarative redirect map

The configuration SHALL accept `redirects: { '<from>': '<to>' }` where both sides start with `/`
and are resolved relative to `base`. A redirect pointing to itself MUST be rejected as an invalid
configuration.

#### Scenario: Invalid redirect is rejected

- **WHEN** a redirect key or value does not start with `/`, or a redirect points to itself after normalization
- **THEN** config resolution fails with `config_invalid`

### Requirement: Build-time redirect output

For every redirect entry that does not collide with a real prerendered route, the build SHALL emit
`<outDir>/<from>/index.html` containing a `<meta http-equiv="refresh">`, a canonical link to the
target, a `noindex` robots directive, and a script that preserves the query string and hash.

#### Scenario: Static host serves the redirect

- **WHEN** the site is built and a visitor opens a redirected path on a static host
- **THEN** the emitted HTML navigates to the target path with query and hash preserved

#### Scenario: Redirect collides with a real route

- **WHEN** a redirect source path is also a real prerendered route
- **THEN** the build keeps the real page and logs a warning instead of overwriting it

### Requirement: Client-side redirect in dev

In dev and SPA fallback (no static redirect file), the client SHALL redirect to the mapped target
before hydration, applying `base`.

#### Scenario: Dev server redirects old path

- **WHEN** the dev server serves a path present in the redirect map
- **THEN** the browser location is replaced with the target (with `base`) before the app hydrates
