# Tasks

## 1. Restore infra and rebase branch

- [ ] 1.1 Restore scaffold files from master (`astro.config.mjs`, `tsconfig.json`, `public/favicon.svg`, `.gitignore`, `package-lock.json`) into `landing/` and verify `git status` shows them tracked
- [ ] 1.2 Rebase `feat/astro-landing` onto current master and verify `git log --oneline master..HEAD` shows only the 2 landing commits
- [ ] 1.3 Run `npm ci` in `landing/` and verify it completes without errors

## 2. Fix accessibility and contrast

- [ ] 2.1 Update `.navlink` color from `--color-lichen` to `--color-abyssal-ink` on light background and verify CR >= 4.5:1
- [ ] 2.2 Update `.hero .sub` and dark-section paragraphs to use `--color-bone-white` or `--color-paper` and verify CR >= 4.5:1
- [ ] 2.3 Update `.ghost` button text to use `--color-abyssal-ink` on light background and verify CR >= 4.5:1
- [ ] 2.4 Add `aria-label` to nav and footer links where needed and verify with a11y checker

## 3. Fix content and placeholders

- [ ] 3.1 Replace all `href="#"` with real URLs (GitHub repo, docs site, MIT license) and verify zero `href="#"` remain in built HTML
- [ ] 3.2 Replace Unsplash stock image with a product-relevant asset or remove it; update alt text and verify image loads
- [ ] 3.3 Fix version string ("dommief 1.0 ships." → remove or dynamic) and verify no hardcoded version mismatch
- [ ] 3.4 Fix section counter consistency (01/04 through 04/04) and verify in built HTML

## 4. Responsive and UX improvements

- [ ] 4.1 Add hamburger menu for mobile nav and verify it toggles at <=768px
- [ ] 4.2 Adjust hero h1 font-size for mobile (max 48px at 390px) and verify no overflow
- [ ] 4.3 Self-host or accept Google Fonts fallback for Aspekta and verify font loads

## 5. CI and deployment

- [ ] 5.1 Add `landing` build job to `.github/workflows/ci.yml` and verify `pnpm lint` passes on the workflow file
- [ ] 5.2 Create smoke test script (`landing/scripts/smoke.mjs`) that checks hero headline, install command, nav links, and zero `href="#"` in built HTML
- [ ] 5.3 Wire smoke test into CI after build and verify it passes locally
- [ ] 5.4 Document Vercel deploy steps in `landing/README.md` and verify instructions are accurate

## 6. Integration verification

- [ ] 6.1 Run full build (`pnpm -C landing build`) and verify exit code 0
- [ ] 6.2 Run smoke test against `landing/dist/` and verify all assertions pass
- [ ] 6.3 Run Lighthouse accessibility audit (score >= 90) and verify results

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.