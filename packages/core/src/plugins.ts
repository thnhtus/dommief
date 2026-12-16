import type { Route } from './types.js';
import { DommiefError } from './markdown/errors.js';
import type { ResolvedConfig } from './config.js';
import type { SearchDocument } from './search.js';
import type { ApiExtractor } from './markdown/extractors/types.js';

export interface SearchDocumentsContext {
  locale: string;
}

export interface BuildEndContext {
  config: ResolvedConfig;
  outDir: string;
  routes?: Route[];
}

export type DommiefPluginObject = {
  name?: string;
  /** Đồng bộ: hook phải được `tap` xong trước khi hàm trả về. */
  setup?: (hooks: PluginHookHost) => void;
  modifyConfig?: (config: unknown) => unknown;
  modifyRoutes?: (routes: Route[]) => Route[] | void;
  /** Thêm Vite plugin cho cả build client và SSR (ví dụ MDX, virtual module riêng). */
  addVitePlugins?: () => unknown | unknown[];
  /** Sửa danh sách document của search index trước khi index (mỗi locale một lần). */
  modifySearchDocuments?: (docs: SearchDocument[], ctx: SearchDocumentsContext) => SearchDocument[] | void;
  /** Đóng góp bộ trích xuất metadata component (vd Vue SFC) cho `<API>`; additive, optional. */
  addApiExtractors?: () => ApiExtractor | ApiExtractor[] | void;
  addRemarkPlugins?: () => unknown | unknown[];
  addRehypePlugins?: () => unknown | unknown[];
  addHtmlHeadTags?: () => string | string[] | void;
  onBuildEnd?: (ctx: BuildEndContext) => void | Promise<void>;
};

export type PluginSetup = (hooks: PluginHookHost) => void;
export type DommiefPlugin = DommiefPluginObject | PluginSetup;

export class Hook<TArg = unknown, TResult = unknown> {
  name: string;
  constructor(name = '') { this.name = name; }
  taps: { name: string; fn: (arg: TArg) => TResult | void | Promise<TResult | void> }[] = [];
  tap(name: string, fn: (arg: TArg) => TResult | void | Promise<TResult | void>) {
    this.taps.push({ name, fn });
  }
  call(arg: TArg): TArg {
    let value: any = arg;
    for (const t of this.taps) {
      const r = (t.fn as any)(value);
      if (r !== undefined) value = r;
    }
    return value as TArg;
  }
  async callAsync(arg: TArg): Promise<TArg> {
    let value: any = arg;
    for (const t of this.taps) {
      const r = await (t.fn as any)(value);
      if (r !== undefined) value = r;
    }
    return value as TArg;
  }
}

export class PluginHookHost {
  modifyConfig = new Hook<unknown, unknown>('modifyConfig' as any);
  modifyRoutes = new Hook<Route[], Route[]>('modifyRoutes' as any);
  addVitePlugins = new Hook<void, unknown[]>('addVitePlugins' as any);
  modifySearchDocuments = new Hook<{ docs: SearchDocument[]; ctx: SearchDocumentsContext }, SearchDocument[]>('modifySearchDocuments' as any);
  apiExtractors = new Hook<void, unknown>('addApiExtractors' as any);
  addRemarkPlugins = new Hook<void, unknown[]>('addRemarkPlugins' as any);
  addRehypePlugins = new Hook<void, unknown[]>('addRehypePlugins' as any);
  addHtmlHeadTags = new Hook<void, string | string[]>('addHtmlHeadTags' as any);
  onBuildEnd = new Hook<BuildEndContext, void>('onBuildEnd' as any);

  applyModifyConfig(config: unknown): Record<string, unknown> {
    return this.modifyConfig.call(config) as Record<string, unknown>;
  }
  applyModifyRoutes(routes: Route[]): Route[] {
    const r = this.modifyRoutes.call(routes);
    return (r as Route[]) ?? routes;
  }
  /** Vite plugin do plugin khai báo; flatten mảng, bỏ giá trị rỗng. */
  collectVitePlugins(): unknown[] {
    const out: unknown[] = [];
    for (const t of this.addVitePlugins.taps) {
      const r = (t.fn as any)();
      if (Array.isArray(r)) out.push(...r.flat());
      else if (r !== undefined && r !== null) out.push(r);
    }
    return out;
  }
  /** Chạy hook modifySearchDocuments theo thứ tự đăng ký; `undefined` giữ danh sách trước. */
  applyModifySearchDocuments(docs: SearchDocument[], ctx: SearchDocumentsContext): SearchDocument[] {
    let value = docs;
    for (const t of this.modifySearchDocuments.taps) {
      const r = (t.fn as any)(value, ctx);
      if (r !== undefined) value = r as SearchDocument[];
    }
    return value;
  }
  /** Extractor do plugin đóng góp; flatten mảng, bỏ giá trị rỗng. Built-in extractors do registry tự thêm. */
  applyApiExtractors(): ApiExtractor[] {
    const out: ApiExtractor[] = [];
    for (const t of this.apiExtractors.taps) {
      const r = (t.fn as any)();
      if (Array.isArray(r)) out.push(...r.flat());
      else if (r) out.push(r as ApiExtractor);
    }
    return out;
  }
  collectRemarkPlugins(): unknown[] {
    const out: unknown[] = [];
    for (const t of this.addRemarkPlugins.taps) {
      const r = (t.fn as any)();
      if (Array.isArray(r)) out.push(...r);
      else if (r !== undefined && r !== null) out.push(r);
    }
    return out;
  }
  collectRehypePlugins(): unknown[] {
    const out: unknown[] = [];
    for (const t of this.addRehypePlugins.taps) {
      const r = (t.fn as any)();
      if (Array.isArray(r)) out.push(...r);
      else if (r !== undefined && r !== null) out.push(r);
    }
    return out;
  }
  collectHtmlHeadTags(): string[] {
    const out: string[] = [];
    for (const t of this.addHtmlHeadTags.taps) {
      const r = (t.fn as any)();
      if (Array.isArray(r)) out.push(...r.map(String));
      else if (r !== undefined && r !== null) out.push(String(r));
    }
    return out;
  }
  async runBuildEnd(ctx: BuildEndContext): Promise<void> {
    for (const t of this.onBuildEnd.taps) {
      await (t.fn as any)(ctx);
    }
  }
}

function assertSync(result: unknown, name: string): void {
  if (result && typeof (result as { then?: unknown }).then === 'function') {
    throw new DommiefError(`plugin "${name}": setup phải đồng bộ — hook tap sau \`await\` sẽ không bao giờ chạy`, { code: 'plugin_setup_async' });
  }
}

export function registerPlugin(host: PluginHookHost, plugin: DommiefPlugin | null | undefined): void {
  if (!plugin) return;
  if (typeof plugin === 'function') {
    assertSync((plugin as PluginSetup)(host), plugin.name || 'plugin');
    return;
  }
  const p = plugin as DommiefPluginObject;
  const name = p.name ?? 'plugin';
  if (typeof p.setup === 'function') assertSync(p.setup(host), name); // không return: setup + hook khai báo cùng tồn tại
  if (typeof p.modifyConfig === 'function') host.modifyConfig.tap(name, p.modifyConfig as any);
  if (typeof p.modifyRoutes === 'function') host.modifyRoutes.tap(name, p.modifyRoutes as any);
  if (typeof p.addRemarkPlugins === 'function') host.addRemarkPlugins.tap(name, p.addRemarkPlugins as any);
  if (typeof p.addVitePlugins === 'function') host.addVitePlugins.tap(name, p.addVitePlugins as any);
  if (typeof p.modifySearchDocuments === 'function') host.modifySearchDocuments.tap(name, p.modifySearchDocuments as any);
  if (typeof p.addApiExtractors === 'function') host.apiExtractors.tap(name, p.addApiExtractors as any);
  if (typeof p.addRehypePlugins === 'function') host.addRehypePlugins.tap(name, p.addRehypePlugins as any);
  if (typeof p.addHtmlHeadTags === 'function') host.addHtmlHeadTags.tap(name, p.addHtmlHeadTags as any);
  if (typeof p.onBuildEnd === 'function') host.onBuildEnd.tap(name, p.onBuildEnd as any);
}

export function createPluginHost(plugins: unknown[] = []): PluginHookHost {
  const host = new PluginHookHost();
  for (const p of plugins ?? []) registerPlugin(host, p as DommiefPlugin);
  return host;
}

export function definePlugin(plugin: DommiefPlugin): DommiefPlugin {
  return plugin;
}
