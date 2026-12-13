import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  buildRedirectHtml,
  clientRedirectTarget,
  pickAcceptLanguageLocale,
  withBase,
  writeRedirectPages,
} from '../packages/core/src/redirects.ts';

describe('redirects helpers', () => {
  it('withBase joins base + path without doubling slashes', () => {
    expect(withBase('/', '/old')).toBe('/old');
    expect(withBase('/sub/', '/old')).toBe('/sub/old');
    expect(withBase('/sub/', 'old')).toBe('/sub/old');
    expect(withBase('', '/old')).toBe('/old');
  });

  it('buildRedirectHtml emits meta refresh, canonical, and script target', () => {
    const html = buildRedirectHtml('/new', '/sub/');
    expect(html).toContain('http-equiv="refresh"');
    expect(html).toContain('url=/sub/new');
    expect(html).toContain('<link rel="canonical" href="/sub/new">');
    expect(html).toContain('location.replace("/sub/new"');
    expect(html).toContain('noindex');
  });

  it('buildRedirectHtml escapes payloads safely', () => {
    const html = buildRedirectHtml('/x" onload="alert(1)', '/');
    expect(html).not.toContain('onload="alert(1)"');
    expect(html).toContain('&quot;');
  });

  it('writeRedirectPages writes index.html per entry and warns on conflicts', () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-redirect-'));
    const warn = vi.fn();
    writeRedirectPages({
      outDir,
      redirects: { '/old': '/new', '/taken': '/new' },
      base: '/',
      routePaths: new Set(['/new', '/taken']),
      log: { warn },
    });
    expect(fs.existsSync(path.join(outDir, 'old/index.html'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'taken/index.html'))).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('trùng route thật'));
  });

  it('clientRedirectTarget matches with/without trailing slash and applies base', () => {
    const map = { '/old': '/new' };
    expect(clientRedirectTarget('/old', map, '/')).toBe('/new');
    expect(clientRedirectTarget('/old/', map, '/')).toBe('/new');
    expect(clientRedirectTarget('/old', map, '/sub/')).toBe('/sub/new');
    expect(clientRedirectTarget('/missing', map, '/')).toBeNull();
    expect(clientRedirectTarget('/old', undefined, '/')).toBeNull();
  });

  it('pickAcceptLanguageLocale prefers prefix matches and skips current locale', () => {
    const locales = [
      { id: 'en-US', base: '/', suffix: '' },
      { id: 'vi-VN', base: '/vi/', suffix: '' },
      { id: 'ja-JP', base: '/ja/', suffix: '' },
    ];
    expect(pickAcceptLanguageLocale(['vi-VN'], locales, 'en-US')).toEqual({ id: 'vi-VN', base: '/vi/' });
    expect(pickAcceptLanguageLocale(['vi'], locales, 'en-US')).toEqual({ id: 'vi-VN', base: '/vi/' });
    expect(pickAcceptLanguageLocale(['en-GB'], locales, 'en-US')).toBeNull();
    expect(pickAcceptLanguageLocale(['ja-JP'], locales, 'ja-JP')).toBeNull();
    expect(pickAcceptLanguageLocale(['fr-FR'], locales, 'en-US')).toBeNull();
  });
});
