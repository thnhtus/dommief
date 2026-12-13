# Proposal

## Why

Adopter có nhiều package trong một workspace muốn gom docs của từng package vào một site. Glob ngầm
sẽ làm route khó đoán; thay vào đó cung cấp helper tường minh.

## What Changes

- **Đã implement** `discoverDocDirs({ packagesDir?, docsDir?, include? })` exported từ `dommief`:
  quét `<packagesDir>/<pkg>/<docsDir>` đang tồn tại, sort, bỏ `.`/`_`/`node_modules`.
  Adopter dùng: `docDirs: [{ dir: 'docs' }, ...discoverDocDirs()]`.
- Không glob ngầm: core route vẫn chỉ đọc `srcDir`/`docDirs` như trước.
- **Deferred** collision policy nâng cao (dedupe theo id giữa package) — hiện `scanRoutes` đã sẵn cơ chế
  `route_duplicate_file` cho file trùng và validate id/path trùng trong `normalizeRoutes`.

## Capabilities

### New Capabilities
- `workspace-discovery`: helper liệt kê doc dirs của các package.

### Modified Capabilities
- (none)

## Impact

- `packages/core/src/workspace.ts` (mới), `packages/core/src/index.ts` (export).
- Tests: `tests/workspace.test.ts`.
- Docs: README (feature list).
