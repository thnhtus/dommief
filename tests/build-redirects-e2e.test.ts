import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSite } from './helpers/fixture-site.ts';

// Build thật với `redirects` + base '/sub/' để chứng minh emitter ghi HTML redirect đúng chỗ,
// không đè trang thật, và chứa đủ meta refresh/canonical/noindex/script.
const s = createSite('build-redirects', {
  config: `export default { title: 'Fixture', base: '/sub/', redirects: { '/old/': '/guide/get-started', '/guide/get-started/old': '/guide/get-started' } };\n`,
});
const read = s.read;

describe('dommief build: redirects (base /sub/)', () => {
  beforeAll(() => { s.build(); }, 180_000);
  afterAll(() => s.cleanup());

  it('phát index.html ở path nguồn', () => {
    expect(fs.existsSync(path.join(s.dist, 'old/index.html'))).toBe(true);
  });

  it('HTML redirect có meta refresh, canonical theo base, noindex và script', () => {
    const html = read('old/index.html');
    expect(html).toContain('http-equiv="refresh"');
    expect(html).toContain('url=/sub/guide/get-started');
    expect(html).toContain('<link rel="canonical" href="/sub/guide/get-started">');
    expect(html).toContain('name="robots" content="noindex"');
    expect(html).toContain('location.replace("/sub/guide/get-started"');
  });

  it('không đè trang thật khi redirect trùng route', () => {
    const html = read('guide/get-started/index.html');
    expect(html).toContain('Guide-marker');
    expect(html).not.toContain('http-equiv="refresh"');
  });
});
