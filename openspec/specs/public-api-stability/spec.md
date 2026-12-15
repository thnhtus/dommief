# public-api-stability Specification

## Purpose

The public API of the package is recorded, tested and governed by a documented stability policy, so
a release can never silently remove or rename an export.

## Requirements

### Requirement: Exported surface is recorded and tested

The repository SHALL keep a snapshot of the exported names of `dommief`, `dommief/theme-api` and
`dommief/client`, and a test SHALL fail when an export is removed or renamed while still allowing
additions.

#### Scenario: Removed or renamed export fails

- **WHEN** an exported name disappears or is renamed
- **THEN** the API surface test fails and names the missing export

#### Scenario: Added export is allowed

- **WHEN** a new export is added
- **THEN** the test passes (additions are minor releases)

### Requirement: Semver and deprecation policy is documented

An ADR SHALL define what is public, the semver rules for removals, renames, signature changes and
additions, and the deprecation flow, and the README SHALL link it.

#### Scenario: Breaking change requires a major version

- **WHEN** a public export is removed or its signature changes incompatibly
- **THEN** the ADR requires a major release (or a minor release while the package is `0.x`) with a migration note

#### Scenario: Deprecation precedes removal

- **WHEN** an export is deprecated
- **THEN** it stays at least one minor release with `@deprecated` JSDoc and its replacement documented before removal
