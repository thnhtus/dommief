# workspace-discovery Specification

## Purpose

A docs site can aggregate content from several packages in one workspace through an explicit helper
instead of relying on implicit globbing, so route collisions stay predictable.

## Requirements

### Requirement: Opt-in package doc discovery

The package SHALL export `discoverDocDirs(options?)` that returns `{ dir }[]` for every
`<packagesDir>/<package>/<docsDir>` directory that exists, sorted by package name, skipping names
starting with `.` or `_` and `node_modules`.

#### Scenario: Standard layout

- **WHEN** `packages/core/docs` and `packages/ui/docs` exist and `packages/cli` has no docs dir
- **THEN** `discoverDocDirs()` returns `[{ dir: 'packages/core/docs' }, { dir: 'packages/ui/docs' }]`

#### Scenario: Custom layout

- **WHEN** called with `{ packagesDir: 'modules', docsDir: 'src' }`
- **THEN** it returns `{ dir }` entries for `modules/<name>/src` directories

#### Scenario: Filtering and empty results

- **WHEN** an `include` filter is supplied, or the packages root does not exist
- **THEN** only matching, existing directories are returned (an empty array when none match)

### Requirement: No implicit aggregation

Core routing MUST NOT glob workspace packages on its own; aggregation only happens when the adopter
passes the discovered directories into `docDirs`.

#### Scenario: Default configuration is unchanged

- **WHEN** a project does not call `discoverDocDirs()`
- **THEN** routes come only from the configured `srcDir`/`docDirs`, exactly as before
