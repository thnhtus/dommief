# Spec Delta

## ADDED Requirements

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
