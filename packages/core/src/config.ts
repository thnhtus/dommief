import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfigFromFile } from 'vite';
import { DommiefError } from './markdown/errors.js';
import type { ResolvedLocale, RouteConfig } from './types.js';
import { createPluginHost } from './plugins.js';
import { loadThemeChain, themePluginFiles } from './theme/resolver.js';
import type { DommiefPlugin } from './plugins.js';

export type { ResolvedLocale } from './types.js';

// Subset of CONFIG §1 needed by Phase 2 (DM-201). DM-901 extends it without restructuring.
const LocaleInputSchema = z.object({
  id: z.string().min(1).refine(
    (s) => { try { Intl.getCanonicalLocales(s); return true; } catch { return false; } },
    'phải là mã locale BCP 47 (vd "en-US", "vi-VN"; không dùng "_")',
  ),
  name: z.string().optional(),
  base: z.string().startsWith('/', 'phải bắt đầu bằng "/"').optional(),
  suffix: z.string().optional(),
});

export const ConfigSchema = z
  .object({
    title: z.string().default('Dommief'),
    description: z.string().optional(),
    base: z.string().startsWith('/', 'phải bắt đầu bằng "/" (URL tuyệt đối không được hỗ trợ)').default('/'),
    outDir: z.string().default('dist'),
    srcDir: z.string().default('docs'),
    /** Khi `library`, tự động quét `src/` để hỗ trợ atom routing cho component library. */
    preset: z.enum(['docs', 'library']).default('docs'),
    library: z.object({
      demoDir: z.string().default('demo'),
      importName: z.string().optional(),
      api: z.enum(['off', 'auto']).default('off'),
    }).default({ demoDir: 'demo', api: 'off' }),
    docDirs: z.array(z.union([z.string(), z.object({ dir: z.string(), prefix: z.string().optional() })])).optional(),
    forceKebabCase: z.boolean().default(true),
    locales: z.array(LocaleInputSchema).default([{ id: 'en-US', name: 'English' }]),
    themeConfig: z.record(z.string(), z.unknown()).default({}),
    theme: z.string().default('dommief-theme-default'),
    ssg: z
      .object({
        concurrency: z.number().int().positive().default(4),
        /** Route không prerender nhưng VẪN phát shell (REVIEW §1 #17). Pattern: path chính xác hoặc `/prefix/*`. */
        exclude: z.array(z.string()).default([]),
        /** Route không phát file nào. */
        noEmit: z.array(z.string()).default([]),
      })
      .default({ concurrency: 4, exclude: [], noEmit: [] }),
    /** Cache transform md theo content-hash (DM-406). `--no-cache` tắt. */
    cache: z.boolean().default(true),
    /** Kiểm link nội bộ chết lúc build (DM-410). `--no-link-check` tắt. */
    linkCheck: z.boolean().default(true),
    dev: z.object({ port: z.number().int().positive().default(5173) }).default({ port: 5173 }),
    /** sitemap.xml + robots.txt (DM-708, CONFIG §1.5). `false` (mặc định) = không phát; khai
     * object thì `hostname` BẮT BUỘC (không đoán domain). */
    sitemap: z
      .union([z.literal(false), z.object({ hostname: z.string().url(), exclude: z.array(z.string()).default([]) })])
      .default(false),
    /** Ghi `robots.txt` trỏ tới sitemap. Mặc định: true nếu có sitemap, ngược lại false. */
    robots: z.boolean().optional(),
    /** Shiki lúc build + số dòng (CONFIG §1, DM-706). `shiki: false` = code thô. */
    markdown: z
      .object({
        shiki: z.union([z.literal(false), z.object({ themes: z.object({ light: z.string(), dark: z.string() }) })]).default({ themes: { light: 'github-light', dark: 'github-dark' } }),
        lineNumbers: z.boolean().default(false),
      })
      .default({ shiki: { themes: { light: 'github-light', dark: 'github-dark' } }, lineNumbers: false }),
    /** Tách vendor chunk ở client build (DM-938). `'off'` = một entry chunk như cũ. */
    build: z
      .object({
        chunking: z.enum(['off', 'vendor']).default('vendor'),
        /** package name (node_modules/<pkg>/) → tên chunk; đè lên nhóm mặc định react/router/search. */
        chunkGroups: z.record(z.string(), z.array(z.string())).default({}),
      })
      .default({ chunking: 'vendor', chunkGroups: {} }),
    /** Search index (DM-801). */
    search: z
      .object({
        enabled: z.boolean().default(true),
        /** Provider search phía client: `local` (MiniSearch mặc định) hoặc provider ngoài (Algolia/Meilisearch) do theme/plugin cung cấp qua runtime. */
        provider: z.enum(['local', 'algolia', 'meilisearch']).default('local'),
        /** Cấu hình provider ngoài (public key/index name) — không chứa secret; admin key chỉ dùng khi upload index ở deploy. */
        options: z.record(z.string(), z.string()).default({}),
      })
      .default({ enabled: true, provider: 'local', options: {} }),
    /** DM-916: cảnh báo/ép buộc đủ bản dịch cho mọi key đã dịch một phần. */
    i18n: z
      .object({
        requireParity: z.boolean().default(false),
        allowSingleLocale: z.array(z.string()).default([]),
        /** Redirect lần đầu theo `navigator.languages` khi visitor chưa tự chọn ngôn ngữ. Opt-in. */
        acceptLanguageRedirect: z.boolean().default(false),
        /** Map slug → slug đã dịch theo locale id, ghép vào routePath trước khi ghép base/suffix (URL mỗi locale khác nhau, canonical/hreflang theo route alternates). Opt-in. */
        slugTranslations: z.record(z.string(), z.record(z.string(), z.string())).default({}),
      })
      .default({ requireParity: false, allowSingleLocale: [], acceptLanguageRedirect: false, slugTranslations: {} }),
    /** Redirect map: `{ '/old': '/new' }` (path tương đối base). Phát HTML redirect lúc build và redirect phía client ở dev. */
    redirects: z
      .record(z.string(), z.string())
      .default({})
      .superRefine((map, ctx) => {
        for (const [from, to] of Object.entries(map)) {
          if (!from.startsWith('/') || !to.startsWith('/')) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `redirects "${from}" → "${to}" phải bắt đầu bằng "/"` });
          }
          if (from.includes('*') && !from.endsWith('/*')) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `redirects "${from}": "*" chỉ được ở cuối dạng "/prefix/*"` });
          }
          if (from === '/*') {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `redirects "${from}": prefix rỗng không được phép` });
          }
          if (to.includes('*')) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `redirects "${from}": đích "${to}" không được chứa "*"` });
          }
          if (trimSlash(from) === trimSlash(to)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `redirects "${from}" trỏ về chính nó` });
          }
        }
      }),
    plugins: z.array(z.any()).default([]),
  })
  .strict();

/** What the user writes in dommief.config.ts (input type: optional fields, locale union fields). */
export type UserConfig = z.input<typeof ConfigSchema>;

export interface ResolvedConfig extends RouteConfig {
  /** Absolute cwd the config was resolved against. */
  root: string;
  title: string;
  description?: string;
  base: string;
  outDir: string;
  themeConfig: Record<string, unknown>;
  theme: string;
  /** DM-921: block cấu hình cho preset `library` (manifest + auto API + alias). */
  library: { demoDir: string; importName?: string | undefined; api: 'off' | 'auto' };
  ssg: { concurrency: number; exclude: string[]; noEmit: string[] };
  cache: boolean;
  linkCheck: boolean;
  dev: { port: number };
  sitemap: false | { hostname: string; exclude: string[] };
  robots: boolean;
  search: {
    enabled: boolean;
    provider: 'local' | 'algolia' | 'meilisearch';
    options: Record<string, string>;
  };
  i18n: { requireParity: boolean; allowSingleLocale: string[]; acceptLanguageRedirect: boolean; slugTranslations: Record<string, Record<string, string>> };
  /** DM-redirects: map path nguồn → path đích (đã normalize bỏ `/` cuối). */
  redirects: Record<string, string>;
  markdown: { shiki: false | { themes: { light: string; dark: string } }; lineNumbers: boolean };
  build: { chunking: 'off' | 'vendor'; chunkGroups: Record<string, string[]> };
  plugins?: DommiefPlugin[];
  /** Plugin load từ `plugin.ts` của theme trong chain (local → package → fallback), xem loadThemePlugins. */
  themePlugins: unknown[];
}

export interface ResolveOptions {
  cwd: string;
  cli?: { base?: string | undefined; outDir?: string | undefined; cache?: boolean | undefined; linkCheck?: boolean | undefined };
  env?: Record<string, string | undefined>;
  /** Path of the loaded config file; only used to name the source in errors. */
  configFile?: string | undefined;
}

export function defineConfig(config: UserConfig): UserConfig {
  return config;
}

const CONFIG_FILES = ['dommief.config.ts', 'dommief.config.mts', 'dommief.config.js', 'dommief.config.mjs'];

export async function loadConfigFile(opts: { cwd: string; configPath?: string }): Promise<{ path: string; config: UserConfig } | null> {
  let file: string | undefined;
  if (opts.configPath) {
    file = path.resolve(opts.cwd, opts.configPath);
    if (!fs.existsSync(file)) throw new DommiefError(`không tìm thấy file config: ${file}`, { code: 'config_not_found', file });
  } else {
    file = CONFIG_FILES.map((f) => path.join(opts.cwd, f)).find((p) => fs.existsSync(p));
    if (!file) return null;
  }
  const loaded = await loadConfigFromFile({ command: 'serve', mode: 'development' }, file, opts.cwd, 'silent');
  if (!loaded) return null;
  return { path: loaded.path, config: loaded.config as UserConfig };
}

export function normalizeBase(base: string): string {
  return base.endsWith('/') ? base : base + '/';
}

export function resolveConfig(userConfig: UserConfig, opts: ResolveOptions): ResolvedConfig {
  const fileLabel = opts.configFile ? path.basename(opts.configFile) : 'dommief.config';
  const sources: Record<string, string> = {};
  for (const k of Object.keys(userConfig ?? {})) sources[k] = fileLabel;

  // ponytail: shallow merge is exact while CLI/env only set top-level scalars (base, outDir).
  // DM-901 adds sitemap.hostname / ssg.concurrency → switch to deep merge (objects deep, arrays replace).
  let merged: Record<string, unknown> = { ...userConfig };
  const layer = (key: string, value: string | undefined, source: string) => {
    if (value === undefined || value === '') return;
    merged[key] = value;
    sources[key] = source;
  };
  // cac: `--no-cache` ⇒ cache === false. Chỉ `false` mới ghi đè; undefined/true giữ giá trị file.
  if (opts.cli?.cache === false) { merged.cache = false; sources.cache = '--no-cache'; }
  if (opts.cli?.linkCheck === false) { merged.linkCheck = false; sources.linkCheck = '--no-link-check'; }
  layer('base', opts.cli?.base, '--base');
  layer('outDir', opts.cli?.outDir, '--out-dir');
  layer('base', opts.env?.DOMMIEF_BASE, 'DOMMIEF_BASE'); // env beats CLI (CONFIG §3.1) — on purpose
  layer('outDir', opts.env?.DOMMIEF_OUT_DIR, 'DOMMIEF_OUT_DIR');

  const fail = (keyPath: (string | number)[], message: string): never => {
    const top = String(keyPath[0] ?? '');
    const value = keyPath.reduce<unknown>((v, k) => (v as Record<string | number, unknown> | undefined)?.[k], merged);
    const shown = value === undefined ? '(thiếu)' : JSON.stringify(value);
    throw new DommiefError(
      `cấu hình không hợp lệ\n  ${formatKeyPath(keyPath)}  ${shown}\n    ${message}\n    (nguồn: ${sources[top] ?? 'default'})`,
      { code: 'config_invalid' },
    );
  };

  const pluginHost = createPluginHost(Array.isArray(merged.plugins) ? merged.plugins : []);
  const modified = pluginHost.applyModifyConfig(merged);
  if (modified && typeof modified === 'object') merged = { ...merged, ...(modified as Record<string, unknown>) };

  const parsed = ConfigSchema.safeParse(merged);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    if (issue.code === 'unrecognized_keys') {
      const key = issue.keys[0]!;
      const hint = suggestKey(key);
      fail([key], `key không được hỗ trợ${hint ? `; bạn muốn nói "${hint}"?` : ''}`);
    }
    fail(issue.path as (string | number)[], issue.message);
  }
  const c = parsed.data!;
  if (c.preset === 'docs' && userConfig.library !== undefined) {
    console.warn('library.* chỉ có hiệu lực khi preset là "library"; cấu hình sẽ được bỏ qua');
  }

  const locales = resolveLocales(c.locales, fail);
  const config: ResolvedConfig = {
    root: opts.cwd,
    title: c.title,
    base: normalizeBase(c.base),
    outDir: c.outDir,
    srcDir: c.srcDir,
    docDirs: (c.docDirs ?? [c.srcDir]).map((d) =>
      typeof d === 'string' ? { dir: d } : { dir: d.dir, ...(d.prefix === undefined ? {} : { prefix: d.prefix }) },
    ),
    forceKebabCase: c.forceKebabCase,
    preset: c.preset,
    library: c.library,
    locales,
    themeConfig: c.themeConfig,
    theme: c.theme,
    ssg: c.ssg,
    cache: c.cache,
    linkCheck: c.linkCheck,
    dev: c.dev,
    sitemap: c.sitemap,
    robots: c.robots ?? c.sitemap !== false,
    search: c.search,
    i18n: c.i18n,
    redirects: normalizeRedirects(c.redirects),
    markdown: c.markdown,
    build: c.build,
    plugins: (c.plugins ?? []) as DommiefPlugin[],
  themePlugins: [],
  };
  if (c.description !== undefined) config.description = c.description;
  return config;
}

/** Load file at `root` + resolve with process env (and optional CLI flags). */
/**
 * Import `plugin.ts` của từng theme trong chain bằng Vite (file có thể là TS), theo thứ tự ưu tiên.
 * Lỗi import → DommiefError `theme_plugin_failed` kèm tên theme + file, không để lỗi thô của Node.
 */
export async function loadThemePlugins(root: string, config: Pick<ResolvedConfig, 'theme'>): Promise<unknown[]> {
  const files = themePluginFiles(loadThemeChain(root, config));
  const out: unknown[] = [];
  for (const { theme, file } of files) {
    try {
      const loaded = await loadConfigFromFile({ command: 'serve', mode: 'development' }, file, root, 'silent');
      out.push(loaded?.config);
    } catch (e) {
      throw new DommiefError(`theme "${theme}" plugin lỗi: ${(e as Error).message}`, { code: 'theme_plugin_failed', file });
    }
  }
  return out;
}

export async function loadConfig(root: string, cli?: ResolveOptions['cli']): Promise<ResolvedConfig> {
  const file = await loadConfigFile({ cwd: root });
  const config = resolveConfig(file?.config ?? {}, { cwd: root, env: process.env, configFile: file?.path, ...(cli ? { cli } : {}) });
  // Theme plugin (DM-933): chạy trong Node sau khi theme đã resolve, cùng host với config.plugins.
  // `load` cần Vite để import file .ts của theme, nên chỉ chạy ở đây (async), không trong resolveConfig.
  const themePlugins = await loadThemePlugins(root, { theme: config.theme });
  if (themePlugins.length) config.themePlugins = themePlugins;
  return config;
}

function resolveLocales(
  input: z.output<typeof LocaleInputSchema>[],
  fail: (keyPath: (string | number)[], message: string) => never,
): ResolvedLocale[] {
  // Mode is decided by locales[0] (CONFIG §1.2.1: base and suffix modes are mutually exclusive).
  const suffixMode = input[0]?.suffix !== undefined;
  const seen = new Set<string>();
  return input.map((l, i) => {
    if (seen.has(l.id)) fail(['locales', i, 'id'], `id "${l.id}" bị trùng`);
    seen.add(l.id);
    const name = l.name ?? l.id;
    if (suffixMode) {
      if (l.base !== undefined || l.suffix === undefined) {
        fail(['locales', i], 'không trộn "base" và "suffix": locales[0] dùng chế độ suffix nên mọi locale phải khai "suffix" và không khai "base"');
      }
      return { id: l.id, name, base: '/', suffix: l.suffix! };
    }
    if (l.suffix !== undefined) {
      fail(['locales', i], 'không trộn "base" và "suffix": locales[0] dùng chế độ base nên không locale nào được khai "suffix"');
    }
    const base = normalizeBase(l.base ?? (i === 0 ? '/' : `/${l.id}/`));
    if (i > 0 && base === '/') {
      fail(['locales', i, 'base'], `chỉ locale đầu tiên được dùng base "/". Đưa "${l.id}" lên đầu mảng hoặc đổi base.`);
    }
    return { id: l.id, name, base, suffix: '' };
  });
}

/** Bỏ `/` cuối (trừ `/`) để so khớp ổn định với `stripBase(...)` của client. */
function normalizeRedirects(map: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [from, to] of Object.entries(map)) {
    out[trimSlash(from)] = trimSlash(to);
  }
  return out;
}

function trimSlash(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, '') || '/' : p;
}

function formatKeyPath(keyPath: (string | number)[]): string {
  return keyPath.map((k, i) => (typeof k === 'number' ? `[${k}]` : i === 0 ? k : `.${k}`)).join('');
}

function suggestKey(key: string): string | undefined {
  let best: string | undefined;
  let bestDist = 3; // only suggest within edit distance ≤ 2
  for (const known of Object.keys(ConfigSchema.shape)) {
    const d = editDistance(key, known);
    if (d < bestDist) [best, bestDist] = [known, d];
  }
  return best;
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length]!;
}
