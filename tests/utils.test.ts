import { describe, expect, it, vi } from 'vitest';
import { winPath } from '../packages/core/src/utils/path.ts';
import { resolveClientFile, resolveThemeApiFile } from '../packages/core/src/paths.ts';
import { createLogger } from '../packages/core/src/log.ts';
import { findParityIssues, formatParityWarning } from '../packages/core/src/i18n-parity.ts';
import * as themeIndex from '../packages/core/src/theme/index.ts';
import { DommiefError } from '../packages/core/src/markdown/errors.ts';

// Change test-coverage: test trực tiếp các module tiện ích (trước đây không có test nào).
describe('utils/path winPath', () => {
  it('converts backslashes to POSIX slashes', () => {
    expect(winPath('C:\\a\\b\\c.md')).toBe('C:/a/b/c.md');
    expect(winPath('/already/posix.md')).toBe('/already/posix.md');
  });

  it('keeps Windows UNC paths untouched', () => {
    expect(winPath('\\\\?\\C:\\very\\long')).toBe('\\\\?\\C:\\very\\long');
  });
});

describe('paths resolvers', () => {
  it('resolveClientFile finds a real client file and throws a coded error for a missing one', () => {
    expect(resolveClientFile('entry-client.tsx')).toMatch(/client\/entry-client\.tsx$/);
    let err: unknown;
    try { resolveClientFile('nope.tsx'); } catch (e) { err = e; }
    expect(err).toBeInstanceOf(DommiefError);
    expect((err as DommiefError).code).toBe('client_entry_missing');
    expect((err as Error).message).toContain('nope.tsx');
  });

  it('resolveThemeApiFile points at the SOURCE theme-api.tsx (single React context instance)', () => {
    expect(resolveThemeApiFile()).toMatch(/src\/theme-api\.tsx$/);
  });
});

describe('log createLogger', () => {
  it('routes to the console and only prints debug when verbose', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const quiet = createLogger(false);
    quiet.debug('hidden');
    expect(log).not.toHaveBeenCalled();
    quiet.info('shown');
    expect(log).toHaveBeenCalledWith('shown');
    const loud = createLogger(true);
    loud.debug('visible');
    expect(log).toHaveBeenCalledWith('[debug]', 'visible');
    loud.warn('w');
    loud.error('e');
    expect(warn).toHaveBeenCalledWith('[warn]', 'w');
    expect(error).toHaveBeenCalledWith('[error]', 'e');
    log.mockRestore(); warn.mockRestore(); error.mockRestore();
  });
});

describe('i18n-parity', () => {
  const route = (locale: string) => ({ id: 'guide/intro', path: locale === 'en-US' ? '/guide/intro' : '/vi-VN/guide/intro', file: '/x.md', locale });
  const table = (byKey: Record<string, Record<string, unknown>>) => ({ byKey } as never);

  it('returns nothing for a single locale', () => {
    expect(findParityIssues(table({ a: { 'en-US': route('en-US') } }), ['en-US'], [])).toEqual([]);
  });

  it('reports keys missing in some locales, skipping allowSingleLocale matches', () => {
    const t = table({
      'guide/intro': { 'en-US': route('en-US') }, // thiếu vi-VN, không được allow
      'reference/api': { 'en-US': route('en-US') }, // thiếu vi-VN nhưng được allow
      'both': { 'en-US': route('en-US'), 'vi-VN': route('vi-VN') },
    });
    const issues = findParityIssues(t, ['en-US', 'vi-VN'], ['/reference/**']);
    expect(issues).toEqual([{ key: 'guide/intro', missing: ['vi-VN'] }]);
  });

  it('formats a grouped warning and caps the shown keys at 20', () => {
    expect(formatParityWarning([])).toBeUndefined();
    const many = Array.from({ length: 25 }, (_, i) => ({ key: `k${i}`, missing: ['vi-VN'] }));
    const msg = formatParityWarning(many)!;
    expect(msg).toContain('Missing translations for 25 keys');
    expect(msg).toContain('k0 (vi-VN)');
    expect(msg).toContain('... 5 more');
  });
});

describe('theme/index re-exports', () => {
  it('exposes loader, resolver and types through the public theme entry', () => {
    expect(typeof themeIndex.loadTheme).toBe('function');
    expect(typeof themeIndex.resolveSlot).toBe('function');
    expect(typeof themeIndex.resolveThemeSlots).toBe('function');
    expect(typeof themeIndex.buildAliasChain).toBe('function');
  });
});
