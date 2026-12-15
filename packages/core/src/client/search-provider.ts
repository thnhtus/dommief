import type { SearchHit, SearchResult } from './search-core.js';

// Provider abstraction cho search phía client (task "Search provider abstraction" của change
// search-provider-and-url-redirects, implemented 2026-12-15 without adopter evidence theo yêu cầu
// owner). Module THUẦN: không `window`/`self`, nhận `fetchJson` injectable để unit test.
//
// Mặc định `local` (MiniSearch trong worker). Provider ngoài (Algolia/Meilisearch) chỉ GỌI API
// search phía client bằng public key/index name trong `options` — KHÔNG bao giờ chứa admin key;
// việc upload index (nếu có) là bước deploy riêng của adopter.

export type SearchProviderName = 'local' | 'algolia' | 'meilisearch';

/** Cấu hình public của provider ngoài, lấy từ `search.options` trong dommief.config.ts. */
export interface SearchProviderOptions {
  provider: SearchProviderName;
  options: Record<string, string>;
}

export type FetchJson = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<unknown>;

const defaultFetchJson: FetchJson = async (url, init) => {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`search provider ${new URL(url).host} -> HTTP ${res.status}`);
  return res.json();
};

function requireOption(opts: Record<string, string>, key: string, provider: string): string {
  const v = opts[key];
  if (!v) throw new Error(`search: provider "${provider}" thiếu option "${key}"`);
  return v;
}

/** Chuẩn hoá một hit provider ngoài về `SearchHit` (cùng shape với kết quả MiniSearch). */
function toHit(raw: {
  id: string;
  routeId?: string | undefined;
  path?: string | undefined;
  pageTitle?: string | undefined;
  sectionTitle?: string | undefined;
  pageKey?: string | undefined;
  sectionKey?: string | undefined;
  score?: number | undefined;
  value?: string | undefined;
  highlight?: { start: number; end: number } | null | undefined;
}): SearchHit {
  const value = raw.value ?? '';
  return {
    id: raw.id,
    routeId: raw.routeId ?? '',
    path: raw.path ?? '',
    pageTitle: raw.pageTitle ?? '',
    sectionTitle: raw.sectionTitle ?? '',
    pageKey: raw.pageKey ?? raw.routeId ?? '',
    sectionKey: raw.sectionKey ?? '',
    score: raw.score ?? 0,
    value,
    highlight: raw.highlight ?? null,
  };
}

/** Tìm vị trí query trong `value` (đơn giản, không dấu như SearchCore) cho provider trả text thuần. */
function simpleHighlight(value: string, query: string): { start: number; end: number } | null {
  const q = query.trim();
  if (!q) return null;
  const idx = value.toLowerCase().indexOf(q.toLowerCase());
  return idx === -1 ? null : { start: idx, end: idx + q.length };
}

/**
 * Query một provider ngoài. Trả `SearchResult` cùng contract với worker local (fail-open: lỗi →
 * `{hits:[], error}` thay vì throw ra UI).
 *
 * - Algolia: `POST https://<appId>-dsn.algolia.net/1/indexes/<index>/query` với headers
 *   `X-Algolia-API-Key` + `X-Algolia-Application-Id` (search-only key).
 * - Meilisearch: `POST <host>/indexes/<index>/search` với header `Authorization: Bearer <key>`
 *   (search key) — `host` phải là endpoint public của adopter.
 */
export async function searchWithProvider(
  query: string,
  cfg: SearchProviderOptions,
  fetchJson: FetchJson = defaultFetchJson,
): Promise<SearchResult> {
  if (!query.trim()) return { hits: [] };
  try {
    if (cfg.provider === 'algolia') {
      const appId = requireOption(cfg.options, 'appId', 'algolia');
      const apiKey = requireOption(cfg.options, 'apiKey', 'algolia');
      const index = requireOption(cfg.options, 'index', 'algolia');
      const data = (await fetchJson(`https://${appId}-dsn.algolia.net/1/indexes/${encodeURIComponent(index)}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Algolia-API-Key': apiKey, 'X-Algolia-Application-Id': appId },
        body: JSON.stringify({ query, hitsPerPage: 50 }),
      })) as { hits?: Array<Record<string, unknown>> };
      const hits = (data.hits ?? []).map((h) => {
        const value = String(h.value ?? h.sectionTitle ?? h.pageTitle ?? '');
        return toHit({
          id: String(h.objectID ?? h.id ?? ''),
          routeId: h.routeId as string | undefined,
          path: h.path as string | undefined,
          pageTitle: h.pageTitle as string | undefined,
          sectionTitle: h.sectionTitle as string | undefined,
          pageKey: h.pageKey as string | undefined,
          sectionKey: h.sectionKey as string | undefined,
          score: h.score as number | undefined,
          value,
          highlight: simpleHighlight(value, query),
        });
      });
      return { hits };
    }
    if (cfg.provider === 'meilisearch') {
      const host = requireOption(cfg.options, 'host', 'meilisearch').replace(/\/$/, '');
      const apiKey = requireOption(cfg.options, 'apiKey', 'meilisearch');
      const index = requireOption(cfg.options, 'index', 'meilisearch');
      const data = (await fetchJson(`${host}/indexes/${encodeURIComponent(index)}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ q: query, limit: 50 }),
      })) as { hits?: Array<Record<string, unknown>> };
      const hits = (data.hits ?? []).map((h) => {
        const value = String(h.value ?? h.sectionTitle ?? h.pageTitle ?? '');
        return toHit({
          id: String(h.id ?? ''),
          routeId: h.routeId as string | undefined,
          path: h.path as string | undefined,
          pageTitle: h.pageTitle as string | undefined,
          sectionTitle: h.sectionTitle as string | undefined,
          pageKey: h.pageKey as string | undefined,
          sectionKey: h.sectionKey as string | undefined,
          score: h.score as number | undefined,
          value,
          highlight: simpleHighlight(value, query),
        });
      });
      return { hits };
    }
    throw new Error(`search: provider "${cfg.provider}" không phải provider ngoài`);
  } catch (e: unknown) {
    return { hits: [], error: e instanceof Error ? e.message : 'search provider failed' };
  }
}
