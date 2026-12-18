# Cơ hội mở rộng ngoài roadmap v0.3.0

**Ngày khảo sát:** 2026-11-27 · **Phạm vi:** code hiện tại + roadmap `docs/roadmap-post-0.3.0.md`; không sửa roadmap chính.

> **Cập nhật trạng thái 2026-12-12:** Các finding production/readiness đã xử lý và verify trên HEAD (PR #143; commits `c9a375d`, `e62669b`, `1347c81`): CI giữ `workflow_dispatch` + `concurrency` + build docs + tarball smoke (DM-940), landmark/TOC labels theo locale (DM-941), search title-only + dedupe một title doc/section (DM-942), build report opt-in (DM-943), smoke test tarball trên consumer sạch (DM-944). DM-945 (route migration & search use cases) vẫn **defer** chờ bằng chứng adopter — xem `docs/discovery/README.md`.

## Kết luận

Ngoài DemoCard/plugin/monorepo/auto-route, giá trị tốt nhất là **làm release/CI và theme mặc định đáng tin cậy hơn**, rồi cải thiện trải nghiệm docs/search theo evidence. Không nên thêm tính năng core lớn trước khi có người dùng xác nhận. Roadmap không thay thế bug triage; các finding dưới đây là code-backed, nhưng chỉ gọi là bug khi có thể chứng minh lỗi runtime/contract.

## Ưu tiên theo nhóm

### P0 — Production readiness: giữ CI thủ công nhưng phủ gate tốt hơn (S, v0.4.x)

**Finding đã xác minh:** `.github/workflows/ci.yml` có `on: workflow_dispatch` duy nhất; checks typecheck/lint/test/E2E không tự chạy theo push/PR. `.github/workflows/publish.yml` cũng manual, đây không nhất thiết là vấn đề (publish thủ công là an toàn).

**DM-940 — Củng cố CI thủ công thay vì tự chạy** — *điều chỉnh so với đề xuất ban đầu: `ci.yml` đang cố ý chỉ `workflow_dispatch` và owner ưu tiên trigger tay, nên KHÔNG thêm `pull_request`/`push`.*
- **Scope:** `.github/workflows/ci.yml`; giữ `workflow_dispatch`; bổ sung coverage còn thiếu (packed-tarball smoke, docs site build) và `concurrency` để run tay không chồng nhau.
- **AC:** một lần `gh workflow run CI` chạy typecheck, lint, unit, E2E, build docs + tarball smoke; không đổi trigger mặc định; branch protection (nếu bật) dùng required check thủ công.
- **Tests:** workflow syntax/Actions validation; ít nhất một lần workflow_dispatch xanh. Không thay publish workflow.
- **Rủi ro/phụ thuộc:** phút CI và browser setup tăng; cấu hình branch protection là thao tác repo settings, không do file workflow tự bảo đảm.

### P0 — Chất lượng sản phẩm: sửa nhãn theme mặc định chưa locale (S–M, v0.4.x)

**Finding đã xác minh:** `packages/core/theme-default/slots/Navbar.tsx` dùng `aria-label="Main"`; `Sidebar.tsx` dùng `aria-label="Sidebar"`; `Toc.tsx` dùng `aria-label="On this page"` và text “On this page”. Trong khi theme có locale en-US/vi-VN và hook `useT` được dùng ở SearchBox. Với site tiếng Việt, landmark/nav vẫn phát âm tiếng Anh. Đây là accessibility/localization debt có bằng chứng từ code; chưa kiểm bằng screen reader/browser.

**DM-941 — Đưa landmark labels/Toc label vào locale theme**
- **Scope:** `packages/core/theme-default/slots/Navbar.tsx`, `Sidebar.tsx`, `Toc.tsx`; `packages/core/theme-default/locales/en-US.json`, `vi-VN.json`; tham khảo `SearchBox.tsx`/`useT`.
- **AC:** aria-label của main navigation/sidebar/table of contents và nhãn TOC lấy từ locale; fallback giữ nội dung tiếng Anh nếu key thiếu; không thay cấu trúc landmark hoặc route.
- **Tests:** theme tests render cả en-US/vi-VN và assert accessible names/text; lint/typecheck.
- **Rủi ro:** key naming/locale resolver hiện có cần xác minh trước; tránh thêm system dịch mới.

### P1 — Giá trị cho người dùng: search tiêu đề không tạo kết quả trùng (M, v0.5 candidate)

**Finding đã xác minh trong source:** `packages/core/theme-default/slots/SearchBox.tsx` ghi rõ `pageTitle`/`sectionTitle` thuộc `SEARCH_FIELDS`, nên mọi fragment cùng trang có thể match tiêu đề; UI hiện phải xử lý ở tầng display bằng `groupHits`, ưu tiên hit có highlight và giới hạn 3 hit/section. Comment mô tả lỗi quan sát thủ công trước đây (query title trả nhiều kết quả fragment vô nghĩa). Đây là known quality debt theo comment; cần tái tạo trên phiên bản hiện tại trước khi mở issue/fix.

**DM-942 — Rà soát scoring/index fields cho title-only query**
- **Scope:** `packages/core/src/search-config.ts`, `packages/core/src/search.ts`, `packages/core/theme-default/slots/SearchBox.tsx`, tests `tests/search-index.test.ts`, `tests/search-ui.test.tsx`.
- **AC:** query trúng tiêu đề có một kết quả/section hợp lý, nội dung fragment vẫn tìm được; fuzzy query không bị loại nhầm; thứ tự kết quả ổn định. Không thay schema index công khai nếu không có migration/version handling.
- **Tests:** fixtures title trùng nhiều fragment, title-only/content-only/fuzzy; kiểm keyboard + active descendant.
- **Rủi ro:** thay field/boost có thể làm đổi thứ tự hoặc cần rebuild index; trước tiên benchmark/fixture hóa hành vi.

### P1 — Chất lượng sản phẩm: build observability và failure diagnosis (S, v0.5 candidate)

**Finding đã xác minh:** `packages/core/src/build.ts` đã đo timings từng stage và `BuildResult`; build errors có mã `DommiefError`, nhưng không thấy (trong các file đã xem) định dạng kết quả JSON/report dễ dùng cho CI hay budget baseline. Đây là cơ hội, không phải lỗi đã chứng minh.

**DM-943 — Chế độ build report machine-readable (chỉ nếu consumer cần)**
- **Scope:** `packages/core/src/build.ts`, `packages/core/src/cli.ts`, tests `tests/build-e2e.test.ts`; cân nhắc artifact JSON trong `outDir` chỉ khi có use case.
- **AC:** một lựa chọn opt-in xuất timing/cache stats ổn định theo schema nhỏ; stdout mặc định giữ tương thích; file ghi atomic; không ghi absolute path/secrets.
- **Tests:** CLI integration kiểm exit status/schema/error; snapshot tránh pin thời gian chính xác.
- **Rủi ro:** API/schema maintenance vô ích nếu chỉ phục vụ nội bộ. Chỉ làm khi người dùng CI cần trend/budget.

### P1 — Hệ sinh thái: smoke test package tarball (S, v0.4.x)

**Finding đã xác minh:** `packages/core/package.json` phát hành `dist`, `src`, `theme-default`; package có exports `.`, `./theme-api`, `./client`; CI hiện build/test từ monorepo và publish workflow build rồi `npm publish`, nhưng chưa thấy test cài tarball vào consumer sạch. Điều này để lại khoảng trống kiểm chứng packaging; chưa có bằng chứng package hỏng.

**DM-944 — Test packed artifact với consumer tối thiểu**
- **Scope:** `.github/workflows/ci.yml` hoặc script `scripts/`; `packages/core/package.json`; fixture consumer tạm.
- **AC:** `pnpm pack`/`npm pack` artifact được cài vào fixture Node/Vite consumer; import root, theme-api và CLI resolve; build sample docs chạy bằng package đã pack; không phụ thuộc source workspace alias.
- **Tests:** job CI chạy sau build, không publish; xác nhận tarball không chứa file ngoài allowlist thực tế.
- **Rủi ro:** dễ tạo test harness phình; giữ fixture tối thiểu, bỏ nếu workflow publish có smoke test tương đương.

### P2 — Giá trị người dùng: UX navigation/search validation (S–M, chỉ sau evidence)

**Giả thuyết cần user evidence:** docs sites có thể cần redirect/alias map khi đổi route; code hiện có normalize/routes và link-check, nhưng chưa xác minh nhu cầu migration hoặc 404 analytics. Không đề xuất thêm redirect subsystem vào core ngay.

**DM-945 — Discovery route migration và search use cases**
- **Scope:** hỏi adopter về URL migration, broken inbound links, search provider/size constraints; survey repo docs/examples; không đổi code.
- **AC:** có ≥2 use cases độc lập kèm URL/expected behavior; quyết định rõ plugin/user-level vs core; nếu không có evidence, defer.
- **Dependencies:** người dùng/adopters, analytics/feedback nếu có.

## Không đề xuất / không đưa vào kế hoạch hiện tại

- Search, SSG, sitemap/robots, link check, cache, i18n base/suffix, markdown pipeline và routing đã tồn tại; chỉ sửa bug có reproduction, không liệt kê lại như feature mới.
- Không tạo plugin marketplace/registry, telemetry, cloud hosting, hosted search, auto updater hay iframe sandbox: chưa có evidence và tăng đáng kể maintenance/security.
- Không thêm CLI subcommands hoặc cấu hình cho build report trước khi có consumer cụ thể.

## Thứ tự đề nghị

1. **DM-940** củng cố CI chạy thủ công: tăng coverage gate mà vẫn giữ chính sách trigger tay.
2. **DM-941** dịch nhãn landmark/TOC: sửa debt UX/a11y rõ, dùng locale mechanism có sẵn.
3. **DM-944** package tarball smoke test: bảo đảm thứ người dùng cài khớp thứ monorepo test.
4. **DM-942** chỉ sau khi tái hiện hiện tượng title-only trên head hiện tại.
5. **DM-943** chỉ làm khi có consumer CI cần build trend/budget; chưa đặt release target cứng.

Roadmap v0.3.0 đã đề xuất các task v0.4/v0.5; các số DM-940–945 ở đây là mã gợi ý, **chưa phải GitHub issues/milestone đã tạo**. Size: S ≈ 0.5–1 ngày, M ≈ 1–3 ngày, chưa gồm review/CI queue; đây là ước lượng giả định.

## Cập nhật 2026-12-10 — DM-942 (search title-only)

Không tái hiện được lỗi "title query trả nhiều fragment trùng" trên HEAD hiện tại: `SEARCH_FIELDS` chỉ còn `['value']`, index thêm đúng 1 title document / section (xem `packages/core/src/search.ts`). Regression test: `tests/search-index.test.ts` — `DM-806/938: query trúng tiêu đề trả đúng 1 hit / section` và `trang không có text fragment vẫn search được theo tiêu đề`. Kết luận: **đã fix/không còn tái hiện**, giữ test để chống regress.
