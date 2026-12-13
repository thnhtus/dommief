# Design

## Context

Static build phát HTML sau SSG. `emitters` trong `build.ts` là seam để thêm bước phát file
(sitemap đã dùng). Client entry đã có `stripBase`/`normalizeTrailingSlash` trước hydrate.

## Approach

- Config: `redirects` record, `superRefine` chặn path không tuyệt đối và self-redirect (so sau khi
  trim `/`), resolve về map đã chuẩn hoá (bỏ `/` cuối) để so khớp ổn định với client.
- Build: emitter `redirects` sau `sitemap`; nó biết route thật (`routes` = `plan.prerender`) nên
  không ghi đè trang thật; ghi `<from>/index.html`. HTML chứa meta refresh (no-JS/crawler) + script
  `location.replace(target + search + hash)` + canonical + `noindex`.
- Dev: `virtual:dommief/site` mang `redirects`; `entry-client.start()` gọi `clientRedirectTarget`
  trước khi nạp route/hydrate, dùng `window.location.replace` (không thêm history entry).
- Kèm `i18n.acceptLanguageRedirect` dùng chung module `redirects.ts` (`pickAcceptLanguageLocale`).

## Risks

- Ghi file redirect vào đường dẫn có thể đè asset khác (chỉ đè index.html trong thư mục riêng; route thật đã bị loại).
- Đích chưa tồn tại (typo) chỉ warn, không fail — tránh chặn build vì redirect tạm.
- Nhiều redirect cùng đích là hợp lệ.

## Open Questions

- Có cần hỗ trợ wildcard/prefix redirect (`/old/*`)? Chưa có evidence — hiện chỉ path chính xác.
