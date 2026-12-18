# Tasks

## 1. Khôi phục infra và rebase branch

- [ ] 1.1 Khôi phục scaffold files từ master (`astro.config.mjs`, `tsconfig.json`, `public/favicon.svg`, `.gitignore`, `package-lock.json`) vào `landing/` và xác nhận `git status` thấy chúng được track
- [ ] 1.2 Rebase `feat/astro-landing` lên master hiện tại và xác nhận `git log --oneline master..HEAD` chỉ còn 2 commit landing
- [ ] 1.3 Chạy `npm ci` trong `landing/` và xác nhận hoàn tất không lỗi

## 2. Sửa accessibility và contrast

- [ ] 2.1 Đổi màu `.navlink` từ `--color-lichen` sang `--color-abyssal-ink` trên nền sáng và xác nhận CR >= 4.5:1
- [ ] 2.2 Đổi `.hero .sub` và đoạn văn section tối sang `--color-bone-white` hoặc `--color-paper` và xác nhận CR >= 4.5:1
- [ ] 2.3 Đổi text `.ghost` button sang `--color-abyssal-ink` trên nền sáng và xác nhận CR >= 4.5:1
- [ ] 2.4 Thêm `aria-label` cho nav và footer links khi cần và xác nhận bằng a11y checker

## 3. Sửa content và placeholder

- [ ] 3.1 Thay tất cả `href="#"` bằng URL thật (GitHub repo, docs site, MIT license) và xác nhận không còn `href="#"` trong HTML build
- [ ] 3.2 Thay ảnh stock Unsplash bằng asset liên quan sản phẩm hoặc xóa; cập nhật alt text và xác nhận ảnh load được
- [ ] 3.3 Sửa version string ("dommief 1.0 ships." → xóa hoặc động) và xác nhận không còn hardcoded version sai
- [ ] 3.4 Sửa tính nhất quán section counter (01/04 đến 04/04) và xác nhận trong HTML build

## 4. Cải thiện responsive và UX

- [ ] 4.1 Thêm hamburger menu cho nav mobile và xác nhận toggle ở <=768px
- [ ] 4.2 Chỉnh font-size hero h1 cho mobile (tối đa 48px ở 390px) và xác nhận không overflow
- [ ] 4.3 Self-host hoặc chấp nhận Google Fonts fallback cho Aspekta và xác nhận font load

## 5. CI và deployment

- [ ] 5.1 Thêm job build `landing` vào `.github/workflows/ci.yml` và xác nhận `pnpm lint` pass trên file workflow
- [ ] 5.2 Tạo script smoke test (`landing/scripts/smoke.mjs`) kiểm tra hero headline, install command, nav links, và zero `href="#"` trong HTML build
- [ ] 5.3 Wire smoke test vào CI sau build và xác nhận nó pass khi chạy local
- [ ] 5.4 Document bước deploy Vercel trong `landing/README.md` và xác nhận hướng dẫn chính xác

## 6. Integration verification

- [ ] 6.1 Chạy full build (`pnpm -C landing build`) và xác nhận exit code 0
- [ ] 6.2 Chạy smoke test trên `landing/dist/` và xác nhận tất cả assertion pass
- [ ] 6.3 Chạy Lighthouse accessibility audit (score >= 90) và xác nhận kết quả

## Workflow follow-up

- Archive change sau khi đáp ứng yêu cầu review của project.
- Xác nhận kết quả sau archive.