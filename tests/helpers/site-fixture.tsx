import { JSDOM } from 'jsdom';

// DOM dùng chung cho các test .tsx của theme (vitest environment là node). Phải dựng TRƯỚC khi
// import @testing-library/react (nó đọc document/window ngay lúc import) — helper này được
// import đầu tiên trong file test, trước mọi import testing-library.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, writable: true, configurable: true });
// Module đọc `localStorage` trần (globalThis), không qua window.
(globalThis as any).localStorage = dom.window.localStorage;
(globalThis as any).matchMedia = (dom.window as any).matchMedia;
// jsdom không có matchMedia; usePrefersColor gọi nó cho 'auto'.
if (!dom.window.matchMedia) {
  (dom.window as any).matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false });
}

const { render } = await import('@testing-library/react');
const { MemoryRouter } = await import('react-router');
const { SiteProvider } = await import('../../packages/core/src/theme-api.tsx');
import type { SiteData } from '../../packages/core/src/types.ts';

export { dom };

/** SiteData tối thiểu: 2 locale (base mode + suffix mode), 2 route, nav/sidebar/meta/messages. */
export function makeSite(overrides: Partial<SiteData> = {}): SiteData {
  return {
    base: '/',
    title: 'Fixture',
    locales: [
      { id: 'en-US', name: 'English', base: '/', suffix: '' },
      { id: 'vi-VN', name: 'Tiếng Việt', base: '/vi-VN/', suffix: '' },
    ],
    themeConfig: {},
    routes: {
      'guide/intro': { id: 'guide/intro', path: '/guide/intro', file: '/x/guide/intro.md', locale: 'en-US' } as never,
      'vi/guide/intro': { id: 'vi/guide/intro', path: '/vi-VN/guide/intro', file: '/x/vi/guide/intro.md', locale: 'vi-VN' } as never,
    },
    meta: {
      'guide/intro': { frontmatter: { title: 'Intro' } },
      'vi/guide/intro': { frontmatter: { title: 'Giới thiệu' } },
    },
    nav: {
      'en-US': [{ text: 'Guide', link: '/guide/intro' }],
      'vi-VN': [{ text: 'Hướng dẫn', link: '/vi-VN/guide/intro' }],
    },
    sidebar: {
      'en-US': [{ text: 'Guide', items: [{ text: 'Intro', link: '/guide/intro' }] }],
      'vi-VN': [{ text: 'Hướng dẫn', items: [{ text: 'Giới thiệu', link: '/vi-VN/guide/intro' }] }],
    },
    messages: {
      'en-US': { hello: 'Hello', greeting: 'Hi {name}', items_one: '{count} item', items_other: '{count} items' },
      'vi-VN': { hello: 'Xin chào' },
    },
    ...overrides,
  } as SiteData;
}

/** Render `ui` trong MemoryRouter + SiteProvider với fixture cho trước. */
export function renderWithSite(ui: React.ReactElement, opts: { site?: SiteData; path?: string } = {}) {
  const site = opts.site ?? makeSite();
  const path = opts.path ?? '/';
  return render(<MemoryRouter initialEntries={[path]}><SiteProvider value={site}>{ui}</SiteProvider></MemoryRouter>);
}
