# Spec Delta

## ADDED Requirements

### Requirement: API extractor contribution hook

The plugin host SHALL let plugins contribute component API metadata extractors through `addApiExtractors()`, collected and applied in plugin registration order alongside the built-in extractors. Returning `undefined` or an empty contribution from a plugin MUST leave the extractor list unchanged; plugins that do not implement the hook are unaffected.

#### Scenario: Plugin contributes an extractor

- **WHEN** a plugin returns an extractor for a source type via `addApiExtractors()` and a matching `<API>` source is transformed
- **THEN** the contributed extractor is registered and participates in source routing in registration order

#### Scenario: Empty contribution keeps built-ins

- **WHEN** no plugin implements the hook or a hook returns `undefined`/empty
- **THEN** the built-in extractor list is unchanged and extraction works as before
