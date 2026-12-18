# Design

## Context

See proposal.md - Why. The current landing page is a single ad-hoc Astro file on `feat/astro-landing` (127 commits behind master), with WCAG contrast failures, placeholder links, missing infra files, and no CI/deploy. The fix is a production-readiness pass, not a redesign.

## Goals / Non-Goals

**Goals:**
- Make the existing landing page production-ready (accessibility, content, infra, CI/deploy).
- Rebase `feat/astro-landing` onto current master without losing the Astro page.
- Keep the single-page Astro approach (no framework change).

**Non-Goals:**
- Redesign the visual layout or color palette (keep the existing design language).
- Add multi-page routing or a blog.
- Migrate to a different SSG (Astro stays).
- Write a full E2E visual regression suite (only a build + link smoke test).

## Decisions

### D1: Keep Astro, single page
Astro is already chosen and builds in 173ms. No reason to switch. Single `index.astro` with inline CSS keeps it self-contained and easy to edit. Alternative (multi-file components) adds complexity for a marketing page with no state.

### D2: Contrast fixes via token usage, not palette change
The palette (bone-white/abyssal-ink/bioluminescent-lime) is fine. The bug is *which* token is used for text on dark backgrounds. Fix: use `--color-bone-white` or `--color-paper` for text on dark; use `--color-abyssal-ink` for text/links on light. Keep tokens as-is.

### D3: Links as real URLs
Replace all `href="#"` with real destinations: GitHub repo URL, docs site URL (GitHub Pages or Vercel), MIT license file. Use constants at the top of the Astro frontmatter for maintainability.

### D4: Restore infra from master scaffold + merge
The branch deleted master's scaffold files (astro.config.mjs, tsconfig.json, public/, .gitignore, package-lock.json). Restore them from master via `git checkout master -- landing/...` then cherry-pick the Astro page changes, resolving conflicts. This keeps the branch compatible with master's tooling.

### D5: Deploy target — Vercel (static)
Vercel auto-detects Astro and needs zero config. Alternative: GitHub Pages requires base path config. Vercel is simpler and matches the commit message "relax Node engine for landing to match Vercel".

### D6: CI integration
Add a `landing` job to `.github/workflows/ci.yml` that runs `pnpm -C landing install && pnpm -C landing build` (or `npm ci` + `npm run build`). Fail on build errors. No deploy in CI (Vercel handles deploy via git integration).

### D7: Smoke test
A small bash/node script in `landing/scripts/` (or root `tests/`) that greps the built HTML for required strings (hero headline, install command, nav links) and asserts zero `href="#"`. Run in CI after build. Not a full Playwright suite.

### D8: Version string strategy
Remove the hardcoded "dommief 1.0 ships." newsroom card or replace with a generic "Latest release" that links to GitHub releases. Avoid hardcoding versions that drift. Alternatively, inject version from `package.json` at build time via Astro frontmatter.

## Risks / Trade-offs

- [Branch divergence] Rebase may conflict with master's scaffold. Mitigation: use `git checkout master -- landing/` for scaffold files, then apply the Astro page diff manually.
- [Font availability] Aspekta is not on Google Fonts; falls back to system-ui. Mitigation: self-host Aspekta or accept fallback. Low priority.
- [Vercel account] Requires Vercel project setup (manual, one-time). Mitigation: document steps; Vercel auto-detects Astro.
- [Test coverage] Smoke test is shallow. Mitigation: acceptable for a marketing page; visual QA is manual.

## Migration Plan

1. Restore scaffold files from master.
2. Rebase `feat/astro-landing` onto master (or merge master into branch).
3. Apply contrast, link, content fixes to `index.astro`.
4. Add CI job + smoke test.
5. Connect Vercel project to the repo (manual, one-time).
6. Merge branch to master via PR.

## Open Questions

- Should the newsroom card be removed entirely or kept with a dynamic version? (Deferrable; recommend remove for v1.)
- Should fonts be self-hosted? (Deferrable; accept Google Fonts fallback for now.)