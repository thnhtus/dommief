# DemoCard

`DemoCard` gom nhiều demo dưới một “card” có tiêu đề. Đây chỉ là wrapper composition — **không** có iframe, sandbox, hoặc runtime isolation. `DemoCard` sẵn có từ `dommief/client` (theme cũng render khi dùng trong Markdown).

## Cách dùng

```md
<DemoCard title="Button variants" description="Basic and size together.">

<code src="./demo/basic.tsx" title="Basic" />

<code src="./demo/size.tsx" title="Size" />

</DemoCard>
```

## Contract

| Element | Output |
| --- | --- |
| `<DemoCard title description>` | `<section class="dommief-demo-card">` |
| `title` | `<h3 class="dommief-demo-card__title">` |
| `description` | `<p class="dommief-demo-card__desc">` |
| children | `<div class="dommief-demo-card__body">` |

- Children chạy qua các demo transform hiện có: `<code src="./x.tsx" />` và
  ```tsx demo ``` fences được biến thành `DomDemo` y như khi dùng standalone.
- Tính cộng thêm (additive): demo không bọc bởi `<DemoCard>` giữ nguyên markup hiện tại và behavior;
  các site `preset: 'docs'` không bị ảnh hưởng vì không dùng component.
- SSR-safe: component không phụ thuộc `window`. Nhãn toolbar lấy từ theme locale messages
  (`demo.viewCode`, `demo.hideCode`, `demo.copy`) với fallback tiếng Anh.
- Thiếu source demo vẫn emit cảnh báo `demo_src_missing` như cũ, **không** làm fail build.

## Giới hạn

- Không có iframe/playground/sandbox; cũng không provision dependency cho demo.
- Không auto-group: tác giả phải opt-in mỗi trang bằng `<DemoCard>`.
- Tag được normalize từ HTML lowercase form (`democard`/`demo-card`) trong rehype pass;
  viết dưới dạng `<DemoCard>` trong Markdown.

Source: `packages/core/src/client/Demo.tsx`, `packages/core/src/markdown/rehype-demo.ts`, `packages/core/src/markdown/to-module.ts`.
