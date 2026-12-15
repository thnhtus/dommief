# i18n-messages Specification

## Purpose

Theme message lookup supports plural forms so locales that distinguish singular/plural (and other
CLDR plural categories) can render correct counts without a separate i18n library.

## Requirements

### Requirement: Plural-aware message lookup

`useT()` (and the pure `resolveMessage` helper) SHALL accept a count variable (`count` or `n`) and
select the message key suffixed with the CLDR plural category of that count in the active locale
(e.g. `key_one`, `key_other`, `key_zero`, `key_few`, `key_many`, `key_two`).

#### Scenario: Plural form is selected

- **WHEN** messages define `files_one` and `files_other` and a component calls `t('files', { count: 1 })` in `en-US`
- **THEN** the rendered text is the `files_one` message

#### Scenario: Plural form is missing

- **WHEN** a plural-suffixed variant does not exist for the selected category
- **THEN** lookup falls back to the base key and still interpolates variables, and never throws

#### Scenario: Count variable aliases

- **WHEN** the caller passes `count` but not `n` (or the reverse)
- **THEN** both `{count}` and `{n}` placeholders are substituted

#### Scenario: Invalid locale

- **WHEN** the resolved locale id is not a valid BCP 47 tag
- **THEN** lookup does not throw and returns a message from the base key
