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
