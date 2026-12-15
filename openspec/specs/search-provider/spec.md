# search-provider Specification

## Purpose

Sites can search through an external search engine (Algolia/Meilisearch) instead of the built-in
MiniSearch index, configured declaratively with public keys only.

## Requirements

### Requirement: Search provider configuration

The configuration SHALL accept `search.provider` (`local`, `algolia`, `meilisearch`) defaulting to
`local`, and `search.options` as a string map of public provider settings. An unknown provider MUST
be rejected as an invalid configuration. Secrets (admin keys) MUST NOT be part of the configuration
contract.

#### Scenario: Defaults to the local provider

- **WHEN** `search` is not configured
- **THEN** the resolved config has `provider: 'local'` and empty options

#### Scenario: Unknown provider is rejected

- **WHEN** `search.provider` is not one of the supported names
- **THEN** config resolution fails with `config_invalid`

### Requirement: External provider query

When `search.provider` is not `local`, the client search runtime SHALL query that provider's search
API with the configured public key and index, and map provider results to the same `SearchHit`
shape used by the local index. It MUST NOT build or fetch the local index in that case, and the build
MUST NOT emit `search-index/<locale>.json`.

#### Scenario: Algolia query

- **WHEN** the provider is `algolia` with `appId`, `apiKey` and `index`
- **THEN** the runtime calls the Algolia DSN query endpoint for that index with the application id
  and search-only key headers, and returns mapped hits

#### Scenario: Meilisearch query

- **WHEN** the provider is `meilisearch` with `host`, `apiKey` and `index`
- **THEN** the runtime calls `<host>/indexes/<index>/search` with a Bearer search key and returns
  mapped hits

#### Scenario: Missing option fails open

- **WHEN** a required provider option is missing or the request fails
- **THEN** search returns `{ hits: [], error }` instead of throwing, and the empty query returns no
  hits without any request
