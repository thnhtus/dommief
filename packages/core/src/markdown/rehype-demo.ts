import { visit } from 'unist-util-visit';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * remark: ```tsx demo → đánh dấu `data-demo` lên <code>. Phải làm ở remark vì `rehype-raw`
 * dựng lại cây hast và làm mất `node.data.meta`, còn `hProperties` thì sống sót.
 */
export function remarkDemoMeta() {
  return (tree: any) => {
    visit(tree, 'code', (node: any) => {
      if (/\bdemo\b/.test(String(node.meta ?? ''))) {
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, 'data-demo': 'true' } };
      }
    });
    // ponytail: <code> không phải void element — self-closing `<code src=... />` khiến
    // parse5 nest demos sau vào trong code đầu. Chuyển `<code x />` → `<code x></code>`.
    visit(tree, 'html', (node: any) => {
      if (typeof node.value === 'string') {
        node.value = node.value.replace(/<code\s([^>]*)\/>/g, '<code $1></code>');
      }
    });
  };
}

export interface DemoEntry {
  id: string;
  source: string;
  src?: string;
  title?: string;
}

// Cache đọc source file: key `absPath:mtimeMs:size` (cùng kiểu cache docgen — không đọc lại mỗi transform).
const srcCache = new Map<string, string>();

function readDemoSrc(src: string, filePath: string): string | null {
  const base = filePath ? path.dirname(filePath) : process.cwd();
  const abs = path.isAbsolute(src) ? src : path.resolve(base, src);
  try {
    const st = fs.statSync(abs);
    const key = `${abs}:${st.mtimeMs}:${st.size}`;
    const cached = srcCache.get(key);
    if (cached !== undefined) return cached;
    const content = fs.readFileSync(abs, 'utf8');
    srcCache.set(key, content);
    return content;
  } catch {
    return null; // file thiếu hoặc không đọc được → caller warning, không fail build
  }
}

function demoId(source: string, file: string): string {
  return createHash('sha256').update(file + '\n' + source).digest('hex').slice(0, 8);
}

function codeText(node: any): string {
  let out = '';
  visit(node, 'text', (t: any) => { out += t.value; });
  return out;
}

interface DomDemoElement {
  type: 'element';
  tagName: 'DomDemo';
  properties: { id: string; src: string; source: string; title?: string; locale?: string };
  children: never[];
}

function handleCodeSrc(
  node: any,
  filePath: string,
  demos: DemoEntry[],
  warnings: string[],
  locale?: string
): DomDemoElement {
  const src = String(node.properties.src);
  const title = node.properties.title ? String(node.properties.title) : undefined;
  let source = codeText(node).trim();
  if (!source) {
    const fileContent = readDemoSrc(src, filePath);
    if (fileContent === null) {
      warnings.push(`demo_src_missing: "${src}" trong ${filePath} không tồn tại`);
    } else {
      source = fileContent.trim();
    }
  }
  const id = demoId(source || src, filePath);
  const entry: DemoEntry = { id, source, src };
  if (title) entry.title = title;
  demos.push(entry);
  const props: DomDemoElement['properties'] = { id, src, source };
  if (title) props.title = title;
  if (locale) props.locale = locale;
  return {
    type: 'element',
    tagName: 'DomDemo',
    properties: props,
    children: [],
  };
}

export function rehypeDemo() {
  return (tree: any, file: any) => {
    const demos: DemoEntry[] = Array.isArray((file.data as any)?.demos) ? (file.data as any).demos : [];
    const warnings: string[] = ((file.data as any) ??= {}).warnings ??= [];
    const filePath = String((file as any).path ?? '');
    const locale = typeof (file.data as any)?.localeId === 'string' ? (file.data as any).localeId : undefined;

    visit(tree, 'element', (node: any, index: number | undefined, parent: any) => {
      if (!parent || typeof index !== 'number') return;

      // DM-930: HTML lowercases custom tags, normalize <DemoCard>/<demo-card> back to component.
      if (node.tagName === 'democard' || node.tagName === 'demo-card') {
        node.tagName = 'DemoCard';
        return;
      }

      // <code src="./Foo.tsx"> form
      if (node.tagName === 'code' && node.properties?.src) {
        parent.children[index] = handleCodeSrc(node, filePath, demos, warnings, locale);
        return;
      }

      if (node.tagName !== 'pre') return;
      const codeNode = Array.isArray(node.children) ? node.children.find((c: any) => c?.tagName === 'code') : null;
      if (!codeNode) return;
      // Chỉ block khai báo `demo` trong meta (```tsx demo) mới là demo; ```tsx thường vẫn là code.
      if (!codeNode.properties?.dataDemo) return;

      const source = codeText(codeNode).replace(/\n$/, '');
      const id = demoId(source, filePath);
      demos.push({ id, source });
      parent.children[index] = {
        type: 'element',
        tagName: 'DomDemo',
        properties: { id, source, ...(locale ? { locale } : {}) },
        children: [],
      };
    });

    // DM-930/931: fence `:::demo-card` được remark-container render thành <section class="dommief-demo-card"
    // title description> (HTML tĩnh, không qua component DemoCard). Visit này chạy SAU visit trên, khi các
    // <code src> đã thành DomDemo; nó nở thuộc tính hand-off thành cấu trúc card giống hệt DemoCard React
    // (h3 title, p description, div __body bọc demo) để tiêu đề/mô tả hiển thị khi SSR/JS-off.
    // Chỉ khớp section do fence sinh ra (mang title/description hand-off); đường dẫn JSX <DemoCard> là
    // tagName "DemoCard", không phải <section>, nên không bị xử lý ở đây.
    visit(tree, 'element', (node: any) => {
      if (node.tagName !== 'section') return;
      const rawCls = node.properties?.className;
      const cls = Array.isArray(rawCls) ? rawCls.join(' ') : String(rawCls ?? '');
      if (!/\bdommief-demo-card\b/.test(cls)) return;

      const props = node.properties ?? {};
      const hasHandoff = props.title != null || props.description != null;
      if (!hasHandoff) return; // card không title/desc hoặc đã nở (idempotent: sau khi xóa thuộc tính).

      const title = props.title != null ? String(props.title) : undefined;
      const description = props.description != null ? String(props.description) : undefined;
      delete props.title;
      delete props.description;

      const bodyChildren: any[] = Array.isArray(node.children) ? node.children : [];
      const built: any[] = [];
      if (title) {
        built.push({ type: 'element', tagName: 'h3', properties: { className: ['dommief-demo-card__title'] }, children: [{ type: 'text', value: title }] });
      }
      if (description) {
        built.push({ type: 'element', tagName: 'p', properties: { className: ['dommief-demo-card__desc'] }, children: [{ type: 'text', value: description }] });
      }
      built.push({ type: 'element', tagName: 'div', properties: { className: ['dommief-demo-card__body'] }, children: bodyChildren });
      node.children = built;
    });

    (file.data as any).demos = demos;
  };
}
