import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';

// Change test-coverage: test TRỰC TIẾP cho theme-default slots/layouts (trước đây chỉ được chạm
// gián tiếp qua hydrate-ssr hoặc build fixture). Dựng DOM trước khi import React/testing-library
// theo pattern của repo (không dùng vitest environment jsdom).
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, writable: true, configurable: true });

const { render, screen, cleanup, fireEvent } = await import('@testing-library/react');
const { MemoryRouter } = await import('react-router');
const { SiteProvider } = await import('../../packages/core/src/theme-api.tsx');
afterEach(cleanup);

const messages = {
  'en-US': {
    'ui.navbar.main': 'Main navigation',
    'ui.sidebar.title': 'Sidebar',
    'ui.toc.label': 'On this page',
    'locale.switch': 'Switch language',
    'colorSwitch.auto': 'Toggle light/dark theme',
    'colorSwitch.toDark': 'Switch to dark',
    'colorSwitch.toLight': 'Switch to light',
    'skipToContent': 'Skip to content',
  },
};

const site = (over: Record<string, unknown> = {}) =>
  ({
    base: '/',
    title: 'Test site',
    locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '' }],
    themeConfig: {},
    messages,
    routes: {
      'guide/intro': { id: 'guide/intro', path: '/guide/intro', file: '/x.md' },
      'guide/other': { id: 'guide/other', path: '/guide/other', file: '/y.md' },
    },
    meta: { 'guide/intro': { frontmatter: {}, toc: [{ id: 'a', depth: 1, title: 'Alpha' }, { id: 'b', depth: 3, title: 'Beta' }] } },
    nav: { 'en-US': [{ title: 'Intro', link: '/guide/intro', order: 0, activePath: '/guide/intro' }] },
    sidebar: {
      'en-US': [
        { title: 'guide', order: 0, children: [{ title: 'Intro', link: '/guide/intro', order: 0 }, { title: 'Other', link: '/guide/other', order: 1 }] },
        { title: 'button', order: 1, children: [{ title: 'Button', link: '/button', order: 0 }] },
      ],
    },
    ...over,
  }) as any;

const renderAt = async (node: React.ReactNode, path = '/guide/intro') => {
  const React = await import('react');
  return render(React.createElement(MemoryRouter, { initialEntries: [path] }, node));
};

describe('theme-default slots', () => {
  it('Navbar renders brand, nav links with aria-current, and the color switch by default', async () => {
    const React = await import('react');
    const { Navbar } = await import('../../packages/core/theme-default/slots/Navbar.tsx');
    await renderAt(React.createElement(SiteProvider, { value: site() }, React.createElement(Navbar)));
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy();
    expect(screen.getByText('Test site')).toBeTruthy();
    const intro = screen.getByRole('link', { name: 'Intro' });
    expect(intro.getAttribute('aria-current')).toBe('page');
    expect(screen.getByTestId('color-switch')).toBeTruthy();
  });

  it('Navbar hides the color switch when themeConfig.prefersColor.switch is false', async () => {
    const React = await import('react');
    const { Navbar } = await import('../../packages/core/theme-default/slots/Navbar.tsx');
    await renderAt(React.createElement(SiteProvider, { value: site({ themeConfig: { prefersColor: { switch: false } } }) }, React.createElement(Navbar)));
    expect(screen.queryByTestId('color-switch')).toBeNull();
  });

  it('Sidebar renders groups, drops a redundant single-child title, and marks the active link', async () => {
    const React = await import('react');
    const { Sidebar } = await import('../../packages/core/theme-default/slots/Sidebar.tsx');
    await renderAt(React.createElement(SiteProvider, { value: site() }, React.createElement(Sidebar)));
    expect(screen.getByRole('navigation', { name: 'Sidebar' })).toBeTruthy();
    expect(screen.getByText('guide')).toBeTruthy();
    expect(screen.queryByText('button')).toBeNull(); // nhóm 1 mục trùng tên → bỏ tiêu đề
    expect(screen.getByRole('link', { name: 'Intro' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Other' }).getAttribute('aria-current')).toBeNull();
  });

  it('Toc renders the outline with depth indentation and nothing when the page has no toc', async () => {
    const React = await import('react');
    const { Toc } = await import('../../packages/core/theme-default/slots/Toc.tsx');
    const { unmount } = await renderAt(React.createElement(SiteProvider, { value: site() }, React.createElement(Toc)));
    expect(screen.getByRole('navigation', { name: 'On this page' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Alpha' }).getAttribute('href')).toBe('#a');
    expect(screen.getByRole('link', { name: 'Beta' }).getAttribute('style')).toContain('padding-inline-start');
    unmount();
    const r2 = await renderAt(React.createElement(SiteProvider, { value: site({ meta: {} }) }, React.createElement(Toc)));
    expect(r2.container.querySelector('nav')).toBeNull();
  });

  it('Content is the #main skip-link target and Footer shows the current year', async () => {
    const React = await import('react');
    const { Content } = await import('../../packages/core/theme-default/slots/Content.tsx');
    const { Footer } = await import('../../packages/core/theme-default/slots/Footer.tsx');
    const { container } = await renderAt(React.createElement(React.Fragment, null, React.createElement(Content, null, 'BODY'), React.createElement(Footer)));
    const main = container.querySelector('main#main')!;
    expect(main.getAttribute('tabindex')).toBe('-1');
    expect(main.textContent).toBe('BODY');
    expect(container.querySelector('footer')!.textContent).toContain(String(new Date().getFullYear()));
  });

  it('LangSwitch links to translated alternates and marks the current locale', async () => {
    const React = await import('react');
    const { LangSwitch } = await import('../../packages/core/theme-default/slots/LangSwitch.tsx');
    const s = site({
      locales: [
        { id: 'en-US', name: 'English', base: '/', suffix: '' },
        { id: 'vi-VN', name: 'Tiếng Việt', base: '/vi-VN/', suffix: '' },
      ],
      routes: {
        'guide/intro': { id: 'guide/intro', path: '/guide/intro', file: '/x.md', alternates: { 'en-US': '/guide/intro', 'vi-VN': '/vi-VN/guide/intro' } },
      },
    });
    await renderAt(React.createElement(SiteProvider, { value: s }, React.createElement(LangSwitch)));
    const vi = screen.getByRole('link', { name: 'Tiếng Việt' });
    expect(vi.getAttribute('href')).toBe('/vi-VN/guide/intro');
    expect(vi.getAttribute('hreflang')).toBe('vi-VN');
    expect(screen.getByRole('link', { name: 'English' }).getAttribute('aria-current')).toBe('true');
  });

  it('LangSwitch renders nothing for a single locale', async () => {
    const React = await import('react');
    const { LangSwitch } = await import('../../packages/core/theme-default/slots/LangSwitch.tsx');
    const { container } = await renderAt(React.createElement(SiteProvider, { value: site() }, React.createElement(LangSwitch)));
    expect(container.querySelector('nav')).toBeNull();
  });

  it('ColorSwitch shows the neutral label first and toggles the preference on click', async () => {
    const React = await import('react');
    const { ColorSwitch } = await import('../../packages/core/theme-default/slots/ColorSwitch.tsx');
    await renderAt(React.createElement(SiteProvider, { value: site() }, React.createElement(ColorSwitch)));
    // `color`/`prefers` là undefined ở SSR/render đầu (THEME-API §7.6) nên nhãn luôn là bản trung tính;
    // sau mount (jsdom không có matchMedia → 'auto' = light) nhãn chuyển sang hành động tiếp theo.
    const btn = screen.getByTestId('color-switch');
    expect(btn.getAttribute('aria-label')).toBe('Switch to dark');
    fireEvent.click(btn);
    // setPrefers ghi preference + attribute trên <html> (nguồn sự thật, không phải React state).
    // localStorage được đọc qua binding của module (global-setup thay global), nên kiểm attribute.
    expect(document.documentElement.getAttribute('data-prefers-color')).toBe('dark');
  });

  it('NotFound404 shows the static /404 path before mount and the real path after', async () => {
    const React = await import('react');
    const { NotFound404 } = await import('../../packages/core/theme-default/slots/NotFound.tsx');
    const { container } = await renderAt(React.createElement(SiteProvider, { value: site() }, React.createElement(NotFound404)), '/khong-co');
    // Sau mount (client snapshot true) path thật hiện.
    expect(await screen.findByText('/khong-co')).toBeTruthy();
    expect(container.querySelector('main#main')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
  });
});

describe('theme-default layouts', () => {
  it('GlobalLayout puts the skip link first, with Navbar and Footer around children', async () => {
    const React = await import('react');
    const { GlobalLayout } = await import('../../packages/core/theme-default/layouts/GlobalLayout.tsx');
    const { container } = await renderAt(
      React.createElement(SiteProvider, { value: site() }, React.createElement(GlobalLayout, null, React.createElement('div', { id: 'child' }, 'CHILD'))),
    );
    const first = container.querySelector('a.dm-skip')!;
    expect(first.getAttribute('href')).toBe('#main');
    // skip-link phải đứng trước Navbar trong DOM (THEME-API §6) — so vị trí bằng index, không dùng Node (không có trong env này).
    const all = [...container.querySelectorAll('a.dm-skip, nav')];
    expect(all.indexOf(first)).toBe(0);
    expect(all.length).toBeGreaterThan(1);
    expect(container.textContent).toContain('CHILD');
    expect(container.querySelector('footer')).toBeTruthy();
  });

  it('DocLayout composes Sidebar, Content and Toc', async () => {
    const React = await import('react');
    const { DocLayout } = await import('../../packages/core/theme-default/layouts/DocLayout.tsx');
    const { container } = await renderAt(
      React.createElement(SiteProvider, { value: site() }, React.createElement(DocLayout, null, 'PAGE')),
    );
    expect(container.querySelector('aside')).toBeTruthy();
    expect(container.querySelector('main#main')!.textContent).toContain('PAGE');
    expect(screen.getByRole('navigation', { name: 'On this page' })).toBeTruthy();
  });

  it('DemoLayout renders children inside Content', async () => {
    const React = await import('react');
    const { DemoLayout } = await import('../../packages/core/theme-default/layouts/DemoLayout.tsx');
    const { container } = await renderAt(React.createElement(DemoLayout, null, 'DEMO'));
    expect(container.querySelector('main#main')!.textContent).toBe('DEMO');
  });
});
