#!/usr/bin/env bash
# Create GitHub issues tracking the OpenSpec change codebase-quality-and-v040-plan.
# Prereq: `gh` CLI installed and authenticated (`gh auth login`) for thnhtus/dommief.
#
# Usage: ./scripts/create-github-issues.sh
set -euo pipefail

REPO="thnhtus/dommief"
CHANGE_DIR="openspec/changes/codebase-quality-and-v040-plan"

if ! command -v gh >/dev/null 2>&1; then
  echo "gh CLI not found. Install: brew install gh  (or https://cli.github.com/)"
  echo "Then: gh auth login"
  exit 1
fi

gh auth status >/dev/null 2>&1 || {
  echo "Not authenticated. Run: gh auth login --hostname github.com"
  exit 1
}

# Ensure labels exist (idempotent). New repos only have GitHub defaults.
for label in improvement quality P0 P1 P2 P3 P4 a11y i18n theme search ci packaging feature v0.4.0 v0.5.0 discovery; do
  gh label create "$label" --repo "$REPO" --force >/dev/null 2>&1 || true
done

create_issue() {
  local title="$1" labels="$2" bodyfile="$3"
  gh issue create --repo "$REPO" \
    --title "$title" \
    --label "$labels" \
    --body-file "$bodyfile" \
    >/dev/null
  echo "created: $title"
}

mkdir -p /tmp/dommief-issues

cat > /tmp/dommief-issues/quick-wins.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Remove duplicated code-block skip block in `packages/core/src/markdown/rehype-text.ts`.
- Drop unused `loadThemeManifest` import in `packages/core/src/theme/resolver.ts`.
- Reduce deliberate `any` at hotspots: rehype-text, vite/plugin, vite/sitePlugin, theme-default/slots/Toc.
- Replace stale TODO(ui-overhaul) placeholders in docs/ui-overhaul/08-implementation-plan.md and 09-visual-qa.md.

Acceptance: `pnpm typecheck && pnpm lint && pnpm test` clean; lint warning count down.
EOF

cat > /tmp/dommief-issues/locale-tests.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Add `ui.*` locale keys in en-US and vi-VN.
- Use `useT` in Navbar/Sidebar/Toc instead of hardcoded "Main"/"Sidebar"/"On this page".
- Add theme tests for accessible names in both locales + fallback.
- Resolve the 8 `it.todo` nav/sidebar cases in tests/routes.test.ts.

Acceptance: `pnpm test` with 0 todo (or documented skips).
EOF

cat > /tmp/dommief-issues/ci-packaging.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Add packed-tarball smoke check (pack -> clean fixture -> import + build).
- Extend `.github/workflows/ci.yml` (keep workflow_dispatch only) with docs build + tarball smoke + concurrency.
- Verify publish workflow unchanged and `files` allowlist matches tarball.

Acceptance: `gh workflow run CI` green.
EOF

cat > /tmp/dommief-issues/search-title-only.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Fixture test reproducing title-only duplication.
- If reproduced, adjust search-config scoring/fields and re-check.
- Document outcome (fixed vs deferred with evidence).

Acceptance: title-only, content-only, fuzzy queries pass via pnpm test.
EOF

cat > /tmp/dommief-issues/v040-demo-card.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- DemoCard contract.
- Implement additively.
- Localize demo labels via theme locale.
- Dogfood in examples/library + E2E.

Acceptance: rehype tests + typecheck + build + Playwright green; preset: 'docs' unchanged.
EOF

cat > /tmp/dommief-issues/v050-plugin.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Inventory hooks.
- Add docs/plugins.md + README link + example.
- Add compatibility tests.

Acceptance: pnpm test, typecheck, preset: 'docs' unchanged.
EOF

cat > /tmp/dommief-issues/build-report.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Opt-in JSON report flag.
- Document in README/CLI help.

Acceptance: CLI integration test schema + exit status.
EOF

cat > /tmp/dommief-issues/discovery.md <<'EOF'
Part of OpenSpec change `codebase-quality-and-v040-plan`.

Tasks:
- Collect 3-5 adopter workflows.
- Conditional monorepo spike.
- Decide opt-in auto-route + route migration/search use cases.

Acceptance: evidence-backed decision records.
EOF

create_issue "[P0] Quick wins: dedup rehype-text, unused import, reduce any, tidy docs" \
  "improvement,quality,P0" /tmp/dommief-issues/quick-wins.md

create_issue "[P1] Localize landmark/TOC labels and fill nav/sidebar tests" \
  "improvement,a11y,i18n,theme,P1" /tmp/dommief-issues/locale-tests.md

create_issue "[P1] Add tarball smoke test and broaden manual CI coverage" \
  "improvement,ci,packaging,P1" /tmp/dommief-issues/ci-packaging.md

create_issue "[P1] Reproduce and fix search title-only duplicate results" \
  "improvement,search,P1" /tmp/dommief-issues/search-title-only.md

create_issue "[P2][v0.4.0] DemoCard contract + implementation + demo i18n" \
  "feature,v0.4.0,P2" /tmp/dommief-issues/v040-demo-card.md

create_issue "[P3][v0.5.0] Inventory and freeze plugin contract + docs + compatibility tests" \
  "feature,v0.5.0,documentation,P3" /tmp/dommief-issues/v050-plugin.md

create_issue "[P3] Opt-in machine-readable build report (only if consumer exists)" \
  "feature,P3" /tmp/dommief-issues/build-report.md

create_issue "[P4] Discovery: adopter workflows, monorepo spike, auto-route decision" \
  "discovery,P4" /tmp/dommief-issues/discovery.md

echo "done — 8 issues created"
