# vite-plugin-mode Specification

## Purpose

The dommief Vite plugin declares which mode it runs in, so one plugin setup can serve dev and
preview without duplicating the SPA fallback logic.

## Requirements

### Requirement: Vite plugin declares its mode

`dommiefPlugin` SHALL accept a `mode` option with `'dev'` (default), `'preview'` or `'all'`, and
SHALL only install the hooks of the selected mode: dev middleware in `serve`, preview fallback in
`preview`.

#### Scenario: Dev mode keeps the current dev server behavior

- **WHEN** `mode` is `'dev'` (or omitted) and Vite starts a dev server
- **THEN** the markdown/virtual-module middleware and HMR behave as before

#### Scenario: Preview mode serves the built site like the static host

- **WHEN** `mode` is `'preview'` and the preview server receives `/guide/get-started` without a trailing slash
- **THEN** it serves `guide/get-started/index.html` (not the root shell), matching `dommief preview`

#### Scenario: All mode installs both

- **WHEN** `mode` is `'all'`
- **THEN** dev hooks run in `serve` and the preview fallback runs in `preview`

#### Scenario: Unknown mode is rejected

- **WHEN** an unsupported mode value is passed
- **THEN** the plugin throws a `DommiefError` naming the allowed values
