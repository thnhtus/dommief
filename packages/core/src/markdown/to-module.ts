import { toEstree } from 'hast-util-to-estree';
import { toJs, jsx } from 'estree-util-to-js';
import { visit } from 'unist-util-visit';

/** Specifier mà plugin `dommief:markdown` resolve về `client/index.tsx` của package. */
export const CLIENT_MODULE = 'dommief/client';

export interface ModuleImage { name: string; specifier: string }

/** `title` của `<code src title>` được rehypeDemo đưa vào `demos` — gắn lên element trước khi serialize. */
function applyDemoTitles(hast: any, demos: { id: string; title?: string }[]): void {
  const byId = new Map<string, string>();
  for (const d of demos) if (d.title) byId.set(d.id, d.title);
  if (!byId.size) return;
  visit(hast, 'element', (node: any) => {
    if (node.tagName !== 'DomDemo' && node.tagName !== 'DumiDemo') return;
    const id = node.properties?.id;
    if (id == null) return;
    const title = byId.get(String(id));
    if (title && node.properties.title == null) node.properties.title = title;
  });
}

export function toModule(hast: any, meta: { frontmatter: unknown; toc: unknown; texts?: unknown }, images: ModuleImage[] = [], demos: { id: string; source: string; src?: string; title?: string }[] = []): string {
  // `texts` chỉ dùng để build search index lúc build (buildSearchIndex nhận trực tiếp PageMeta từ
  // transformMarkdown, không đọc export này) — bỏ khỏi bundle gửi cho trình duyệt (#20).
  const { texts: _texts, ...clientMeta } = meta;
  applyDemoTitles(hast, demos);
  const estree = toEstree(hast, { elementAttributeNameCase: 'react' }) as any;
  const { value: code } = toJs(estree, { handlers: jsx });
  let body = code.replace(/;\s*$/, '').trim();
  const imageImports = images.map((im, i) => {
    body = body.split(`src="${im.name}"`).join(`src={__dmImg${i}}`);
    return `import __dmImg${i} from ${JSON.stringify(im.specifier)};\n`;
  }).join('');
  for (const n of ['DemoCard']) {
    body = body.replaceAll(`<${n.toLowerCase()}`, `<${n}`).replaceAll(`</${n.toLowerCase()}`, `</${n}`);
  }
  const used = ['DomDemo', 'DumiDemo', 'DomApi', 'DumiApi', 'DemoCard'].filter((n) => new RegExp(`<${n}[\\s/>]`).test(body));
  const clientNames = [...used];
  if (demos.length) clientNames.push('registerDemo');
  const clientImport = clientNames.length ? `import { ${Array.from(new Set(clientNames)).join(', ')} } from '${CLIENT_MODULE}';\n` : '';
  const demoImports = demos.map((d) => {
    const specifier = d.src ? d.src : `virtual:dommief-demo/${d.id}`;
    return `import Demo_${d.id} from ${JSON.stringify(specifier)};\n`;
  }).join('');
  const demoRegs = demos.map((d) => `registerDemo(${JSON.stringify(d.id)}, Demo_${d.id});\n`).join('');
  return `import React from 'react';
${imageImports}${clientImport}${demoImports}${demoRegs}export default function Content(){ return (
${body}
); }
export const meta = ${JSON.stringify(clientMeta)};
`;
}
