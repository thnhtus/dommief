# Discovery records (DM-937 / DM-938 / DM-939 / DM-945)

Trạng thái: **defer** — chưa có adopter/user research để chứng minh nhu cầu. Quyết định này được ghi lại để tránh scope creep trong v0.4.0; mở lại khi có evidence thực tế.

## DM-937 — Adopter workflows (discovery)

**Defer.** Không có phát hiện từ task/issue nào trong repo yêu cầu documentation site tích hợp blog/docs site riêng biệt, theme riêng hoặc custom app shell. Không có phỏng vấn adopter nào được thực hiện. Không build tính năng mới; giữ plugin hooks (`docs/plugins.md`) đủ để adopter tự mở rộng. Mở lại khi có ≥2 adopter request cùng dạng workflow.

## DM-938 — Monorepo aggregation spike

**Defer.** Repo này là một package selection (single site, single `dommief.config.ts`). Không có dữ liệu về nhu cầu aggregate nhiều package trong cùng một output; `packages` array đã hỗ trợ nhiều gói trong một site. Không thêm monorepo-specific resolver/aggregator. Mở lại khi có issue/PR yêu cầu aggregate cross-repo.

## DM-939 — Auto-route from content tree

**Defer.** Cấu hình nav/sidebar hiện tại là explicit (`docs/.dommief/config.ts`) và đã có test coverage (`tests/routes.test.ts`). Auto-route từ content tree làm thay đổi UX và có nguy cơ tạo route trùng; chưa có adopter signal. Không implement. Mở lại khi có request cụ thể cho "zero-config docs".

## DM-945 — Discovery route migration & search use cases

**Defer.** Chưa có adopter nào cung cấp bằng chứng về nhu cầu migration URL, broken inbound links, hay giới hạn nhà cung cấp search/kích thước index. Phần khảo sát trong `docs/roadmap-opportunities.md` (DM-945) mới dừng ở câu hỏi dành cho adopter và rà soát docs/examples; không thay đổi code search hay routing. Mở lại khi có ≥2 adopter nêu cùng vấn đề về URL migration, inbound links hoặc search scale.
