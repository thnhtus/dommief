import { describe, expect, it } from 'vitest';
import { resolveMessage } from '../../packages/core/src/theme-api.tsx';

const en = {
  'search.count': '{n} results',
  'search.count_one': '{n} result',
  'search.count_other': '{n} results',
  'files_zero': 'No files',
  'files_one': 'One file',
  'files_other': '{n} files',
  'plain': 'Plain {name}',
};

describe('theme pluralization (i18n plural rules via Intl.PluralRules)', () => {
  it('selects _one for count=1 and _other for count=2 in English', () => {
    expect(resolveMessage(en, 'files', { count: 1 }, 'en-US')).toBe('One file');
    expect(resolveMessage(en, 'files', { count: 2 }, 'en-US')).toBe('2 files');
    // en chỉ có one/other → 0 rơi vào 'other'
    expect(resolveMessage(en, 'files', { count: 0 }, 'en-US')).toBe('0 files');
  });

  it('accepts `n` as the count variable too', () => {
    expect(resolveMessage(en, 'files', { n: 1 }, 'en-US')).toBe('One file');
  });

  it('prefers the plural form when available and interpolates `n` from `count`', () => {
    expect(resolveMessage(en, 'search.count', { n: 1 }, 'en-US')).toBe('1 result');
    expect(resolveMessage(en, 'search.count', { count: 3 }, 'en-US')).toBe('3 results');
  });

  it('falls back to the base key when the plural form is missing', () => {
    expect(resolveMessage({ 'x': '{n} items' }, 'x', { count: 1 }, 'en-US')).toBe('1 items');
  });

  it('falls back to the key itself when missing entirely', () => {
    expect(resolveMessage(en, 'missing.key', { n: 2 }, 'en-US')).toBe('missing.key');
    expect(resolveMessage(undefined, 'missing.key')).toBe('missing.key');
  });

  it('still interpolates non-count vars', () => {
    expect(resolveMessage(en, 'plain', { name: 'Dommief' }, 'en-US')).toBe('Plain Dommief');
    expect(resolveMessage(en, 'plain', { name: 'Dommief' }, 'en-US')).toBe('Plain Dommief');
  });

  it('does not throw on an invalid locale', () => {
    expect(() => resolveMessage(en, 'files', { count: 1 }, 'not a locale')).not.toThrow();
    expect(resolveMessage(en, 'files', { count: 1 }, 'not a locale')).toContain('file');
  });
});
