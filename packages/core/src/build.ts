import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { dommiefPlugin } from './vite/plugin.js';
import { resolveClientFile } from './paths.js';
import { formatError, DommiefError } from './markdown/errors.js';
import { buildRouteTable } from './routes.js';
import type { ResolvedConfig } from './config.js';
import type { PluginHookHost } from './plugins.js';
import type { Logger } from './log.js';
import type { Route } from './types.js';
import { winPath } from './utils/path.js';
import { collect, check, formatIssues } from './link-check.js';
import { TransformCache, type CacheStats } from './cache.js';
import { matchExclude } from './exclude.js';
import { writeSitemapAndRobots, canonicalUrl } from './sitemap.js';
import { writeRedirectPages } from './redirects.js';
import type { TocItem } from './markdown/index.js';

const ROOT_PLACEHOLDER = /<div id="root"><\/div>/;

/** Chạy `fn` cho từng phần tử, tối đa `limit` việc cùng lúc. */
export async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let i = 0;
  const worker = async () => {
    while (i < items.length) await fn(items[i++]!);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

export interface BuildOptions {
  root: string;
  config: ResolvedConfig;
  host: PluginHookHost;
  log: Logger;
}

/** DM-409 lát mỏng: `runBuild` trả số thay vì chỉ ghi log, để test đọc trực tiếp (không parse
 * stdout). `cacheStats` là `TransformCache.stats` hiện có (DM-406) — không đổi shape, chỉ lộ ra. */
export interface BuildResult {
  timings: Record<string, number>;
  cacheStats: CacheStats;
}

/** DM-943: schema nhỏ, ổn định cho CI; chỉ đường dẫn tương đối (không lộ absolute path). */
export interface BuildReport {
  version: 1;
  timings: Record<string, number>;
  cache: { hit: number; miss: number; missReasons: Record<string, string> };
}

export function writeBuildReport(result: BuildResult, root: string, file: string): void {
  const report: BuildReport = {
    version: 1,
    timings: result.timings,
    cache: {
      hit: result.cacheStats.hit,
      miss: result.cacheStats.miss,
      missReasons: Object.fromEntries(
        Object.entries(result.cacheStats.missReasons).map(([k, v]) => [path.relative(root, k), v]),
      ),
    },
  };
  const target = path.resolve(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(report, null, 2) + '\n');
  fs.renameSync(tmp, target);
}

export class LinkCheckFailedError extends Error {
  constructor(public readonly report: string) {
    super('link nội bộ chết; chạy với --no-link-check để bỏ qua');
  }
}

/** Ngữ cảnh cho các bước phát file bổ sung (sitemap, robots, search index...).
 * `routes` CHỈ chứa route đã PRERENDER thật (`plan.prerender`) — KHÔNG phải toàn bộ cây route
 * từ SSR bundle. Route bị `ssg.exclude`/`ssg.noEmit` không có nội dung thật, nên không được
 * vào sitemap/search index — đã bắt trực tiếp: emitter trước đây nhận `routes` toàn bộ nên
 * `ssg.exclude` không được sitemap tôn trọng trừ khi cấu hình `sitemap.exclude` trùng (REVIEW). */
export interface EmitContext {
  root: string;
  config: ResolvedConfig;
  outDir: string;
  routes: Route[];
  log: Logger;
  /** DM-912: locales cần cho alternates trong sitemap xhtml:link + DM-916 parity warning. */
  locales: ResolvedConfig['locales'];
}

/** Bước phát thêm file vào `outDir` sau SSG. Thêm tính năng = thêm một emitter, không sửa `runBuild`. */
export type Emitter = { name: string; run: (ctx: EmitContext) => void | Promise<void> };

/** Danh sách emitter mặc định; lane sitemap/search đăng ký vào đây. */
export const emitters: Emitter[] = [];

// DM-708: sitemap/robots phát sau khi SSG ghi HTML (dùng danh sách routes đã prerender).
emitters.push({
  name: 'sitemap',
  run: ({ config, outDir, routes, log, locales }) => {
    writeSitemapAndRobots({ outDir, routes, sitemap: config.sitemap, robots: config.robots, base: config.base, locales, log });
  },
});

// Redirect map: phát HTML redirect ở path nguồn (sau SSG để biết route thật).
emitters.push({
  name: 'redirects',
  run: ({ config, outDir, routes, log }) => {
    if (!config.redirects || Object.keys(config.redirects).length === 0) return;
    writeRedirectPages({
      outDir,
      redirects: config.redirects,
      base: config.base,
      routePaths: new Set(routes.map((r) => r.path)),
      log,
    });
  },
});

export interface StageTiming { stage: string; ms: number }

/**
 * Lát mỏng DM-409 (xem docs/backlog/DM-409.md): thêm cột `%` + luôn in (không cần `--verbose`).
 * CHƯA đạt: 9 khâu riêng (config/scan/parse/highlight tách khỏi build:client) — ở kiến trúc
 * hiện tại `parse`/`highlight` chạy LỒNG trong `build:client`/`build:ssr` (qua
 * `dommiefPlugin.load()`, không phải một lời gọi `vite.build` riêng) nên tách đúng đòi thu thập
 * thời gian qua callback xuyên plugin (kiểu `collectTexts` ở DM-801), không phải thêm một
 * `timed()` mới — để lại cho phần 2 của DM-409 khi có quyết định tối ưu cần số đó.
 * Các khâu liệt kê ở đây KHÔNG rời nhau tuyệt đối (`search-index`/sitemap nằm SAU
 * `build:client`/`build:ssr`, không nằm trong) nên `%` cộng xấp xỉ 100% nhưng không chính xác
 * tuyệt đối nếu sau này có emitter đan xen — đủ đúng để thấy khâu nào đáng đụng trước.
 */
export function formatTimings(timings: StageTiming[]): string {
  const total = timings.reduce((s, t) => s + t.ms, 0);
  const w = Math.max(...timings.map((t) => t.stage.length), 5);
  const pct = (ms: number) => (total > 0 ? `${Math.round((ms / total) * 100)}%` : '—').padStart(4);
  const sec = (ms: number) => ((ms / 1000).toFixed(2) + 's').padStart(8);
  const rows = timings.map((t) => `  ${t.stage.padEnd(w)}  ${sec(t.ms)}  ${pct(t.ms)}`);
  return ['build timings:', ...rows, `  ${'total'.padEnd(w)}  ${sec(total)}  ${pct(total)}`].join('\n');
}

/**
 * Quyết định route nào được prerender / chỉ phát shell / bỏ qua (REVIEW §1 #17):
 * - `exclude`: KHÔNG prerender nhưng VẪN ghi shell (index.html chưa có nội dung) để host không SPA-fallback không 404.
 * - `noEmit`: không ghi file nào.
 */
export function planRoutes(routes: Route[], ssg: { exclude: string[]; noEmit: string[] }, log?: Logger): { prerender: Route[]; shell: Route[] } {
  const prerender: Route[] = [];
  const shell: Route[] = [];
  for (const r of routes) {
    if (matchesAny(r.path, ssg.noEmit)) continue;
    if (matchesAny(r.path, ssg.exclude)) {
      shell.push(r);
      // DM-411: exclude một route KHÔNG PHẢI lá (có route con) nghĩa là điều hướng thẳng vào
      // URL đó trên static host sẽ 404 (host không phục vụ shell cho prefix). Cảnh báo,
      // không fail — người dùng có quyền tự biết host của mình có SPA fallback hay không.
      if (log && routes.some((other) => other !== r && other.path.startsWith(r.path === '/' ? '/' : r.path + '/'))) {
        log.warn(`ssg.exclude đang loại route "${r.path}" NHƯNG nó có route con — điều hướng thẳng vào "${r.path}" trên host không SPA fallback sẽ 404`);
      }
      continue;
    }
    prerender.push(r);
  }
  return { prerender, shell };
}

/**
 * Khớp route path với pattern glob (`*` một segment, `**` nhiều segment — exclude.ts). Thêm một
 * quy ước cũ đã có test: `/a/*` khớp cả chính `/a` (loại cả trang mục lục lẫn trang con).
 */
export function matchesAny(p: string, patterns: string[]): boolean {
  return patterns.some((pat) => (pat.endsWith('/*') && p === pat.slice(0, -2)) || matchExclude(p, [pat]));
}

function routesByPath(routes: Route[]): Record<string, { path: string }> {
  return Object.fromEntries(routes.map((r) => [r.path, { path: r.path }]));
}

// DM-938: tách vendor khỏi entry chunk để trang không phải tải code không dùng tới.
// Nhóm mặc định theo package; user `build.chunkGroups` được kiểm trước để có thể đè lên.
const DEFAULT_CHUNK_GROUPS: Record<string, string[]> = {
  react: ['react', 'react-dom', 'scheduler'],
  router: ['react-router'],
  search: ['minisearch'],
};

/** package name → chunk, khớp qua `/node_modules/<pkg>/` nên đúng cả với path lồng của pnpm. */
export function createManualChunks(userGroups: Record<string, string[]> = {}): (id: string) => string | undefined {
  // User group khai trước nên thắng nhóm mặc định khi cùng package (Object.assign: giá trị sau đè).
  const byPkg = new Map<string, string>();
  for (const [name, pkgs] of Object.entries(DEFAULT_CHUNK_GROUPS)) for (const pkg of pkgs) byPkg.set(pkg, name);
  for (const [name, pkgs] of Object.entries(userGroups)) for (const pkg of pkgs) byPkg.set(pkg, name);
  return (id) => {
    // Lấy segment node_modules CUỐI (pnpm lồng `.pnpm/<pkg>@<ver>/node_modules/<pkg>/`) và bỏ version.
    let pkg: string | undefined;
    for (const m of winPath(id).matchAll(/\/node_modules\/((?:@[^/]+\/)?[^/]+)\//g)) pkg = m[1]!.replace(/@[^/]*$/, '');
    return pkg ? byPkg.get(pkg) : undefined;
  };
}

export async function runBuild({ root, config, host, log }: BuildOptions): Promise<BuildResult> {
  // `config.linkCheck` đã gộp `--no-link-check` qua `loadConfig` (config.ts); không cần tham số riêng ở đây.
  const linkCheckEnabled = config.linkCheck !== false;
  const timings: StageTiming[] = [];
  const timed = async <T>(stage: string, fn: () => Promise<T>): Promise<T> => {
    const t0 = performance.now();
    try { return await fn(); } finally { timings.push({ stage, ms: performance.now() - t0 }); }
  };
  // DM-406: cache nằm ở `.dommief/cache` (KHÔNG nằm trong `.dommief/server`, vì thư mục đó bị emptyOutDir mỗi build).
  const cache = new TransformCache(path.join(root, '.dommief', 'cache'), config.cache);
  // DM-801: thu `texts` mỗi file .md ngay trong lượt transform của build client (đủ 1 lần cho
  // cả build — build ssr dùng chung `dommiefPlugin` nên transform lại trang đã cache sẽ không
  // gọi lại `load()`, chỉ cần gắn collector ở MỖI lần `plugins()` để cả 2 lượt đều ghi được vo cùng Map).
  const textsByFile = new Map<string, import('./markdown/index.js').TextFragment[]>();
  const plugins = () => [
    dommiefPlugin({ root, config, host, cache, collectTexts: (file, texts) => textsByFile.set(file, texts) }),
    ...(host.collectVitePlugins() as never[]),
  ];
  const distDir = path.resolve(root, config.outDir);

  // DM-916: `requireParity` ép đủ bản dịch — fail TRƯỚC khi tốn thời gian build client/SSR.
  // Cảnh báo thường (không ép) đi qua `log.warn` ở đây để người dùng thấy ngay khi build.
  if (config.locales.length > 1) {
    const table = buildRouteTable({ cwd: root, config, hooks: host });
    const warning = table.warnings.find((w) => w.startsWith('Missing translations for '));
    if (warning && config.i18n.requireParity) throw new DommiefError(warning, { code: 'i18n_parity' });
    if (warning) log.warn(warning);
  }

  // (a) client build → outDir/
  const clientOutput = await timed('client', () => build({
    root,
    plugins: plugins(),
    base: config.base,
    build: {
      outDir: distDir,
      emptyOutDir: true,
      ...(config.build.chunking === 'off' ? {} : { rollupOptions: { output: { manualChunks: createManualChunks(config.build.chunkGroups) } } }),
    },
  }));
  // DM-938: liệt kê chunk JS đã phát (tên + KB) để thấy ngay chunk nào phình ra.
  const outputs = Array.isArray(clientOutput) ? clientOutput.flatMap((o) => o.output ?? []) : (clientOutput as { output?: unknown[] }).output ?? [];
  for (const out of outputs as { type: string; fileName: string; code?: string }[]) {
    if (out.type === 'chunk' && out.fileName.endsWith('.js')) log.info(`  chunk ${out.fileName} ${((out.code?.length ?? 0) / 1024).toFixed(1)} KB`);
  }

  // (b) SSR build → .dommief/server/server.mjs.
  // KHÔNG dùng `.dommief` thẳng làm outDir: `emptyOutDir: true` xóa SẠCH thư mục đó trước
  // mỗi build, mà `.dommief/theme/**` (override của user, DM-502) và `.dommief/cache/**`
  // (DM-406) cũng sống trong `.dommief`. Xóa cả hai là mất dữ liệu người dùng mỗi lần build.
  const ssrDir = path.join(root, '.dommief', 'server');
  fs.mkdirSync(ssrDir, { recursive: true });
  await timed('ssr', () => build({
    root,
    plugins: plugins(),
    base: config.base,
    build: {
      outDir: ssrDir,
      emptyOutDir: true,
      ssr: resolveClientFile('entry-server.tsx'),
      rollupOptions: { output: { entryFileNames: 'server.mjs', format: 'esm' } },
    },
  }));

  // (c) SSG: chèn markup vào index.html của Vite (script + css) thay vì ghi markup trần.
  // Phải đọc template TRƯỚC vòng lặp: route "/" ghi đè đúng file này.
  const templatePath = path.join(distDir, 'index.html');
  // Thiếu `<meta viewport>` thì mobile render như desktop 980px (e2e Pixel 7 bắt được) — mặc định chèn
  // cho mọi dự án; người dùng đã tự khai (kể cả giá trị khác) thì giữ nguyên.
  const rawTemplate = fs.readFileSync(templatePath, 'utf8');
  const template = /<meta[^>]+name=["']viewport["']/i.test(rawTemplate)
    ? rawTemplate
    : rawTemplate.replace(/<\/head>/i, '  <meta name="viewport" content="width=device-width, initial-scale=1">\n</head>');
  if (!ROOT_PLACEHOLDER.test(template)) {
    throw new DommiefError('index.html không có <div id="root"></div> để chèn nội dung prerender', { file: templatePath, code: 'ssg_no_root' });
  }
  const serverMod: any = await import(pathToFileURL(path.join(ssrDir, 'server.mjs')).href);
  // CHÚ Ý: đây là `RouteModule[]` (routesModule.ts: {id, path, component, preload}), KHÔNG phải
  // `Route[]` đầy đủ (không có `file`) — đặt tên `routes` theo code cũ, nhưng đừng đọc
  // `r.file` trên nó (luôn `undefined`, đã bắt trực tiếp lúc test link-check thật). File thật
  // nằm ở `site.routes[r.id].file` (sinh bởi siteModule.ts, đầy đủ kiểu `Route`).
  const routes: Route[] = serverMod.routes ?? serverMod.default?.routes ?? [];
  const render: (url: string) => Promise<string> = serverMod.render ?? serverMod.default?.render;
  const site: { routes?: Record<string, { file: string; locale?: string; key?: string; alternates?: Record<string, string> }>; meta?: Record<string, { toc?: TocItem[]; frontmatter?: Record<string, unknown> }> } | undefined = serverMod.site ?? serverMod.default?.site;
  const fileOf = (routeId: string): string => site?.routes?.[routeId]?.file ?? routeId;
  const canonicalHostname: string | undefined = config.sitemap === false ? undefined : config.sitemap.hostname;
  // DM-911: hreflang cần URL tuyệt đối. Thiếu hostname ⇒ cảnh báo MỘT lần, không fail build.
  const hasTranslations = Object.values(site?.routes ?? {}).some((r) => Object.keys(r.alternates ?? {}).length > 1);
  if (!canonicalHostname && hasTranslations) {
    log.warn('i18n: có nhiều locale nhưng thiếu sitemap.hostname — bỏ qua hreflang alternates (cần URL tuyệt đối)');
  }
  let warnedTemplateHreflang = false;
  const escapeAttr = (s: string) => s.replace(/"/g, '&quot;');
  // `<html lang>` theo locale của route (template tĩnh luôn là lang mặc định) — WCAG 3.1.1.
  const defaultLang =
    typeof config.locales === 'object' && Array.isArray(config.locales) ? config.locales[0]?.id : undefined;
  const langOf = (routeId?: string): string | undefined => (routeId ? site?.routes?.[routeId]?.locale : undefined) ?? defaultLang;
  const wrap = (html: string, routePath: string, routeId?: string) => {
    let out = template.replace(ROOT_PLACEHOLDER, () => `<div id="root">${html}</div>`);
    const lang = langOf(routeId);
    if (lang) out = /<html[^>]*\slang=/i.test(out) ? out.replace(/(<html[^>]*\slang=)["'][^"']*["']/i, `$1"${escapeAttr(lang)}"`) : out.replace(/<html(\s|>)/i, `<html lang="${escapeAttr(lang)}"$1`);
    if (canonicalHostname && routePath !== '/404') {
      const href = canonicalUrl(canonicalHostname, config.base, routePath);
      if (!/<link[^>]+rel=["']canonical["']/i.test(out)) {
        out = out.replace(/<\/head>/i, `  <link rel="canonical" href="${escapeAttr(href)}">\n</head>`);
      }
    }
    // DM-911: hreflang cho mọi bản dịch cùng key + x-default trỏ locale đầu tiên (chỉ khi có hostname).
    const alts = routeId ? site?.routes?.[routeId]?.alternates : undefined;
    if (canonicalHostname && routePath !== '/404' && alts && Object.keys(alts).length >= 2) {
      if (/<link[^>]+rel=["']alternate["'][^>]*hreflang=/i.test(out)) {
        if (!warnedTemplateHreflang) {
          warnedTemplateHreflang = true;
          log.warn('i18n_duplicate_hreflang_in_template: index.html đã có <link rel="alternate" hreflang> — không chèn thêm');
        }
      } else {
        const links = config.locales
          .filter((l) => alts[l.id])
          .map((l) => `  <link rel="alternate" hreflang="${escapeAttr(l.id)}" href="${escapeAttr(canonicalUrl(canonicalHostname, config.base, alts[l.id]!))}">`);
        const def = config.locales[0];
        if (def && alts[def.id]) {
          links.push(`  <link rel="alternate" hreflang="x-default" href="${escapeAttr(canonicalUrl(canonicalHostname, config.base, alts[def.id]!))}">`);
        }
        out = out.replace(/<\/head>/i, `${links.join('\n')}\n</head>`);
      }
    }
    return out;
  };
  const plan = planRoutes(routes, config.ssg, log);
  const writePage = (r: Route, html: string) => {
    const targetDir = r.path === '/' ? distDir : path.join(distDir, r.path.replace(/^\//, ''));
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'index.html'), html);
  };
  const linkRefs: ReturnType<typeof collect> = [];
  await timed('prerender', async () => {
    await mapLimit(plan.prerender, config.ssg.concurrency, async (r) => {
      let html: string;
      try {
        html = await render(r.path);
      } catch (e) {
        throw new DommiefError(`prerender ${r.path}: ${formatError(e)}`, { code: 'ssg_render_failed' });
      }
      if (linkCheckEnabled) linkRefs.push(...collect(r.id, html, fileOf(r.id)));
      writePage(r, wrap(html, r.path, r.id));
    });
    for (const r of plan.shell) writePage(r, wrap(template, r.path, r.id));
    // 404.html: route "*" của cùng cây <Routes>
    try {
      fs.writeFileSync(path.join(distDir, '404.html'), wrap(await render('/404'), '/404'));
    } catch (e) {
      log.warn('không render được 404.html: ' + formatError(e));
    }
  });

  if (linkCheckEnabled) {
    await timed('link-check', async () => {
      // route bị `ssg.exclude` không có trong site.meta (prerender bỏ qua) → không khóa anchor check nhầm lỗi (DM-410 ca h).
      const tocByRoute: Record<string, TocItem[]> = {};
      for (const r of plan.prerender) {
        const meta = site?.meta?.[r.id];
        if (meta?.toc) tocByRoute[r.path] = meta.toc;
      }
      const issues = check(linkRefs, { byPath: routesByPath(routes), tocByRoute, base: config.base, outDir: distDir });
      if (issues.length) throw new LinkCheckFailedError(formatIssues(issues));
    });
  }

  // DM-917: `plan.prerender` đến từ RouteModule[] của SSR bundle (chỉ id/path) — thiếu
  // `locale`/`alternates`. Ghép lại Route đầy đủ từ site module cho MỌI emitter (search index
  // theo locale + sitemap xhtml:link). Trước đây search index gom hết vào locale đầu tiên.
  const emitRoutes: Route[] = plan.prerender.map((r) => ({ ...r, ...(site?.routes?.[r.id] as Partial<Route> | undefined) }));

  if (config.search.enabled && config.search.provider === 'local') {
    await timed('search-index', async () => {
      const { buildSearchIndex, INDEX_BUDGET_BYTES_PER_PAGE } = await import('./search.js');
      const res = await buildSearchIndex({
        // RouteModule (SSR) không có `locale` → lấy Route đầy đủ từ site.routes, nếu không mọi trang rơi vào locale mặc định (DM-917).
        routes: emitRoutes,
        loadPageMeta: (r) => ({
          frontmatter: site?.meta?.[r.id]?.frontmatter ?? {},
          toc: site?.meta?.[r.id]?.toc ?? [],
          texts: textsByFile.get(fileOf(r.id)) ?? [],
        }),
        config: { locales: config.locales },
        hooks: host,
      });
      const searchDir = path.join(distDir, 'search-index');
      fs.mkdirSync(searchDir, { recursive: true });
      for (const [localeId, json] of Object.entries(res.locales)) {
        fs.writeFileSync(path.join(searchDir, `${localeId}.json`), JSON.stringify(json));
      }
      for (const [localeId, s] of Object.entries(res.stats)) {
        const kbPerPage = s.pages ? (s.bytes / 1024 / s.pages).toFixed(1) : '0';
        log.info(`search index [${localeId}]: ${s.docs} docs, ${(s.bytes / 1024).toFixed(1)} KB, ${kbPerPage} KB/trang`);
        // DM-805: chỉ cảnh báo, KHÔNG fail build ở v0.1 (tiêu chí #3 — siết lại là việc của DM-1102).
        if (s.bytes > INDEX_BUDGET_BYTES_PER_PAGE * s.pages) {
          log.warn(`search index [${localeId}] vượt ngân sách ${(INDEX_BUDGET_BYTES_PER_PAGE / 1024).toFixed(0)} KB/trang (đang ở ${kbPerPage} KB/trang)`);
        }
      }
    });
  }

  for (const e of emitters) await timed(e.name, async () => { await e.run({ root, config, outDir: distDir, routes: emitRoutes, locales: config.locales, log }); });
  await timed('plugins', () => host.runBuildEnd({ config, outDir: distDir, routes }));

  cache.finish();
  if (config.cache) {
    log.info(cache.summary());
    if (log.verbose) for (const [f, why] of Object.entries(cache.stats.missReasons)) log.info(`  miss ${path.relative(root, f)} (${why})`);
  }
  // DM-409 lát mỏng: bảng timing LUÔN in (tiêu chí spec — không cần `--verbose`; trước đây chỉ
  // in khi verbose, mâu thuẫn trực tiếp với "bảng ~10 dòng, giá trị cao hơn phiền toái").
  log.info(formatTimings(timings));
  log.info('build done');
  return {
    timings: Object.fromEntries(timings.map((t) => [t.stage, t.ms])),
    cacheStats: cache.stats,
  };
}
