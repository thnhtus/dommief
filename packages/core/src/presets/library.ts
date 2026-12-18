/**
 * Library preset: config fragment for a component library site.
 * - Scans srcDir for component files
 * - Enables API table generation via `<API src="..." />`
 * - Pairs with `preset: 'library'` in dommief config
 */
export interface LibraryPresetOptions {
  /** Components dir (relative to cwd) to scan. Default: 'src'. */
  srcDir?: string;
  /** Additional doc dirs. */
  docDirs?: Array<{ dir: string }>;
}

export interface LibraryConfig {
  preset: 'library';
  srcDir: string;
  docDirs?: Array<{ dir: string }>;
}

/**
 * Usage in dommief.config.ts:
 *   import { libraryPreset } from 'dommief';
 *   export default defineConfig({ ...libraryPreset({ srcDir: 'src' }), title: 'My Lib' });
 */
export function libraryPreset(options: LibraryPresetOptions = {}): LibraryConfig {
  return {
    preset: 'library',
    srcDir: options.srcDir ?? 'src',
    ...(options.docDirs ? { docDirs: options.docDirs } : {}),
  };
}
