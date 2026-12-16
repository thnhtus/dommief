import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createPluginHost, definePlugin } from '../packages/core/src/plugins.ts';
import { reactExtractor } from '../packages/core/src/markdown/extractors/react.ts';
import { vueExtractor } from '../packages/core/src/markdown/extractors/vue.ts';
import {
  builtInExtractors,
  createApiExtractors,
  resolveExtractor,
} from '../packages/core/src/markdown/extractors/registry.ts';
import { buildApiTable, clearApiCache } from '../packages/core/src/markdown/rehype-api.ts';
import type { ApiExtractor } from '../packages/core/src/markdown/extractors/types.ts';

// Lưu ý: việc vue-docgen-api parse SFC thật cần toolchain Vue (@vue/compiler-sfc + vue) mà cây
// dev/CI React-only này không cài đầy đủ; adapter Vue được cover ở mức hợp đồng (routing, optional
// dependency warn, plugin hook). Parse SFC thật được integration-verify trong một dự án có Vue.

const dirs: string[] = [];
function tmpDir(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-ext-'));
  dirs.push(d);
  return d;
}
function writeMd(dir: string): string {
  const md = path.join(dir, 'index.md');
  fs.writeFileSync(md, '# Component');
  return md;
}

afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
  clearApiCache();
});

describe('extractor registry and source routing', () => {
  it('routes TS/JS to React and .vue to the Vue extractor', () => {
    expect(reactExtractor.handles('/a/Button.tsx')).toBe(true);
    expect(reactExtractor.handles('/a/Button.ts')).toBe(true);
    expect(reactExtractor.handles('/a/Button.jsx')).toBe(true);
    expect(reactExtractor.handles('/a/Button.vue')).toBe(false);

    expect(vueExtractor.handles('/a/Button.vue')).toBe(true);
    expect(vueExtractor.handles('/a/Button.tsx')).toBe(false);

    expect(resolveExtractor(builtInExtractors, '/x/Button.tsx')?.id).toBe('react-docgen-typescript');
    expect(resolveExtractor(builtInExtractors, '/x/Button.vue')?.id).toBe('vue-docgen-api');
    expect(resolveExtractor(builtInExtractors, '/x/Button.svelte')).toBeUndefined();
  });

  it('plugin-contributed extractors join via addApiExtractors, ordered, undefined/empty ignored', () => {
    const svelte: ApiExtractor = {
      id: 'svelte-docgen',
      handles: (f) => /\.svelte$/i.test(f),
      extract: () => [{ displayName: 'SvelteComp', props: [] }],
    };
    const host = createPluginHost([
      definePlugin({ name: 'p1', addApiExtractors: () => svelte }),
      definePlugin({ name: 'p2', addApiExtractors: () => undefined }),
      definePlugin({ name: 'p3' }),
      definePlugin({ name: 'p4', addApiExtractors: () => [svelte] }),
    ]);

    const contributed = host.applyApiExtractors();
    expect(contributed.map((e) => e.id)).toEqual(['svelte-docgen', 'svelte-docgen']);

    const all = createApiExtractors(host);
    expect(all.slice(0, 2).map((e) => e.id)).toEqual(['react-docgen-typescript', 'vue-docgen-api']);
    expect(all.filter((e) => e.id === 'svelte-docgen')).toHaveLength(2);
    expect(resolveExtractor(all, '/x/C.svelte')?.id).toBe('svelte-docgen');
  });

  it('emits a clear unsupported-source warning and returns null when no extractor matches', () => {
    const dir = tmpDir();
    fs.writeFileSync(path.join(dir, 'C.svelte'), '<script></script>');
    const md = writeMd(dir);
    const warnings: string[] = [];

    const data = buildApiTable('./C.svelte', md, {
      extractors: builtInExtractors,
      warn: (m) => warnings.push(m),
    });

    expect(data).toBeNull();
    expect(warnings.join(' ')).toMatch(/extractor|trích xuất/i);
  });

  it('routes an extractor-emitted optional-adapter hint through warn and returns null', () => {
    const dir = tmpDir();
    fs.writeFileSync(path.join(dir, 'X.weird'), 'content');
    const md = writeMd(dir);
    const warnings: string[] = [];
    const optional: ApiExtractor = {
      id: 'optional-adapter',
      handles: () => true,
      extract: (_input, ctx) => {
        ctx?.warn?.('install the optional adapter "some-docgen"');
        return null;
      },
    };

    const data = buildApiTable('./X.weird', md, {
      extractors: [optional],
      warn: (m) => warnings.push(m),
    });

    expect(data).toBeNull();
    expect(warnings.join(' ')).toMatch(/optional adapter/);
  });
});
