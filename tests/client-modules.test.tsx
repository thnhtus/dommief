import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';

// Change test-coverage: test trực tiếp cho client modules (Tabs, NotFound, DemoRegistry, entry logic).
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, writable: true, configurable: true });

const { render, screen, cleanup, fireEvent } = await import('@testing-library/react');
const { MemoryRouter } = await import('react-router');
const React = await import('react');
afterEach(cleanup);

describe('Tabs (DomTabs)', () => {
  const tabs = [
    { id: 'ts', source: 'const a = 1;', label: 'TypeScript' },
    { id: 'js', source: 'var a = 1;' },
  ];

  it('renders one tab per entry with the first selected by default and only its panel visible', async () => {
    const { DomTabs } = await import('../packages/core/src/client/Tabs.tsx');
    render(React.createElement(DomTabs, { tabs }));
    const all = screen.getAllByRole('tab');
    expect(all.map((t) => t.textContent)).toEqual(['TypeScript', 'js']); // label ?? id
    expect(all[0]!.getAttribute('aria-selected')).toBe('true');
    expect(all[1]!.getAttribute('aria-selected')).toBe('false');
    const panels = screen.getAllByRole('tabpanel', { hidden: true });
    expect(panels[0]!.hasAttribute('hidden')).toBe(false);
    expect(panels[1]!.hasAttribute('hidden')).toBe(true);
    // aria wiring
    const id = all[0]!.id;
    expect(panels[0]!.getAttribute('aria-labelledby')).toBe(id);
    expect(all[0]!.getAttribute('aria-controls')).toBe(panels[0]!.id);
  });

  it('switches the active tab on click (uncontrolled) and calls onValueChange', async () => {
    const { DomTabs } = await import('../packages/core/src/client/Tabs.tsx');
    const seen: string[] = [];
    render(React.createElement(DomTabs, { tabs, onValueChange: (v: string) => seen.push(v) }));
    fireEvent.click(screen.getByRole('tab', { name: 'js' }));
    expect(screen.getByRole('tab', { name: 'js' }).getAttribute('aria-selected')).toBe('true');
    expect(seen).toEqual(['js']);
  });

  it('respects a controlled value over internal state', async () => {
    const { DomTabs } = await import('../packages/core/src/client/Tabs.tsx');
    const { rerender } = render(React.createElement(DomTabs, { tabs, value: 'js' }));
    expect(screen.getByRole('tab', { name: 'js' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'TypeScript' }));
    expect(screen.getByRole('tab', { name: 'js' }).getAttribute('aria-selected')).toBe('true'); // controlled: không đổi
    rerender(React.createElement(DomTabs, { tabs, value: 'ts' }));
    expect(screen.getByRole('tab', { name: 'TypeScript' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('client NotFound + DemoRegistry', () => {
  it('NotFound shows 404, the current path and a home link', async () => {
    const { NotFound } = await import('../packages/core/src/client/NotFound.tsx');
    render(React.createElement(MemoryRouter, { initialEntries: ['/khong-co'] }, React.createElement(NotFound)));
    expect(screen.getByRole('heading', { name: '404' })).toBeTruthy();
    expect(screen.getByText('/khong-co')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/');
  });

  it('DemoRegistry registers and returns components, last registration wins', async () => {
    const { registerDemo, getDemo } = await import('../packages/core/src/client/DemoRegistry.ts');
    const A = () => React.createElement('span', null, 'A');
    const B = () => React.createElement('span', null, 'B');
    expect(getDemo('missing')).toBeUndefined();
    registerDemo('demo-x', A);
    expect(getDemo('demo-x')).toBe(A);
    registerDemo('demo-x', B);
    expect(getDemo('demo-x')).toBe(B);
  });
});

describe('entry-client exported logic', () => {
  it('stripBase removes the configured base and keeps others intact', async () => {
    const { stripBase } = await import('../packages/core/src/client/entry-logic.ts');
    expect(stripBase('/sub/guide', '/sub/')).toBe('/guide');
    expect(stripBase('/sub', '/sub/')).toBe('/');
    expect(stripBase('/other', '/sub/')).toBe('/other');
    expect(stripBase('/guide', '/')).toBe('/guide');
  });

  it('normalizeTrailingSlash rewrites a trailing slash without adding history entries', async () => {
    const { normalizeTrailingSlash } = await import('../packages/core/src/client/entry-logic.ts');
    window.history.replaceState(null, '', '/guide/intro/?q=1#h');
    const before = window.history.length;
    normalizeTrailingSlash();
    expect(window.location.pathname).toBe('/guide/intro');
    expect(window.location.search).toBe('?q=1');
    expect(window.location.hash).toBe('#h');
    expect(window.history.length).toBe(before);
  });

  it('shouldIntercept only captures plain left clicks on same-origin in-base links', async () => {
    const { shouldIntercept } = await import('../packages/core/src/client/entry-logic.ts');
    const a = document.createElement('a');
    a.href = '/sub/guide/intro?x=1#sec';
    document.body.appendChild(a);
    const click = (over: Partial<MouseEvent> = {}) => ({ defaultPrevented: false, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...over }) as MouseEvent;
    window.history.replaceState(null, '', '/sub/other');
    expect(shouldIntercept(click(), a, '/sub/')).toBe('/guide/intro?x=1#sec');
    expect(shouldIntercept(click({ metaKey: true }), a, '/sub/')).toBeNull();
    expect(shouldIntercept(click({ button: 1 }), a, '/sub/')).toBeNull();
    expect(shouldIntercept(click({ defaultPrevented: true }), a, '/sub/')).toBeNull();
    a.target = '_blank';
    expect(shouldIntercept(click(), a, '/sub/')).toBeNull();
    a.removeAttribute('target');
    a.setAttribute('download', '');
    expect(shouldIntercept(click(), a, '/sub/')).toBeNull();
    a.removeAttribute('download');
    // Ngoài base → chặn. (jsdom mặc định origin http://localhost, nên a.origin khớp.)
    expect(shouldIntercept(click(), a, '/other/')).toBeNull();
    a.remove();
  });
});
