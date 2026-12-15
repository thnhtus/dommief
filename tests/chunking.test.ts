import { describe, expect, it } from 'vitest';
import { createManualChunks } from '../packages/core/src/build.ts';

// OpenSpec change content-aware-chunking (DM-938): vendor split theo package.
describe('createManualChunks', () => {
  const id = (pkg: string) => `/repo/node_modules/${pkg}/index.js`;

  it('nhóm mặc định: react/react-dom/scheduler -> react, react-router -> router, minisearch -> search', () => {
    const m = createManualChunks();
    expect(m(id('react'))).toBe('react');
    expect(m(id('react-dom'))).toBe('react');
    expect(m(id('scheduler'))).toBe('react');
    expect(m(id('react-router'))).toBe('router');
    expect(m(id('minisearch'))).toBe('search');
  });

  it('khớp cả path lồng của pnpm và scoped package', () => {
    const m = createManualChunks();
    expect(m('/repo/node_modules/.pnpm/react-dom@19/node_modules/react-dom/client.js')).toBe('react');
    expect(m('/repo/node_modules/@scope/pkg/index.js')).toBeUndefined();
  });

  it('code của app (không qua node_modules) -> undefined (entry chunk)', () => {
    const m = createManualChunks();
    expect(m('/repo/packages/core/src/client/entry-client.tsx')).toBeUndefined();
    expect(m('/repo/docs/guide/intro.md')).toBeUndefined();
  });

  it('user chunkGroups đè lên nhóm mặc định', () => {
    const m = createManualChunks({ heavy: ['minisearch'], react: ['react-dom'] });
    expect(m(id('minisearch'))).toBe('heavy');
    expect(m(id('react-dom'))).toBe('react');
    expect(m(id('react'))).toBe('react'); // nhóm mặc định react vẫn còn
  });
});
