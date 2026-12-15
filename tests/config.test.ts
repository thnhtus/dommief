import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { defineConfig, loadConfigFile, resolveConfig, type UserConfig } from '../packages/core/src/config.ts';
import { DommiefError } from '../packages/core/src/markdown/errors.ts';

const cwd = '/tmp/dommief-config-test';
const resolve = (c: UserConfig, o: Partial<Parameters<typeof resolveConfig>[1]> = {}) => resolveConfig(c, { cwd, ...o });
const fail = (fn: () => unknown): DommiefError => {
  try { fn(); } catch (e) { expect(e).toBeInstanceOf(DommiefError); return e as DommiefError; }
  throw new Error('expected config_invalid');
};

describe('resolveConfig', () => {
  it('(a) defaults without a config file', () => {
    const c = resolve({});
    expect(c).toMatchObject({ base: '/', srcDir: 'docs', docDirs: [{ dir: 'docs' }], outDir: 'dist', forceKebabCase: true, root: cwd });
  });

  it('(b) base "sub" → config_invalid naming base and value', () => {
    const e = fail(() => resolve({ base: 'sub' }));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('base');
    expect(e.message).toContain("sub");
  });

  it('(c) base normalization is idempotent', () => {
    expect(resolve({ base: '/sub' }).base).toBe('/sub/');
    expect(resolve({ base: resolve({ base: '/sub' }).base }).base).toBe('/sub/');
    expect(resolve({ base: '/' }).base).toBe('/');
  });

  it('(d) srcDir → docDirs; explicit docDirs wins', () => {
    expect(resolve({ srcDir: 'content' }).docDirs).toEqual([{ dir: 'content' }]);
    expect(resolve({ srcDir: 'content', docDirs: ['a', { dir: 'b' }] }).docDirs).toEqual([{ dir: 'a' }, { dir: 'b' }]);
  });

  it('(e) locales resolve to full base + suffix', () => {
    const { locales } = resolve({ locales: [{ id: 'vi-VN', name: 'Tiếng Việt' }, { id: 'en-US', name: 'English', base: '/en/' }] });
    expect(locales).toEqual([
      { id: 'vi-VN', name: 'Tiếng Việt', base: '/', suffix: '' },
      { id: 'en-US', name: 'English', base: '/en/', suffix: '' },
    ]);
  });

  it('(f) second locale base "/" → error key locales[1].base', () => {
    const e = fail(() => resolve({ locales: [{ id: 'aa', name: 'A' }, { id: 'bb', name: 'B', base: '/' }] }));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('locales[1].base');
  });

  it('(g) mixing base and suffix → error key locales[1]', () => {
    const e = fail(() => resolve({ locales: [{ id: 'aa', name: 'A', base: '/' }, { id: 'bb', name: 'B', suffix: '.b' }] }));
    expect(e.message).toContain('locales[1]');
    expect(e.message).toContain('suffix');
  });

  it('(h) precedence default < file < CLI < env (env wins)', () => {
    const file = { base: '/file/' };
    const cli = { base: '/cli/' };
    const env = { DOMMIEF_BASE: '/env/' };
    expect(resolve(file, { cli, env }).base).toBe('/env/');
    expect(resolve(file, { cli }).base).toBe('/cli/');
    expect(resolve(file).base).toBe('/file/');
  });

  it('(i) unknown key titel → strict error with suggestion', () => {
    const e = fail(() => resolve({ titel: 'x' } as unknown as UserConfig));
    expect(e.message).toContain('titel');
    expect(e.message).toContain('"title"');
  });
});

describe('locale id (#15)', () => {
  it('"zh_CN" → config_invalid thay vì RangeError ở bước route', () => {
    const e = fail(() => resolve({ locales: [{ id: 'zh_CN', name: 'x' }] }));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('locales[0].id');
  });
});

describe('build.chunking', () => {
  it('mặc định vendor + chunkGroups rỗng; giá trị lạ -> config_invalid', () => {
    expect(resolve({}).build).toEqual({ chunking: 'vendor', chunkGroups: {} });
    expect(resolve({ build: { chunking: 'off', chunkGroups: { heavy: ['minisearch'] } } }).build).toEqual({ chunking: 'off', chunkGroups: { heavy: ['minisearch'] } });
    const e = fail(() => resolve({ build: { chunking: 'nope' } } as never));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('build.chunking');
  });
});

describe('loadConfigFile', () => {
  it('loads the real fixture through Vite and resolves title', async () => {
    const dir = join(fileURLToPath(new URL('.', import.meta.url)), 'fixtures/config-project');
    const file = await loadConfigFile({ cwd: dir });
    expect(file).not.toBeNull();
    const c = resolveConfig(file!.config, { cwd: dir, configFile: file!.path });
    expect(c.title).toBe('Fixture Site');
    expect(c.base).toBe('/fixture/');
  });
});

describe('defineConfig types', () => {
  it('accepts suffix locales and rejects non-string id (checked by tsc)', () => {
    expect(defineConfig({ locales: [{ id: 'en-US', name: 'English', suffix: '' }] }).locales).toHaveLength(1);
    // @ts-expect-error id must be a string
    defineConfig({ locales: [{ id: 1 }] });
  });
});

describe('library preset config (DM-921)', () => {
  it('defaults library block khi không khai báo', () => {
    expect(resolve({}).library).toEqual({ demoDir: 'demo', api: 'off' });
  });

  it('giữ giá trị library hợp lệ dưới preset library', () => {
    const c = resolve({ preset: 'library', library: { demoDir: 'examples', importName: 'acme-ui', api: 'auto' } });
    expect(c.preset).toBe('library');
    expect(c.library).toEqual({ demoDir: 'examples', importName: 'acme-ui', api: 'auto' });
  });

  it('library.* dưới preset docs chỉ warning, không fail', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const c = resolve({ library: { api: 'auto' } });
      expect(c.library.api).toBe('auto');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('preset'));
    } finally {
      warn.mockRestore();
    }
  });
});

describe('redirects config', () => {
  it('defaults to an empty map', () => {
    expect(resolve({}).redirects).toEqual({});
  });

  it('normalizes trailing slashes on both sides', () => {
    expect(resolve({ redirects: { '/old/': '/new/' } }).redirects).toEqual({ '/old': '/new' });
    expect(resolve({ redirects: { '/old': '/new' } }).redirects).toEqual({ '/old': '/new' });
  });

  it('rejects non-absolute paths with config_invalid', () => {
    const e = fail(() => resolve({ redirects: { old: '/new' } }));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('redirects');
  });

  it('rejects self-referencing redirect', () => {
    const e = fail(() => resolve({ redirects: { '/a': '/a/' } }));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('chính nó');
  });

  it('accepts a trailing /* prefix key and normalizes it', () => {
    expect(resolve({ redirects: { '/old/*': '/new' } }).redirects).toEqual({ '/old/*': '/new' });
  });

  it('rejects a * that is not a trailing prefix marker', () => {
    const e = fail(() => resolve({ redirects: { '/old/*/x': '/new' } }));
    expect(e.code).toBe('config_invalid');
    expect(e.message).toContain('/prefix/*');
  });

  it('rejects an empty prefix and a * in the target', () => {
    expect(fail(() => resolve({ redirects: { '/*': '/new' } })).message).toContain('prefix rỗng');
    expect(fail(() => resolve({ redirects: { '/old/*': '/new/*' } })).message).toContain('không được chứa');
  });
});

describe('search provider config', () => {
  it('defaults to the local provider with no options', () => {
    expect(resolve({}).search).toEqual({ enabled: true, provider: 'local', options: {} });
  });

  it('accepts an external provider with public options', () => {
    const s = resolve({ search: { provider: 'algolia', options: { appId: 'APP', apiKey: 'SEARCH_KEY', index: 'docs' } } }).search;
    expect(s.provider).toBe('algolia');
    expect(s.options.index).toBe('docs');
  });

  it('rejects an unknown provider', () => {
    const e = fail(() => resolve({ search: { provider: 'nope' as never } }));
    expect(e.code).toBe('config_invalid');
  });
});
