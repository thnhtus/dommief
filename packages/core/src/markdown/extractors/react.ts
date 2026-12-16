import { createRequire } from 'node:module';
import { DommiefError } from '../errors.js';
import type { ApiExtractor, ExtractedComponent } from './types.js';

// Nạp react-docgen-typescript (kéo theo cả TypeScript) CHỈ khi trang có `<API>` tới source React:
// import tĩnh ở đầu sẽ làm mọi site crash lúc khởi động nếu typescript cài được không có API JS cũ (TS 7).
let docgen: typeof import('react-docgen-typescript') | undefined;
function loadDocgen(): typeof import('react-docgen-typescript') {
  if (docgen) return docgen;
  try {
    docgen = createRequire(import.meta.url)('react-docgen-typescript');
    return docgen!;
  } catch (e) {
    // react-docgen-typescript là dependency BẮT BUỘC của dommief; thiếu/sai bản là lỗi cài đặt/môi trường
    // (vd TS 7) -> báo lỗi rõ, không nuốt thành "No API data". Giữ nguyên hành vi rehype-api cũ.
    throw new DommiefError(`<API> cần react-docgen-typescript + typescript 5.x: ${(e as Error).message}`, { code: 'api_docgen_unavailable' });
  }
}

const JS_TS_RE = /\.[mc]?[jt]sx?$/i;

/** Built-in React/TypeScript extractor — hành vi trích xuất chuyển nguyên từ rehype-api.ts. */
export const reactExtractor: ApiExtractor = {
  id: 'react-docgen-typescript',

  handles(absPath: string): boolean {
    return JS_TS_RE.test(absPath);
  },

  extract({ absPath }): ExtractedComponent[] | null {
    // loadDocgen() ngoài try parse: lỗi tải runtime phải ném, không被 catch thành "no component".
    const parser = loadDocgen().withDefaultConfig({});
    let docs: any[];
    try {
      docs = parser.parse(absPath) ?? [];
    } catch {
      // file không parse được (cú pháp lỗi) -> caller cảnh báo, không nuốt im lặng thành data giả.
      return null;
    }

    return (docs || []).map((d: any) => ({
      displayName: d.displayName,
      description: d.description || '',
      props: Object.values(d.props || {}).map((p: any) => ({
        name: p.name,
        type: p.type?.name ?? p.type?.raw ?? '',
        required: !!p.required,
        description: p.description || '',
        defaultValue: p.defaultValue?.value,
      })),
    }));
  },
};
