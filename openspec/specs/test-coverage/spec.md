# test-coverage Specification

## Purpose

The repository measures unit-test coverage with real tooling and keeps every shipped module of the
core package and the default theme covered by a direct test, so refactors have a safety net.

## Requirements

### Requirement: Measurable coverage

The repository SHALL provide a coverage command that reports line and branch coverage for the core
source set (`packages/core/src` and `packages/core/theme-default`), and the reported baseline SHALL
be recorded with a minimum threshold that the command enforces.

#### Scenario: Coverage command reports numbers

- **WHEN** the developer runs the coverage script
- **THEN** the output reports line and branch coverage per file for the core source set

#### Scenario: Regression below the threshold fails

- **WHEN** coverage drops below the recorded threshold
- **THEN** the coverage command exits non-zero

### Requirement: Direct tests for shipped modules

Every module shipped from `dommief/client` and from the default theme (slots, layouts) SHALL have at
least one direct unit test that imports it, rather than being exercised only transitively through a
snapshot or an end-to-end run.

#### Scenario: Theme slot is tested directly

- **WHEN** a slot such as `Toc`, `Navbar` or `LangSwitch` changes
- **THEN** a unit test that imports that slot fails if its rendered output or behavior regresses

#### Scenario: Vite plugin dev middleware is tested

- **WHEN** the dev search middleware or another Vite plugin changes
- **THEN** a unit test exercising that plugin's `load`/`configureServer` behavior catches the change

#### Scenario: Entry logic is tested at the unit level

- **WHEN** exported entry logic such as `stripBase`, `shouldIntercept` or `normalizeTrailingSlash` changes
- **THEN** a unit test that imports it fails if its behavior regresses, and any remainder that only runs
  in a real browser is listed as a gap covered by the Playwright suite

### Requirement: Coverage gaps are tracked

Any source module that still lacks a direct test SHALL be listed in the change's tasks with the
reason it is not tested, so the remaining gap is explicit instead of implicit.

#### Scenario: Remaining gap is documented

- **WHEN** a module cannot be unit tested (for example a browser-only entry)
- **THEN** it is listed with its reason and the e2e or manual check that covers it instead
