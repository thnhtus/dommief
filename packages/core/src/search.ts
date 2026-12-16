import MiniSearch from 'minisearch';
import type { Route, ResolvedLocale } from './types.js';
import type { PageMeta, TextFragment } from './markdown/index.js';
import { createMiniSearchConfig, SEARCH_FIELDS, SEARCH_STORE_FIELDS, type MiniSearchConfig } from './search-config.js';

export const INDEX_BUDGET_BYTES_PER_PAGE = 5 * 1024;

// Giữ re-export để không phá import cũ (`from './search.js'`) — nguồn thật đã chuyển sang
// search-config.ts để worker (DM-802) dùng chung mà không kéo theo `minisearch`/Node-only code.
export { createMiniSearchConfig, SEARCH_FIELDS, SEARCH_STORE_FIELDS };
export type { MiniSearchConfig };

export interface SearchDocument {
  id: string;
  routeId: string;
  path: string;
  pageTitle: string;
  sectionTitle: string;
  paraId: number;
  value: string;
  pageKey: string;
  sectionKey: string;
}

export interface BuildSearchIndexOptions {
  routes: Route[];
  loadPageMeta: (route: Route) => PageMeta | Promise<PageMeta>;
  config: { locales: ResolvedLocale[] };
  /** Plugin host để chạy `modifySearchDocuments` trước khi index; được truyền ở cả build (build.ts) lẫn dev search middleware (searchIndexPlugin.ts). */
  hooks?: { applyModifySearchDocuments(docs: SearchDocument[], ctx: { locale: string }): SearchDocument[] };
}

export interface BuildSearchIndexResult {
  locales: Record<string, unknown>;
  stats: Record<string, { docs: number; bytes: number; pages: number }>;
  manifest: { locales: Record<string, string> };
}

export async function buildSearchIndex(opts: BuildSearchIndexOptions): Promise<BuildSearchIndexResult> {
  const { routes, loadPageMeta, config, hooks } = opts;
  const cfg = createMiniSearchConfig();
  const defaultLocale = config.locales[0]?.id;
  const localesOut: Record<string, unknown> = {};
  const stats: Record<string, { docs: number; bytes: number; pages: number }> = {};
  const manifestLocales: Record<string, string> = {};

  for (const loc of config.locales) {
    const locRoutes = routes.filter((r) => (r.locale ?? defaultLocale) === loc.id);
    if (locRoutes.length === 0) continue;
    const ms = new MiniSearch({
      fields: [...SEARCH_FIELDS],
      storeFields: [...SEARCH_STORE_FIELDS],
      ...cfg,
    });
    const docs: SearchDocument[] = [];
    for (const route of locRoutes) {
      const meta = await loadPageMeta(route);
      const title = (meta.frontmatter?.title as string) || route.id;
      const toc = meta.toc || [];
      const fragments = meta.texts || [];
      // Gộp các text node thành MỘT doc / đoạn (paraId). Trước đây mỗi node là một doc riêng,
      // nên lặp lại pageTitle/sectionTitle/path ở mọi storedField và phình ngưỡng index gấp 3–4 lần
      // trong khi nội dung văn bản chỉ chiếm phần nhỏ.
      const groups = new Map<number, { tocIndex: number | undefined; parts: string[] }>();
      for (const f of fragments as TextFragment[]) {
        if (f.skipSearch) continue;
        const key = f.paraId ?? 0;
        const g = groups.get(key) ?? { tocIndex: f.tocIndex, parts: [] };
        g.parts.push(f.value);
        groups.set(key, g);
      }
      const seenSections = new Set<string>();
      for (const [paraId, g] of groups) {
        const tocIndex = g.tocIndex;
        const sectionTitle = tocIndex !== undefined && toc[tocIndex] ? toc[tocIndex].title : title;
        const sectionKey = `${route.id}::${tocIndex ?? 'orphan'}`;
        docs.push({
          id: `${route.id}#${paraId}`,
          routeId: route.id,
          path: route.path,
          pageTitle: title,
          sectionTitle,
          paraId,
          value: g.parts.join(' '),
          pageKey: route.id,
          sectionKey,
        });
        // Title/section title chỉ được index đúng MỘT doc / section (value = title). Nếu để
        // pageTitle/sectionTitle trong SEARCH_FIELDS, mọi fragment của section đều khớp khi query
        // trúng tiêu đề (DM-806 band-aid ở UI chỉ che triệu chứng).
        if (!seenSections.has(sectionKey) && sectionTitle) {
          seenSections.add(sectionKey);
          docs.push({
            id: `${route.id}#${paraId}#title`,
            routeId: route.id,
            path: route.path,
            pageTitle: title,
            sectionTitle,
            paraId,
            value: sectionTitle,
            pageKey: route.id,
            sectionKey,
          });
        }
      }
      // Trang không có text fragment nào (hoặc mọi fragment bị skipSearch) vẫn phải
      // search được theo tiêu đề.
      if (seenSections.size === 0) {
        docs.push({
          id: `${route.id}#title`,
          routeId: route.id,
          path: route.path,
          pageTitle: title,
          sectionTitle: title,
          paraId: -1,
          value: title,
          pageKey: route.id,
          sectionKey: `${route.id}::orphan`,
        });
      }
    }
    const finalDocs = hooks ? hooks.applyModifySearchDocuments(docs, { locale: loc.id }) : docs;
    ms.addAll(finalDocs);
    const json = ms.toJSON();
    localesOut[loc.id] = json;
    const bytes = Buffer.byteLength(JSON.stringify(json));
    stats[loc.id] = { docs: finalDocs.length, bytes, pages: locRoutes.length };
    manifestLocales[loc.id] = `/search-index/${loc.id}.json`;
  }

  return { locales: localesOut, stats, manifest: { locales: manifestLocales } };
}
