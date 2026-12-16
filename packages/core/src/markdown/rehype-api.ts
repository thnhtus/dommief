import { visit } from 'unist-util-visit';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { builtInExtractors, resolveExtractor } from './extractors/registry.js';
import type { ApiEntry, ApiExtractor, ApiExtractorContext } from './extractors/types.js';

// ApiEntry/ApiProp được định nghĩa trung lập trong extractors/types; re-export để
// các import cũ từ './rehype-api.js' và package entry point tiếp tục hoạt động.
export type { ApiEntry, ApiProp, ApiExtractor } from './extractors/types.js';

// Cache theo file tuyệt đối (một entry mỗi file, thay bằng bản mới khi hash đổi — map không phình mãi theo #17).
const apiCache = new Map<string, { hash: string; entries: ApiEntry[] }>();

export function clearApiCache(): void {
  apiCache.clear();
}

export function hashFileContent(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

export function resolveApiSrc(src: string, filePath: string): string {
  const base = filePath ? path.dirname(filePath) : process.cwd();
  return path.isAbsolute(src) ? src : path.resolve(base, src);
}

export interface BuildApiTableOptions {
  /** Extractor registry cho lượt transform; mặc định built-in (React + Vue) + không plugin. */
  extractors?: ApiExtractor[];
  /** Sink nhận cảnh báo cụ thể từ extractor (vd thiếu optional adapter); đẩy vào warnings của trang. */
  warn?: (message: string) => void;
}

export function buildApiTable(
  src: string,
  filePath: string = '',
  options: BuildApiTableOptions = {},
): ApiEntry[] | null {
  const abs = resolveApiSrc(src, filePath);
  let content: string;
  try {
    content = fs.readFileSync(abs, 'utf8');
  } catch {
    return null;
  }
  const hash = hashFileContent(content);
  const cached = apiCache.get(abs);
  if (cached && cached.hash === hash) return cached.entries;

  const extractors = options.extractors ?? builtInExtractors;
  const extractor = resolveExtractor(extractors, abs);
  if (!extractor) {
    options.warn?.(
      `[dommief] <API src="${src}">: không có bộ trích xuất nào xử lý loại file này ` +
        `(${path.extname(abs) || 'unknown'}). Hỗ trợ sẵn: React TS/JS${extractors.some((e) => e.id === 'vue-docgen-api') ? ', Vue SFC' : ''}.`,
    );
    return null;
  }

  // React extractor ném DommiefError api_docgen_unavailable khi thiếu runtime bắt buộc —
  // lỗi đó cố ý truyền lên (không catch), giữ nguyên hành vi cũ. Vue adapter thiếu peer thì
  // tự cảnh báo mềm qua ctx.warn + trả null.
  const extractorCtx: ApiExtractorContext = {};
  if (options.warn) extractorCtx.warn = options.warn;
  const components = extractor.extract({ absPath: abs, content, src }, extractorCtx);
  if (!components) return null;

  const entries: ApiEntry[] = components.map((c) => ({
    displayName: c.displayName,
    description: c.description || '',
    props: c.props,
    src: abs,
    hash,
  }));

  apiCache.set(abs, { hash, entries });
  return entries;
}

export interface RehypeApiOptions {
  extractors?: ApiExtractor[];
}

export function rehypeApi(options: RehypeApiOptions = {}) {
  return (tree: any, file: any) => {
    // file.data.apiSrcFiles: để caller (vite/plugin.ts) `addWatchFile` từng file — Vite chỉ tự
    // watch file.md, không biết plugin có đọc thêm .tsx/.vue (#17).
    const apis: any[] = Array.isArray((file?.data as any)?.apis) ? (file.data as any).apis : [];
    const watched: string[] = Array.isArray((file?.data as any)?.apiSrcFiles) ? (file.data as any).apiSrcFiles : [];
    const warnings: string[] = Array.isArray((file?.data as any)?.warnings) ? (file.data as any).warnings : [];
    const filePath = String((file as any)?.path ?? '');

    visit(tree, 'element', (node: any, index: number | undefined, parent: any) => {
      if (!parent || typeof index !== 'number') return;
      if (String(node.tagName).toLowerCase() !== 'api') return;
      const src = String(node.properties?.src ?? '');
      if (!src) return;

      const abs = resolveApiSrc(src, filePath);
      let extractorWarned = false;
      const data = buildApiTable(src, filePath, {
        extractors: options.extractors ?? builtInExtractors,
        warn: (m: string) => {
          extractorWarned = true;
          warnings.push(m);
        },
      });
      watched.push(abs);
      // Nếu extractor đã phát cảnh báo cụ thể/actionable (vd thiếu optional adapter, không hỗ trợ
      // loại file) thì không đẩy thêm cảnh báo parse chung gây nhiễu.
      if (!data?.length && !extractorWarned) {
        warnings.push(`<API src="${src}">: ${data ? 'no component found (syntax error or no exported component)' : 'file missing or failed to parse'}: ${abs}`);
      }

      apis.push({ id: hashFileContent(src + filePath).slice(0, 8), src: abs, data });

      parent.children[index] = {
        type: 'element',
        tagName: 'DomApi',
        properties: {
          src: abs,
          data: data ? JSON.stringify(data) : undefined,
        },
        children: [],
      };
    });

    if (file?.data) {
      (file.data as any).apis = apis;
      (file.data as any).apiSrcFiles = watched;
      (file.data as any).warnings = warnings;
    }
  };
}
