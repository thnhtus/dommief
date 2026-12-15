import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSite } from './helpers/fixture-site.ts';

// Change test-coverage task 3.4: entry-server (render(url)) được test qua SSR bundle THẬT mà
// `dommief build` sinh ra (.dommief/server/server.mjs) — entry-server import `virtual:dommief/*`
// nên chỉ Vite plugin thật mới resolve được; unit test trực tiếp file nguồn sẽ không chạy.
const s = createSite('entry-server');

describe('entry-server render(url) qua SSR bundle thật', () => {
  let mod: { render: (url: string) => Promise<string> };
  beforeAll(async () => {
    s.build();
    mod = await import(pathToFileURL(path.join(s.dir, '.dommief', 'server', 'server.mjs')).href);
  }, 180_000);
  afterAll(() => s.cleanup());

  it('render("/") trả HTML đã render cho trang chủ', async () => {
    const html = await mod.render('/');
    expect(typeof html).toBe('string');
    expect(html).toContain('Welcome-marker');
  });

  it('render("/guide/get-started") trả HTML của trang lồng', async () => {
    const html = await mod.render('/guide/get-started');
    expect(html).toContain('Guide-marker');
    expect(html).not.toContain('Welcome-marker');
  });

  it('render lỗi không làm hỏng lần gọi sau (ssr guard được gỡ trong finally)', async () => {
    await expect(mod.render('/khong-co-route-nay')).resolves.toBeTypeOf('string');
    await expect(mod.render('/')).resolves.toContain('Welcome-marker');
  });
});
