# Design

## Context

`useT()` chỉ thay `{var}`. Locale table là `site.messages[locale]` (merge theme chain → en-US fallback).
Client entry có `localeIdFor(site, pathname)` để biết locale hiện tại, và `LangSwitch` render link có `hreflang`.

## Approach

- Tách logic thuần `resolveMessage(table, key, vars, locale)` khỏi React hook để unit-test không cần DOM.
- Plural: dùng `Intl.PluralRules(locale).select(Number(count))`, tra `key_<category>`, thiếu thì dùng `key`.
  Truyền `count` cũng làm `{n}` có giá trị (và ngược lại) để không phá chuỗi sẵn có như `"{n} results"`.
- Accept-Language: chạy trước hydrate trong `entry-client.start()`; chỉ khi config bật, chưa có
  preference (localStorage `dommief:lang`), và locale hiện tại là locale mặc định. `pickAcceptLanguageLocale`
  khớp chính xác id, tiền tố `lang-`, hoặc cùng base language; chỉ xét locale base-mode (có `base` riêng).
- Preference được ghi khi click `<a hreflang>` trong `LinkInterceptor` listener.

## Risks

- Redirect sai có thể gây vòng lặp: chỉ redirect khi current === locale mặc định và target khác current;
  sau redirect URL đổi nên lần chạy sau không khớp điều kiện.
- Plural category khác nhau giữa locale (pl/ru có few/many) → key optional; thiếu thì fallback, không throw.

## Open Questions

- Có cần `zero` cho tiếng Anh? Hiện `en` không có `zero` category, nên dùng `_other` cho 0.
