import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { transformMarkdown } from '../packages/core/src/markdown/index.ts';
import { DomDemo, DemoCard } from '../packages/core/src/client/Demo.tsx';
import { SiteProvider } from '../packages/core/src/theme-api.tsx';

describe('DemoCard', () => {
  it('renders DemoCard element with title in code output', async () => {
    const md = '<DemoCard title="Examples">\n\n```tsx demo\nexport default () => <div>hi</div>;\n```\n\n</DemoCard>\n';
    const r = await transformMarkdown(md, '/tmp/x.md');
    expect(r.code).toContain('<DemoCard');
    expect(r.code).toContain('title="Examples"');
    expect(r.code).toContain('<DomDemo');
  });

  it('preserves standalone DomDemo without DemoCard wrapper', async () => {
    const md = '```tsx demo\nexport default () => <span>standalone</span>;\n```';
    const r = await transformMarkdown(md, '/tmp/y.md');
    expect(r.code).toContain('<DomDemo');
    expect(r.code).not.toContain('<DemoCard');
  });

  it('SSR renders DemoCard + DomDemo together (no window required)', () => {
    const html = renderToString(
      React.createElement(DemoCard, { title: 'Group', description: 'desc' },
        React.createElement(DomDemo, { id: 'missing-demo', source: 'console.log(1)', title: 'Basic' }),
      ),
    );
    expect(html).toContain('dommief-demo-card');
    expect(html).toContain('Group');
    expect(html).toContain('desc');
    expect(html).toContain('dommief-demo');
    expect(html).toContain('View code');
    expect(html).toContain('Copy');
  });

  it('localizes demo toolbar labels from site messages', () => {
    const site: any = {
      locales: [{ id: 'vi-VN', name: 'Tiếng Việt', base: '/', suffix: '' }],
      messages: { 'vi-VN': { 'demo.viewCode': 'Xem mã', 'demo.hideCode': 'Ẩn mã', 'demo.copy': 'Sao chép' } },
      themeConfig: {}, routes: {}, meta: {}, nav: {}, sidebar: {},
    };
    const html = renderToString(
      React.createElement(SiteProvider, { value: site },
        React.createElement(DomDemo, { id: 'missing-demo', source: 'x', locale: 'vi-VN' }),
      ),
    );
    expect(html).toContain('Xem mã');
    expect(html).toContain('Sao chép');
    expect(html).not.toContain('View code');
  });

  it('keeps every demo when one card has several self-closing <code src> blocks', async () => {
    const md = ':::demo-card{title="Variants"}\n\n<code src="./demo/basic.tsx" title="Basic" />\n\n<code src="./demo/size.tsx" title="Size" />\n\n:::\n';
    const r = await transformMarkdown(md, '/tmp/multi.md');
    expect(r.code.match(/<DomDemo\b/g)).toHaveLength(2);
    expect(r.code).toContain('title="Basic"');
    expect(r.code).toContain('title="Size"');
  });

  it('fence :::demo-card renders a native section with visible title, desc and body wrapper', async () => {
    const md = ':::demo-card{title="Variants" description="Basic and size together."}\n\n<code src="./demo/basic.tsx" title="Basic" />\n\n:::\n';
    const r = await transformMarkdown(md, '/tmp/fence-card.md');
    // native card structure, same DOM as the DemoCard React component
    expect(r.code).toContain('dommief-demo-card__title');
    expect(r.code).toContain('dommief-demo-card__desc');
    expect(r.code).toContain('dommief-demo-card__body');
    expect(r.code).toContain('Variants');
    expect(r.code).toContain('Basic and size together.');
    expect(r.code).toContain('</h3>');
    expect(r.code).toContain('</p>');
    // title/description are expanded into elements, not leaked as <section> attributes
    expect(r.code).not.toContain('title="Variants" description=');
    expect(r.code.match(/<DomDemo\b/g)).toHaveLength(1);
  });

  it('renders DemoCard + children in DOM (via jsdom)', async () => {
    const md = '<DemoCard title="API">\n\n```tsx demo\nexport default () => <button>click</button>;\n```\n\n</DemoCard>\n';
    const r = await transformMarkdown(md, '/tmp/z.md');
    const dom = new JSDOM(`<!DOCTYPE html><div id="root">${r.code.match(/return \(([\s\S]*?)\);/)?.[1] ?? ''}</div>`);
    const doc = dom.window.document;
    const card = doc.querySelector('democard');
    expect(card).toBeTruthy();
    expect(card!.getAttribute('title')).toBe('API');
  });
});
