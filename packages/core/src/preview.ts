import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { preview as vitePreview, type PreviewServer } from 'vite';
import { previewFallbackPlugin } from './vite/previewFallback.js';
import { DommiefError } from './markdown/errors.js';

// Đặc tả: docs/backlog/DM-411.md. Dùng `vite preview` thật (không tự viết static server) + SPA
// fallback cho route bị `ssg.exclude` (shell không có `index.html` ĐÚNG NGHĨA — build.ts đã ghi
// shell = template, nên thực ra MỌI route đều có file; fallback ở đây chỉ cần khi route không có
// thư mục nào khớp, vd điều hướng client-side tới URL động chưa từng build).

export interface PreviewOptions {
  root: string;
  base: string;
  outDir: string;
  port?: number;
  host?: string | boolean;
  open?: boolean;
}

/** Kiểm outDir TRƯỚC khi nghe cổng — preview không tự build (phải nhanh, tất định, "xem đúng cái vừa build"). */
export function assertBuildOutput(outDir: string): void {
  const indexHtml = path.join(outDir, 'index.html');
  if (!fs.existsSync(outDir) || !fs.existsSync(indexHtml)) {
    throw new DommiefError(`không có build output ở "${outDir}". Chạy \`dommief build\` trước.`, { code: 'no_build_output', file: outDir });
  }
}

export async function startPreview(opts: PreviewOptions): Promise<PreviewServer> {
  assertBuildOutput(opts.outDir);
  const server = await vitePreview({
    root: opts.root,
    base: opts.base,
    preview: {
      ...(opts.port !== undefined ? { port: opts.port } : {}),
      ...(opts.host !== undefined ? { host: opts.host } : {}),
      ...(opts.open !== undefined ? { open: opts.open } : {}),
    },
    build: { outDir: opts.outDir },
    plugins: [previewFallbackPlugin({ outDir: opts.outDir, base: opts.base })],
  });
  return server;
}
