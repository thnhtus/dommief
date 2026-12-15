# build-chunking Specification

## Purpose

The client build splits vendor code into stable, named chunks so a page only downloads the code
it can reach, and the chunk layout is visible and configurable.

## Requirements

### Requirement: Vendor code is split into named chunks

The client build SHALL split vendor dependencies into stable named chunks (`react`, `router`,
`search`) instead of one monolithic entry chunk, and SHALL log each emitted chunk with its size.

#### Scenario: React and router are separate chunks

- **WHEN** the site is built with the default config
- **THEN** the output contains a `react-*.js` chunk and a `router-*.js` chunk, and the entry chunk no longer contains react-dom

#### Scenario: Chunk list is reported

- **WHEN** the build finishes
- **THEN** the log lists every emitted JS chunk with its size in KB

### Requirement: Chunking is configurable

`build.chunking` SHALL accept `'vendor'` (default) and `'off'`, and `build.chunkGroups` SHALL merge extra package → chunk rules over the defaults.

#### Scenario: Turning chunking off restores one entry chunk

- **WHEN** `build.chunking` is `'off'`
- **THEN** the build emits the previous single entry chunk (no forced vendor split)

#### Scenario: Custom group

- **WHEN** `build.chunkGroups` maps a package to `heavy`
- **THEN** that package's code lands in a `heavy-*.js` chunk

#### Scenario: Invalid value is rejected

- **WHEN** `build.chunking` is an unsupported value
- **THEN** config resolution fails with `config_invalid`
