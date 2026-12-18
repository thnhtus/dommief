import { describe, expect, it } from 'vitest';
import { libraryPreset } from '../src/presets/library.js';
import { extractPropsFromInterface, toMarkdownTable, toHtmlTable } from '../src/presets/api-table.js';
import { generateSeoTags, renderSeoTags } from '../src/presets/seo.js';

describe('libraryPreset', () => {
  it('returns preset config with library mode', () => {
    const cfg = libraryPreset();
    expect(cfg.preset).toBe('library');
  });

  it('accepts srcDir', () => {
    const cfg = libraryPreset({ srcDir: 'components' });
    expect(cfg.srcDir).toBe('components');
  });
});

describe('extractPropsFromInterface', () => {
  it('extracts props from interface with JSDoc', () => {
    const src = `interface ButtonProps {
  /**
   * The label
   */
  label?: string;
  onClick?: () => void;
}`;
    const rows = extractPropsFromInterface(src);
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe('label');
    expect(rows[0].description).toContain('The label');
  });
});

describe('API table markdown', () => {
  it('generates markdown table', () => {
    const rows = [{ name: 'label', type: 'string', description: 'The label', default: '—' }];
    const md = toMarkdownTable(rows, 'Button');
    expect(md).toContain('| label |');
  });

  it('generates HTML table', () => {
    const rows = [{ name: 'label', type: 'string', description: 'The label', default: '—' }];
    const html = toHtmlTable(rows, 'Button');
    expect(html).toContain('<table class="dommief-api-table">');
  });
});

describe('SEO', () => {
  it('generates basic SEO tags', () => {
    const tags = generateSeoTags({ title: 'T', description: 'D', url: 'https://x.dev' });
    expect(tags).not.toHaveLength(0);
  });

  it('renders SEO tags as HTML', () => {
    const tags = generateSeoTags({ title: 'T' });
    const html = renderSeoTags(tags);
    expect(html).toContain('<meta property="og:title"');
  });
});
