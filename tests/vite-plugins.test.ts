import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveConfig } from '../packages/core/src/config.ts';
import { createPluginHost } from '../packages/core/src/plugins.ts';
import { createState } from '../packages/core/src/vite/state.ts';
import { dommiefRoutesPlugin } from '../packages/core/src/vite/routesPlugin.ts';
import { dommiefSitePlugin } from '../packages/core/src/vite/sitePlugin.ts';
import { dommiefSearchIndexPlugin } from '../packages/core/src/vite/searchIndexPlugin.ts';

// Change test-coverage: test trực tiếp Vite plugins bằng `DommiefState` THẬT (config resolve +
// route table thật trên tmp dir), không mock state. `load()` được gọi trực tiếp; dev middleware
// của search-index được gọi qua `configureServer` với fake server (middleware chain).
const roots: string[] = [];
const origCwd = process.cwd();
afterEach(() => { process.chdir(origCwd); while (roots.length) fs.rmSync(roots.pop()!, { recursive: true, force: true }); });

function makeSite(config: Record<string, unknown> = {}, files = ['index.md', 'guide/intro.md']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-vite-'));
  roots.push(root);
  for (const f of files) {
    const p = path.join(root, 'docs', f);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, `# ${f}\n\nNoi dung ${f}.\n`);
  }
  const resolved = resolveConfig({ srcDir: 'docs', ...config }, { cwd: root, env: {} });
  const host = createPluginHost(resolved.plugins ?? []);
  const state = createState(root, () => ({ config: resolved, host }));
  return { root, state, resolved };
}

const loadVirtual = (plugin: any, resolvedId: string) => plugin.load.call({ warn: () => {} }, resolvedId);

describe('vite routesPlugin', () => {
  it('resolves and loads virtual:dommief/routes from the real route table', () => {
    const { state } = makeSite();
    const plugin: any = dommiefRoutesPlugin(state);
    expect(plugin.resolveId('virtual:dommief/routes')).toBe('\0virtual:dommief/routes');
    expect(plugin.resolveId('other')).toBeNull();
    const out = loadVirtual(plugin, '\0virtual:dommief/routes');
    expect(out.code).toContain('index');
    expect(out.code).toContain('guide/intro');
    expect(loadVirtual(plugin, 'different')).toBeNull();
  });

  it('invalidates the table on md create/delete but not on content edits', () => {
    const { state } = makeSite();
    const plugin: any = dommiefRoutesPlugin(state);
    const invalidateModule = vi.fn();
    const send = vi.fn();
    plugin.configureServer({ moduleGraph: { getModuleById: () => ({ id: 'x' }), invalidateModule }, ws: { send } });
    loadVirtual(plugin, '\0virtual:dommief/routes');
    const before = state.getTable();
    plugin.watchChange('/x/guide/new.md', { event: 'create' });
    expect(state.getTable()).not.toBe(before); // resetTable → dựng lại
    expect(send).toHaveBeenCalledWith({ type: 'full-reload' });
    plugin.watchChange('/x/guide/intro.md', { event: 'update' });
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe('vite sitePlugin', () => {
  it('loads virtual:dommief/site with routes, nav, sidebar and the search provider settings', () => {
    const { state } = makeSite({ search: { provider: 'algolia', options: { appId: 'A', apiKey: 'K', index: 'i' } } });
    const plugin: any = dommiefSitePlugin(state);
    const out = loadVirtual(plugin, '\0virtual:dommief/site');
    expect(out.code).toContain('guide/intro');
    expect(out.code).toContain('nav:');
    expect(out.code).toContain('sidebar:');
    expect(out.code).toContain('meta:');
    // Regression: sitePlugin từng chỉ truyền { enabled } → mất provider/options ở runtime thật.
    expect(out.code).toContain('"provider":"algolia"');
    expect(out.code).toContain('"index":"i"');
  });

  it('invalidates only when frontmatter/headings of an md file change', () => {
    const { state, root } = makeSite();
    const plugin: any = dommiefSitePlugin(state);
    const invalidateModule = vi.fn();
    plugin.configureServer({ moduleGraph: { getModuleById: () => ({ id: 'x' }), invalidateModule }, ws: { send: vi.fn() } });
    loadVirtual(plugin, '\0virtual:dommief/site');
    const file = path.join(root, 'docs', 'guide', 'intro.md');
    fs.writeFileSync(file, '# Changed heading\n\nBody.\n');
    plugin.handleHotUpdate({ file });
    expect(invalidateModule).toHaveBeenCalled();
    invalidateModule.mockClear();
    fs.appendFileSync(file, '\nBody changed only.\n');
    plugin.handleHotUpdate({ file });
    expect(invalidateModule).not.toHaveBeenCalled();
  });
});

describe('vite searchIndexPlugin', () => {
  const runMiddleware = async (plugin: any, url: string) => {
    let handler: any;
    const use = (fn: any) => { handler = fn; };
    plugin.configureServer({ middlewares: { use } });
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      body: '',
      setHeader(k: string, v: string) { this.headers[k] = v; },
      end(b?: string) { this.body = b ?? ''; },
    };
    let nextCalled = false;
    await handler({ url }, res, () => { nextCalled = true; });
    return { res, nextCalled };
  };

  it('manifest is empty when search is disabled or uses an external provider', () => {
    const off = makeSite({ search: { enabled: false } });
    const offOut = loadVirtual(dommiefSearchIndexPlugin(off.state), '\0virtual:dommief/search-index');
    expect(offOut.code).toContain('{ locales: {} }');
    const ext = makeSite({ search: { provider: 'meilisearch', options: { host: 'h', apiKey: 'k', index: 'i' } } });
    const extOut = loadVirtual(dommiefSearchIndexPlugin(ext.state), '\0virtual:dommief/search-index');
    expect(extOut.code).toContain('{ locales: {} }');
    const local = makeSite();
    const localOut = loadVirtual(dommiefSearchIndexPlugin(local.state), '\0virtual:dommief/search-index');
    expect(localOut.code).toContain('/search-index/en-US.json');
  });

  it('dev middleware serves the locale index and runs modifySearchDocuments from the plugin host', async () => {
    const filter = (docs: { path: string }[]) => docs.filter((d) => !d.path.startsWith('/guide'));
    const { state } = makeSite({ plugins: [{ modifySearchDocuments: filter }] });
    state.host().modifySearchDocuments.tap('filter', filter as never);
    const plugin: any = dommiefSearchIndexPlugin(state);
    const { res, nextCalled } = await runMiddleware(plugin, '/search-index/en-US.json');
    expect(nextCalled).toBe(false);
    expect(res.headers['Content-Type']).toBe('application/json');
    const index = JSON.parse(res.body);
    expect(index.documentCount).toBeGreaterThan(0);
    const ids = Object.values(index.documentIds as Record<string, string>);
    expect(ids.some((id) => id.startsWith('guide/intro'))).toBe(false); // hook đã lọc
    expect(ids.some((id) => id.startsWith('index'))).toBe(true);
  });

  it('dev middleware ignores unrelated urls and unknown locales', async () => {
    const { state } = makeSite();
    const plugin: any = dommiefSearchIndexPlugin(state);
    expect((await runMiddleware(plugin, '/assets/app.js')).nextCalled).toBe(true);
    expect((await runMiddleware(plugin, '/search-index/xx-YY.json')).nextCalled).toBe(true);
  });
});
