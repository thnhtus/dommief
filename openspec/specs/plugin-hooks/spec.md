# plugin-hooks Specification

## Purpose

The plugin host exposes two additional additive hooks so adopters can extend Vite configuration and
search indexing without forking core.

## Requirements

### Requirement: Vite plugin hook

Plugins SHALL be able to contribute Vite plugins through `addVitePlugins()`, and the returned
plugins MUST be included in the plugin list used for the client build, the SSR build, and the dev
server, in registration order, preserving nested arrays flattened.

#### Scenario: Plugin adds a Vite plugin

- **WHEN** a plugin returns a Vite plugin object from `addVitePlugins()`
- **THEN** that plugin is part of the Vite plugin list for build and dev

#### Scenario: Empty contributions

- **WHEN** no plugin implements `addVitePlugins`, or a hook returns `undefined`
- **THEN** the plugin list is unchanged

### Requirement: Search document hook

Plugins SHALL be able to transform a locale's search documents through
`modifySearchDocuments(docs, { locale })` before the search index is used. The hook SHALL run with
the same registration-order chaining both when the production index is built and in the dev search
middleware, so dev and build results match; in both paths, returning `undefined` keeps the previous
document list.

#### Scenario: Documents are filtered per locale

- **WHEN** a plugin returns a filtered array for locale `vi-VN`
- **THEN** the `vi-VN` index is built from the filtered documents and reported stats reflect the
  filtered count

#### Scenario: Hook keeps previous value

- **WHEN** a plugin's `modifySearchDocuments` returns `undefined`
- **THEN** the previous document list is indexed

#### Scenario: Dev search middleware applies the same hook

- **WHEN** the dev server serves the search index and a plugin filters or transforms documents via
  `modifySearchDocuments`
- **THEN** the dev search response uses the transformed documents, hooks chain in registration
  order, and a hook returning `undefined` keeps the previous list — matching the built index

### Requirement: API extractor contribution hook

The plugin host SHALL let plugins contribute component API metadata extractors through `addApiExtractors()`, collected and applied in plugin registration order alongside the built-in extractors. Returning `undefined` or an empty contribution from a plugin MUST leave the extractor list unchanged; plugins that do not implement the hook are unaffected.

#### Scenario: Plugin contributes an extractor

- **WHEN** a plugin returns an extractor for a source type via `addApiExtractors()` and a matching `<API>` source is transformed
- **THEN** the contributed extractor is registered and participates in source routing in registration order

#### Scenario: Empty contribution keeps built-ins

- **WHEN** no plugin implements the hook or a hook returns `undefined`/empty
- **THEN** the built-in extractor list is unchanged and extraction works as before
