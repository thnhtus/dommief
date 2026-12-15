# theme-plugin-api Specification

## Purpose

A theme can ship a `plugin.ts` that participates in the build through the same hooks as a config
plugin, and the theme API surface is documented as a contract.

## Requirements

### Requirement: Theme plugins are loaded in priority order

When a theme in the chain ships a `plugin.ts`, the build SHALL load it and register it with the
plugin host, in the same priority order as theme components: local override, theme package, default
fallback.

#### Scenario: Theme plugin hook runs

- **WHEN** a theme's `plugin.ts` taps `modifyRoutes` and the site builds
- **THEN** the tapped function runs on the route list

#### Scenario: Local override wins

- **WHEN** both `.dommief/theme/plugin.ts` and the theme package ship a plugin
- **THEN** the local plugin is registered first

#### Scenario: Broken theme plugin fails the build

- **WHEN** a theme's `plugin.ts` throws while loading
- **THEN** the build fails with a `DommiefError` naming the theme and the file

#### Scenario: No plugin is unchanged behavior

- **WHEN** no theme in the chain has a `plugin.ts`
- **THEN** the build behaves exactly as before

### Requirement: Theme API surface is documented

The repository SHALL document the theme contract: slots, layouts, locales, the data available to
theme components (`site`, `ctx`) and the plugin hooks a theme may use.

#### Scenario: Docs cover the plugin hooks

- **WHEN** a theme author reads `docs/theme-api.md`
- **THEN** it lists the available slots/layouts, the component data, and the plugin hooks with an example plugin
