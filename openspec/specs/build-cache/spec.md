# build-cache Specification

## Purpose

The transform cache persists markdown-to-module output across `dommief build` runs and reuses it
only when every input that determines a page's result is unchanged, so builds stay fast without
ever serving stale output after a core pipeline change or package upgrade.

## Requirements

### Requirement: Content-addressed cache reuse

The transform cache SHALL reuse previously computed page output only when every input that
determines a page's transformed result is unchanged: the markdown source, its file path, the
configured base, the resolved route table, markdown and transform options, the active plugin set,
and the transform pipeline version. If any such input changes, the cache MUST miss and the page
MUST be transformed again.

#### Scenario: Unchanged rebuild reuses the cache

- **WHEN** `dommief build` runs twice with no change to page sources, configuration, plugins, or the transform pipeline
- **THEN** the second build reports cache hits for unchanged pages and does not recompute them

#### Scenario: Source or output-determining input changes

- **WHEN** a page's markdown content, its resolved route, the configured base, a markdown option, or the active plugin set changes
- **THEN** the affected page's cache key changes and the page is transformed again

---

### Requirement: Automatic invalidation on core pipeline changes

The cache key MUST incorporate the identity of the built-in markdown transform pipeline (the core
remark/rehype transformers), not only user-supplied configuration and plugins. Unchanged pages
MUST NOT reuse output produced by an older core pipeline after dommief is upgraded or a
transformer changes; an explicit pipeline or cache-format version change MUST also invalidate
previously written entries.

#### Scenario: A core transformer change invalidates unchanged pages

- **WHEN** the built-in transform pipeline changes while a page's markdown source and the user's configuration stay the same
- **THEN** the next build does not reuse the old entry for that page and recomputes it with the current pipeline (regression for stale DemoCard/self-closing output)

#### Scenario: Upgrading dommief invalidates entries from an older release

- **WHEN** a project that has an existing transform cache from an earlier dommief version builds with the upgraded version and the pipeline identity differs
- **THEN** old cache entries are not reused for transformed output, the pages rebuild once, and subsequent builds reuse the new entries

#### Scenario: An explicit version change invalidates entries

- **WHEN** the explicit transform-pipeline or cache-format version changes
- **THEN** entries written under the previous version are not read

---

### Requirement: Safe and persistent cache storage

Cache entries SHALL persist across builds in the project cache directory and survive
generated-output cleanup. Writes MUST be atomic, and unreadable, corrupt, or structurally invalid
entries MUST be treated as a miss and recomputed rather than failing the build. Entries no longer
used by the current build MUST be garbage-collected when it finishes.

#### Scenario: Cache survives generated-output cleanup

- **WHEN** a build cleans its generated server output while preserving the transform cache directory
- **THEN** the next build can still reuse valid previously written entries

#### Scenario: A corrupt or partial entry is recomputed

- **WHEN** a cache entry file is truncated, unparseable, or structurally invalid
- **THEN** the build treats it as a miss, recomputes the page, and overwrites the entry without a fatal error

#### Scenario: Interrupted writes do not leave readable partial entries

- **WHEN** a build is interrupted while writing a cache entry
- **THEN** no partially written entry file is later read as valid

#### Scenario: Unused entries are garbage-collected

- **WHEN** a page is deleted or its cache key changes between builds
- **THEN** its now-unused cache shard is removed when the build finishes

---

### Requirement: Cache opt-out and non-cacheable pages

Building with cache disabled (`dommief build --no-cache`, or the equivalent configuration) MUST NOT
read or write the transform cache and MUST transform every page fresh. A page whose transformed
result depends on content outside its own markdown source MUST NOT be served from cache unless that
external content is represented in the cache key, so a change to the external content cannot
produce stale output.

#### Scenario: Disabling the cache

- **WHEN** `dommief build` runs with `--no-cache` (or cache disabled in configuration)
- **THEN** no cache entries are read or written and every page is transformed fresh

#### Scenario: Pages depending on external content are not cached

- **WHEN** a page embeds external source content that is not part of its cache key (for example via an `<API src="...">` reference)
- **THEN** that page is not served from cache and is recomputed so changed external content is reflected

---

### Requirement: Cache observability

The build summary SHALL report cache hit and miss counts. Verbose build output and the opt-in
machine-readable build report SHALL include the miss reason for each file that missed the cache.

#### Scenario: Build summary shows cache reuse

- **WHEN** a build uses the transform cache
- **THEN** the CLI summary reports the number of cache hits and misses

#### Scenario: Report and verbose output include miss reasons

- **WHEN** verbose logging is enabled or `dommief build --report <file>` writes a build report
- **THEN** the output/report includes the miss reason associated with each relevant file
