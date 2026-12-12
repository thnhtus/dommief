# Design

## Context

All 19 open issues were written on 2026-11-27 as a forward plan and were implemented on 2026-12-10
by `codebase-quality-and-v040-plan` (PR #143). That change was archived but the archive move is
still uncommitted on `master`, and the 19 issues were never closed — the newer duplicate issues
#135–#142 (created 2026-12-10) were closed instead. The tracker is 15 stale issues deep. This
design defines how to verify each issue and close it correctly.

## Goals / Non-Goals

**Goals:**
- Confirm every acceptance criterion (AC) of #116–#134 against HEAD before closing anything.
- Close each verified issue with a comment linking the commit, test, or doc that satisfies it.
- Close the four discovery issues (#131–#134) with an explicit "deferred" decision, not a "done"
  comment.
- Commit the dangling archive move of `codebase-quality-and-v040-plan`.
- Keep `docs/roadmap-*.md` status wording aligned with what actually shipped.

**Non-Goals:**
- No new product behavior, public API, or dependency.
- No change to `preset: 'docs'` output.
- No new spec registry (the project uses `skip_specs: true`).
- No new OpenSpec change for the four discovery follow-ups; that is a product decision, not
  engineering.

## Decisions

### D1 — Verification before closure

Each issue's AC is re-checked on HEAD by running the specific command or reading the named file.
Only if the check passes is the issue closed. If a check fails, the issue is reopened or a new
tracking issue is opened — we do not close with a "good enough" comment.

Rationale: the user explicitly wants "làm toàn bộ các issues đang mở" — the correct reading is
"all issues are resolved," which requires evidence, not assumption. The archived `tasks.md` says
everything is `[x]`, but a prior session's checklist is not a proof that HEAD still satisfies it.

Alternatives considered:
- **Trust the archive and close all 19 in bulk.** Too risky — a later `pnpm install` drift could
  have broken a test and we'd have closed an issue that is actually failing.
- **Skip verification and just add a "done by PR #143" comment.** Faster but loses the audit trail
  and the "is it still green?" guarantee.

### D2 — Evidence link, not prose

For each closure comment: one line of `closes: <file_or_commit>:<symbol>` + one line of
`verified by: <command>`. No long explanation. The comment is a receipt, not a changelog.

Rationale: closure comments are read later by a stranger; they need to trust the receipt.

### D3 — Discovery issues close as deferred, not done

#131 (interview adopters), #132 (monorepo spike), #133 (auto-route decision), #134 (route/search
discovery use cases) are `question`-labeled decisions that have no code AC. The correct closure is
"deferred — no adopter evidence" pointing to `docs/discovery/README.md` (which records the same
decision). Do not mark them `[x] done`.

Rationale: they are planning decisions, not code tasks. Closing them as "done" misleads the next
reader into thinking the decision was made. "Deferred with a pointer" is the honest state.

### D4 — Gap fix only on proven failure

The proposal expects no code edits. If a verification fails, the fix goes in as a small patch
inside this same change (not a new change), with a test, and is shipped on a separate commit from
the closure. Rationale: the user asked to "start all of it" — a small proven fix is cheaper to
fold in here than to open another change. But we do not open a fix unless the check actually fails.

### D5 — Commit the pending archive first

The uncommitted `openspec/changes/.../archive/...` move is a precondition: it is the previous change's
final step that was skipped. We commit it as its own first commit (`chore(openspec): archive
codebase-quality-and-v040-plan`) before starting verification, so the archive is not mixed with
close-out work. Rationale: clean history; the archive belongs to the change that produced it, not
to the close-out change that closes it.

### D6 — Per-issue verification matrix

| Issue | DM | Check command / file | Expected evidence |
|---|---|---|---|
| #116 | epic v0.4.0 | close when all children close | children #119,#120,#121,#122,#126,#129,#130 green |
| #117 | epic v0.5.0 | close when all children close | children #123,#124,#125,#127,#128 green |
| #118 | epic backlog | close when all children close | children #131,#132,#133,#134 deferred |
| #119 | DM-930 | `docs/demo-card.md` + `tests/demo-card.test.ts` | spec + fixture exist, test passes |
| #120 | DM-931 | `packages/core/src/client/Demo.tsx:79` + `remark-container.ts:49` | `DemoCard` export + transform present |
| #121 | DM-932 | `Demo.tsx` toolbar `useT` + `locales/{en-US,vi-VN}.json` `demo.*` | labels localized, SSR falls back |
| #122 | DM-933 | `examples/library` + `e2e/library.spec.ts` | dogfood site builds, E2E asserts card + demos |
| #123 | DM-934 | `docs/plugins.md` hook inventory + `packages/core/src/plugins.ts` | 6 hooks documented, contract test exists |
| #124 | DM-935 | `docs/plugins.md` example + a typechecked example | example compiles under `pnpm typecheck` |
| #125 | DM-936 | `tests/plugins-contract.test.ts` | ordering, route invariants, error context |
| #126 | DM-941 | `Navbar.tsx`/`Sidebar.tsx`/`Toc.tsx` useT + `tests/theme-i18n.test.ts` | landmark/TOC labels from locale |
| #127 | DM-942 | `packages/core/src/search.ts` `SEARCH_FIELDS` + `tests/search-index.test.ts` | one title doc per section, no title field in full-text index |
| #128 | DM-943 | `packages/core/src/cli.ts:39` `--report` + `tests/build-report.test.ts` | opt-in JSON report written |
| #129 | DM-944 | `scripts/smoke-tarball.mjs` + `.github/workflows/ci.yml:31` | tarball packed and built in a clean consumer |
| #130 | DM-940 | `.github/workflows/ci.yml` `workflow_dispatch` + `concurrency` + docs build | manual-only trigger, no push/PR |
| #131 | DM-937 | `docs/discovery/README.md` | decision recorded as deferred |
| #132 | DM-938 | `docs/discovery/README.md` | depends on #131, deferred together |
| #133 | DM-939 | `docs/discovery/README.md` | auto-route decision deferred |
| #134 | DM-945 | `docs/discovery/README.md` | discovery route/search use cases deferred |

The matrix is the source of truth for `tasks.md`. Any check that does not pass becomes a task fix
in D4.

## Risks / Trade-offs

- **Closing an issue that later regresses.** Mitigation: every closure comment carries a
  `verified by: <command>` line, so a regression has an audit trail to reopen from. The gates are
  re-run as part of the close-out, not just at the time the archive was written.
- **A gap fix in D4 balloons into a second change.** Mitigation: the fix is only for a proven
  AC failure, kept minimal, and ships on a separate commit so it can be reverted without touching
  the closure. If a fix turns out to need its own spec/design, we stop and split it out.
- **Discovery issues closed as "deferred" get mistaken for "done".** Mitigation: the comment says
  "deferred, decision not made" and points to `docs/discovery/README.md`; the epic #118 is closed
  with the same caveat so it is not read as a delivered feature.
- **GitHub rate limit on 19 issues.** Mitigation: use the unauthenticated `/issues` close
  endpoint sparingly (19 closes + comments ≈ 38 requests), well under the 5,000/h limit.

## Migration Plan

No deploy step. Order:
1. Commit the pending archive move (D5).
2. Run the full gate once: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm test:e2e`.
   Record the result as the baseline evidence for the closure comments.
3. Walk the matrix top-down; close each verified issue with its receipt.
4. Close the epics last (after their children are confirmed).
5. Re-run only the gates affected by any gap fix (D4).
6. Commit this change's artifacts + the `issue-verification.md` receipt.

## Open Questions

None. The four discovery issues' deferral is a recorded decision in `docs/discovery/README.md`, not
an open question. If that file is found to lack a decision record during verification, D3's closure
wording becomes "no decision recorded" instead of "deferred," which is a wording change, not a
scope change.
