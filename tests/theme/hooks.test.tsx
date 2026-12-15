import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeSite, renderWithSite } from '../helpers/site-fixture.tsx';

// OpenSpec change theme-api-integration-tests (DM-936): test trực tiếp các hook public của
// `dommief/theme-api` bằng provider có kiểm soát, thay vì chỉ qua rendered output/e2e.
const { screen, cleanup, act, waitFor } = await import('@testing-library/react');
afterEach(cleanup);

const {
  useSiteData, useRouteMeta, useT, useLocale, useNavData, useSidebarData,
  usePrefersColor, useSiteSearch, SearchRuntimeProvider, ClientOnly, PREFERS_COLOR_STORAGE_KEY,
} = await import('../../packages/core/src/theme-api.tsx');
const { MemoryRouter } = await import('react-router');
const { render } = await import('@testing-library/react');

/** Render một probe component ghi giá trị hook vào DOM (đọc qua data-testid). */
function Probe({ hook }: { hook: () => unknown }) {
  const value = hook();
  return <div data-testid="out">{JSON.stringify(value)}</div>;
}

const out = () => JSON.parse(screen.getByTestId('out').textContent || 'null');

describe('theme-api hooks', () => {
  it('useSiteData: trả site của provider; không có provider -> {} thay vì throw', () => {
    renderWithSite(<Probe hook={() => useSiteData().title} />);
    expect(out()).toBe('Fixture');
    cleanup();
    render(<Probe hook={() => useSiteData()} />);
    expect(out()).toEqual({});
  });

  it('useRouteMeta: meta của route hiện tại; path lạ -> default { frontmatter: {} }', () => {
    renderWithSite(<Probe hook={() => useRouteMeta().frontmatter.title} />, { path: '/vi-VN/guide/intro' });
    expect(out()).toBe('Giới thiệu');
    cleanup();
    renderWithSite(<Probe hook={() => useRouteMeta()} />, { path: '/khong-co' });
    expect(out()).toEqual({ frontmatter: {} });
  });

  it('useLocale: theo path (base mode) và suffix mode', () => {
    renderWithSite(<Probe hook={() => useLocale()} />, { path: '/vi-VN/guide/intro' });
    expect(out()).toBe('vi-VN');
    cleanup();
    // Suffix mode: mọi locale base '/'; locale của trang đến từ `route.locale` (đường dẫn có suffix).
    const suffixSite = makeSite({
      locales: [{ id: 'en-US', name: 'English', base: '/', suffix: '.en' }, { id: 'vi-VN', name: 'Tiếng Việt', base: '/', suffix: '.vi' }],
      routes: { 'guide/intro': { id: 'guide/intro', path: '/guide/intro.vi', file: '/x.md', locale: 'vi-VN' } as never },
    });
    renderWithSite(<Probe hook={() => useLocale()} />, { site: suffixSite, path: '/guide/intro.vi' });
    expect(out()).toBe('vi-VN');
  });

  it('useT: fallback key, interpolation {name}, plural theo locale', () => {
    renderWithSite(<Probe hook={() => {
      const t = useT();
      return [t('hello'), t('missing.key'), t('greeting', { name: 'An' }), t('items', { count: 1 }), t('items', { count: 3 })];
    }} />);
    expect(out()).toEqual(['Hello', 'missing.key', 'Hi An', '1 item', '3 items']);
  });

  it('useNavData/useSidebarData: theo locale của path', () => {
    renderWithSite(<Probe hook={() => [useNavData(), useSidebarData()]} />, { path: '/vi-VN/guide/intro' });
    expect(out()[0]).toEqual([{ text: 'Hướng dẫn', link: '/vi-VN/guide/intro' }]);
    expect(out()[1]).toEqual([{ text: 'Hướng dẫn', items: [{ text: 'Giới thiệu', link: '/vi-VN/guide/intro' }] }]);
  });

  it('usePrefersColor: giá trị đã lưu và setPrefers cập nhật attribute', async () => {
    localStorage.setItem(PREFERS_COLOR_STORAGE_KEY, 'dark');
    let setter: ((v: 'light' | 'dark' | 'auto') => void) | undefined;
    renderWithSite(<Probe hook={() => {
      const [color, prefers, set] = usePrefersColor();
      setter = set;
      return [color, prefers];
    }} />);
    await waitFor(() => expect(out()).toEqual(['dark', 'dark']));
    act(() => setter!('light'));
    expect(document.documentElement.getAttribute('data-prefers-color')).toBe('light');
    localStorage.clear();
  });

  it('useSiteSearch: dùng runtime được inject qua SearchRuntimeProvider (không spawn Worker)', async () => {
    const runtime = { search: vi.fn(async () => ({ hits: [{ id: 'h1' }] })) };
    // Biến module-level thay vì state: test chỉ cần kết quả search() trả về.
    let result: unknown;
    function SearchProbe() {
      const { search } = useSiteSearch();
      return <button data-testid="go" onClick={async () => { result = await search('q'); }}>go</button>;
    }
    renderWithSite(<SearchRuntimeProvider value={runtime as never}><SearchProbe /></SearchRuntimeProvider>);
    await act(async () => { screen.getByTestId('go').click(); });
    expect(runtime.search).toHaveBeenCalledWith('q', 'en-US');
    expect(result).toEqual({ hits: [{ id: 'h1' }] });
  });

  it('ClientOnly: render children sau khi mount (hydrate)', async () => {
    renderWithSite(<ClientOnly><span>client-only</span></ClientOnly>);
    await waitFor(() => expect(screen.getByText('client-only')).toBeTruthy());
  });
});
