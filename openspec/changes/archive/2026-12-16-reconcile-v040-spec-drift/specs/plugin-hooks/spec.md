# Spec Delta

## MODIFIED Requirements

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
