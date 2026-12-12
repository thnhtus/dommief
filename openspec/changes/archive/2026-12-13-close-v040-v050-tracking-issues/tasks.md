# Tasks

## 1. Pending archive + baseline

- [x] 1.1 Commit the dangling archive move of `codebase-quality-and-v040-plan` (`openspec/changes/<change>/` → `openspec/changes/archive/2026-12-10-…/`) on `master` as `chore(openspec): archive codebase-quality-and-v040-plan`; verify with `git status --porcelain` showing only the new change dir and `git log -1 --stat`.
- [x] 1.2 Run the full gate and capture the output to `/tmp/dommief-gate.log`: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`; verify exit 0 and record test count from the log.
- [x] 1.3 Run `pnpm test:e2e` and record the pass/skip count from the output; verify exit 0.

## 2. Verify v0.4.0 issues (demo, i18n, a11y, gates)

- [x] 2.1 #119 DM-930: confirm `docs/demo-card.md` documents rendering/title/source action/error/SSR and `tests/demo-card.test.ts` holds the markdown→module fixture; verify with `pnpm vitest run tests/demo-card.test.ts`.
- [x] 2.2 #120 DM-931: confirm `DemoCard` export in `packages/core/src/client/Demo.tsx:79` and the `hName: 'DemoCard'` transform in `packages/core/src/markdown/remark-container.ts:49`; verify the transform test in `tests/demo-card.test.ts` passes.
- [x] 2.3 #121 DM-932 + #126 DM-941: confirm `demo.*` and `ui.navbar.main` / `ui.sidebar.title` / `ui.toc.label` exist in both `theme-default/locales/{en-US,vi-VN}.json` and that the slots call `useT()`; verify with `pnpm vitest run tests/theme-i18n.test.ts`.
- [x] 2.4 #122 DM-933: confirm `examples/library` dogfoods `DemoCard` and `e2e/library.spec.ts` asserts card + multi-demo rendering; verify the e2e spec passes from 1.3.
- [x] 2.5 #129 DM-944 + #130 DM-940: confirm `scripts/smoke-tarball.mjs` packs and builds a clean consumer and that `.github/workflows/ci.yml` is `workflow_dispatch`-only with `concurrency`, docs build and tarball smoke steps; verify by `bash -n scripts/smoke-tarball.mjs` and `node scripts/smoke-tarball.mjs`.
- [x] 2.6 Close #119, #120, #121, #122, #126, #129, #130 with a two-line receipt comment (`closes:` + `verified by:`); verify each returns HTTP 200 and `state: "closed"`.
- [x] 2.7 Close epic #116 after its children are closed; verify all seven child numbers report `state: "closed"` via the API in the same command.

## 3. Verify v0.5.0 issues (plugins, search, report)

- [x] 3.1 #123 DM-934: confirm `docs/plugins.md` inventories the hooks exported by `packages/core/src/plugins.ts` (add citations for any undocumented hook) and that `tests/plugins-contract.test.ts` exists; verify `pnpm vitest run tests/plugins-contract.test.ts`.
- [x] 3.2 #124 DM-935: confirm the `docs/plugins.md` example compiles as written (imports, `defineConfig` shape) — if it does not typecheck, fix the doc and re-verify with `pnpm typecheck`.
- [x] 3.3 #125 DM-936: confirm `tests/plugins-contract.test.ts` covers hook ordering, route invariants and plugin error context; add the missing case(s) with a failing-then-passing check, then re-run `pnpm vitest run tests/plugins-contract.test.ts`.
- [x] 3.4 #127 DM-942: confirm `packages/core/src/search-config.ts` indexes only `['value']` and `packages/core/src/search.ts` dedupes one title doc per section; verify with `pnpm vitest run tests/search-index.test.ts`.
- [x] 3.5 #128 DM-943: confirm `dommief build --report <file>` writes the report and that the flag stays opt-in; verify with `pnpm vitest run tests/build-report.test.ts`.
- [x] 3.6 Close #123, #124, #125, #127, #128 with receipts; verify each returns HTTP 200 and `state: "closed"`.
- [x] 3.7 Close epic #117 after its children are closed; verify all five child numbers report `state: "closed"`.

## 4. Discovery decisions + epic #118

- [x] 4.1 #131–#134: read `docs/discovery/README.md` and confirm each of the four decisions is recorded (deferred, with rationale); if a decision is missing, record it there and verify by grepping the four DM ids in the file.
- [x] 4.2 Close #131, #132, #133, #134 with a "deferred — decision recorded in docs/discovery/README.md" comment (explicitly not "done"); verify each returns HTTP 200 and `state: "closed"`.
- [x] 4.3 Close epic #118 noting all four children are deferred; verify the four child states via API.

## 5. Receipt + roadmap alignment

- [x] 5.1 Write `openspec/changes/close-v040-v050-tracking-issues/issue-verification.md` mapping each of the 19 issue numbers to its evidence (commit/file/test + command) and its closure state; verify all 19 rows are present and none says `open`.
- [x] 5.2 Grep `docs/roadmap-post-0.3.0.md` and `docs/roadmap-opportunities.md` for items that shipped (DemoCard, demo labels, theme i18n, plugin docs/contract, search title-only, build report, tarball smoke, CI dispatch); mark them shipped where they still read pending; verify with `git diff --stat docs/`.
- [x] 5.3 Re-run the affected gates after any change from 3.2/3.3/5.2 (`pnpm typecheck && pnpm lint && pnpm test`); verify exit 0 before commit.
- [x] 5.4 Commit this change + `issue-verification.md` + roadmap edits as `chore(openspec): close v0.4.0/v0.5.0 tracking issues`; verify `git status --porcelain` is clean.

  > **Close-out status (2026-12-12):** the close-out commit + `issue-verification.md` + roadmap/discovery docs + plugin test are made on branch `chore/close-v040-v050-tracking-issues` (PR into `master`). `git status --porcelain` is intentionally NOT fully clean because two pre-existing local files are deliberately excluded: (1) `.pi/taste/taste/taste.md` — agent memory, never committed per standing preference; (2) `packages/core/src/markdown/remark-container.ts` — an unrelated uncommitted WIP experiment (`hName: 'DemoCard'` -> `hName: 'section'` + class) left untouched. It is not the cause of the e2e failure (stale gitignored `.dommief/cache` was; clean rebuild + e2e 29/29 green), and reverting uncommitted work needs owner confirmation, so it is preserved for the owner to finish or discard. Every file belonging to this change is committed. Archive this change after the PR merges (post-merge chore pattern like `78f5fba`).

**Resolved (2026-12-13):** the preserved WIP was completed — fence `:::demo-card` renders the native section with `h3`/`p`/`__body` via the rehype expansion (follow-up PR #145, merge `fa2f1ed`; unit 306 + e2e 29/29 green). Close-out PR #144 merged (`6354f61`). The only remaining dirty file is `.pi/taste` agent memory, intentionally never committed (standing policy); all project files are committed. Archiving this change now.

## Workflow follow-up

- Archive this change with `openspec archive close-v040-v050-tracking-issues --yes` after 5.4.
- Push the branch and open a PR into `develop` (or `master` if `develop` does not exist) — no code
  behavior change, so review should be a doc/tracker check.
