import fs from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { createSite } from './helpers/fixture-site.ts';

// OpenSpec change content-aware-chunking (DM-938): build thật, xem file chunk phát ra.
const s = createSite('chunking');
afterAll(() => s.cleanup());

function assets(): string[] {
  return fs.readdirSync(s.dist + '/assets');
}

describe('client build chunking', () => {
  it('mặc định: có react-*.js và router-*.js, entry không còn react-dom', () => {
    s.build();
    const files = assets();
    expect(files.some((f) => f.startsWith('react-'))).toBe(true);
    expect(files.some((f) => f.startsWith('router-'))).toBe(true);
    const entry = files.find((f) => /^index-.*\.js$/.test(f))!;
    const code = fs.readFileSync(s.dist + '/assets/' + entry, 'utf8');
    expect(code).not.toMatch(/react-dom/);
  }, 180_000);

  it("chunking: 'off' -> không tách vendor; chunkGroups tuỳ biến -> chunk 'heavy'", () => {
    fs.writeFileSync(s.dir + '/dommief.config.ts', "export default { title: 'Fixture', base: '/sub/', build: { chunking: 'off' } };\n");
    s.build();
    expect(assets().some((f) => f.startsWith('react-'))).toBe(false);

    fs.writeFileSync(s.dir + '/dommief.config.ts', "export default { title: 'Fixture', base: '/sub/', build: { chunkGroups: { heavy: ['react-dom'] } } };\n");
    s.build();
    expect(assets().some((f) => f.startsWith('heavy-'))).toBe(true);
    expect(assets().some((f) => f.startsWith('react-'))).toBe(true); // các nhóm mặc định khác vẫn còn
  }, 180_000);
});
