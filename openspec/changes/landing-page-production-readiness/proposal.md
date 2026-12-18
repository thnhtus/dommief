# Proposal

## Why

Thư mục `landing/` hiện chỉ có một trang Astro ad-hoc (`src/pages/index.astro`, 160 dòng) được viết trên nhánh `feat/astro-landing` mà không có spec hay design doc nào. Nó có nhiều lỗ hổng về production-readiness: contrast WCAG fail (nav links CR 1.53, hero subtitle CR 1.86), link placeholder `href="#"`, sai version ("dommief 1.0 ships" vs thực tế v0.5.0), ảnh stock Unsplash không liên quan, counter section không nhất quán (03/03 rồi 04/04), thiếu favicon/astro.config/tsconfig/package-lock, không có CI/deploy pipeline, và nhánh đang lạc hậu 127 commit so với master. Mục tiêu là đưa landing page đạt production-ready và spec-driven qua OpenSpec.

## What Changes

- Sửa tất cả lỗi contrast WCAG trong `landing/src/pages/index.astro` (nav links, hero subtitle, ghost button).
- Thay link placeholder `href="#"` bằng destination thật (GitHub repo, docs site).
- Thay ảnh stock Unsplash không liên quan bằng asset liên quan sản phẩm; sửa alt text.
- Sửa version string và tính nhất quán của section counter.
- Khôi phục các file infra bị thiếu: `astro.config.mjs`, `tsconfig.json`, `public/favicon.svg`, `.gitignore`, `package-lock.json`.
- Rebase/merge `feat/astro-landing` lên master hiện tại.
- Thêm CI build step cho landing và deploy target (Vercel hoặc GitHub Pages).
- Thêm nav collapse (hamburger) cho mobile và self-host fonts.
- Thêm smoke test cơ bản (build + link check) cho landing.

## Capabilities

### New Capabilities
- `landing-page`: Astro marketing site cho dommief — hero, features, install/quick-start, newsroom, FAQ, footer; accessibility, responsive, SEO, deploy.

### Modified Capabilities
<!-- None — capability mới. -->

## Impact

- Affected code: `landing/src/pages/index.astro`, file mới dưới `landing/` (config, public/, tests).
- Dependencies: Astro 7.4.2 (đã cài), Google Fonts (Aspekta, Roboto Mono).
- Systems: CI (`.github/workflows/ci.yml`), deploy target (TBD).
- Branch: `feat/astro-landing` (lạc hậu 127 commit so với master) — cần rebase/merge.