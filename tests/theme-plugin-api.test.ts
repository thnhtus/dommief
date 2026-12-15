import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadConfig, loadThemePlugins } from '../packages/core/src/config.ts';
import { loadThemeChain, themePluginFiles } from '../packages/core/src/theme/resolver.ts';

// OpenSpec change theme-plugin-api (DM-933): `plugin.ts` của theme được load theo thứ tự ưu tiên
// và chạy qua cùng plugin host với config.plugins.
const work = path.join(process.cwd(), 'tests/fixtures/.work/theme-plugin-api');

function makeTheme(name: string, pluginSource: string): string {
  const dir = path.join(work, name);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const layout of ['GlobalLayout', 'DocLayout', 'DemoLayout']) {
    fs.mkdirSync(path.join(dir, 'layouts'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'layouts', `${layout}.tsx`), `export const ${layout} = () => null;\n`);
  }
  fs.mkdirSync(path.join(dir, 'slots'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'slots', 'Navbar.tsx'), 'export default () => null;\n');
  fs.writeFileSync(path.join(dir, 'index.ts'), "export const marker = 'theme';\n");
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name, version: '0.0.0', exports: { '.': './index.ts' } }));
  fs.writeFileSync(path.join(dir, 'plugin.ts'), pluginSource);
  return dir;
}

const site = path.join(work, 'site');
afterAll(() => fs.rmSync(work, { recursive: true, force: true }));

// Mỗi test dựng theme riêng trong thư mục riêng của nó và xoá work của test trước trước khi dựng.
function freshSite() {
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
}

function setup(themeDir: string, pluginSource: string | null) {
  fs.rmSync(site, { recursive: true, force: true });
  fs.mkdirSync(path.join(site, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(site, 'docs', 'index.md'), '# Home\n');
  if (pluginSource !== null) {
    fs.mkdirSync(path.join(site, '.dommief', 'theme'), { recursive: true });
    fs.writeFileSync(path.join(site, '.dommief', 'theme', 'plugin.ts'), pluginSource);
  }
  fs.mkdirSync(path.join(site, 'node_modules'), { recursive: true });
  fs.symlinkSync(themeDir, path.join(site, 'node_modules', 'dommief-theme-x'), 'dir');
  fs.writeFileSync(path.join(site, 'dommief.config.ts'), "export default { title: 'T', theme: 'dommief-theme-x' };\n");
}

describe('theme plugin loading (DM-933)', () => {
  it('không có plugin.ts -> không có theme plugin nào (hành vi cũ)', async () => {
    freshSite();
    const theme = makeTheme('theme-plain', 'export default {};\n');
    fs.rmSync(path.join(theme, 'plugin.ts'));
    setup(theme, null);
    const config = await loadConfig(site);
    expect(config.themePlugins).toEqual([]);
  });

  it('plugin của theme package được load và chạy hook modifyRoutes qua host', async () => {
    freshSite();
    const theme = makeTheme('theme-hooked', `
export default {
  name: 'theme-hooked',
  modifyRoutes: (routes) => routes.map((r) => ({ ...r, path: r.path + '-from-theme' })),
};
`);
    setup(theme, null);
    const config = await loadConfig(site);
    expect(config.themePlugins).toHaveLength(1);
    const { createPluginHost } = await import('../packages/core/src/plugins.ts');
    const host = createPluginHost([...(config.plugins ?? []), ...config.themePlugins]);
    const routes = [{ id: 'a', path: '/a' }] as never[];
    const out = host.applyModifyRoutes(routes) as unknown as { path: string }[];
    expect(out[0]!.path).toBe('/a-from-theme');
  });

  it('local .dommief/theme/plugin.ts đứng TRƯỚC plugin của theme package', () => {
    freshSite();
    const theme = makeTheme('theme-order', 'export default {};\n');
    setup(theme, 'export default {};\n');
    const chain = loadThemeChain(site, { theme: 'dommief-theme-x' });
    const files = themePluginFiles(chain);
    expect(files[0]!.file).toContain(path.join('.dommief', 'theme', 'plugin.ts'));
    expect(files.some((f) => f.theme === 'dommief-theme-x')).toBe(true);
  });

  it('plugin lỗi -> DommiefError theme_plugin_failed kèm file', async () => {
    freshSite();
    const theme = makeTheme('theme-broken', 'throw new Error("boom in theme plugin");\n');
    setup(theme, null);
    let err: any;
    try { await loadThemePlugins(site, { theme: 'dommief-theme-x' }); } catch (e) { err = e; }
    expect(err?.code).toBe('theme_plugin_failed');
    expect(err.message).toContain('dommief-theme-x');
    expect(err.file).toContain('plugin.ts');
  });
});
