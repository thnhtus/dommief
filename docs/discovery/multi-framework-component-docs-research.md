# Multi-framework component documentation — industry research

- **Date:** 2026-12-16
- **Context:** External research on how mature documentation/playground tools and teams approach multi-framework component docs, API metadata extraction, and live playgrounds. Gathered to validate and inform [ADR 0004](../adr/0004-framework-scope.md) (framework scope: L0 static docs / L1 open metadata extractors / L2 deferred playground) and the extractor roadmap (React built-in, Vue optional adapter, Custom Elements Manifest shipped; Angular/Svelte/React Native and multi-framework live preview as follow-ups).
- **Method note:** Web research from official docs, repositories, and maintainer blogs — not primary interviews. Links at the end.

## TL;DR

Mature tools converge on the same three-layer seam that dommief adopted: **build-time metadata extraction**, a **framework-agnostic documentation site**, and a **separate, expensive live-preview/runtime layer**. Neutral standards (not N proprietary parsers/runtimes) plus a pluggable adapter/host architecture is how broad framework coverage is actually achieved; deep in-browser playgrounds for every framework are largely delegated to maintained sandboxes or deferred.

## 1. Separate metadata extraction, docs site, and live runtime

Storybook is the clearest reference architecture. A Storybook **framework package** combines:

- a **renderer** — framework-specific browser code that renders components in isolation and mocks context/providers;
- a **builder** — the node-side bundler integration (Webpack/Vite), presets, and docgen configuration;
- a **framework preset/wiring** — auto-detected on init, mirroring the metaframework's conventions (e.g. `@storybook/nextjs` recreates/mocks Next.js features).

Supporting a new framework has two main surfaces: configuring the server (node dev/build, builder, presets, docgen) and the browser renderer/preview. Storybook supports React, Vue, Angular, Web Components, Svelte, and a dozen others, but this is a large team + community + years of work; the framework-api writing on Next.js/SvelteKit/Remix calls out metaframework fidelity and context/server mocking as genuinely hard and costly. This validates keeping dommief's L0/L1/L2 layers separate and NOT promising N first-party deep runtimes.

## 2. Neutral standards + build-time analyzers win for breadth

- **Custom Elements Manifest (CEM)** is a JSON format describing custom elements, originally proposed by the VS Code team for IDE/tooling and now maintained by the open-wc/web-components community. The `@custom-elements-manifest/analyzer` runs at **build time**, with built-in configuration for **Lit, Stencil, and FAST**, and is usable across Web Components frameworks/toolkits (Ionic, Vaadin, Angular Elements, Vue/React custom-element builds). The manifest is consumed by docs sites, IDEs, and tooling — the analyzer is a build tool, not a docs-site runtime dependency.
- Even **Storybook's Web Components docs** consume CEM: `setCustomElementsManifest(customElements)` feeds `custom-elements.json` into the docs addon. So the neutral manifest is the cross-tool metadata contract for the Web Components ecosystem.
- For non-web-standard component models, framework-specific build-time docgen remains: `react-docgen-typescript`, `vue-docgen-api`, Angular-side Compodoc/TypeScript AST, etc. The recurring pattern is **framework-specific extractor → neutral metadata model** (props/args/events/slots), with optional peer toolchains loaded lazily and actionable install hints — exactly dommief's optional `vue-docgen-api` peer + extractor host.

## 3. Live multi-framework playground is the expensive, often-delegated layer

- **Sandpack** (CodeSandbox) is the open-source in-browser bundler toolkit behind CodeSandbox: npm dependencies, HMR, error overlay, caching, and Node/browser templates (Next.js, Vite) running client-side. React library docs commonly embed it rather than maintain a per-framework runtime. **WebContainers** (StackBlitz) is the analogous full Node-in-browser option. The industry pattern is to **delegate** live bundling/sandboxing to a maintained engine instead of building N compiler/sandbox runtimes.
- Framework-specific playgrounds are niche or early: Kompendium (Stencil docs + live playground) self-labels as an early preview; frontdoc is a zero-config but **React-only** explorer (props, live controls, preview, copyable snippet). Rich live controls are most mature around React.
- An alternative to ephemeral in-browser sandboxes is generating **real example/story files in the repository** — e.g. Story UI writes an actual Storybook story using the project's components ("not a mockup and not a sandbox; a file in your repository"). This persists examples and reuses the project's own build/providers.
- **React Native** components cannot render in a web iframe; realistic live preview is Expo Snack or a native device, not a dommief web runtime. This supports the L2 deferral in ADR 0003/0004 and the static `SandboxFrame` approach.

## 4. Dependency/peer pattern

Framework toolchains (renderers, docgen, compilers) are shipped as optional packages/peers, auto-detected or explicitly installed, and lazily required with clear install guidance; the core docs generator does not force every framework's compiler onto all users. Storybook framework packages pull their own renderer/builder/docgen; dommief mirrors this with built-in React extraction, optional Vue peer, pure-JSON CEM reading, and plugin-contributed adapters.

## Mapping to dommief

| Industry pattern | dommief position |
| --- | --- |
| Framework-agnostic static docs site (content/search/i18n/SSG) | **L0 — already universal**; any product documented as markdown content |
| Build-time docgen/analyzer → neutral metadata; pluggable host + optional peers | **L1 — extractor registry + `addApiExtractors`**; React built-in, Vue optional adapter, CEM built-in JSON manifest; Angular/Svelte/RN/community adapters incremental |
| Cross-ecosystem Web Components standard (CEM) | Shipped `custom-elements-manifest-extractor`; recommended broad path before native per-framework adapters |
| Live multi-framework runtime/playground delegated or deferred; React-first demo + static iframe | **L2 — explicitly deferred** (ADR 0003/0004); revisit only with demand + resourcing; if revisited, evaluate Sandpack/WebContainer for web frameworks only; RN stays static + Snack/device |
| Events/slots/CSS as structured controls/args | Currently best-effort description markdown; promote to first-class fields only when a concrete CEM/consumer needs it (Storybook CEM maps these to args/controls) |

## Sources

**Custom Elements Manifest / Web Components metadata**

- Getting Started — https://custom-elements-manifest.open-wc.org/analyzer/getting-started/
- Configuration / CLI — https://custom-elements-manifest.open-wc.org/analyzer/config/
- Introducing Custom Elements Manifest — https://custom-elements-manifest.open-wc.org/blog/intro/
- The Missing Link for Web Components (Master.dev) — https://blog.master.dev/the-missing-link-for-web-components/
- Storybook Web Components docs + CEM — https://github.com/storybookjs/storybook/blob/v10.3.5/code/addons/docs/docs/frameworks/WEB_COMPONENTS.md

**Storybook multi-framework architecture**

- Framework support — https://storybook.js.org/docs/configure/integration/frameworks.md
- Contributing a framework — https://storybook.js.org/docs/contribute/framework
- New frameworks guide — https://storybook.js.org/docs/11/api/new-frameworks.md
- Framework API / metaframework complexity (M. Shilman) — https://storybook.js.org/blog/framework-api/
- Framework package composition (DeepWiki) — https://deepwiki.com/storybookjs/storybook/4.1-framework-integrations

**Live playground / code execution**

- Sandpack — https://sandpack.codesandbox.io/
- Sandpack for React library docs (CodeSandbox blog) — https://codesandbox.io/blog/using-sandpack-for-react-libraries-documentation
- Kompendium (Stencil docs generator) — https://github.com/jgroth/kompendium
- frontdoc (React component explorer) — https://github.com/AdrianMPC/frontdoc
- Story UI (in-repo generated stories) — https://github.com/southleft/story-ui
