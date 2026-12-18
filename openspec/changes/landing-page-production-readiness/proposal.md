# Proposal

## Why

The `landing/` directory currently holds a single ad-hoc Astro page (`src/pages/index.astro`, 160 lines) that was written on the `feat/astro-landing` branch without any spec or design doc. It has multiple production-readiness gaps: WCAG contrast failures (nav links CR 1.53, hero subtitle CR 1.86), placeholder `href="#"` links, a version mismatch ("dommief 1.0 ships" vs actual v0.5.0), an unrelated Unsplash stock image, an inconsistent section counter (03/03 then 04/04), no favicon/astro.config/tsconfig/package-lock, no CI/deploy pipeline, and the branch is 127 commits behind master. The goal is to make the landing page production-ready and spec-driven via OpenSpec.

## What Changes

- Fix all WCAG contrast failures in `landing/src/pages/index.astro` (nav links, hero subtitle, ghost button).
- Replace placeholder `href="#"` links with real destinations (GitHub repo, docs site).
- Replace the unrelated Unsplash stock image with a product-relevant asset; fix alt text.
- Correct version string and section counter consistency.
- Restore missing infra files: `astro.config.mjs`, `tsconfig.json`, `public/favicon.svg`, `.gitignore`, `package-lock.json`.
- Rebase/merge `feat/astro-landing` onto current master.
- Add CI build step for landing and a deploy target (Vercel or GitHub Pages).
- Add nav collapse (hamburger) for mobile and self-host fonts.
- Add a basic smoke test (build + link check) for the landing.

## Capabilities

### New Capabilities
- `landing-page`: Astro marketing site for dommief — hero, features, install/quick-start, newsroom, FAQ, footer; accessibility, responsive, SEO, deploy.

### Modified Capabilities
<!-- None — this is a new capability. -->

## Impact

- Affected code: `landing/src/pages/index.astro`, new files under `landing/` (config, public/, tests).
- Dependencies: Astro 7.4.2 (already installed), Google Fonts (Aspekta, Roboto Mono).
- Systems: CI (`.github/workflows/ci.yml`), deploy target (TBD).
- Branch: `feat/astro-landing` (127 commits behind master) — needs rebase/merge.