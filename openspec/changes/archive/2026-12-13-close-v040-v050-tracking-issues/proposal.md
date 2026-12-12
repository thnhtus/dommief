# Proposal

## Why

All 19 open GitHub issues (#116–#134: epics v0.4.0 / v0.5.0 / backlog plus their sub-issues) were
written on 2026-11-27 as a forward plan, but almost every one of them was implemented on
2026-12-10 by the OpenSpec change `codebase-quality-and-v040-plan` (PR #143, issues #135–#142). The
tracker now misreports the state of the project: for example #127 asks for a search title-only fix
that already shipped in `1347c81`, and #126 asks for landmark/TOC localization that is already in
`Navbar/Sidebar/Toc` + theme locales. Leaving them open hides the real remaining work (adopter
discovery) behind 15 finished tickets.

## What Changes

- Verify every acceptance criterion of #116–#134 against HEAD (commands and artifacts named per
  issue), instead of assuming the archive is accurate.
- Close each issue that verifies, with a comment that links the commit/test/doc that satisfies it.
  Epics close as their children close; the four discovery issues (#131–#134) close with an explicit
  "deferred — no adopter evidence" decision record, not as "done".
- Fix only gaps that verification actually proves (expected: none; the archive claims all tasks
  `[x]`). Any fix stays inside the existing change's scope and ships with a test.
- Record the issue → evidence map in this change (`issue-verification.md`, next to `tasks.md`) so the
  closure is auditable later.
- Commit the still-uncommitted archive move of `codebase-quality-and-v040-plan`
  (`openspec/changes/<change>/` → `openspec/changes/archive/2026-12-10-…/`), which is currently
  dangling in the working tree on `master`.
- Update `docs/roadmap-*.md` only where they still say an item is pending but it has shipped.

No product behavior changes are intended. The change is a close-out: verification, small gap fixes
if proven, tracker hygiene, and one pending archive commit.

## Capabilities

### New Capabilities

None. This is tracker/verification work over behavior already specified by the v0.3.0 code and the
archived change; it introduces no new system behavior, so the change sets `skip_specs: true`
(same convention as `codebase-quality-and-v040-plan`). If a verification exposes a real behavioral
contract that should be pinned (DemoCard rendering, plugin hook order), that contract is already
covered by tests under `tests/`; the follow-up to start a spec registry is out of scope here.

### Modified Capabilities

None. `openspec/specs/` is empty (no capability registry yet), and no requirement changes.

## Impact

- **GitHub:** closes #116–#134 (19 issues); comments carry the evidence link. No new issues unless a
  verification fails.
- **Repo files:** `openspec/changes/close-v040-v050-tracking-issues/` (this change),
  `openspec/changes/archive/2026-12-10-codebase-quality-and-v040-plan/` (commit only),
  possibly `docs/roadmap-post-0.3.0.md` / `docs/roadmap-opportunities.md` (status wording).
- **Code:** no planned edits. `packages/core/**` is touched only if a verification fails.
- **Gates:** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:e2e` are expected to
  stay green; they are the evidence for most closures.
- **No dependency, config, or public API change.**
