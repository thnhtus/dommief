# Design

## Context

`scanRoutes` đã nhận `docDirs: { dir }[]` nên gom nhiều nguồn chỉ là bài toán tạo danh sách. Route
trùng file được xử lý sẵn (`route_duplicate_file`), id/path trùng bị `normalizeRoutes` báo lỗi.

## Approach

- Thêm `workspace.ts` export `discoverDocDirs`, đồng bộ, chỉ dùng `fs` (không thêm dependency).
- Resolve `packagesDir` theo `process.cwd()` — cùng quy ước với config file (config resolve theo cwd).
- Trả path POSIX tương đối để thẳng vào `docDirs`.
- Không đổi hành vi mặc định: nếu không gọi helper thì không có gì thay đổi.

## Risks

- Adopter gọi helper ở nơi cwd khác (monorepo root vs package dir) → trả `[]`. Vì vậy docs ghi rõ
  "gọi trong config ở workspace root"; lỗi im lặng nhưng dễ nhận ra vì không có route.
- Không hỗ trợ glob tuỳ ý — cố ý, để tránh magic.

## Open Questions

- Có cần `symlink` theo package (pnpm workspace)? Hiện chỉ `isDirectory()`.
