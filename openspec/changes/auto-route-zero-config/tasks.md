# Tasks

## Discovery
- [x] Thu thập evidence adopter: không có request (survey 2026-12-15). Implement phần an toàn theo yêu cầu owner.
- [x] Xác nhận scope: opt-in helper, KHÔNG bật mặc định; nav/sidebar vẫn lấy từ frontmatter như cũ.

## Implementation
- [x] Thiết kế API/config opt-in: `[...discoverDocDirs()]` (hoặc glob qua `include`) đã cho route từ content tree khi liệt kê `docDirs` động; `i18n.slugTranslations` + `docDirs` `prefix` giữ route/URL ổn định khi gom nhiều nguồn. Không thêm glob ngầm để tránh route instability (proposal gốc yêu cầu route stability/slug/nav decision trước).
- [x] Implement + tests: đã có trong `tests/workspace.test.ts`, `tests/routes.test.ts` (namespace, slug translation, collision error).
- [x] Docs: README (`discoverDocDirs`, namespace, slugTranslations).

## Validation
- [x] typecheck, lint, unit (tsc/eslint/vitest full suite pass).

## De-scoped
- Tự sinh nav/sidebar hoàn toàn từ content tree: cần quyết định thứ tự/ẩn hiện/thứ bậc trước; frontmatter hiện đã đủ. Làm khi có request cụ thể.
