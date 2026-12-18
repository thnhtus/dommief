import { describe, expect, it } from 'vitest';
import { libraryPreset } from '../src/presets/library.js';

describe('libraryPreset', () => {
  it('returns preset: library with srcDir default', () => {
    const cfg = libraryPreset();
    expect(cfg.preset).toBe('library');
    expect(cfg.srcDir).toBe('src');
  });

  it('accepts srcDir option', () => {
    const cfg = libraryPreset({ srcDir: 'components' });
    expect(cfg.srcDir).toBe('components');
  });

  it('accepts docDirs option', () => {
    const cfg = libraryPreset({ docDirs: [{ dir: 'docs' }] });
    expect(cfg.docDirs).toEqual([{ dir: 'docs' }]);
  });
});
