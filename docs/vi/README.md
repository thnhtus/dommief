# docs/vi/ — bản tiếng Việt của kernel docs

> Bản dịch của `docs/` (kernel). **Bản tiếng Anh là bản gốc** — khi hai bên lệch nhau, bản tiếng Anh thắng.
> `tasks/_templates/` **không** có bản dịch: validator đọc chính các heading/cột trong đó, dịch là gãy gate. Dùng template gốc: [`../tasks/_templates/`](../tasks/_templates/).

| File | Nội dung |
| --- | --- |
| [`Instructions.md`](./Instructions.md) | luật toàn cục (tầng cao nhất) |
| [`Agents.md`](./Agents.md) | 7 role · vòng đời · 5 gate · routing · luật rút gọn |
| [`HarnessSetup.md`](./HarnessSetup.md) | thứ tự nạp · resume task dở |
| [`agents/SharedRules.md`](./agents/SharedRules.md) | handoff §4 · task doc §5 · status §6 · budget §8 · AC trace §9 |
| [`../agents/ProjectRules.md`](../agents/ProjectRules.md) | **adapter** — §1 nguồn sự thật · §2 guardrail · §3 nhánh · §7 lệnh (project tự viết, không dịch sẵn) |
| [`agents/{Role}.md`](./agents/) | quy trình của từng role |
| [`tasks/README.md`](./tasks/README.md) | bố cục task doc + template |
| [`srs/`](./srs/README.md) · [`fsd/`](./fsd/README.md) · [`api/`](./api/README.md) | artifact tham chiếu của project (chỉ đọc, không sửa) |

## Tài liệu sản phẩm & kế hoạch

| File | Nội dung |
| --- | --- |
| [`library-preset.md`](./library-preset.md) | preset `library` — bố cục thư mục, `demoDir`/`api`/`importName`, giới hạn |
| [`plugins.md`](./plugins.md) | hợp đồng plugin — `addVitePlugins`, `modifyRoutes`, `modifySearchDocuments`, `addHtmlHeadTags` |
| [`demo-card.md`](./demo-card.md) | `<DemoCard>` — gom nhiều demo dưới một tiêu đề, chỉ là wrapper (không sandbox/iframe) |
| [`../i18n-plan.md`](../i18n-plan.md) | kế hoạch Phase 9 — i18n hoàn chỉnh, issue #97, milestone v0.2.0 |
| [`../library-plan.md`](../library-plan.md) | kế hoạch Phase 10 — library preset hoàn chỉnh, issue #108, milestone v0.3.0 |
| [`../roadmap-post-0.3.0.md`](../roadmap-post-0.3.0.md) | roadmap v0.4.0 / v0.5.0 + trạng thái đã verify |
| [`roadmap-opportunities.md`](./roadmap-opportunities.md) | cơ hội mở rộng ngoài roadmap, khảo sát 2026-11-27 ([EN](../roadmap-opportunities.md)) |
| [`discovery/`](./discovery/README.md) | discovery DM-937/938/939/945 — tất cả **defer**, chưa có bằng chứng adopter ([EN](../discovery/README.md)) |
| [`../ui-overhaul/`](../ui-overhaul/00-system-inventory.md) | gói 11 phase rà soát UI — **defer (2026-12-10)**, giữ làm tham chiếu (chỉ có bản tiếng Anh) |
