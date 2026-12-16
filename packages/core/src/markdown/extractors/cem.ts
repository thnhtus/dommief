import path from 'node:path';
import type { ApiExtractor, ExtractedComponent } from './types.js';

// Web Components / Custom Elements Manifest (CEM) extractor.
// Reads a pre-generated `custom-elements.json` (the `custom-elements-manifest` format
// produced by @custom-elements-manifest/analyzer for Lit, Stencil, FAST, Ionic, Vaadin,
// Angular Elements, ...). dommief does NOT run the analyzer and has no native compiler
// dependency: the library generates + ships the manifest; this adapter only parses JSON.

interface CemType {
  text?: string;
}
interface CemProp {
  name?: string;
  description?: string;
  type?: CemType;
  defaultValue?: { value?: string } | string;
  default?: string;
  required?: boolean;
  privacy?: string;
  attribute?: string;
  kind?: string;
}
interface CemNamed {
  name?: string;
  description?: string;
}
interface CemDeclaration {
  kind?: string;
  customElement?: boolean;
  tagName?: string;
  name?: string;
  description?: string;
  attributes?: CemProp[];
  members?: CemProp[];
  events?: CemNamed[];
  slots?: CemNamed[];
  cssProperties?: CemNamed[];
  cssParts?: CemNamed[];
}
interface CemModule {
  declarations?: CemDeclaration[];
}
interface CemManifest {
  schemaVersion?: string;
  modules?: CemModule[];
}

function defaultValueText(p: CemProp): string | undefined {
  const dv = p.defaultValue;
  if (dv == null) return p.default;
  if (typeof dv === 'string') return dv;
  return dv.value ?? p.default;
}

function asList<T>(value: T | T[] | undefined | null): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : Object.values(value as Record<string, T>);
}

function mapDeclaration(d: CemDeclaration): ExtractedComponent {
  const displayName = d.tagName || d.name || 'CustomElement';

  // Collapse reflected attribute + class field pairs. Prefer the explicit
  // `attributes[]` list, then add public fields not already represented.
  const byName = new Map<string, CemProp>();
  const attrKeys = new Set<string>();

  for (const a of asList(d.attributes)) {
    if (!a?.name) continue;
    const key = a.name.toLowerCase();
    attrKeys.add(key);
    byName.set(key, a);
  }

  for (const m of asList(d.members)) {
    if (!m?.name) continue;
    if (m.privacy && m.privacy !== 'public') continue; // private/protected members are not API
    const key = m.name.toLowerCase();
    if (byName.has(key)) continue;
    if (m.attribute && attrKeys.has(m.attribute.toLowerCase())) continue; // reflected attr+field pair
    byName.set(key, m);
  }

  const props = [...byName.values()].map((p) => ({
    name: p.name as string,
    type: p.type?.text ?? '',
    required: !!p.required,
    description: p.description || '',
    defaultValue: defaultValueText(p),
  }));

  const descriptionParts: string[] = [d.description || ''];
  const events = asList(d.events).filter((e) => e?.name);
  // Slot mặc định (anonymous <slot>) có name = "" — vẫn giữ, hiển thị là (default).
  const slots = asList(d.slots).filter((s) => s);
  const cssProps = asList(d.cssProperties).filter((c) => c?.name);
  const cssParts = asList(d.cssParts).filter((c) => c?.name);

  if (events.length) {
    descriptionParts.push(
      `**Events:** ${events.map((e) => `\`${e.name}\`${e.description ? ' — ' + e.description : ''}`).join(', ')}`,
    );
  }
  if (slots.length) {
    descriptionParts.push(
      `**Slots:** ${slots.map((s) => `\`${s.name || '(default)'}\`${s.description ? ' — ' + s.description : ''}`).join(', ')}`,
    );
  }
  if (cssProps.length) {
    descriptionParts.push(`**CSS Properties:** ${cssProps.map((c) => `\`${c.name}\``).join(', ')}`);
  }
  if (cssParts.length) {
    descriptionParts.push(`**CSS Parts:** ${cssParts.map((c) => `\`${c.name}\``).join(', ')}`);
  }

  return {
    displayName,
    description: descriptionParts.filter(Boolean).join('\n\n'),
    props,
    selectorKeys: [d.tagName, d.name].filter(Boolean) as string[],
  };
}

export const cemExtractor: ApiExtractor = {
  id: 'custom-elements-manifest',

  handles(absPath: string): boolean {
    return /custom-elements\.json$/i.test(absPath) || /\.cem\.json$/i.test(absPath);
  },

  extract({ absPath, content }, ctx): ExtractedComponent[] | null {
    let manifest: CemManifest;
    try {
      manifest = JSON.parse(content) as CemManifest;
    } catch {
      ctx?.warn?.(
        `[dommief] <API src="${path.basename(absPath)}">: invalid Custom Elements Manifest (not valid JSON).`,
      );
      return null;
    }

    const modules = manifest?.modules;
    if (!Array.isArray(modules)) {
      ctx?.warn?.(
        `[dommief] <API src="${path.basename(absPath)}">: not a Custom Elements Manifest (missing "modules").`,
      );
      return null;
    }

    const declarations: CemDeclaration[] = [];
    for (const mod of modules) {
      for (const d of asList(mod?.declarations)) {
        if (d && (d.customElement === true || d.tagName)) declarations.push(d);
      }
    }

    if (!declarations.length) {
      ctx?.warn?.(
        `[dommief] <API src="${path.basename(absPath)}">: manifest contains no custom elements.`,
      );
      return null;
    }

    return declarations.map(mapDeclaration);
  },
};
