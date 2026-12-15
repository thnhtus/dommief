# Tasks

## Implemented
- [x] `packages/core/src/workspace.ts`: `discoverDocDirs` + type `DiscoverDocDirsOptions`.
- [x] Export từ `packages/core/src/index.ts`.
- [x] Tests: `tests/workspace.test.ts` (layout chuẩn, layout tuỳ chỉnh, include filter, bỏ hidden/empty).
- [x] Docs: README feature list.
- [x] Collision policy giữa package: `discoverDocDirs({ namespace: true })` trả `prefix` theo tên package; `docDirs` entry hỗ trợ `prefix`, `scanRoutes` ghép prefix trước id/path nên hai package cùng `index.md` không còn `route_duplicate`. Docs + tests (`tests/workspace.test.ts`, `tests/routes.test.ts`). (Implemented 2026-12-15 without adopter evidence, per user request.)
- [x] Glob tuỳ ý trong `docDirs`: de-scope — thay bằng `include` filter trong `discoverDocDirs`; core route giữ explicit `docDirs` để không có glob ngầm (quyết định thiết kế, không phải task treo).
