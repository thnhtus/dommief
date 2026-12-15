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
