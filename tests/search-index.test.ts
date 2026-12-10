import { describe, expect, it } from 'vitest';
import { transformMarkdown } from '../packages/core/src/markdown/index.ts';
import { buildSearchIndex } from '../packages/core/src/search.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import MiniSearch from 'minisearch';
import { SEARCH_FIELDS, SEARCH_STORE_FIELDS } from '../packages/core/src/search-config.ts';

describe('search index', () => {
  it('builds per locale and is queryable', async () => {
    const md = '# Hello\n\nTiếng Việt content here.\n';
    const meta = (await transformMarkdown(md, 'a.md')).meta;
    const routes: any[] = [{ id: 'a', path: '/a', file: 'a.md' }];
    const res: any = await buildSearchIndex({
      routes,
      loadPageMeta: async () => meta,
      config: { locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '' }] },
    });
    expect(res.locales['en-US']).toBeTruthy();
    // reconstruct with config from module
    const { createMiniSearchConfig } = await import('../packages/core/src/search.ts');
    const cfg = createMiniSearchConfig();
    const ms2 = MiniSearch.loadJSON(JSON.stringify(res.locales['en-US']), { fields: [...SEARCH_FIELDS], storeFields: [...SEARCH_STORE_FIELDS], ...cfg } as any);
    const hits = ms2.search('tieng');
    expect(hits.length).toBeGreaterThan(0);
  });

  it('DM-806/938: query trúng tiêu đề trả đúng 1 hit / section (không nhân bản theo fragment)', async () => {
    const md = '# Alpha\n\n## Beta\n\nOne para.\n\nTwo para.\n\nThree para.\n';
    const meta = (await transformMarkdown(md, 'a.md')).meta;
    const res: any = await buildSearchIndex({
      routes: [{ id: 'a', path: '/a', file: 'a.md' }] as any,
      loadPageMeta: async () => meta,
      config: { locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '' }] as any },
    });
    const { createMiniSearchConfig } = await import('../packages/core/src/search.ts');
    const ms = MiniSearch.loadJSON(JSON.stringify(res.locales['en-US']), {
      fields: [...SEARCH_FIELDS], storeFields: [...SEARCH_STORE_FIELDS], ...createMiniSearchConfig(),
    } as any);
    const hits = ms.search('Beta');
    expect(hits).toHaveLength(1);
    expect((hits[0] as any).sectionTitle).toBe('Beta');
    // 3 paragraph vẫn search được bình thường.
    expect(ms.search('Three').length).toBe(1);
  });

  it('DM-806/938: trang không có text fragment vẫn search được theo tiêu đề', async () => {
    const md = '# Only Title Page\n\n```ts\nconst hidden = 1;\n```\n';
    const meta = (await transformMarkdown(md, 'a.md')).meta;
    const res: any = await buildSearchIndex({
      routes: [{ id: 'a', path: '/a', file: 'a.md' }] as any,
      loadPageMeta: async () => meta,
      config: { locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '' }] as any },
    });
    const { createMiniSearchConfig } = await import('../packages/core/src/search.ts');
    const ms = MiniSearch.loadJSON(JSON.stringify(res.locales['en-US']), {
      fields: [...SEARCH_FIELDS], storeFields: [...SEARCH_STORE_FIELDS], ...createMiniSearchConfig(),
    } as any);
    const hits = ms.search('Only Title Page');
    expect(hits.length).toBe(1);
    expect((hits[0] as any).pageTitle).toBe('Only Title Page');
    expect(ms.search('hidden').length).toBe(0);
  });
});

describe('DM-806: code block không vào index', () => {
  it('bỏ text trong pre/code, giữ đoạn văn', async () => {
    const md = '# Page\n\nProse paragraph here.\n\n```ts\nconst secretCodeToken = 1;\n```\n';
    const meta = (await transformMarkdown(md, 'a.md')).meta;
    const res: any = await buildSearchIndex({
      routes: [{ id: 'a', path: '/a', file: 'a.md' }] as any,
      loadPageMeta: async () => meta,
      config: { locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '' }] as any },
    });
    const { createMiniSearchConfig } = await import('../packages/core/src/search.ts');
    const ms = MiniSearch.loadJSON(JSON.stringify(res.locales['en-US']), { fields: [...SEARCH_FIELDS], storeFields: [...SEARCH_STORE_FIELDS], ...createMiniSearchConfig() } as any);
    expect(ms.search('prose').length).toBeGreaterThan(0);
    expect(ms.search('secretCodeToken').length).toBe(0);
  });
});

describe('tokenizer (#14)', () => {
  it('bỏ dấu câu cuối từ và đổi đ→d', async () => {
    const { createMiniSearchConfig } = await import('../packages/core/src/search.ts');
    const ms = new MiniSearch({ fields: ['v'], ...createMiniSearchConfig() } as any);
    ms.addAll([{ id: 1, v: 'Tiếng Việt content here.' }, { id: 2, v: 'Đà Nẵng' }]);
    expect(ms.search('here').length).toBe(1);
    expect(ms.search('da nang').length).toBe(1);
  });
});

describe('DM-942-prep: evidence — title-only query currently matches every fragment of a section', () => {
  it('reproduces the duplicate hit debt', async () => {
    const md = '# Deployment Guide\n\nFirst paragraph here.\n\nSecond paragraph here.\n';
    const meta = (await transformMarkdown(md, 'g.md')).meta;
    const res: any = await buildSearchIndex({
      routes: [{ id: 'g', path: '/g', file: 'g.md' } as any],
      loadPageMeta: async () => meta,
      config: { locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '' }] },
    });
    const { createMiniSearchConfig, SEARCH_FIELDS, SEARCH_STORE_FIELDS } = await import('../packages/core/src/search-config.ts');
    const ms = MiniSearch.loadJSON(JSON.stringify(res.locales['en-US']), {
      fields: [...SEARCH_FIELDS], storeFields: [...SEARCH_STORE_FIELDS], ...createMiniSearchConfig(),
    } as any);
    // Title "Deployment Guide" matches every fragment doc of the page (pageTitle/sectionTitle are in SEARCH_FIELDS).
    const titleHits = ms.search('Deployment Guide');
    console.log('title-only hits:', titleHits.length, titleHits.map((h: any) => h.id));
    const contentHits = ms.search('First paragraph');
    console.log('content hits:', contentHits.length, contentHits.map((h: any) => h.id));
    expect(contentHits.length).toBeGreaterThan(0);
  });
});
