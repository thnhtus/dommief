import { describe, expect, it } from 'vitest';
import { createPluginHost, definePlugin, registerPlugin, PluginHookHost } from '../packages/core/src/plugins.ts';
import { DommiefError } from '../packages/core/src/markdown/errors.ts';
import type { Route } from '../packages/core/src/types.ts';

const route = (id: string, path = `/${id}`): Route => ({ id, path, file: `/docs/${id}.md` });

describe('plugins contract (DM-934/936)', () => {
  it('runs hooks in registration order and chains modifyRoutes/modifyConfig', async () => {
    const calls: string[] = [];
    const host = createPluginHost([
      definePlugin({
        name: 'a',
        modifyConfig: (c: any) => ({ ...c, a: true, order: [...(c.order ?? []), 'a'] }),
        modifyRoutes: (routes) => { calls.push('a.routes'); return [...routes, route('a')]; },
        addRemarkPlugins: () => { calls.push('a.remark'); return ['ra']; },
        addRehypePlugins: () => ['ha'],
        addHtmlHeadTags: () => '<meta name="a">',
        onBuildEnd: async () => { calls.push('a.build'); },
      }),
      definePlugin({
        name: 'b',
        modifyConfig: (c: any) => ({ ...c, b: true, order: [...(c.order ?? []), 'b'] }),
        modifyRoutes: (routes) => { calls.push('b.routes'); return routes.filter((r) => r.id !== 'drop'); },
        addRemarkPlugins: () => ['rb'],
        addRehypePlugins: () => ['hb1', 'hb2'],
        addHtmlHeadTags: () => ['<meta name="b1">', '<meta name="b2">'],
        onBuildEnd: () => { calls.push('b.build'); },
      }),
    ]);

    expect(host.applyModifyConfig({ order: [] })).toEqual({ order: ['a', 'b'], a: true, b: true });
    expect(host.applyModifyRoutes([route('drop'), route('keep')]).map((r) => r.id)).toEqual(['keep', 'a']);
    expect(calls).toEqual(['a.routes', 'b.routes']);

    expect(host.collectRemarkPlugins()).toEqual(['ra', 'rb']);
    expect(host.collectRehypePlugins()).toEqual(['ha', 'hb1', 'hb2']);
    expect(host.collectHtmlHeadTags()).toEqual(['<meta name="a">', '<meta name="b1">', '<meta name="b2">']);

    await host.runBuildEnd({ config: {} as any, outDir: '/out', routes: [] });
    expect(calls).toEqual(['a.routes', 'b.routes', 'a.remark', 'a.build', 'b.build']);
  });

  it('setup() can tap hooks and must be synchronous', () => {
    const host = new PluginHookHost();
    registerPlugin(host, definePlugin({
      name: 'setup-plugin',
      setup(h) {
        h.addHtmlHeadTags.tap('setup-plugin', () => '<x>');
      },
    }));
    expect(host.collectHtmlHeadTags()).toEqual(['<x>']);

    expect(() => registerPlugin(new PluginHookHost(), definePlugin({
      name: 'bad',
      setup: async () => {},
    } as any))).toThrow(/setup phải đồng bộ/);
  });

  it('plugin setup error carries plugin name and stable code (DM-936 error context)', () => {
    let caught: unknown;
    try {
      registerPlugin(new PluginHookHost(), definePlugin({
        name: 'bad-plugin',
        setup: async () => {},
      } as any));
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(DommiefError);
    const err = caught as DommiefError;
    expect(err.code).toBe('plugin_setup_async');
    expect(err.message).toContain('bad-plugin');
  });

  it('undefined return keeps previous value; null/empty are ignored for additive hooks', () => {
    const host = createPluginHost([
      definePlugin({ name: 'keep', modifyRoutes: () => undefined, addHtmlHeadTags: () => undefined }),
      definePlugin({ name: 'add', addHtmlHeadTags: () => 'ok' }),
    ]);
    const routes = [route('x')];
    expect(host.applyModifyRoutes(routes)).toEqual(routes);
    expect(host.collectHtmlHeadTags()).toEqual(['ok']);
  });
});

describe('plugin hooks expansion: addVitePlugins / modifySearchDocuments', () => {
  it('collects vite plugins flattened and in registration order', () => {
    const host = createPluginHost([
      definePlugin({ name: 'v1', addVitePlugins: () => ({ name: 'vp1' }) }),
      definePlugin({ name: 'v2', addVitePlugins: () => [{ name: 'vp2' }, [{ name: 'vp3' }]] }),
      definePlugin({ name: 'v3' }),
    ]);
    expect(host.collectVitePlugins()).toEqual([{ name: 'vp1' }, { name: 'vp2' }, { name: 'vp3' }]);
  });

  it('modifySearchDocuments chains and receives the locale', () => {
    const seen: string[] = [];
    const doc = (id: string) => ({
      id, routeId: id, path: `/${id}`, pageTitle: id, sectionTitle: id,
      paraId: 0, value: id, pageKey: id, sectionKey: `${id}::0`,
    });
    const host = createPluginHost([
      definePlugin({
        name: 's1',
        modifySearchDocuments: (docs, ctx) => { seen.push(ctx.locale); return docs.filter((d) => d.id !== 'drop'); },
      }),
      definePlugin({ name: 's2', modifySearchDocuments: (docs) => docs.map((d) => ({ ...d, value: d.value.toUpperCase() })) }),
    ]);
    const out = host.applyModifySearchDocuments([doc('drop'), doc('keep')], { locale: 'vi-VN' });
    expect(seen).toEqual(['vi-VN']);
    expect(out.map((d) => d.value)).toEqual(['KEEP']);
  });

  it('hooks that return undefined keep the previous value', () => {
    const host = createPluginHost([definePlugin({ name: 'noop', modifySearchDocuments: () => undefined })]);
    const docs = [{ id: 'x' }] as never[];
    expect(host.applyModifySearchDocuments(docs, { locale: 'en-US' })).toBe(docs);
    expect(createPluginHost([definePlugin({ name: 'none' })]).collectVitePlugins()).toEqual([]);
  });
});
