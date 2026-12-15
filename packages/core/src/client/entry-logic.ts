// Logic thuần của entry-client (không import virtual module) — tách riêng để unit test được
// bằng import trực tiếp, còn entry-client.tsx re-export lại và dùng ở runtime.

/**
 * react-router không tự redirect `/foo/` → `/foo`. Normalize bằng `replaceState`
 * (static host vẫn phục vụ `/foo/` qua `dist/foo/index.html` của SSG — cần cả hai).
 * Guard `typeof window`: module có thể bị import ở SSR.
 */
export function normalizeTrailingSlash(): void {
  if (typeof window === 'undefined') return;
  const { pathname, search, hash } = window.location;
  if (pathname.length > 1 && pathname.endsWith('/')) {
    window.history.replaceState(window.history.state, '', pathname.replace(/\/+$/, '') + search + hash);
  }
}

/** Pathname tương đối `base` ('/sub/' + 'guide' → '/guide'). */
export function stripBase(pathname: string, base: string): string {
  const b = base.replace(/\/$/, '');
  if (b && (pathname === b || pathname.startsWith(b + '/'))) return pathname.slice(b.length) || '/';
  return pathname;
}

/**
 * Link trong nội dung markdown là `<a>` thường (hast → JSX, không qua `<Link>`), nên bấm vào là tải lại
 * cả trang (mất state, nháy trắng, nạp lại bundle — bắt bằng e2e trình duyệt thật). Uỷ quyền một
 * listener ở `document`: chỉ bắt click trái thuần (không modifier), `<a>` cùng origin, không `target`/
 * `download`, đường dẫn nằm dưới `base`; còn lại để trình duyệt xử lý. Hash-only trên cùng trang cũng
 * để trình duyệt cuộn (không `navigate`).
 */
export function shouldIntercept(e: MouseEvent, a: HTMLAnchorElement, base: string): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  if (a.target && a.target !== '_self') return null;
  if (a.hasAttribute('download') || a.origin !== window.location.origin) return null;
  const b = base.replace(/\/$/, '');
  if (b && !(a.pathname === b || a.pathname.startsWith(b + '/'))) return null;
  if (a.pathname === window.location.pathname && a.search === window.location.search) return null;
  return stripBase(a.pathname, base) + a.search + a.hash;
}
