import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { builtInExtractors, resolveExtractor } from '../packages/core/src/markdown/extractors/registry.ts';
import { buildApiTable, clearApiCache } from '../packages/core/src/markdown/rehype-api.ts';

// CEM extractor đọc manifest JSON thuần (không cần @custom-elements-manifest/analyzer
// hay compiler ngoài), nên toàn bộ test dùng fixture nội bộ deterministic.

const dirs: string[] = [];
function tmpDir(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-cem-'));
  dirs.push(d);
  return d;
}
function writeMd(dir: string): string {
  const md = path.join(dir, 'index.md');
  fs.writeFileSync(md, '# Components');
  return md;
}

const MANIFEST = {
  schemaVersion: '1.0.0',
  modules: [
    {
      kind: 'javascript-module',
      path: 'index.js',
      declarations: [
        {
          kind: 'class',
          customElement: true,
          tagName: 'my-button',
          name: 'MyButton',
          description: 'A button',
          attributes: [
            { name: 'label', description: 'Button label', type: { text: 'string' }, defaultValue: { value: "'OK'" } },
            { name: 'disabled', description: 'Disabled state', type: { text: 'boolean' }, defaultValue: { value: 'false' } },
          ],
          events: [{ name: 'press', description: 'fired on press' }],
          slots: [{ name: '', description: 'default slot' }],
          cssProperties: [{ name: '--btn-bg', description: 'background' }],
          cssParts: [{ name: 'root', description: 'root part' }],
        },
        {
          kind: 'class',
          customElement: true,
          tagName: 'my-card',
          name: 'MyCard',
          description: 'A card',
          attributes: [{ name: 'title', description: 'Card title', type: { text: 'string' } }],
          slots: [{ name: 'header' }, { name: '' }],
        },
      ],
    },
  ],
};

function writeManifest(dir: string, content: unknown = JSON.stringify(MANIFEST)): string {
  const file = path.join(dir, 'custom-elements.json');
  fs.writeFileSync(file, content as string);
  return file;
}

afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
  clearApiCache();
});

describe('CEM extractor routing', () => {
  it('handles custom-elements.json / *.cem.json and ignores generic json', () => {
    const cem = builtInExtractors.find((e) => e.id === 'custom-elements-manifest')!;
    expect(cem.handles('/pkg/custom-elements.json')).toBe(true);
    expect(cem.handles('/pkg/dist/button.cem.json')).toBe(true);
    expect(cem.handles('/pkg/data.json')).toBe(false);
    expect(resolveExtractor(builtInExtractors, '/x/custom-elements.json')?.id).toBe('custom-elements-manifest');
    expect(resolveExtractor(builtInExtractors, '/x/stuff.json')).toBeUndefined();
  });
});

describe('CEM manifest extraction + selection', () => {
  it('extracts one selected element with props, events, slots and CSS', () => {
    const dir = tmpDir();
    writeManifest(dir);
    const md = writeMd(dir);
    const warnings: string[] = [];

    const data = buildApiTable('./custom-elements.json', md, {
      extractors: builtInExtractors,
      selector: 'my-button',
      warn: (m) => warnings.push(m),
    });

    expect(warnings).toEqual([]);
    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(1);
    const btn = data![0];
    expect(btn.displayName).toBe('my-button');
    const names = btn.props.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(['label', 'disabled']));
    const label = btn.props.find((p) => p.name === 'label');
    expect(label?.type).toMatch(/string/i);
    expect(String(label?.defaultValue ?? '')).toContain('OK');
    expect(btn.description).toContain('Events');
    expect(btn.description).toContain('press');
    expect(btn.description).toContain('Slots');
    expect(btn.description).toContain('CSS Properties');
    expect(btn.description).toContain('--btn-bg');
    expect(btn.selectorKeys).toEqual(expect.arrayContaining(['my-button', 'MyButton']));
  });

  it('selects my-card from a multi-element manifest', () => {
    const dir = tmpDir();
    writeManifest(dir);
    const md = writeMd(dir);

    const data = buildApiTable('./custom-elements.json', md, {
      extractors: builtInExtractors,
      selector: 'my-card',
    });

    expect(data).toHaveLength(1);
    expect(data![0].displayName).toBe('my-card');
    expect(data![0].props.map((p) => p.name)).toContain('title');
  });

  it('matches selector case-insensitively', () => {
    const dir = tmpDir();
    writeManifest(dir);
    const md = writeMd(dir);

    const data = buildApiTable('./custom-elements.json', md, {
      extractors: builtInExtractors,
      selector: 'MY-BUTTON',
    });
    expect(data).toHaveLength(1);
    expect(data![0].displayName).toBe('my-button');
  });

  it('returns all entries when no selector is given', () => {
    const dir = tmpDir();
    writeManifest(dir);
    const md = writeMd(dir);

    const data = buildApiTable('./custom-elements.json', md, { extractors: builtInExtractors });
    expect(data).toHaveLength(2);
  });

  it('unknown selector warns with available names and returns null', () => {
    const dir = tmpDir();
    writeManifest(dir);
    const md = writeMd(dir);
    const warnings: string[] = [];

    const data = buildApiTable('./custom-elements.json', md, {
      extractors: builtInExtractors,
      selector: 'does-not-exist',
      warn: (m) => warnings.push(m),
    });

    expect(data).toBeNull();
    expect(warnings.join(' ')).toMatch(/does-not-exist|available|my-button|my-card/i);
  });

  it('invalid JSON warns and returns null without throwing', () => {
    const dir = tmpDir();
    writeManifest(dir, '{ this is not valid json');
    const md = writeMd(dir);
    const warnings: string[] = [];

    const data = buildApiTable('./custom-elements.json', md, {
      extractors: builtInExtractors,
      warn: (m) => warnings.push(m),
    });

    expect(data).toBeNull();
    expect(warnings.join(' ')).toMatch(/invalid Custom Elements Manifest|not valid JSON/i);
  });

  it('manifest without modules warns and returns null', () => {
    const dir = tmpDir();
    writeManifest(dir, JSON.stringify({ schemaVersion: '1.0.0', notModules: [] }));
    const md = writeMd(dir);
    const warnings: string[] = [];

    const data = buildApiTable('./custom-elements.json', md, {
      extractors: builtInExtractors,
      warn: (m) => warnings.push(m),
    });

    expect(data).toBeNull();
    expect(warnings.join(' ')).toMatch(/not a Custom Elements Manifest|missing "modules"/i);
  });
});
