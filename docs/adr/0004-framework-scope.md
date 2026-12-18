# ADR 0004 — Framework scope: framework-agnostic docs, open metadata extractors, deferred multi-framework playground

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** OpenSpec change `pluggable-api-extractors`; owner direction to make dommief usable across the frontend ecosystem (Next.js, Vue, React Native, Angular, …). Reconciles that direction with ADR 0003 (playground/sandbox runtime deferred), `docs/library-preset.md` ("no dumi-style interactive iframe/playground"), and the prior hard coupling of `<API>` extraction to `react-docgen-typescript`.

## Context

dommief is a React + Vite static site/documentation generator. Its markdown/content layer is already independent of the framework being documented: a project written in Vue, Angular, React Native, or a backend language can be documented with markdown guides, search, i18n, theming, and SSG — the documented product does not run inside dommief.

The deep, component-specific automation was React-only: `<API src>` parsed sources exclusively through `react-docgen-typescript` in `rehype-api.ts`, with no plugin/docgen extension point. Live component demos render React DOM (and the opt-in `SandboxFrame` is a static web-HTML iframe). Supporting every framework's native props extraction and live playground as first-party runtimes would mean N parsers/compilers, N browser/sandbox runtimes (including a native runtime that cannot exist in a web iframe for React Native), a large security/version matrix, and long-term maintenance — with weak evidence/demand recorded in the roadmap.

## Decision

Frame "support every FE framework" as three distinct layers, with different commitments:

- **L0 — Static documentation (universal, already supported).** Markdown/MDX content, MiniSearch search, i18n, theming, redirects, sitemap, and SSG are framework-agnostic. Any product — Next.js, Vue, Angular, React Native, libraries, backends — is documented as content without running inside dommief. No coupling and no new runtime.

- **L1 — Component API metadata (open extraction architecture).** Props/API tables go through a pluggable extractor host: an `ApiExtractor` interface (`handles`/`extract`), a registry routed by source file extension, and the `addApiExtractors()` plugin hook. The React/TypeScript extractor (`react-docgen-typescript`) is the first built-in and its output/cache/watch behavior is unchanged. Vue 3 SFC (`vue-docgen-api`, optional peer, lazy-loaded) is the first external adapter. Further adapters — Custom Elements/web-components via a Custom Elements Manifest, Angular, React Native — are incremental, demand-driven follow-up changes reusing the same host. Optional framework toolchains are optional peers, never forced on React-only installs; a missing optional adapter is an actionable, non-fatal warning.

- **L2 — Live multi-framework playground/runtime (explicitly out of scope / deferred).** Rendering live Vue/Angular/React Native components requires per-framework browser compilers/runtimes and, for native, a device or web translation layer. This is not provided. `SandboxFrame` remains a static, opaque-origin web-HTML iframe (ADR 0003); the dumi-style interactive playground is a recorded non-goal (`library-preset.md`). Revisit only with concrete demand and resourcing, reopening ADR 0003.

## Consequences

- React `<API>` behavior is preserved (refactor behind the extractor interface); React-only users add no dependency and see no output change.
- Vue component libraries get an opt-in path: install `vue-docgen-api`, reference `.vue` sources; deep `<script setup>`/full SFC toolchain behavior is integration-verified in a Vue project — the React-only dev/CI tree may lack the Vue compiler peer, so live SFC parse is not asserted in the core unit suite.
- Other frameworks are not first-party deep integrations; they are reachable through static docs (L0), community/plugin extractors and the standards-based web-components track (L1), or manual API tables.
- The extension point avoids forking core for each docgen, but does not promise a maintained adapter or playground for every framework.
- ADR 0003 continues to govern sandbox/playground runtime; this ADR clarifies the documentation/content and metadata-extraction scope and records why universal live component support is deferred rather than implied by the docs-platform direction.

## Industry research (2026-12-16)

External research on mature documentation/playground tools supports the L0/L1/L2 boundary above; full notes: [multi-framework component docs research](../discovery/multi-framework-component-docs-research.md).

- **Custom Elements Manifest** (open-wc) is the neutral metadata standard for Web Components (Lit, Stencil, FAST, Ionic, Vaadin, Angular Elements); docs tooling and Storybook's Web Components addon consume `custom-elements.json` from a build-time analyzer — validating the built-in CEM extractor as the broad standards-based L1 track.
- **Storybook's** multi-framework model is renderer + builder + framework preset with per-framework docgen and optional packages; deep metaframework/runtime fidelity is a large maintained surface — supporting the pluggable extractor host + optional peer adapters rather than N first-party runtimes.
- **Live in-browser playgrounds** are usually delegated to maintained sandboxes (Sandpack/WebContainers), framework-specific playgrounds are early/niche, and React Native has no web runtime (Expo Snack/device) — reinforcing the L2 deferral in ADR 0003 and the static `SandboxFrame` approach.
