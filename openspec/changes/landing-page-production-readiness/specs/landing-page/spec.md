# Spec Delta

## Purpose

Landing page là marketing site công khai của dommief, được host dưới dạng static Astro build. Nó truyền tải dommief là gì, cách cài đặt, và nơi tìm tài liệu cùng source code, đồng thời đáp ứng các chuẩn accessibility, responsive, và production-readiness.

## ADDED Requirements

### Requirement: Hero section truyền tải giá trị sản phẩm

Landing page SHALL render hero section chứa tên sản phẩm, value proposition ngắn gọn, install command `npm install -D dommief`, và call-to-action chính link tới tài liệu.

#### Scenario: Lần đầu truy cập

- **WHEN** khách truy cập load landing page
- **THEN** hero hiển thị headline, subtitle, install snippet, và docs link

#### Scenario: Install command có thể copy

- **WHEN** install command được hiển thị
- **THEN** nó xuất hiện trong `<code>` element với đúng text `npm install -D dommief`

### Requirement: Navigation links trỏ tới destination thật

Mọi navigation, footer, và in-content link SHALL trỏ tới URL hoặc route thật; không được còn placeholder `href="#"` nào trong rendered page.

#### Scenario: Nav links

- **WHEN** page được render
- **THEN** Docs, GitHub, và footer links có `href` khác rỗng trỏ tới destination hợp lệ

#### Scenario: Không còn placeholder anchors

- **WHEN** built HTML được scan
- **THEN** không còn anchor nào với `href="#"`

### Requirement: Accessibility và contrast

Landing page SHALL đáp ứng tỷ lệ contrast WCAG 2.1 AA (tối thiểu 4.5:1 cho normal text, 3:1 cho large text và UI components), cung cấp skip-to-content link, semantic landmarks (`main`, `nav`, `footer`), focus indicators rõ ràng, và tôn trọng `prefers-reduced-motion`.

#### Scenario: Text contrast trên nền tối

- **WHEN** body hoặc secondary text được render trên nền hero hoặc section tối
- **THEN** tỷ lệ contrast với nền tối thiểu 4.5:1

#### Scenario: Text contrast trên nền sáng

- **WHEN** nav links hoặc secondary text được render trên nền sáng
- **THEN** tỷ lệ contrast với nền tối thiểu 4.5:1

#### Scenario: Keyboard navigation

- **WHEN** keyboard user tab qua page
- **THEN** skip link hiện ra, focus order hợp lý, và focus indicators rõ ràng

#### Scenario: Reduced motion

- **WHEN** user bật `prefers-reduced-motion: reduce`
- **THEN** tất cả animation và transition bị tắt

### Requirement: Responsive layout

Landing page SHALL dùng được ở viewport width từ 320px đến 1440px+, không horizontal overflow, text đọc được, và navigation thích ứng trên màn nhỏ.

#### Scenario: Mobile viewport

- **WHEN** page được xem ở width 390px
- **THEN** content stack dọc, nav dùng được (collapse hoặc wrap), và không có horizontal scroll

#### Scenario: Desktop viewport

- **WHEN** page được xem ở width 1440px
- **THEN** content giới hạn ở max-width đọc được và layout nhiều cột hiển thị cạnh nhau

### Requirement: Content chính xác

Mọi version number, date, và product claim trên landing page SHALL khớp với release công bố hiện tại và facts đã xác minh. Section counters SHALL nhất quán.

#### Scenario: Version string

- **WHEN** newsroom hoặc hero nhắc tới release version
- **THEN** nó khớp với version dommief công bố mới nhất (hoặc bị xóa nếu chưa có release)

#### Scenario: Section numbering

- **WHEN** section counters được hiển thị
- **THEN** chúng tuần tự và nhất quán (vd: 01/04 đến 04/04)

### Requirement: SEO và document metadata

Landing page SHALL có `<title>` duy nhất, meta description, `lang` attribute, và favicon.

#### Scenario: Document head

- **WHEN** page được build
- **THEN** HTML chứa `<html lang="en">`, title khác rỗng, meta description, và favicon link

### Requirement: Reproducible build và project structure

Thư mục `landing/` SHALL là một Astro project self-contained với `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, và `public/` assets. Dependencies SHALL install và build không lỗi.

#### Scenario: Clean install và build

- **WHEN** `npm ci` và `npm run build` được chạy trong `landing/`
- **THEN** build hoàn tất thành công và tạo ra `dist/index.html`

#### Scenario: Generated files được ignore

- **WHEN** git status được kiểm tra trong `landing/`
- **THEN** `.astro/` và `dist/` được ignore và không hiện là untracked

### Requirement: CI và deployment

Landing page SHALL được build trong CI và deploy lên static host. Deploy target và workflow SHALL được document.

#### Scenario: CI build

- **WHEN** một thay đổi chạm vào `landing/`
- **THEN** CI chạy landing build và fail khi có lỗi

#### Scenario: Production deployment

- **WHEN** changes được merge vào nhánh deploy
- **THEN** landing site được deploy lên public URL (Vercel hoặc GitHub Pages)

### Requirement: Smoke test cho landing page

Một automated test cơ bản SHALL xác minh built landing page chứa key content và không có broken internal links.

#### Scenario: Build output smoke test

- **WHEN** smoke test chạy trên `landing/dist/`
- **THEN** nó assert hero headline, install command, và nav links có mặt, và không còn placeholder `href="#"`