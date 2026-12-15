# Design

## Context

`PluginHookHost` là lớp tap đơn giản (`Hook<T>`), hook additive đã có tiền lệ
(`addRemarkPlugins`…). Vite plugin list được dựng ở hai nơi: `build.ts` (`plugins()`) cho client+SSR
và `cli.ts` cho dev server. Search index dựng trong `search.ts` (build) và dev middleware.

## Approach

- `addVitePlugins` thu bằng `collectVitePlugins()` (flatten mảng, bỏ undefined/null); nối vào
  `plugins: [dommiefPlugin(...), ...host.collectVitePlugins()]` ở build và dev.
- `modifySearchDocuments` dùng `applyModifySearchDocuments(docs, ctx)` chain tuần tự, trả mảng cuối;
  `search.ts` gọi trước `ms.addAll`, stats dùng `finalDocs.length`.
- Dev search middleware không truyền `hooks` (giữ hành vi cũ, tránh hook chạy trên mỗi request
  gây tốn CPU) — ghi rõ trong docs.

## Risks

- Plugin Vite thêm có thể phá build (plugin lỗi = lỗi build) → docs cảnh báo, dùng thứ tự đăng ký.
- `modifySearchDocuments` có thể làm index vượt budget/không còn title doc → budget warning đã có;
  docs khuyến nghị giữ title doc.

## Open Questions

- Có cần hook search cho dev? Hiện không, để tránh chạy trên mỗi request.
