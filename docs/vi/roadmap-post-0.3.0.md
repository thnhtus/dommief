# Roadmap sau v0.3.0

**Ngày đánh giá:** 2026-11-27 · **Baseline:** tag `v0.3.0`, repo `thnhtus/dommief`.

> **Cập nhật trạng thái 2026-12-12:** Các hạng mục v0.4.0/v0.5.0 trong roadmap này đã triển khai và verify trên HEAD (PR #143; commits `2abb3a5`, `229db9b`, `c9a375d`, `e62669b`): DemoCard + i18n nhãn demo (DM-930/931/932/933), plugin docs + contract test (DM-934/935/936). Nhóm discovery DM-937/938/939 **defer**, không làm cho tới khi có adopter evidence — xem `docs/discovery/README.md`. Bằng chứng đóng issue #116–#134: `openspec/changes/close-v040-v050-tracking-issues/issue-verification.md`.

## Recommendation

**Ưu tiên v0.4.0: hoàn thiện trải nghiệm tiêu thụ library bằng `DemoCard` + dịch nhãn demo; tiếp đó nâng độ tin cậy và khả năng tùy biến của pipeline qua plugin API được tài liệu hóa.** Chưa nên làm iframe/playground hoặc tự sinh route cho mọi component: đó là bề mặt sản phẩm lớn (sandbox/runtime/security) trong khi chưa có bằng chứng nhu cầu/issues công khai. Giữ core nhỏ; mỗi capability library là opt-in hoặc ở theme/plugin.

## Đã xác minh

- README định vị Dommief là thay dumi cho component libraries, đồng thời lightweight Vite-native docs/demo generator.
- `CHANGELOG.md` và `docs/library-plan.md` ghi v0.3.0 hoàn tất preset library: `library.demoDir`, `library.api`, `library.importName`; demo file/title, auto API, alias, `examples/library`, E2E.
- Core hiện có filesystem markdown routing (`packages/core/src/routes.ts`), plugin hooks (`packages/core/src/plugins.ts`), client demo (`packages/core/src/client/Demo.tsx`), rehype demo (`packages/core/src/markdown/rehype-demo.ts`), API transform (`packages/core/src/markdown/rehype-api.ts`), theme slots/locales (`packages/core/theme-default/locales/`). Sitemap/search/cache/link check đã có theo README và source inventory.
- Release `v0.3.0` đã public; GitHub open issues = 0, recent releases chỉ tới v0.3.0. Do đó roadmap dưới đây là đề xuất mới, không phải backlog đã được xác nhận.
- `docs/library-plan.md` xác nhận các giới hạn còn lại: không auto-route khi thiếu markdown, không iframe/playground, không aggregate monorepo `packages/*/src`, demo labels chưa dịch, chưa có `DemoCard`.
- Working tree lúc khảo sát có thay đổi sẵn ở `.pi/taste/taste/taste.md`; tài liệu này không đụng file đó.

## Giả định / cần kiểm chứng trước khi chốt

- Chưa có dữ liệu người dùng, telemetry hay issue mở để xếp hạng nhu cầu; thứ tự phản ánh khoảng trống đã công bố và chi phí/rủi ro tương đối.
- Giả định `DemoCard` có thể là composition/theme-level, không cần runtime sandbox. Nếu thiết kế hiện tại không hỗ trợ composition sạch, thu hẹp thành API hiển thị demo theo convention, không mở rộng core router.
- Plugin hooks tồn tại nhưng mức ổn định/độ bao phủ docs chưa được audit sâu; epic plugin chỉ bắt đầu sau inventory API và compatibility review.
- Không xác nhận được số lượng adopters hoặc nhu cầu monorepo/iframe; những hạng mục này là discovery, không cam kết release.

## Ưu tiên và phases

### P0 — DX nhỏ, giá trị rõ: DemoCard và demo labels (v0.4.0)

**Epic:** Component-library demo ergonomics. Ưu tiên vì đây là hai hạn chế được release note nêu thẳng, tăng chất lượng demo mà không cần sandbox hoặc đổi route.

1. **DM-930 — Chốt contract DemoCard** (S, trước implementation). Đọc `packages/core/src/markdown/rehype-demo.ts`, `packages/core/src/client/Demo.tsx`, `packages/core/src/markdown/index.ts`, `packages/core/theme-default/layouts/DemoLayout.tsx`. Quyết định semantics/props và fallback; API phải additive, không đổi markup mặc định hiện có. **AC:** spec ngắn liệt kê rendering, title, source/code action, error state, SSR; fixture Markdown có expected output. **Test:** unit fixture qua markdown pipeline.
2. **DM-931 — Implement DemoCard theo theme/pipeline hiện hữu** (M, sau DM-930). Chỉ thêm transform/render cần thiết; tránh dependency, iframe hoặc evaluator. **AC:** docs có thể nhóm demos theo card; title/source hiện đúng; source thiếu vẫn ra cảnh báo hiện hành; SSR build không phụ thuộc `window`; nội dung demo hiện có giữ nguyên. **Tests:** rehype transform tests + `examples/library` build/E2E.
3. **DM-932 — i18n cho nhãn demo** (S, độc lập với DM-931). Thay text cứng tại `packages/core/src/client/Demo.tsx` bằng message/theme locale mechanism hiện có; bổ sung key cho `packages/core/theme-default/locales/en-US.json` và `vi-VN.json`, fallback locale rõ ràng. Lưu ý: nhãn đang nằm trong core client (`packages/core/src/client/Demo.tsx`) chứ không phải theme-default, nên cần chốt cách DomDemo nhận message (prop từ layout hay import `useT` từ `theme-api.tsx` — cái sau tạo phụ thuộc core-client → theme-api, phải kiểm SSR). **AC:** View code/Copy/feedback (nếu có) được dịch; locale chưa khai key fallback an toàn; không thay hành vi copy. **Tests:** component test hai locale và fallback.
4. **DM-933 — Dogfood + compatibility** (S). Mở rộng `examples/library` và `e2e/library.spec.ts`; giữ docs preset fixture. **AC:** demo thường lẫn DemoCard render, locale EN/VI assertions, keyboard activation/focus có thể thao tác; `preset: 'docs'` snapshot/behavior không đổi. **Tests:** unit, typecheck, lint, build, Playwright suite.

### P1 — Plugin API rõ ràng, nền tảng mở rộng (v0.5.0 candidate)

**Epic:** Vite-native extensibility without core growth. Plugin host đã có (`packages/core/src/plugins.ts`); đầu tư docs/contracts trước khi thêm nhiều tích hợp built-in.

5. **DM-934 — Inventory và freeze contract plugin hiện hữu** (S). Đọc `packages/core/src/plugins.ts`, `packages/core/src/config.ts`, `packages/core/src/index.ts`, tests liên quan; lập bảng hooks, thứ tự, dữ liệu vào/ra, error semantics. **AC:** mọi hook public được export có type/docs hoặc ghi rõ internal; test chứng minh thứ tự và plugin lỗi. Không đổi API chỉ để “chuẩn hóa” nếu không có lỗi thực tế.
6. **DM-935 — Viết hướng dẫn plugin tối thiểu** (S, sau DM-934). Thêm `docs/plugins.md` và link từ README; một plugin ví dụ transform/modify routes theo hook đã có. **AC:** ví dụ chạy trong Vite config, types compile; docs ghi giới hạn SSR/dev/build và compatibility; không thêm plugin registry hay package mới. **Tests:** typecheck example hoặc fixture build.
7. **DM-936 — Plugin compatibility test matrix** (M). Bổ sung tests cho hook ordering, route invariants, lỗi plugin có context; test plugin không làm biến dạng `preset: 'docs'`. Chỉ sửa hành vi nếu test xác nhận bug. **AC:** contract quan trọng có regression test; không thêm abstraction runtime cho từng hook.

### P2 — Discovery; chưa đưa vào cam kết release

8. **DM-937 — Thu thập 3–5 workflow thực tế của adopters** (S, trước monorepo). Xác nhận workspace/package layouts, route mong muốn, alias/build command và scale; ghi quyết định cùng ví dụ anonymized. **AC:** có evidence đủ để chọn/loại monorepo support; không có adopter thì giữ ngoài roadmap.
9. **DM-938 — Spike monorepo aggregation, chỉ khi DM-937 xác nhận** (M). Khảo sát `packages/core/src/routes.ts` và config `docDirs`; đề xuất cách khai báo nhiều nguồn rõ ràng, không glob ngầm mọi `packages/*/src`. **AC:** prototype/fixture chứng minh collision, locale, component API và alias semantics; có ước lượng ảnh hưởng dev watch/SSG. Không merge implementation trong spike.
10. **DM-939 — Quyết định auto-route khi thiếu Markdown** (S, chỉ sau usage evidence). Trước hết thử hướng plugin/helper opt-in, không bật mặc định. **AC:** có demand và proposal route stability/slug/nav; nếu không, đóng bằng quyết định “không làm” để tránh scope creep.

## Không ưu tiên ở roadmap này

- **Iframe/playground/sandbox:** runtime isolation, dependency provisioning, lifecycle và security tạo sản phẩm lớn; chưa có nhu cầu xác thực. Chỉ xem xét khi có yêu cầu cụ thể và threat model.
- **Auto-route khi thiếu `.md`:** phá mô hình docs-first và tăng bất ngờ routing; cân nhắc opt-in plugin sau DM-939.
- **Monorepo `packages/*/src` aggregation:** không đoán cấu trúc workspace; discovery trước.
- **Search/sitemap/robots/link-check/SSG/cache hoặc i18n base/suffix:** đã hiện diện, không lặp thành roadmap; chỉ nhận bug/quality task có evidence.
- Không nâng dependency hoặc thêm framework UI cho DemoCard trước khi chứng minh khả năng hiện tại thiếu gì.

## Release gates và sequencing

- **v0.4.0:** DM-930 → DM-931/DM-932 → DM-933. Ship khi tests trên; README/docs/changelog; semver patch/minor theo API public thực tế. Không release nếu thay đổi phá v0.3.0 mà chưa có migration note.
- **v0.5.0 candidate:** DM-934 → DM-935/DM-936; có thể gộp v0.4.0 nếu scope nhỏ, nhưng không chặn v0.4.0.
- DM-937 là discovery song song; DM-938/DM-939 chưa nhận target release.
- Global checks theo scripts repo: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test:e2e`; chạy E2E trên port đã cấu hình/đang dùng, không tự mở port trùng.

## Rủi ro và phụ thuộc

- **API churn:** DemoCard có thể đóng băng API UI không cần thiết. Giảm bằng contract/spec trước và composition ưu tiên.
- **Docs preset regression:** thay transform/client demo có thể ảnh hưởng preset mặc định; giữ fixture regression và bảo đảm opt-in khi phù hợp.
- **Locale consistency:** message runtime cần khớp định dạng hiện có; fallback và SSR phải test.
- **Plugin API overreach:** inventory có thể cho thấy hooks chưa đủ ổn định; khi đó chỉ tài liệu hóa phần ổn định, chưa hứa compatibility dài hạn.
- **Evidence yếu:** không có open issues là ảnh chụp hiện tại, không chứng minh người dùng không cần monorepo/playground. Discovery là điều kiện để xếp các ý đó lên P2.
