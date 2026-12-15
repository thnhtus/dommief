import fs from 'node:fs';
import { Writable } from 'node:stream';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { dommiefPlugin } from '../packages/core/src/vite/plugin.ts';
import { previewFallbackPlugin } from '../packages/core/src/vite/previewFallback.ts';

// OpenSpec change vite-plugin-mode (DM-932): plugin khai mode, SPA fallback dùng chung.
const root = process.cwd();
function findPlugin(mode?: 'dev' | 'preview' | 'all') {
  const plugins = dommiefPlugin({ root, ...(mode ? { mode } : {}) }) as unknown as Array<Record<string, unknown>>;
  return plugins[0]!;
}

describe('dommiefPlugin mode', () => {
  it("mặc định 'dev': có configureServer, không có configurePreviewServer", () => {
    const p = findPlugin();
    expect(typeof p.configureServer).toBe('function');
    expect(p.configurePreviewServer).toBeUndefined();
  });

  it("'preview': chỉ có configurePreviewServer (fallback outDir/base từ config)", () => {
    const p = findPlugin('preview');
    expect(p.configureServer).toBeUndefined();
    expect(typeof p.configurePreviewServer).toBe('function');
  });

  it("'all': có cả hai", () => {
    const p = findPlugin('all');
    expect(typeof p.configureServer).toBe('function');
    expect(typeof p.configurePreviewServer).toBe('function');
  });

  it('mode không hợp lệ -> DommiefError invalid_plugin_mode liệt kê giá trị hợp lệ', () => {
    let err: any;
    try { dommiefPlugin({ root, mode: 'nope' as never }); } catch (e) { err = e; }
    expect(err.code).toBe('invalid_plugin_mode');
    expect(err.message).toContain('dev, preview, all');
  });
});

describe('previewFallbackPlugin (dùng chung với dommief preview)', () => {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'dommief-pfb-'));
  fs.writeFileSync(path.join(outDir, 'index.html'), '<!doctype html><html><body>SHELL</body></html>');
  fs.mkdirSync(path.join(outDir, 'guide', 'intro'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'guide', 'intro', 'index.html'), '<!doctype html><html><body>INTRO</body></html>');
  fs.writeFileSync(path.join(outDir, '404.html'), '<!doctype html><html><body>NOT-FOUND</body></html>');

  // Chạy middleware qua một preview server giả: chỉ cần `middlewares.use` ghi lại handler.
  // Response giả là một Writable thật, vì middleware dùng fs.createReadStream(file).pipe(res).
  function run(url: string) {
    let handler: any;
    const fake = { middlewares: { use: (fn: any) => { handler = fn; } } };
    (previewFallbackPlugin({ outDir, base: '/sub/' }).configurePreviewServer as any)(fake);
    return new Promise<{ status: number; body: string; next: boolean }>((resolve) => {
      const chunks: Buffer[] = [];
      const res = new Writable({
        write(chunk, _enc, cb) { chunks.push(Buffer.from(chunk)); cb(); },
      }) as Writable & { statusCode: number; setHeader: () => void };
      res.statusCode = 200;
      res.setHeader = () => {};
      res.on('finish', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString(), next: false }));
      handler({ method: 'GET', url }, res, () => resolve({ status: 0, body: '', next: true }));
    });
  }

  it('route không có dấu / cuối phục vụ <dir>/index.html, không phải shell', async () => {
    const r = await run('/sub/guide/intro');
    expect(r.body).toContain('INTRO');
    expect(r.body).not.toContain('SHELL');
  });

  it('URL chưa build -> 404.html với status 404', async () => {
    const r = await run('/sub/khong-co');
    expect(r.status).toBe(404);
    expect(r.body).toContain('NOT-FOUND');
  });

  it('ngoài base -> 404, không next()', async () => {
    const r = await run('/ngoai-base');
    expect(r.status).toBe(404);
    expect(r.next).toBe(false);
  });

  it('asset có đuôi file -> nhường static handler (next)', async () => {
    const r = await run('/sub/guide/intro/x.css');
    expect(r.next).toBe(true);
  });
});
