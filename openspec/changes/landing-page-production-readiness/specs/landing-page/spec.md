# Spec Delta

## Purpose

The landing page is the public marketing site for dommief, hosted as a static Astro build. It communicates what dommief is, how to install it, and where to find documentation and source code, while meeting accessibility, responsive, and production-readiness standards.

## ADDED Requirements

### Requirement: Hero section communicates product value

The landing page SHALL render a hero section containing the product name, a concise value proposition, the install command `npm install -D dommief`, and a primary call-to-action linking to the documentation.

#### Scenario: First visit

- **WHEN** a visitor loads the landing page
- **THEN** the hero displays the headline, subtitle, install snippet, and a docs link

#### Scenario: Install command is copyable

- **WHEN** the install command is shown
- **THEN** it appears in a `<code>` element with the exact text `npm install -D dommief`

### Requirement: Navigation links point to real destinations

Every navigation, footer, and in-content link SHALL resolve to a real URL or route; no `href="#"` placeholders may remain in the rendered page.

#### Scenario: Nav links

- **WHEN** the page is rendered
- **THEN** Docs, GitHub, and footer links have non-empty `href` values pointing to valid destinations

#### Scenario: No placeholder anchors

- **WHEN** the built HTML is scanned
- **THEN** zero anchors with `href="#"` exist

### Requirement: Accessibility and contrast

The landing page SHALL meet WCAG 2.1 AA contrast ratios (minimum 4.5:1 for normal text, 3:1 for large text and UI components), provide a skip-to-content link, semantic landmarks (`main`, `nav`, `footer`), visible focus indicators, and respect `prefers-reduced-motion`.

#### Scenario: Text contrast on dark background

- **WHEN** body or secondary text is rendered on the dark hero or section backgrounds
- **THEN** its contrast ratio against the background is at least 4.5:1

#### Scenario: Text contrast on light background

- **WHEN** nav links or secondary text are rendered on the light background
- **THEN** its contrast ratio against the background is at least 4.5:1

#### Scenario: Keyboard navigation

- **WHEN** a keyboard user tabs through the page
- **THEN** a skip link becomes visible, focus order is logical, and focus indicators are clearly visible

#### Scenario: Reduced motion

- **WHEN** the user has `prefers-reduced-motion: reduce` enabled
- **THEN** all animations and transitions are disabled

### Requirement: Responsive layout

The landing page SHALL be usable at viewport widths from 320px to 1440px+, with no horizontal overflow, readable text, and a navigation that adapts to small screens.

#### Scenario: Mobile viewport

- **WHEN** the page is viewed at 390px width
- **THEN** content stacks vertically, the nav is usable (collapsed or wrapped), and no horizontal scroll appears

#### Scenario: Desktop viewport

- **WHEN** the page is viewed at 1440px width
- **THEN** content is constrained to a readable max-width and multi-column layouts display side-by-side

### Requirement: Content accuracy

All version numbers, dates, and product claims on the landing page SHALL match the current published release and verified facts. Section counters SHALL be consistent.

#### Scenario: Version string

- **WHEN** the newsroom or hero mentions a release version
- **THEN** it matches the latest published dommief version (or is removed if no release exists)

#### Scenario: Section numbering

- **WHEN** section counters are displayed
- **THEN** they are sequential and consistent (e.g., 01/04 through 04/04)

### Requirement: SEO and document metadata

The landing page SHALL include a unique `<title>`, meta description, `lang` attribute, and favicon.

#### Scenario: Document head

- **WHEN** the page is built
- **THEN** the HTML contains `<html lang="en">`, a non-empty title, meta description, and a favicon link

### Requirement: Reproducible build and project structure

The `landing/` directory SHALL be a self-contained Astro project with `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, and `public/` assets. Dependencies SHALL install and build without errors.

#### Scenario: Clean install and build

- **WHEN** `npm ci` and `npm run build` are run in `landing/`
- **THEN** the build completes successfully and produces `dist/index.html`

#### Scenario: Generated files ignored

- **WHEN** git status is checked in `landing/`
- **THEN** `.astro/` and `dist/` are ignored and not shown as untracked

### Requirement: CI and deployment

The landing page SHALL be built in CI and deployed to a static host. The deploy target and workflow SHALL be documented.

#### Scenario: CI build

- **WHEN** a change touches `landing/`
- **THEN** CI runs the landing build and fails on errors

#### Scenario: Production deployment

- **WHEN** changes are merged to the deploy branch
- **THEN** the landing site is deployed to a public URL (Vercel or GitHub Pages)

### Requirement: Smoke test for the landing page

A basic automated test SHALL verify the built landing page contains key content and has no broken internal links.

#### Scenario: Build output smoke test

- **WHEN** the smoke test runs against `landing/dist/`
- **THEN** it asserts the hero headline, install command, and nav links are present, and that no `href="#"` placeholders remain