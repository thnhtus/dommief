# Tasks

## Implemented
- [x] `resolveMessage` thuần + `useT` dùng nó (plural key theo `Intl.PluralRules`, `{count}`/`{n}` alias).
- [x] `i18n.acceptLanguageRedirect` trong config schema + site module (`i18n` field trong `virtual:dommief/site`).
- [x] `pickAcceptLanguageLocale` + redirect trước hydrate trong `entry-client`, ghi preference khi click `hreflang`.
- [x] Tests: `tests/theme/plural.test.ts`, `tests/redirects.test.ts`, `tests/config.test.ts`.
- [x] Docs: README (pluralization, Accept-Language redirect, bỏ khỏi mục giới hạn).

## Deferred
- [ ] Slug translation (cần canonical/hreflang + evidence adopter).
