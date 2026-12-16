# api-extraction Specification

## Purpose

Extract component API metadata from source files referenced by `<API>` into normalized props tables, through a pluggable registry so additional frameworks contribute extractors without forking core.

## Requirements

### Requirement: Built-in React TypeScript extraction

The system SHALL extract React component metadata from TypeScript/TSX sources referenced by `<API src="...">` using `react-docgen-typescript`, normalized to entries with displayName, description, and props. The runtime loads lazily; a missing or unparseable source warns non-fatally. Failure to load the required built-in docgen/TypeScript runtime raises the existing actionable `api_docgen_unavailable` error; optional adapters (see Vue) warn softly.

#### Scenario: Extract props from a React TSX component

- **GIVEN** `Button.tsx` declares typed props with defaults and descriptions and a page uses `<API src="./Button.tsx">`
- **WHEN** markdown transforms
- **THEN** the API table shows the component and each prop's type, required flag, default value, and description

#### Scenario: Unparseable or missing source warns instead of failing

- **WHEN** the referenced file is missing, the parser returns no component, or docgen/typescript cannot be loaded
- **THEN** a warning is recorded and the build continues without an uncaught fatal error

### Requirement: Extractor registry and source routing

The system SHALL route each referenced API source to a registered extractor by language/extension. The built-in React extractor handles TS/TSX; plugin-contributed extractors join the same registry. An extractor returns normalized entries for sources it handles and declines the rest; an unhandled source type MUST warn clearly instead of producing fabricated output. Extraction reuses existing file watching and keeps API-source pages non-cacheable.

#### Scenario: Route TSX to the React extractor

- **WHEN** `<API src="./X.tsx">` is transformed
- **THEN** the built-in React docgen extractor produces the API entries

#### Scenario: Unsupported source type warns

- **WHEN** a referenced file extension has no registered extractor
- **THEN** an unsupported-source warning is emitted and no API table is invented

#### Scenario: External source is watched and not transform-cached

- **WHEN** `<API>` reads a file outside the markdown file
- **THEN** that external file is watched and the page is recomputed fresh so external content changes appear

### Requirement: Vue SFC extraction via optional adapter

The system SHALL support Vue 3 Single-File Components (`.vue`) via a lazily-loaded Vue extractor using `vue-docgen-api`, declared as an optional peer dependency. It SHALL normalize the SFC description and props to the same API entry/prop shape as React, so `<API src="./X.vue">` renders the same table. A missing optional dependency MUST yield an install hint/warning without breaking the React build; sites without `.vue` sources MUST NOT load Vue tooling.

#### Scenario: Extract Vue SFC props

- **GIVEN** `Button.vue` with props and a component description, `<API src="./Button.vue">`, and vue-docgen-api available
- **WHEN** markdown transforms
- **THEN** normalized entries render name, type, required, default value, and description

#### Scenario: Missing optional dependency

- **WHEN** a `.vue` file is referenced but vue-docgen-api is not installed
- **THEN** an install hint/warning is emitted and the build continues, with React pages unaffected

#### Scenario: No Vue sources means no Vue load

- **WHEN** a site has no `.vue` files and vue-docgen-api is absent
- **THEN** React extraction and the build work unchanged

### Requirement: Web Components manifest extraction

The system SHALL extract component API metadata from a Custom Elements Manifest (`custom-elements.json` / `*.cem.json`) via a built-in JSON extractor. Custom element declarations map to the normalized props shape (name, type, default, required, description); events, slots, and CSS properties/parts MAY be appended to the description. A missing, invalid, or empty manifest yields a non-fatal warning and no fabricated table.

#### Scenario: Extract element API from a manifest

- **GIVEN** a checked-in `custom-elements.json` produced by a Web Components library (e.g. Lit/Stencil/FAST), declaring a `my-button` element with attributes/props, an event, and a slot, and a page uses `<API src="./custom-elements.json" element="my-button">`
- **WHEN** markdown transforms
- **THEN** the API table shows the `my-button` attributes/props with type, default, and description, and events/slots/CSS are represented in the entry

#### Scenario: Missing or invalid manifest warns instead of failing

- **WHEN** the referenced manifest file is absent, contains invalid JSON, or the manifest declares no custom elements
- **THEN** a warning is recorded and no API table is rendered, but the build continues without an uncaught fatal error

#### Scenario: No analyzer runtime dependency

- **GIVEN** a static `custom-elements.json` generated beforehand by the component library
- **WHEN** the docs build runs without `@custom-elements-manifest/analyzer` installed
- **THEN** manifest extraction still works, because dommief only reads the JSON manifest

### Requirement: Multi-element manifest selection

A package manifest can declare several elements. The `<API>` tag MAY carry an `element` attribute selecting one by tag or declaration name, matched case-insensitively. With a selector, only the matching entry renders; an unknown selector MUST warn with available tag names and render no table. Without a selector, all entries render (the existing multi-component behavior).

#### Scenario: Select one element from a package manifest

- **GIVEN** a manifest declaring `my-button` and `my-card`, and `<API src="./custom-elements.json" element="my-card">`
- **WHEN** markdown transforms
- **THEN** only the `my-card` entry/data is rendered

#### Scenario: Unknown selector warns with available names

- **WHEN** `element="does-not-exist"` references a valid manifest
- **THEN** a warning lists the available tag/element names and no API table is rendered

#### Scenario: Case-insensitive tag match

- **WHEN** `element="MY-BUTTON"` is used for a manifest element tagged `my-button`
- **THEN** the `my-button` entry renders

#### Scenario: No selector renders all entries

- **GIVEN** `<API src="./custom-elements.json">` without an `element` attribute
- **WHEN** markdown transforms
- **THEN** all manifest entries are passed to the table, matching the existing multi-entry behavior
