# dist-artifact-check Specification

## Purpose

The published `packages/core` artifact surface is verified after every build, so a missing, empty or
unimportable entry file fails CI instead of shipping in a tarball.

## Requirements

### Requirement: Published artifact surface is verified after build

After `packages/core` is built, the repository SHALL verify that every entry file promised by
`packages/core/package.json` (`exports`, `bin`, `files`) exists and is non-empty, that the main entry
exports the public API, and that the CLI and `theme-api` entries load.

#### Scenario: All entry files present and non-empty

- **WHEN** the check runs after a successful build
- **THEN** `dist/index.js`, `dist/index.d.ts`, `dist/cli.js`, `dist/theme-api.js`, `dist/theme-api.d.ts`, `src/client/index.tsx` and `theme-default/index.ts` exist with non-zero size

#### Scenario: Missing or empty artifact fails the check

- **WHEN** an entry file is deleted or truncated after the build
- **THEN** the check exits non-zero and names the missing or empty file

#### Scenario: Public exports still resolve

- **WHEN** the check imports `dist/index.js` and `dist/theme-api.js` and runs `dist/cli.js --help`
- **THEN** the expected public export names are present and the CLI exits 0

#### Scenario: CI runs the check before consuming dist

- **WHEN** the CI `build-and-test` job builds `packages/core`
- **THEN** the artifact check runs before the example-site build and the tarball smoke test
