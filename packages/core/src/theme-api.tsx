import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import type { NavItem, PageSummary, SidebarGroup, SiteData } from './types.js';
import { PREFERS_COLOR_ATTR, PREFERS_COLOR_STORAGE_KEY, type ColorValue, type PrefersColorValue } from './prefers-color.js';
import { SearchClient, wrapRealWorker } from './client/search-client.js';
import type { SearchManifest, SearchResult } from './client/search-core.js';
import { searchWithProvider } from './client/search-provider.js';

export type { SiteData, NavItem, SidebarGroup, TocEntry, PageSummary } from './types.js';
export { PREFERS_COLOR_ATTR, PREFERS_COLOR_STORAGE_KEY, PREFERS_COLOR_BOOT_SCRIPT, resolveConfiguredColor } from './prefers-color.js';
export type { ColorValue, PrefersColorValue } from './prefers-color.js';
export { ClientOnly } from './client/ClientOnly.js';
export type { ClientOnlyProps } from './client/ClientOnly.js';
export type { SearchHit, SearchManifest, SearchResult } from './client/search-core.js';

export const SiteContext = createContext<SiteData | null>(null);

export function SiteProvider({ value, children }: { value: SiteData; children?: ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSiteData(): SiteData {
  const ctx = useContext(SiteContext);
  return (ctx ?? ({} as SiteData));
}

/** Locale của pathname (đã bỏ basename): route khớp → locale của route; không khớp (404) → base locale dài nhất; cuối cùng locale mặc định. */
export function localeIdFor(site: SiteData, pathname: string): string {
  const locales = site.locales ?? [];
  const def = locales[0]?.id ?? '';
  const route = Object.values(site.routes ?? {}).find((r) => r.path === pathname);
  if (route) return route.locale ?? def;
  const hit = locales
    .filter((l) => l.suffix === '' && l.base !== '/' && (pathname + '/').startsWith(l.base))
    .sort((a, b) => b.base.length - a.base.length)[0];
  return hit?.id ?? def;
}

/** DM-913: locale của trang hiện tại (cùng quy tắc với `localeIdFor`). */
export function useLocale(): string {
  const site = useSiteData();
  const { pathname } = useLocation();
  return localeIdFor(site, pathname);
}

/**
 * Giải message thuần (dễ unit-test). Thứ tự:
 * 1. Nếu `vars.count` (hoặc `vars.n`) có mặt → thử key `\`${key}_${category}\`` theo `Intl.PluralRules(locale)`.
 * 2. Key khớp được dùng; nếu không có, giữ `key` gốc (fallback an toàn).
 * 3. Thay `{name}` bằng `vars.name`; `{count}`/`{n}` cũng thay.
 * Key thiếu hoàn toàn → trả chính `key` (không throw).
 */
export function resolveMessage(
  table: Record<string, string> | undefined,
  key: string,
  vars?: Record<string, string | number>,
  locale = 'en-US',
): string {
  let resolvedKey = key;
  const count = vars?.count ?? vars?.n;
  if (count !== undefined) {
    try {
      const category = new Intl.PluralRules(locale || 'en').select(Number(count));
      const candidate = `${key}_${category}`;
      if (table?.[candidate] !== undefined) resolvedKey = candidate;
    } catch {
      // locale không hợp lệ → fallback key gốc
    }
  }
  const raw = table?.[resolvedKey] ?? resolvedKey;
  if (!vars) return raw;
  // `{count}` và `{n}` tương đương: truyền một trong hai thì cả hai được thay.
  const effective: Record<string, string | number> =
    count !== undefined && vars.n === undefined ? { ...vars, n: count } : vars;
  return raw.replace(/\{(\w+)\}/g, (m, k: string) => (k in effective ? String(effective[k]) : m));
}

/** DM-913 + plural: `t(key, vars?)` tra `site.messages[locale]`; thiếu key → trả chính key (không throw); `{n}` thay bằng `vars.n`. */
export function useT(): (key: string, vars?: Record<string, string | number>) => string {
  const site = useSiteData();
  const locale = useLocale();
  const table = site.messages?.[locale];
  return (key, vars) => resolveMessage(table, key, vars, locale);
}

export function useRouteMeta(): PageSummary {
  const site = useSiteData();
  const { pathname } = useLocation();
  const route = Object.values(site.routes ?? {}).find((r) => r.path === pathname);
  return (route ? site.meta?.[route.id] : undefined) ?? { frontmatter: {} };
}

/** Giao diện tối thiểu `useSiteSearch` cần — CHỈ `search`/`dispose`, KHÔNG lộ `SearchClient`/
 * `SearchPort` ra public API (review Q2: export chúng từ `theme-api` khoá luôn hai type đó
 * thành public API v0.1 chỉ để phục vụ test seam — không đáng). Test tiêm một object thuần
 * bọc `SearchClient`/`SearchCore` tự dựng, không cần import type nào từ `search-client.js`. */
export interface SearchRuntime {
  search(query: string, locale: string): Promise<SearchResult>;
  dispose?(): void;
}
export const SearchRuntimeContext = createContext<SearchRuntime | null>(null);
export function SearchRuntimeProvider({ value, children }: { value: SearchRuntime; children?: ReactNode }) {
  return <SearchRuntimeContext.Provider value={value}>{children}</SearchRuntimeContext.Provider>;
}

async function createWorkerRuntime(site: SiteData): Promise<SearchRuntime | null> {
  if (typeof window === 'undefined') return null; // SSR.
  const provider = site.search?.provider ?? 'local';
  if (provider !== 'local') {
    // Provider ngoài: không cần worker/index local — chỉ gọi API search bằng public key trong
    // `search.options` (site module). Admin key/upload index là bước deploy của adopter.
    const options = site.search?.options ?? {};
    return {
      search: (query: string) => searchWithProvider(query, { provider, options }),
    };
  }
  if (typeof Worker === 'undefined') return null;
  const manifestMod = (await import('virtual:dommief/search-index')) as { default: SearchManifest };
  if (!Object.keys(manifestMod.default.locales).length) return null; // search.enabled === false.
  // Đường dẫn TƯƠNG ĐỐI tới file NGUỒN: theme-api luôn được alias về src (paths.ts) nên Vite worker
  // plugin thấy pattern `new Worker(new URL('./x', import.meta.url))` và bundle worker (kèm
  // minisearch) thành asset riêng, đi qua `base`.
  const worker = new Worker(new URL('./client/search-worker.ts', import.meta.url), { type: 'module' });
  return new SearchClient(wrapRealWorker(worker), manifestMod.default);
}

export interface UseSiteSearchResult {
  /** `error`: thông điệp an toàn (DM-802 fail-open) — UI hiển thị "không tìm được" thay vì
   * coi nhầm là "không có kết quả". `superseded`: query này đã bị một query mới hơn thay
   * thế (UI nên bỏ qua, KHÔNG hiển thị "không tìm thấy" chớp nhoáng — review #8). */
  search: (query: string) => Promise<SearchResult>;
  loading: boolean;
}

/** DM-802/803: Web Worker CHỈ được tạo khi có truy vấn đầu tiên (không tải ở lúc boot trang —
 * tiêu chí DM-803 #4). SSR không có `Worker`: `search()` trả `[]` thay vì throw — hàm này luôn
 * được gọi ở event handler phía client (gõ vào ô tìm kiếm), không phải trong render path
 * nên nhánh SSR thực tế không chạy, nhưng vẫn giữ an toàn nếu ai đó gọi trái quy ước.
 *
 * `clientPromiseRef` (KHÔNG phải instance) — review #2: hai lần gọi `search()` gần nhau (debounce
 * không đảm bảo tuần tự giữa 2 keystroke liên tiếp qua React) đều thấy `clientRef.current`
 * là null nếu chỉ lưu instance sau khi `await import()` xong — tạo 2 `Worker`, cái bị ghi đè
 * không ai `terminate()`. Lưu promise để lần gọi thứ 2 đợi chung lần tạo đầu. */
export function useSiteSearch(): UseSiteSearchResult {
  const site = useSiteData();
  const { pathname } = useLocation();
  const locale = localeIdFor(site, pathname);
  const injected = useContext(SearchRuntimeContext);
  const runtimePromiseRef = useRef<Promise<SearchRuntime | null> | null>(null);
  const unmountedRef = useRef(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      void runtimePromiseRef.current?.then((r) => r?.dispose?.());
      runtimePromiseRef.current = null;
    };
  }, []);

  const ensureRuntime = useMemo(() => {
    return (): Promise<SearchRuntime | null> => {
      if (runtimePromiseRef.current) return runtimePromiseRef.current;
      if (injected) { runtimePromiseRef.current = Promise.resolve(injected); return runtimePromiseRef.current; }
      setLoading(true);
      const promise = (async () => {
        try {
          const runtime = await createWorkerRuntime(site);
          // Component đã unmount trong lúc tạo worker: cleanup đã chạy xong trước khi runtime có —
          // huỷ ngay, đừng để worker sống sót sau unmount (review #2).
          if (runtime && unmountedRef.current) { runtime.dispose?.(); return null; }
          return runtime;
        } catch {
          return null; // fail open: không tạo được worker -> search trả rỗng, không crash UI.
        } finally {
          setLoading(false);
        }
      })();
      runtimePromiseRef.current = promise;
      return promise;
    };
  }, [injected, site]);

  const search = useMemo(() => {
    return async (query: string): Promise<SearchResult> => {
      if (!query.trim()) return { hits: [] }; // (c) rỗng: không tạo worker, không fetch.
      const runtime = await ensureRuntime();
      if (!runtime) return { hits: [] };
      return runtime.search(query, locale);
    };
  }, [ensureRuntime, locale]);

  return { search, loading };
}

export function useNavData(): NavItem[] {
  const site = useSiteData();
  const { pathname } = useLocation();
  return site.nav?.[localeIdFor(site, pathname)] ?? [];
}

export function useSidebarData(): SidebarGroup[] {
  const site = useSiteData();
  const { pathname } = useLocation();
  return site.sidebar?.[localeIdFor(site, pathname)] ?? [];
}

// --- usePrefersColor (THEME-API §7.6, §9.2) ---
// Hằng số dùng chung sống ở prefers-color.ts (KHÔNG import 'react') để vite/plugin.ts (chạy
// trong tiến trình CLI, build-time) có thể dùng chúng mà không kéo 'react' vào process đó —
// xem comment chi tiết trong prefers-color.ts, lỗi quan sát được là
// `TypeError: dispatcher.getOwner is not a function` (hai instance react khác dispatcher).
//
// Nguồn sự thật = attribute `data-prefers-color` trên `<html>` + `localStorage`, KHÔNG phải
// React state: nhiều instance hook phải thấy cùng giá trị ngay khi một nơi gọi `setPrefers`,
// và `matchMedia` phải tự cập nhật theo OS khi đang ở `'auto'`.

function readStoredPrefers(): PrefersColorValue | null {
  try {
    const v = localStorage.getItem(PREFERS_COLOR_STORAGE_KEY);
    return v === 'light' || v === 'dark' || v === 'auto' ? v : null;
  } catch {
    // Safari private mode (và một số môi trường khóa localStorage) ném lỗi thay vì trả null.
    return null;
  }
}

function systemPrefersDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function resolveColor(prefers: PrefersColorValue): ColorValue {
  return prefers === 'auto' ? (systemPrefersDark() ? 'dark' : 'light') : prefers;
}

function applyColor(color: ColorValue): void {
  try {
    document.documentElement.setAttribute(PREFERS_COLOR_ATTR, color);
  } catch {
    /* no-op: không có document (SSR) không bao giờ tới đây vì chỉ gọi trong effect/handler */
  }
}

type PrefersListener = () => void;
const prefersListeners = new Set<PrefersListener>();

function emitPrefersChange(): void {
  for (const l of prefersListeners) l();
}

/**
 * `setPrefers` dùng chung cho mọi nơi gọi (hook, inline script không dùng hàm này vì chạy
 * trước khi React mount — xem `PREFERS_COLOR_BOOT_SCRIPT` trong prefers-color.ts). Ghi
 * localStorage + attribute + báo mọi instance `usePrefersColor` khác re-render.
 */
export function setPrefersColor(value: PrefersColorValue): void {
  try {
    localStorage.setItem(PREFERS_COLOR_STORAGE_KEY, value);
  } catch {
    /* Safari private mode: vẫn áp dụng cho phiên này, chỉ không nhớ lần sau */
  }
  applyColor(resolveColor(value));
  emitPrefersChange();
}

function subscribePrefers(onChange: PrefersListener): () => void {
  prefersListeners.add(onChange);
  const media = (() => { try { return window.matchMedia('(prefers-color-scheme: dark)'); } catch { return null; } })();
  media?.addEventListener('change', onChange);
  const onStorage = (e: StorageEvent) => { if (e.key === PREFERS_COLOR_STORAGE_KEY || e.key === null) onChange(); };
  window.addEventListener('storage', onStorage);
  return () => {
    prefersListeners.delete(onChange);
    media?.removeEventListener('change', onChange);
    window.removeEventListener('storage', onStorage);
  };
}

function getPrefersSnapshot(): PrefersColorValue {
  return readStoredPrefers() ?? 'auto';
}

/**
 * `[color, prefers, setPrefers]`. Ở SSR và lần render đầu sau hydrate, `color`/`prefers` là
 * `undefined` để KHÔNG BAO GIỜ lệch với HTML tĩnh (hydration mismatch) — `ColorSwitch`
 * phải render icon trung tính khi `color === undefined`.
 */
export function usePrefersColor(): [color: ColorValue | undefined, prefers: PrefersColorValue | undefined, setPrefers: (v: PrefersColorValue) => void] {
  // SAFETY: `getServerSnapshot` của useSyncExternalStore yêu cầu cùng kiểu với snapshot thường;
  // ở SSR/render đầu ta CỐ ĐỊNH trả `undefined` (không phải một PrefersColorValue thật) đúng
  // theo hợp đồng THEME-API §7.6 để tránh hydration mismatch; kiểu trả về đã khai `| undefined`.
  const prefers = useSyncExternalStore(subscribePrefers, getPrefersSnapshot, () => undefined as unknown as PrefersColorValue);
  const color = prefers === undefined ? undefined : resolveColor(prefers);
  return [color, prefers, setPrefersColor];
}
