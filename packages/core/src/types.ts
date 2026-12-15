export interface Route {
  id: string;
  path: string;
  file: string;
  locale?: string;
  /** DM-910: locale-neutral path (root = `''`). Tính từ `routePath` sau khi bỏ hậu tố/base; `index.md` và `README.md` cùng key `''`. */
  key?: string;
  /** DM-910: localeId → path của mọi bản thuộc cùng key (kể cả chính nó). Route 1 bản: 1 entry. */
  alternates?: Record<string, string>;
  parentId?: string;
  tab?: string;
}

export interface ResolvedLocale {
  id: string;
  name: string;
  base: string;
  suffix: string;
}

export interface NavItem {
  title: string;
  link?: string;
  order: number;
  activePath: string;
  children?: NavItem[];
}

export interface SidebarItem {
  title: string;
  link: string;
  order: number;
  frontmatter?: Record<string, unknown>;
}

export interface SidebarGroup {
  title?: string;
  order: number;
  children: SidebarItem[];
}

export interface TocEntry { id: string; depth: number; title: string; }
export interface PageSummary { frontmatter: Record<string, unknown>; toc?: TocEntry[]; tabs?: { key: string; title: string; link: string }[]; }

export interface SiteData {
  base: string;
  title: string;
  description?: string;
  locales: ResolvedLocale[];
  themeConfig: Record<string, unknown>;
  routes: Record<string, Route>;
  meta: Record<string, PageSummary>;
  nav: Record<string, NavItem[]>;
  sidebar: Record<string, SidebarGroup[]>;
  /** DM-803: theme ẩn ô tìm kiếm khi `false`. Optional để site data cũ/tay vẫn hợp lệ (mặc định bật). */
  search?: {
    enabled: boolean;
    /** Provider search phía client (`local` = MiniSearch mặc định). */
    provider?: 'local' | 'algolia' | 'meilisearch';
    /** Cấu hình public của provider ngoài (appId/index name…) — không bao giờ chứa secret. */
    options?: Record<string, string>;
  };
  /** DM-913: messages per locale (theme-default en-US + vi-VN). Optional — các theme khác có thể không dùng. */
  messages?: Record<string, Record<string, string>>;
  /** Redirect map opt-in: path nguồn → path đích. */
  redirects?: Record<string, string>;
  /** Opt-in: redirect lần đầu theo `navigator.languages`. */
  i18n?: { acceptLanguageRedirect?: boolean };
}

/** Phần config mà tầng route cần — ResolvedConfig (DM-201) thoả cấu trúc này. */
export interface RouteConfig {
  srcDir: string;
  /** `prefix` (opt-in, từ `discoverDocDirs({ namespace: true })`): ghép trước route id/path để tránh trùng giữa package. */
  docDirs: { dir: string; prefix?: string }[];
  locales: ResolvedLocale[];
  forceKebabCase: boolean;
  preset?: 'docs' | 'library';
  /** Opt-in: map slug → slug đã dịch theo locale id (i18n.slugTranslations). */
  slugTranslations?: Record<string, Record<string, string>>;
}

export interface RouteTable {
  warnings: string[];
  routes: Route[];
  byId: Record<string, Route>;
  byPath: Record<string, Route>;
  byFile: Record<string, Route>;
  /** DM-910: key → localeId → Route. key = locale-neutral path, root = `''`. */
  byKey: Record<string, Record<string, Route>>;
  configHash: string;
}
