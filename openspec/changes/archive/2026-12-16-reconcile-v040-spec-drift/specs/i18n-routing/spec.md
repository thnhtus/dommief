# Spec Delta

## ADDED Requirements

### Requirement: Localized route slug translations

When `i18n.slugTranslations` provides a map for a locale, route path segments for that locale SHALL
be translated through the map after route normalization; segments without a translation pass
through unchanged. Translated URLs for the same source page remain alternates of one another:
`alternates` and canonical grouping MUST stay keyed by the source route, so hreflang and canonical
links connect the localized URLs. The feature is opt-in and defaults to no translation.

#### Scenario: Segments translate while alternates stay grouped by source key

- **GIVEN** `slugTranslations` is `{ 'vi-VN': { guide: 'huong-dan' } }` and pages
  `guide/getStarted.md` plus `guide/getStarted.vi-VN.md` exist
- **WHEN** the route table is built
- **THEN** the English path is `/guide/get-started`, the Vietnamese path is
  `/vi-VN/huong-dan/get-started`, and the Vietnamese route's alternates are
  `{ 'en-US': '/guide/get-started', 'vi-VN': '/vi-VN/huong-dan/get-started' }`

#### Scenario: Untranslated segments pass through

- **WHEN** a path segment has no entry in the locale's slug map
- **THEN** it keeps its normalized value in the localized path

#### Scenario: Disabled by default

- **WHEN** `slugTranslations` is unset or empty
- **THEN** route paths and alternates are unchanged
