# i18n-routing Specification

## Purpose

Multi-locale sites can send first-time visitors to a locale matching their browser languages,
without overriding an explicit language choice.

## Requirements

### Requirement: Opt-in Accept-Language redirect

When `i18n.acceptLanguageRedirect` is enabled, the client SHALL redirect a first-time visitor from
the default locale to the base path of a non-default locale whose language matches
`navigator.languages`, and SHALL NOT redirect when the visitor has already stored a language
preference or is already on a non-default locale.

#### Scenario: First visit with a matching browser language

- **WHEN** the site has `en-US` (default) and `vi-VN` (/vi/), the redirect is enabled, the visitor has no stored preference, and `navigator.languages` starts with `vi`
- **THEN** the visitor is sent to the `vi-VN` base path

#### Scenario: Visitor made an explicit choice

- **WHEN** the visitor previously clicked a language link (stored preference) or is already on a non-default locale
- **THEN** no Accept-Language redirect happens

#### Scenario: Disabled by default

- **WHEN** `i18n.acceptLanguageRedirect` is not set
- **THEN** no Accept-Language redirect occurs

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
