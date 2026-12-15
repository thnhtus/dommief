# Design

## Context
Deferred change. Implementation only after adopter evidence. This design captures intended approach and constraints.

## Approach
- Opt-in configuration; keep core small.
- Plugin/theme-level where possible; avoid breaking existing preset behavior.
- Preserve existing tests and add regression coverage.

## Risks
- Scope creep; SEO/route stability; security (sandbox).
- Mitigation: evidence gate, opt-in, tests.

## Open Questions
- Evidence threshold (>=2 adopter requests).
- Opt-in API shape.
