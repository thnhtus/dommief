import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { rehypeSlug, rehypeAutolinkHeadings } from '../../packages/core/src/markdown/rehype-slug.ts';
import { rehypeImg } from '../../packages/core/src/markdown/rehype-img.ts';
import { rehypeDesc, rehypeStrip } from '../../packages/core/src/markdown/rehype-desc.ts';
import { rehypeText } from '../../packages/core/src/markdown/rehype-text.ts';
import { remarkMeta, extractPageSummary, parseFrontmatterYaml } from '../../packages/core/src/markdown/remark-meta.ts';
import { remarkDemoMeta, rehypeDemo } from '../../packages/core/src/markdown/rehype-demo.ts';
import { rehypeLink } from '../../packages/core/src/markdown/rehype-link.ts';

// Change test-coverage: test TRỰC TIẾP từng transformer (trước đây chỉ kiểm gián tiếp qua snapshot).
// Chạy qua unified với đúng thứ tự pipeline thật: remark-parse → (gfm/raw khi cần) → remark-rehype.
// unified/remark/rehype là dependency của packages/core (không phải root), nên resolve từ package đó
// bằng createRequire — cùng pattern với tests/search-worker-bundle.test.ts.
const here = path.dirname(new URL(import.meta.url).pathname);
const coreRequire = createRequire(path.resolve(here, '../../packages/core/package.json'));
// Một số package chỉ export named (unified), số khác export default (remark-parse) → lấy default nếu có.
const dep = async (name: string) => { const m = await import(pathToFileURL(coreRequire.resolve(name)).href); return m.default ?? m; };
const { unified } = await dep('unified');
const remarkFrontmatter = await dep('remark-frontmatter');
const [remarkParse, remarkGfm, remarkRehype, rehypeRaw] = await Promise.all([
  dep('remark-parse'),
  dep('remark-gfm'),
  dep('remark-rehype'),
  dep('rehype-raw'),
]);
const run = async (src: string, plugins: { remark?: unknown[]; rehype?: unknown[] } = {}, data: Record<string, unknown> = {}) => {
  // `data.path` (nếu truyền) là đường dẫn file thật cho transformer đọc asset tương đối.
  const file: any = { data, path: (data.path as string) ?? '/docs/guide/intro.md' };
  let p = unified().use(remarkParse);
  for (const r of plugins.remark ?? []) p = Array.isArray(r) ? p.use(r[0] as never, r[1] as never) : p.use(r as never);
  p = p.use(remarkRehype, { allowDangerousHtml: true });
  for (const r of plugins.rehype ?? []) p = Array.isArray(r) ? p.use(r[0] as never, r[1] as never) : p.use(r as never);
  const tree = await p.run(p.parse(src), file);
  return { tree, file };
};

describe('rehype-slug', () => {
  it('assigns stable unique ids and records the toc', async () => {
    const { tree, file } = await run('# Hello World\n\n## Hello World\n\n### Sub *em* heading\n', { rehype: [rehypeSlug] });
    const ids = tree.children.filter((n: any) => /^h[1-6]$/.test(n.tagName)).map((n: any) => n.properties.id);
    expect(ids).toEqual(['hello-world', 'hello-world-1', 'sub-em-heading']);
    expect(file.data.toc).toEqual([
      { id: 'hello-world', depth: 1, title: 'Hello World' },
      { id: 'hello-world-1', depth: 2, title: 'Hello World' },
      { id: 'sub-em-heading', depth: 3, title: 'Sub em heading' },
    ]);
  });

  it('keeps an explicit id and autolinks headings that have one', async () => {
    const { tree } = await run('# Title\n', { rehype: [rehypeSlug, rehypeAutolinkHeadings] });
    const h1 = tree.children.find((n: any) => n.tagName === 'h1');
    expect(h1.properties.id).toBe('title');
    expect(h1.children[0]).toMatchObject({ tagName: 'a', properties: { href: '#title', tabIndex: -1 } });
  });
});

describe('rehype-img', () => {
  it('rewrites relative images to placeholders with import specifiers and skips absolute/external ones', async () => {
    const { tree, file } = await run('![a](./a.png)\n\n![b](img/b.png?x=1)\n\n![c](https://x/y.png)\n\n![d](/abs.png)\n', { rehype: [rehypeImg] });
    const imgs = tree.children.filter((n: any) => n.tagName === 'p').map((p: any) => p.children[0].properties);
    expect(imgs[0].src).toBe('__DOMMIEF_IMG_0__');
    expect(imgs[1].src).toBe('__DOMMIEF_IMG_1__');
    expect(imgs[2].src).toBe('https://x/y.png');
    expect(imgs[3].src).toBe('/abs.png');
    expect(file.data.images).toEqual([
      { name: '__DOMMIEF_IMG_0__', specifier: './a.png' },
      { name: '__DOMMIEF_IMG_1__', specifier: './img/b.png' },
    ]);
  });
});

describe('rehype-desc / rehype-strip', () => {
  it('uses the first paragraph as a 160-char description unless frontmatter sets one', async () => {
    const long = 'x'.repeat(200);
    const { file } = await run(`Para one ${long}\n\nPara two\n`, { rehype: [rehypeDesc] });
    expect(file.data.frontmatter.description.length).toBe(160);
    const kept = await run('First\n', { rehype: [rehypeDesc] }, { frontmatter: { description: 'from fm' } });
    expect(kept.file.data.frontmatter.description).toBe('from fm');
  });

  it('removes raw <script> elements', async () => {
    const { tree } = await run('before <script>alert(1)</script> after\n', { rehype: [rehypeRaw, rehypeStrip] });
    const html = JSON.stringify(tree);
    expect(html).not.toContain('script');
    expect(html).toContain('before');
    expect(html).toContain('after');
  });
});

describe('rehype-text', () => {
  it('collects text fragments per container with para ids and toc indices, skipping heading text', async () => {
    const { tree, file } = await run('# Head\n\nPara one.\n\n- item\n\n```ts\nconst x = 1;\n```\n', {
      remark: [remarkGfm],
      rehype: [rehypeSlug, rehypeText],
    });
    const texts: any[] = (file.data as any).texts;
    const values = texts.map((t) => t.value);
    expect(values).toContain('Para one.');
    expect(values).toContain('item');
    expect(values.some((v) => v.includes('Head'))).toBe(false); // text trong heading bị bỏ
    expect(texts.every((t) => typeof t.paraId === 'number')).toBe(true);
    expect(texts.find((t) => t.value === 'Para one.')!.tocIndex).toBe(0); // thuộc heading gần nhất (# Head)
  });
});

describe('remark-meta', () => {
  it('parses yaml frontmatter, removes it from the tree and falls back title to the first h1', async () => {
    const { tree, file } = await run('---\ntitle: From FM\ntags: [a, b]\n---\n\n# Heading\n', { remark: [remarkFrontmatter, remarkMeta] });
    expect(file.data.frontmatter).toEqual({ title: 'From FM', tags: ['a', 'b'] });
    expect(tree.children.some((c: any) => c.type === 'yaml')).toBe(false);
    const noTitle = await run('# Only H1\n', { remark: [remarkMeta] });
    expect(noTitle.file.data.frontmatter.title).toBe('Only H1');
  });

  it('parseFrontmatterYaml handles missing/invalid yaml', () => {
    expect(parseFrontmatterYaml('no fm')).toEqual({});
    const warns: string[] = [];
    expect(parseFrontmatterYaml('---\n:a: [\n---\n', { file: 'x.md', onWarn: (m) => warns.push(m) })).toEqual({});
    expect(warns[0]).toContain('frontmatter_invalid_yaml');
  });

  it('extractPageSummary builds frontmatter + toc without the full rehype pipeline', () => {
    const s = extractPageSummary('---\ndescription: d\n---\n\n# Title\n\n## Sub\n', 'x.md');
    expect(s.frontmatter).toEqual({ description: 'd', title: 'Title' });
    expect(s.toc.map((t) => t.id)).toEqual(['title', 'sub']);
  });
});

describe('rehype-demo', () => {
  let dir: string;
  afterEach(() => { if (dir) fs.rmSync(dir, { recursive: true, force: true }); });

  it('turns <code src> into a DomDemo with the file source and records it', async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-demo-'));
    fs.writeFileSync(path.join(dir, 'Foo.tsx'), 'export const Foo = () => null;\n');
    const file = path.join(dir, 'page.md');
    const { tree, file: fileObj } = await run('<code src="./Foo.tsx" title="Foo"></code>\n', { rehype: [rehypeRaw, rehypeDemo] }, { path: file });
    const find = (node: any): any => node.tagName === 'DomDemo' ? node : (node.children ?? []).map(find).find(Boolean);
    const demo = find(tree);
    expect(demo.properties.source).toContain('export const Foo');
    expect(demo.properties.title).toBe('Foo');
    expect((fileObj.data as any).demos.length).toBe(1);
  });

  it('warns (does not throw) when the demo source is missing', async () => {
    const { tree, file } = await run('<code src="./Missing.tsx" />\n', { rehype: [rehypeRaw, rehypeDemo] });
    const demo = tree.children.find((n: any) => n.tagName === 'DomDemo');
    expect(demo).toBeTruthy();
    expect(((file.data as any).warnings as string[]).join('\n')).toContain('Missing.tsx');
  });

  it('marks ```tsx demo fences and expands a :::demo-card section hand-off', async () => {
    const remarkTree: any = unified().use(remarkParse).use(remarkGfm).parse('```tsx demo\nconst a = 1;\n```\n');
    remarkDemoMeta()(remarkTree);
    const code = remarkTree.children[0];
    expect(code.data.hProperties['data-demo']).toBe('true');

    const { tree } = await run('```tsx demo\nconst a = 1;\n```\n\n<section class="dommief-demo-card" title="T" description="D"><p>x</p></section>\n', {
      remark: [remarkGfm, remarkDemoMeta],
      rehype: [rehypeRaw, rehypeDemo],
    });
    const demo = tree.children.find((n: any) => n.tagName === 'DomDemo');
    expect(demo.properties.source).toBe('const a = 1;');
    const card = tree.children.find((n: any) => n.tagName === 'section');
    expect(card.properties.title).toBeUndefined();
    expect(card.children.map((c: any) => c.tagName)).toEqual(['h3', 'p', 'div']);
    expect(card.children[2].children[0].tagName).toBe('p'); // body giữ nội dung gốc
  });

  it('normalizes self-closing <code ... /> so later demos are not nested', () => {
    const remarkTree: any = unified().use(remarkParse).parse('<code src="a.tsx" />\n');
    remarkTree.children[0].type = 'html';
    remarkTree.children[0].value = '<code src="a.tsx" />';
    remarkDemoMeta()(remarkTree);
    expect(remarkTree.children[0].value).toBe('<code src="a.tsx" ></code>');
  });
});

describe('rehype-link', () => {
  const byFile = {
    '/docs/guide/target.md': { path: '/guide/target', alternates: { 'en-US': '/guide/target', 'vi-VN': '/vi-VN/huong-dan/target' } },
  };

  it('resolves .md links to routes (locale-aware), keeps the tail and prefixes base', async () => {
    const { tree } = await run('[x](./target.md#a)\n\n[y](../guide/target.md?q=1)\n', {
      remark: [remarkGfm],
      rehype: [[rehypeLink, { byFile, base: '/sub/' }]],
    });
    const hrefs = tree.children.filter((n: any) => n.tagName === 'p').map((p: any) => p.children[0].properties.href);
    expect(hrefs).toEqual(['/sub/guide/target#a', '/sub/guide/target?q=1']);
  });

  it('uses the source locale alternate when known', async () => {
    const withLocale = { ...byFile, '/docs/guide/intro.md': { path: '/guide/intro', locale: 'vi-VN' } };
    const mdFile = { data: {} as Record<string, unknown>, path: '/docs/guide/intro.md' };
    const file: any = { data: {}, path: '/docs/guide/intro.md' };
    let p = unified().use(remarkParse).use(remarkGfm);
    p = p.use(() => (tree: any, f: any) => { f.path = '/docs/guide/intro.md'; }) as never;
    p = p.use(remarkRehype);
    p = p.use(rehypeLink, { byFile: withLocale });
    const tree = await p.run(p.parse('[x](./target.md)\n'), file);
    void mdFile;
    const a = (tree as any).children.find((n: any) => n.tagName === 'p').children[0];
    expect(a.properties.href).toBe('/vi-VN/huong-dan/target');
  });

  it('warns on unresolved .md links, ignores external links, and tags data-src-line', async () => {
    const { tree, file } = await run('[x](./missing.md)\n\n[e](https://example.com)\n\n[i](/internal)\n', {
      remark: [remarkGfm],
      rehype: [[rehypeLink, { byFile }]],
    });
    const ps = tree.children.filter((n: any) => n.tagName === 'p');
    expect(ps[0].children[0].properties.href).toBe('./missing.md');
    expect((file.data as any).warnings[0]).toContain('link_unresolved');
    // data-src-line: trong pipeline thật `rehypeRaw` dựng lại cây và làm mất `position`, nên
    // assertion này chạy không qua raw (markdown thuần, không HTML thô) mới có ý nghĩa.
    const plain = await run('[i](/internal)\n', { remark: [remarkGfm], rehype: [rehypeLink] });
    const a = (plain.tree as any).children.find((n: any) => n.tagName === 'p').children[0];
    expect(a.properties['data-src-line']).toBe('1');
  });

  it('without byFile only strips the .md extension', async () => {
    const { tree } = await run('[x](./whatever.md)\n', { remark: [remarkGfm], rehype: [rehypeLink] });
    const a = tree.children.find((n: any) => n.tagName === 'p').children[0];
    expect(a.properties.href).toBe('./whatever');
  });
});
