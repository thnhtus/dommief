# Design

## Context

Xem `proposal.md` — Why. Hiện trạng liên quan:

- `vitest.config.ts` chưa có coverage config; `@vitest/coverage-v8` chưa cài (đã thử `--coverage` → thiếu dependency).
- Repo không dùng vitest environment `jsdom` built-in: các test `.tsx` tự dựng DOM bằng `JSDOM` trước khi import `@testing-library/react` (xem `tests/search-ui.test.tsx`, `tests/hydrate-ssr.test.tsx`). Test mới phải theo đúng pattern đó.
- Alias `dommief/theme/*`, `dommief/theme-api` được khai trong `vitest.config.ts`, nên test theme import được qua alias giống code thật.
- Các Vite plugin nhận `DommiefState` (`vite/state.ts`) tạo từ config + plugin host; có thể test `load()` trực tiếp với state thật dựng từ config tối thiểu, `configureServer` bằng middleware giả (req/res tối thiểu).

## Goals / Non-Goals

- Goals: có số coverage thật; mọi slot/layout của theme-default và mọi export của `dommief/client` có ít nhất một test trực tiếp; các Vite plugin có test cho `load`/middleware.
- Non-Goals: đạt 100%; gate CI (CI đang `workflow_dispatch`); thay e2e Playwright (`e2e/`: base-sub, i18n, library, responsive, search, site — Chrome + Pixel 7 trên preview thật) cho những gì chỉ trình duyệt thật mới bắt được (hydrate, worker search, localStorage, base path).

## Decisions

- **Dùng `@vitest/coverage-v8`** (khớp vitest 5 sẵn có) thay vì `c8`/`istanbul` riêng: tích hợp sẵn, không thêm config phức tạp. Alternatives: `@vitest/coverage-istanbul` (chậm hơn, nhưng branch chính xác hơn) — chọn v8 vì nhanh và đủ cho baseline.
- **Coverage scope chỉ core source set** (`packages/core/src`, `packages/core/theme-default`, loại `dist`, `*.d.ts`, `tests/`, `examples/`): đây là code ship đi; ví dụ/e2e không phải đối tượng đo.
- **Ngưỡng đặt theo baseline đo được, không đoán**: chạy coverage trước, ghi số thực, đặt ngưỡng thấp hơn baseline một chút để không fail oan khi refactor nhỏ. Không gate CI ở v0.1.
- **Theme slot test qua alias thật** (`dommief/theme/slots/...`) với `SiteProvider` + `MemoryRouter`, cùng pattern `tests/theme/*` đã có, thay vì import đường dẫn tương đối (giữ đúng đường resolve của code thật).
- **Vite plugin test dựng `DommiefState` thật** (`createState` + config tối thiểu) thay vì mock state, để middleware chạy đúng như dev server.
- **`entry-client`/`entry-server`**: tách phần logic thuần đã export (`clientRedirectTarget`, `pickAcceptLanguageLocale`…) đã có test; phần còn lại chỉ test được qua e2e → ghi vào danh sách gap có lý do, không ép unit test.

## Risks / Trade-offs

- [Coverage v8 có thể lệch giữa máy/CI do source-map] → ngưỡng có margin, chỉ dùng để phát hiện tụt mạnh.
- [Test theme/JSDOM dễ flaky do thiếu `cleanup()`] → theo pattern có `afterEach(cleanup)` sẵn trong repo.
- [Test plugin middleware cần fake `req`/`res`] → viết helper nhỏ dùng chung, không thêm dependency.
- [Thêm nhiều test snapshot dễ vỡ khi đổi markup] → ưu tiên assert hành vi (class/role/text cụ thể), hạn chế snapshot mới.

## Migration Plan

Không có migration runtime: chỉ thêm devDependency, script và test. Rollback = revert PR.

## Open Questions

- Ngưỡng coverage chính xác: chốt sau khi đo baseline ở task đầu tiên.
