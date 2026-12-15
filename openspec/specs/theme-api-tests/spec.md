# theme-api-tests Specification

## Purpose

The hooks that theme components consume from `dommief/theme-api` are covered by direct tests that
mount them with controlled providers, so a change to a hook's contract fails the unit suite.

## Requirements

### Requirement: Public theme hooks are tested directly

Each public hook exported from `dommief/theme-api` SHALL have at least one test that mounts it
with controlled providers and asserts its documented return value and fallback.

#### Scenario: Hook reads the provided site

- **WHEN** a test mounts `useSiteData` (or `useNavData`, `useSidebarData`, `useRouteMeta`) inside `SiteProvider` with a fixture
- **THEN** it returns the fixture values for the current route

#### Scenario: Hook falls back without a provider

- **WHEN** `useSiteData` is called with no `SiteProvider`
- **THEN** it returns an empty object instead of throwing

#### Scenario: Message resolution covers fallback, interpolation and plurals

- **WHEN** `useT` looks up a missing key, a key with `{count}`, and a count that selects `key_one`/`key_other`
- **THEN** it returns the key itself, the interpolated message, and the plural form for the locale

#### Scenario: Locale follows the path

- **WHEN** the router is at `/vi-VN/guide` (base mode) or `/guide.vi` (suffix mode)
- **THEN** `useLocale` returns the matching locale id

#### Scenario: Search hook uses the injected runtime

- **WHEN** `useSiteSearch` runs inside `SearchRuntimeProvider` with a fake runtime
- **THEN** searching returns that runtime's hits (no Worker is spawned in jsdom)
