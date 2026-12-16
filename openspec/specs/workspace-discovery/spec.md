# workspace-discovery Specification

## Purpose

A docs site can aggregate content from several packages in one workspace through an explicit helper
instead of relying on implicit globbing, so route collisions stay predictable.

## Requirements

### Requirement: Opt-in package doc discovery

The package SHALL export `discoverDocDirs(options?)` that returns `{ dir }[]` for every
`<packagesDir>/<package>/<docsDir>` directory that exists, sorted by package name. By default it
skips names starting with `.` or `_` and `node_modules`; a supplied `include` function replaces that
default filter, so only names it accepts are considered. Namespace mode may add a `prefix` per entry.

#### Scenario: Standard layout

- **WHEN** `packages/core/docs` and `packages/ui/docs` exist and `packages/cli` has no docs dir
- **THEN** `discoverDocDirs()` returns `[{ dir: 'packages/core/docs' }, { dir: 'packages/ui/docs' }]`

#### Scenario: Custom layout

- **WHEN** called with `{ packagesDir: 'modules', docsDir: 'src' }`
- **THEN** it returns `{ dir }` entries for `modules/<name>/src` directories

#### Scenario: Filtering and empty results

- **WHEN** an `include` filter is supplied, or the packages root does not exist
- **THEN** only matching, existing directories are returned (an empty array when none match); a
  supplied `include` fully replaces the default `.`/`_`/`node_modules` filter

#### Scenario: Custom include replaces the default exclusions

- **GIVEN** `packages/.hidden/docs` exists
- **WHEN** `discoverDocDirs({ include: (name) => name.startsWith('.') })` is called
- **THEN** the default dotfile exclusion is replaced by the supplied filter and `.hidden` is
  considered (its docs directory is returned), rather than the default exclusion being applied on
  top of the custom filter

### Requirement: No implicit aggregation

Core routing MUST NOT glob workspace packages on its own; aggregation only happens when the adopter
passes the discovered directories into `docDirs`.

#### Scenario: Default configuration is unchanged

- **WHEN** a project does not call `discoverDocDirs()`
- **THEN** routes come only from the configured `srcDir`/`docDirs`, exactly as before

### Requirement: Package namespace prefixing

Opt-in namespace mode prevents route collisions when aggregating several packages.
`discoverDocDirs({ namespace: true })` SHALL return each entry with a `prefix` equal to its package
name. When a `docDirs` entry carries a `prefix`, route scanning SHALL join it before the
package-relative route id/path, so identical relative routes across packages (for example two
`index.md` files) do not raise a duplicate-route error. Without a prefix, ids and paths are
unchanged.

#### Scenario: Namespace adds a package prefix

- **WHEN** `discoverDocDirs({ namespace: true })` runs with `packages/core/docs` and
  `packages/ui/docs` present
- **THEN** it returns
  `[{ dir: 'packages/core/docs', prefix: 'core' }, { dir: 'packages/ui/docs', prefix: 'ui' }]`

#### Scenario: Prefixed docDirs prevent cross-package collisions

- **WHEN** two aggregated packages both contain `index.md` and their `docDirs` entries carry their
  package prefixes
- **THEN** the generated route ids are namespaced as `<prefix>/...` and no duplicate-route error is
  reported

#### Scenario: Unprefixed behavior is unchanged

- **WHEN** namespace mode is off and a `docDirs` entry has no `prefix`
- **THEN** route ids and paths are exactly as before
