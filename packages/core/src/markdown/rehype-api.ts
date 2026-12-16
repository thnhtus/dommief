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
  /** Extractor registry cho lượt transform; mặc định built-in (React + Vue + CEM) + không plugin. */
  extractors?: ApiExtractor[];
  /** Sink nhận cảnh báo cụ thể từ extractor (vd thiếu optional adapter); đẩy vào warnings của trang. */
  warn?: (message: string) => void;
  /** Chọn một element trong nguồn nhiều thành phần (vd `<API element="my-button">` cho manifest CEM). */
  selector?: string;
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

  let allEntries: ApiEntry[];
  const cached = apiCache.get(abs);
  if (cached && cached.hash === hash) {
    allEntries = cached.entries;
  } else {
    const extractors = options.extractors ?? builtInExtractors;
    const extractor = resolveExtractor(extractors, abs);
    if (!extractor) {
      options.warn?.(
        `[dommief] <API src="${src}">: không có bộ trích xuất nào xử lý loại file này ` +
          `(${path.extname(abs) || 'unknown'}). Hỗ trợ sẵn: React TS/JS${extractors.some((e) => e.id === 'vue-docgen-api') ? ', Vue SFC' : ''}${extractors.some((e) => e.id === 'custom-elements-manifest') ? ', Web Components manifest' : ''}.`,
      );
      return null;
    }

    const extractorCtx: ApiExtractorContext = {};
    if (options.warn) extractorCtx.warn = options.warn;
    // React extractor ném DommiefError api_docgen_unavailable khi thiếu runtime bắt buộc —
    // lỗi đó cố ý truyền lên (không catch), giữ nguyên hành vi cũ. Vue/CEM adapter thiếu
    // optional toolchain thì tự cảnh báo mềm qua ctx.warn + trả null.
    const components = extractor.extract({ absPath: abs, content, src }, extractorCtx);
    if (!components) return null;

    const fresh: ApiEntry[] = components.map((c) => ({
      displayName: c.displayName,
      description: c.description || '',
      props: c.props,
      ...(c.selectorKeys ? { selectorKeys: c.selectorKeys } : {}),
      src: abs,
      hash,
    }));
    apiCache.set(abs, { hash, entries: fresh });
    allEntries = fresh;
  }

  // Chọn một element trong nguồn nhiều thành phần (manifest CEM, file nhiều component).
  // Lọc SAU cache để một manifest dùng chung một bản parse/hash và mỗi thẻ <API> chọn độc lập.
  const selector = options.selector?.trim();
  if (selector) {
    const sel = selector.toLowerCase();
    const matches = allEntries.filter((e) =>
      [e.displayName, ...(e.selectorKeys ?? [])]
        .filter(Boolean)
        .map((k) => String(k).toLowerCase())
        .includes(sel),
    );
    if (!matches.length) {
      const available = allEntries.map((e) => e.displayName).filter(Boolean).join(', ');
      options.warn?.(
        `[dommief] <API src="${src}" element="${selector}">: no element matches "${selector}"` +
          `${available ? ` — available: ${available}` : ''}.`,
      );
      return null;
    }
    return matches;
  }

  return allEntries;
}

export interface RehypeApiOptions {
  extractors?: ApiExtractor[];
}

export function rehypeApi(options: RehypeApiOptions = {}) {
  return (tree: any, file: any) => {
    // file.data.apiSrcFiles: để caller (vite/plugin.ts) `addWatchFile` từng file — Vite chỉ tự
    // watch file.md, không biết plugin có đọc thêm .tsx/.vue/.json (#17).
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
      // hast lowercases attribute names; `element` đã là chữ thường.
      const element = node.properties?.element != null ? String(node.properties.element) : undefined;
      let extractorWarned = false;
      const data = buildApiTable(src, filePath, {
        extractors: options.extractors ?? builtInExtractors,
        warn: (m: string) => {
          extractorWarned = true;
          warnings.push(m);
        },
        ...(element ? { selector: element } : {}),
      });
      watched.push(abs);
      // Nếu extractor đã phát cảnh báo cụ thể/actionable (thiếu optional adapter, không hỗ trợ
      // loại file, sai selector) thì không đẩy thêm cảnh báo parse chung gây nhiễu.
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
