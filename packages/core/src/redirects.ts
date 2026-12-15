import fs from 'node:fs';
import path from 'node:path';

// Redirect map (opt-in `redirects: { '/old': '/new' }`). Hai mặt:
// - Build: phát HTML `<meta refresh>` + `<script>` thay thế ở đường dẫn nguồn, để static host
//   không SPA-fallback trả 404/blank khi visitor mở link cũ.
// - Dev/client: `applyClientRedirect` đổi location trước khi hydrate (entry-client).

/** Prefix key dạng `/old/*`: phần trước `*`. Exact key luôn thắng prefix. */
export function wildcardPrefix(key: string): string | null {
  return key.endsWith('/*') ? key.slice(0, -2) : null;
}

/**
 * Tra map cho `path` (đã normalize, không base): exact match trước, sau đó prefix dài nhất thắng;
 * phần còn lại của path được nối vào đích (`/old/*`: `/old/a/b` → `/new/a/b`). Trả `null` nếu không khớp.
 */
export function matchRedirect(path: string, map: Record<string, string> | undefined): string | null {
  if (!map) return null;
  const exact = map[path];
  if (exact !== undefined) return exact;
  let best: { prefix: string; to: string } | null = null;
  for (const [key, to] of Object.entries(map)) {
    const prefix = wildcardPrefix(key);
    if (prefix === null) continue;
    if (path !== prefix && !path.startsWith(prefix + '/')) continue;
    if (!best || prefix.length > best.prefix.length) best = { prefix, to };
  }
  if (!best) return null;
  const rest = path.slice(best.prefix.length);
  return (best.to.replace(/\/$/, '') + rest) || '/';
}

/** Ghép `base` + path sạch: `('/sub/', '/guide')` → `/sub/guide`. */
export function withBase(base: string, p: string): string {
  const b = base.replace(/\/$/, '');
  const rel = p.startsWith('/') ? p : '/' + p;
  if (!b) return rel;
  return (b + rel).replace(/\/{2,}/g, '/');
}

/** HTML redirect tối giản: meta refresh (no-JS, crawler) + canonical + script (giữ hash/query). */
export function buildRedirectHtml(toPath: string, base: string): string {
  const target = withBase(base, toPath);
  const targetJson = JSON.stringify(target).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Redirecting…</title>
    <link rel="canonical" href="${escapeAttr(target)}">
    <meta name="robots" content="noindex">
    <meta http-equiv="refresh" content="0; url=${escapeAttr(target)}">
  </head>
  <body>
    <p>Redirecting to <a href="${escapeAttr(target)}">${escapeAttr(target)}</a>…</p>
    <script>location.replace(${targetJson} + location.search + location.hash);</script>
  </body>
</html>
`;
}

function escapeAttr(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Ghi `outDir/<from>/index.html` cho mọi redirect. Bỏ qua (warning) khi trùng route thật hoặc đích không tồn tại. */
export function writeRedirectPages(opts: {
  outDir: string;
  redirects: Record<string, string>;
  base: string;
  routePaths: Set<string>;
  log: { warn(msg: string): void };
}): void {
  const { outDir, redirects, base, routePaths, log } = opts;
  for (const [from, to] of Object.entries(redirects)) {
    if (wildcardPrefix(from) !== null) {
      // Prefix redirect: không biết trước path con nào bị request → không phát file tĩnh,
      // chỉ áp dụng ở client (dev/SPA fallback).
      log.warn(`redirects: "${from}" là prefix redirect — chỉ áp dụng ở client (dev/SPA fallback), không phát file tĩnh`);
      continue;
    }
    if (routePaths.has(from)) {
      log.warn(`redirects: "${from}" trùng route thật — bỏ qua redirect`);
      continue;
    }
    if (!routePaths.has(to)) {
      log.warn(`redirects: đích "${to}" của "${from}" không phải route đã prerender — vẫn phát redirect`);
    }
    const dir = path.join(outDir, from.replace(/^\//, ''));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), buildRedirectHtml(to, base));
  }
}

/**
 * Redirect phía client khi mount (dev không SSG + SPA fallback). Trả path đích đã gồm base nếu
 * `pathname` khớp một khoá, ngược lại `null`. `here` là pathname đã bỏ base + trailing slash.
 */
export function clientRedirectTarget(
  here: string,
  redirects: Record<string, string> | undefined,
  base: string,
): string | null {
  if (!redirects) return null;
  const clean = here.length > 1 ? here.replace(/\/+$/, '') : here;
  const to = matchRedirect(clean, redirects);
  return to ? withBase(base, to) : null;
}

/**
 * Best locale theo `navigator.languages` cho opt-in Accept-Language redirect.
 * Trả locale id (khớp theo tiền tố `en`, `vi`, …) chỉ khi locale đó khác `current` và là base-mode.
 */
export function pickAcceptLanguageLocale(
  languages: readonly string[],
  locales: { id: string; base: string; suffix: string }[],
  currentId: string,
): { id: string; base: string } | null {
  for (const tag of languages) {
    const lang = tag.toLowerCase();
    const base = lang.split('-')[0]!;
    const hit = locales.find(
      (l) =>
        l.suffix === '' &&
        l.base !== '/' &&
        (l.id.toLowerCase() === lang || lang.startsWith(l.id.toLowerCase() + '-') || l.id.toLowerCase().split('-')[0] === base),
    );
    if (hit && hit.id !== currentId) return { id: hit.id, base: hit.base };
  }
  return null;
}
