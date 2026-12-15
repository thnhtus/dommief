import { describe, expect, it, vi } from 'vitest';
import { searchWithProvider, type FetchJson } from '../packages/core/src/client/search-provider.ts';

// Provider abstraction (change search-provider-and-url-redirects): fetch injectable để test
// không gọi mạng thật. Contract giống SearchCore: fail-open ({hits:[], error}), query rỗng -> [].

function fakeFetchJson(res: unknown): { fn: FetchJson; calls: Array<{ url: string; init?: unknown }> } {
  const calls: Array<{ url: string; init?: unknown }> = [];
  return { calls, fn: async (url, init) => { calls.push({ url, init }); return res; } };
}

describe('searchWithProvider', () => {
  it('algolia: gọi endpoint DSN với headers public key và map hits', async () => {
    const f = fakeFetchJson({ hits: [{ objectID: 'a#0', routeId: 'a', path: '/a', pageTitle: 'A', sectionTitle: 'S', value: 'Vite bundler', score: 3 }] });
    const r = await searchWithProvider('vite', { provider: 'algolia', options: { appId: 'APP', apiKey: 'KEY', index: 'docs' } }, f.fn);
    expect(f.calls[0]!.url).toBe('https://APP-dsn.algolia.net/1/indexes/docs/query');
    const init = f.calls[0]!.init as { headers: Record<string, string>; body: string };
    expect(init.headers['X-Algolia-API-Key']).toBe('KEY');
    expect(init.headers['X-Algolia-Application-Id']).toBe('APP');
    expect(JSON.parse(init.body).query).toBe('vite');
    expect(r.error).toBeUndefined();
    expect(r.hits[0]).toMatchObject({ id: 'a#0', routeId: 'a', path: '/a', value: 'Vite bundler' });
    expect(r.hits[0]!.highlight).toEqual({ start: 0, end: 4 });
  });

  it('meilisearch: gọi host/indexes/<index>/search với Bearer key và body q', async () => {
    const f = fakeFetchJson({ hits: [{ id: 'b#1', routeId: 'b', path: '/b', pageTitle: 'B', sectionTitle: 'S', value: 'Redirect map', score: 2 }] });
    const r = await searchWithProvider('redirect', { provider: 'meilisearch', options: { host: 'https://search.example.com/', apiKey: 'K', index: 'docs' } }, f.fn);
    expect(f.calls[0]!.url).toBe('https://search.example.com/indexes/docs/search');
    const init = f.calls[0]!.init as { headers: Record<string, string>; body: string };
    expect(init.headers.Authorization).toBe('Bearer K');
    expect(JSON.parse(init.body).q).toBe('redirect');
    expect(r.hits.map((h) => h.routeId)).toEqual(['b']);
  });

  it('query rỗng -> [] và không gọi mạng', async () => {
    const f = fakeFetchJson({});
    expect((await searchWithProvider('   ', { provider: 'algolia', options: {} }, f.fn)).hits).toEqual([]);
    expect(f.calls.length).toBe(0);
  });

  it('thiếu option -> {hits:[], error}, không throw', async () => {
    const r = await searchWithProvider('x', { provider: 'algolia', options: { appId: 'APP' } }, fakeFetchJson({}).fn);
    expect(r.hits).toEqual([]);
    expect(r.error).toContain('apiKey');
  });

  it('fetch lỗi -> {hits:[], error} (fail-open)', async () => {
    const fn: FetchJson = async () => { throw new Error('HTTP 500'); };
    const r = await searchWithProvider('x', { provider: 'meilisearch', options: { host: 'https://h', apiKey: 'K', index: 'i' } }, fn);
    expect(r.hits).toEqual([]);
    expect(r.error).toBe('HTTP 500');
  });

  it('provider "local" không phải provider ngoài -> error', async () => {
    const r = await searchWithProvider('x', { provider: 'local', options: {} }, fakeFetchJson({}).fn);
    expect(r.error).toContain('không phải provider ngoài');
  });
});
