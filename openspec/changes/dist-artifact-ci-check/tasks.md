# Tasks

## 1. Artifact check script

- [x] 1.1 Add `scripts/check-dist.mjs`: derive entry files from `packages/core/package.json` `exports`/`bin` (plus `src/client/index.tsx`, `theme-default/index.ts`), assert each exists and is non-empty, import `dist/index.js`/`dist/theme-api.js` and assert the expected export names, spawn `dist/cli.js --help` and assert exit 0.
- [x] 1.2 Add `"check:dist": "node scripts/check-dist.mjs"` to the root `package.json`.
- [x] 1.3 Verify locally: `pnpm -C packages/core build && pnpm check:dist` exits 0; then truncate a temp copy / rename one artifact and confirm the script exits non-zero naming the file.

## 2. CI wiring

- [x] 2.1 Add the check step to `.github/workflows/ci.yml` `build-and-test`, right after `pnpm -C packages/core build` and before the example-site build.
- [ ] 2.2 Run the workflow manually (`workflow_dispatch`) and confirm the new step passes; document the job in the change notes.

## 3. Docs

- [x] 3.1 Mention `pnpm check:dist` in the README Development section next to the other checks.
