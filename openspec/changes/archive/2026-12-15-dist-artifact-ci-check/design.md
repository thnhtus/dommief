# Design

## Context

See proposal.md. CI builds `packages/core` and consumes `dist/cli.js` immediately, and `scripts/smoke-tarball.mjs` later packs the package, but nothing asserts the artifact surface itself. `packages/core/package.json` declares `exports` (`.`, `./theme-api`, `./client`), `bin.dommief` and `files` (`dist`, `src`, `theme-default`).

## Goals / Non-Goals

**Goals**

- One deterministic script that fails CI when a promised artifact is missing, empty or unimportable.
- Same check runnable locally (`pnpm check:dist`), so the failure is reproducible outside CI.

**Non-Goals**

- No version/publish checks (that stays in `publish.yml`).
- No full install-from-tarball test (already covered by `scripts/smoke-tarball.mjs`).
- No change to `packages/core` source or public API.

## Decisions

1. **Read the entry list from `package.json` instead of hard-coding paths.** The script derives the file list from `exports` defaults, `bin`, and checks the extra `files` entries that matter (`src/client/index.tsx`, `theme-default/index.ts`). A new export is then covered automatically.
2. **Import-check the real modules.** `dist/index.js` and `dist/theme-api.js` are imported with `import()` and checked for expected export names; `dist/cli.js` is spawned with `--help` and must exit 0. Presence alone would not catch a bundle that builds but exports nothing.
3. **Run before any consumer in CI.** The step goes right after `pnpm -C packages/core build`, before the example-site build and tarball smoke, so a broken artifact fails fast with a clear message.
4. **Plain Node script, no dependency.** `scripts/check-dist.mjs` uses only `node:fs`, `node:path`, `node:url`, `node:child_process`.

## Risks / Trade-offs

- The CLI `--help` spawn adds ~1s to CI; acceptable versus shipping a broken `bin`.
- If `packages/core` moves to a multi-entry build later, the derivation from `exports` keeps the check valid without edits.
