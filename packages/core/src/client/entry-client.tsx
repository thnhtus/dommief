import { createRoot, hydrateRoot } from 'react-dom/client';
import { useEffect } from 'react';
import { BrowserRouter, matchPath, useNavigate } from 'react-router';
import { AppRoutes } from './AppRoutes.js';
import virtualRoutes from 'virtual:dommief/routes';
import virtualSite from 'virtual:dommief/site';
import { SiteProvider, localeIdFor } from '../theme-api.js';
import { clientRedirectTarget, pickAcceptLanguageLocale } from '../redirects.js';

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

function LinkInterceptor({ base }: { base: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.hasAttribute('data-discover')) return; // `<Link>` của router tự xử lý
      const to = shouldIntercept(e, a, base);
      if (to === null) return;
      e.preventDefault();
      navigate(to);
    };
    // Ghi nhớ lựa chọn ngôn ngữ thủ công để tắt Accept-Language redirect về sau.
    const onLangClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[hreflang]') as HTMLAnchorElement | null;
      if (!a || !a.hreflang) return;
      try { localStorage.setItem('dommief:lang', a.hreflang); } catch { /* ignore */ }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('click', onLangClick);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('click', onLangClick);
    };
  }, [navigate, base]);
  return null;
}

const LANG_PREF_KEY = 'dommief:lang';

function readLangPreference(): string | null {
  try {
    return localStorage.getItem(LANG_PREF_KEY);
  } catch {
    return null;
  }
}

async function start(): Promise<void> {
  normalizeTrailingSlash();
  const base = virtualSite.base;
  const relHere = stripBase(window.location.pathname, base);
  // Redirect map: dev/SPA fallback không có file HTML redirect → đổi location ngay trước hydrate.
  const redirectTo = clientRedirectTarget(relHere, virtualSite.redirects, base);
  if (redirectTo !== null) {
    window.location.replace(redirectTo + window.location.search + window.location.hash);
    return;
  }
  // Accept-Language redirect (opt-in): chỉ lần đầu, khi visitor chưa chọn ngôn ngữ và đang ở locale mặc định.
  if (virtualSite.i18n?.acceptLanguageRedirect && readLangPreference() === null) {
    const current = localeIdFor(virtualSite, relHere);
    if (current === (virtualSite.locales?.[0]?.id ?? current)) {
      const langs = navigator.languages ?? [navigator.language ?? ''];
      const hit = pickAcceptLanguageLocale(langs, virtualSite.locales ?? [], current);
      if (hit) {
        try { localStorage.setItem(LANG_PREF_KEY, hit.id); } catch { /* ignore */ }
        window.location.replace(hit.base + window.location.search + window.location.hash);
        return;
      }
    }
  }
  const el = document.getElementById('root');
  if (!el) return;
  // React.lazy chưa resolve thì client render fallback rỗng và lệch HTML SSG → hydrate mismatch.
  // Nạp trước đúng trang đang mở rồi mới hydrate.
  const here = relHere;
  const current = virtualRoutes.find((r) => matchPath({ path: r.path, end: true }, here));
  if (current) await current.preload();
  const app = (
    <BrowserRouter basename={base.replace(/\/$/, '') || '/'}>
      <SiteProvider value={virtualSite}>
        <LinkInterceptor base={base} />
        <AppRoutes />
      </SiteProvider>
    </BrowserRouter>
  );
  // Dev server không SSR (#root rỗng) → hydrate sẽ báo mismatch; chỉ hydrate khi có HTML SSG.
  if (el.hasChildNodes()) hydrateRoot(el, app);
  else createRoot(el).render(app);
}

if (typeof window !== 'undefined') void start();
