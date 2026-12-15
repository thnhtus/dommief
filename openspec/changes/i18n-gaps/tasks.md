# Tasks

## Implemented
- [x] `resolveMessage` thuần + `useT` dùng nó (plural key theo `Intl.PluralRules`, `{count}`/`{n}` alias).
- [x] `i18n.acceptLanguageRedirect` trong config schema + site module (`i18n` field trong `virtual:dommief/site`).
- [x] `pickAcceptLanguageLocale` + redirect trước hydrate trong `entry-client`, ghi preference khi click `hreflang`.
- [x] Tests: `tests/theme/plural.test.ts`, `tests/redirects.test.ts`, `tests/config.test.ts`.
- [x] Docs: README (pluralization, Accept-Language redirect, bỏ khỏi mục giới hạn).

- [x] Slug translation: `i18n.slugTranslations` (map slug → slug theo locale) dịch segment URL sau kebab; alternates/canonical/hreflang gom theo key gốc nên vẫn trỏ đúng bản dịch. Tests: `tests/routes.test.ts`. Docs: README. (Implemented 2026-12-15 without adopter evidence, per user request.)
