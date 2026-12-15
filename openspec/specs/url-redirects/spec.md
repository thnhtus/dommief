# url-redirects Specification

## Purpose

Sites that migrate URLs keep inbound links working through a declarative redirect map, without a
runtime server.

## Requirements

### Requirement: Declarative redirect map

The configuration SHALL accept `redirects: { '<from>': '<to>' }` where both sides start with `/`
and are resolved relative to `base`. A redirect pointing to itself MUST be rejected as an invalid
configuration.

#### Scenario: Invalid redirect is rejected

- **WHEN** a redirect key or value does not start with `/`, or a redirect points to itself after normalization
- **THEN** config resolution fails with `config_invalid`

### Requirement: Prefix redirects

A redirect key ending in `/*` SHALL be treated as a prefix redirect: it matches the prefix itself and any
path below it, and the unmatched remainder of the path is appended to the target. An exact key MUST win over
any prefix, and the longest matching prefix MUST win among prefixes. A `*` anywhere other than the end of a
key, an empty prefix (`/*`), or a `*` in the target MUST be rejected as an invalid configuration.

#### Scenario: Nested path follows the prefix target

- **WHEN** `redirects` contains `'/old/*': '/new'` and a visitor opens `/old/a/b`
- **THEN** the visitor is redirected to `/new/a/b`

#### Scenario: Exact key wins over prefix

- **WHEN** `redirects` contains both `'/old/*': '/new'` and `'/old/special': '/elsewhere'`
- **THEN** `/old/special` redirects to `/elsewhere` and `/old/other` redirects to `/new/other`

#### Scenario: Prefix redirects are client-only

- **WHEN** the build processes a prefix redirect entry
- **THEN** no static redirect file is emitted for it and a warning is logged (the concrete child paths are unknown)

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
