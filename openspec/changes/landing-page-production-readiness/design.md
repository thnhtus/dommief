# Design

## Context

Xem proposal.md - Why. Landing page hiện tại là một file Astro ad-hoc trên nhánh `feat/astro-landing` (lạc hậu 127 commit so với master), với lỗi contrast WCAG, link placeholder, thiếu file infra, và không có CI/deploy. Việc cần làm là production-readiness pass, không phải redesign.

## Goals / Non-Goals

**Goals:**
- Đưa landing page hiện tại đạt production-ready (accessibility, content, infra, CI/deploy).
- Rebase `feat/astro-landing` lên master hiện tại mà không mất trang Astro.
- Giữ cách tiếp cận single-page Astro (không đổi framework).

**Non-Goals:**
- Redesign layout visual hay color palette (giữ nguyên design language hiện có).
- Thêm multi-page routing hay blog.
- Migrate sang SSG khác (Astro vẫn dùng).
- Viết full E2E visual regression suite (chỉ smoke test build + link).

## Decisions

### D1: Giữ Astro, single page
Astro đã được chọn và build trong 173ms. Không có lý do để đổi. Single `index.astro` với CSS inline giữ cho nó self-contained và dễ chỉnh sửa. Alternative (multi-file components) thêm complexity cho marketing page không có state.

### D2: Sửa contrast qua token usage, không đổi palette
Palette (bone-white/abyssal-ink/bioluminescent-lime) ổn. Lỗi là *token nào* được dùng cho text trên nền tối. Fix: dùng `--color-bone-white` hoặc `--color-paper` cho text trên nền tối; dùng `--color-abyssal-ink` cho text/link trên nền sáng. Giữ nguyên tokens.

### D3: Link là URL thật
Thay tất cả `href="#"` bằng destination thật: GitHub repo URL, docs site URL (GitHub Pages hoặc Vercel), MIT license file. Dùng const ở đầu Astro frontmatter để dễ maintain.

### D4: Khôi phục infra từ master scaffold + merge
Nhánh đã xóa file scaffold của master (astro.config.mjs, tsconfig.json, public/, .gitignore, package-lock.json). Khôi phục chúng từ master qua `git checkout master -- landing/...` rồi cherry-pick thay đổi trang Astro, resolve conflicts. Giữ nhánh tương thích với tooling của master.

### D5: Deploy target — Vercel (static)
Vercel auto-detect Astro và không cần config. Alternative: GitHub Pages cần config base path. Vercel đơn giản hơn và khớp với commit message "relax Node engine for landing to match Vercel".

### D6: CI integration
Thêm job `landing` vào `.github/workflows/ci.yml` chạy `pnpm -C landing install && pnpm -C landing build` (hoặc `npm ci` + `npm run build`). Fail khi build lỗi. Không deploy trong CI (Vercel xử lý deploy qua git integration).

### D7: Smoke test
Script node nhỏ trong `landing/scripts/` (hoặc root `tests/`) grep built HTML cho các string bắt buộc (hero headline, install command, nav links) và assert zero `href="#"`. Chạy trong CI sau build. Không phải full Playwright suite.

### D8: Chiến lược version string
Xóa newsroom card "dommief 1.0 ships." hardcoded hoặc thay bằng "Latest release" link tới GitHub releases. Tránh hardcode version dễ drift. Alternative: inject version từ `package.json` lúc build qua Astro frontmatter.

## Risks / Trade-offs

- [Branch divergence] Rebase có thể conflict với scaffold của master. Mitigation: dùng `git checkout master -- landing/` cho scaffold files, rồi apply diff trang Astro thủ công.
- [Font availability] Aspekta không có trên Google Fonts; fallback system-ui. Mitigation: self-host Aspekta hoặc chấp nhận fallback. Ưu tiên thấp.
- [Vercel account] Cần setup Vercel project (manual, one-time). Mitigation: document các bước; Vercel auto-detect Astro.
- [Test coverage] Smoke test shallow. Mitigation: chấp nhận được cho marketing page; visual QA là manual.

## Migration Plan

1. Khôi phục scaffold files từ master.
2. Rebase `feat/astro-landing` lên master (hoặc merge master vào branch).
3. Apply fix contrast, link, content vào `index.astro`.
4. Thêm CI job + smoke test.
5. Connect Vercel project với repo (manual, one-time).
6. Merge branch vào master qua PR.

## Open Questions

- Newsroom card nên xóa hoàn toàn hay giữ với version động? (Deferrable; recommend xóa cho v1.)
- Fonts nên self-host? (Deferrable; chấp nhận Google Fonts fallback cho giờ.)