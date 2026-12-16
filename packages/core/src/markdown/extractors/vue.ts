import { createRequire } from 'node:module';
import path from 'node:path';
import type { ApiExtractor, ExtractedComponent } from './types.js';

// vue-docgen-api là OPTIONAL peer dependency: chỉ cần khi document file `.vue`.
// Không ném lỗi khi vắng mặt (khác với react-docgen-typescript vốn là dependency bắt buộc);
// trả về cảnh báo cài đặt actionable qua ctx.warn để build React-only không bao giờ bị ảnh hưởng.
let vueDocgen: any | undefined | null; // null = đã thử nạp nhưng chưa cài
let loadAttempted = false;

function loadVueDocgen(): any | undefined {
  if (loadAttempted) return vueDocgen ?? undefined;
  loadAttempted = true;
  try {
    vueDocgen = createRequire(import.meta.url)('vue-docgen-api');
  } catch {
    vueDocgen = null;
  }
  return vueDocgen ?? undefined;
}

function asList(value: unknown): any[] {
  if (!value) return [];
  return Array.isArray(value) ? value : Object.values(value as Record<string, unknown>);
}

function mapVueDocs(docs: any[]): ExtractedComponent[] {
  return (docs || []).map((d: any) => {
    const props = asList(d.props).map((p: any) => ({
      name: p.name,
      type: p.type?.name ?? (typeof p.type === 'string' ? p.type : '') ?? '',
      required: !!p.required,
      description: p.description || '',
      defaultValue: p.defaultValue?.value,
    }));

    let description: string = d.description || '';
    const events = asList(d.events);
    const slots = asList(d.slots);
    const extra: string[] = [];
    if (events.length) extra.push(`**Events:** ${events.map((e: any) => `\`${e.name}\``).join(', ')}`);
    if (slots.length) extra.push(`**Slots:** ${slots.map((s: any) => `\`${s.name}\``).join(', ')}`);
    if (extra.length) description = [description, ...extra].filter(Boolean).join('\n\n');

    return {
      displayName: d.displayName || path.basename(String(d.__file || ''), '.vue') || 'VueComponent',
      description,
      props,
    };
  });
}

/** Built-in Vue 3 SFC extractor qua vue-docgen-api (optional adapter). */
export const vueExtractor: ApiExtractor = {
  id: 'vue-docgen-api',

  handles(absPath: string): boolean {
    return /\.vue$/i.test(absPath);
  },

  extract({ absPath, content }, ctx): ExtractedComponent[] | null {
    const vdg = loadVueDocgen();
    if (!vdg) {
      ctx?.warn?.(
        `[dommief] <API src="${path.basename(absPath)}">: Vue SFC API extraction cần optional dependency "vue-docgen-api". ` +
          'Cài đặt: pnpm add -D vue-docgen-api',
      );
      return null;
    }

    try {
      const docs =
        typeof vdg.parseSource === 'function'
          ? vdg.parseSource(content, absPath)
          : vdg.parse(absPath);
      return mapVueDocs(Array.isArray(docs) ? docs : [docs]);
    } catch {
      // SFC không parse được / sai cú pháp -> caller cảnh báo chung, không crash.
      return null;
    }
  },
};
