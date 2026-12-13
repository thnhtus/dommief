# Proposal

## Why

Dommief i18n đã có route alternates, hreflang, theme locale, parity check, nhưng thiếu hai phần
rẻ và rõ ràng: số nhiều (pluralization) trong message theme và redirect lần đầu theo
`Accept-Language`. Slug translation vẫn chưa có evidence nên để deferred.

## What Changes

- **Đã implement** pluralization: `t(key, { count | n })` chọn key theo `Intl.PluralRules(locale)`
  (`key_one`, `key_other`, `key_zero`, `key_few`, `key_many`, `key_two`), fallback base key,
  `{count}`/`{n}` tương đương. Helper thuần `resolveMessage` để test không cần DOM.
- **Đã implement** `i18n.acceptLanguageRedirect` (opt-in, mặc định false): redirect client lần đầu
  theo `navigator.languages`; tôn trọng lựa chọn đã lưu (`dommief:lang`) ghi khi bấm link ngôn ngữ.
- **Deferred** slug translation (cần canonical/hreflang + evidence) — không implement trong change này.

## Capabilities

### New Capabilities
- `i18n-messages`: plural-aware message lookup.
- `i18n-routing`: opt-in Accept-Language redirect.

### Modified Capabilities
- (none)

## Impact

- `packages/core/src/theme-api.tsx` (`resolveMessage`, `useT`), `packages/core/src/redirects.ts`,
  `packages/core/src/client/entry-client.tsx`, `packages/core/src/config.ts`, `siteModule.ts`, `types.ts`.
- Tests: `tests/theme/plural.test.ts`, `tests/redirects.test.ts`, `tests/config.test.ts`.
- Docs: `README.md` (pluralization, Accept-Language redirect).
