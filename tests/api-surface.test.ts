import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

// Public API surface (OpenSpec change api-surface-freeze). The three entry points are the
// contract: `dommief`, `dommief/theme-api`, `dommief/client`. This test fails when a recorded
// export disappears (removal/rename = breaking); additions only print a hint to update the list.
// Signature changes are policy-only (see docs/adr/0001-public-api-stability.md).
const here = path.dirname(new URL(import.meta.url).pathname);
const coreRequire = createRequire(path.resolve(here, '../packages/core/package.json'));

// Cả ba entry đều test trên SOURCE (dist chỉ là bundle của chính source này; check-dist đã kiểm dist).
async function surface(rel: string): Promise<string[]> {
  const mod = await import(pathToFileURL(path.join(here, '../packages/core', rel)).href);
  return Object.keys(mod).sort();
}

const RECORDED = {
  // packages/core/src/index.ts
  'src/index.ts': [
    'DommiefError', 'Hook', 'INDEX_BUDGET_BYTES_PER_PAGE', 'PluginHookHost', 'buildApiTable',
    'buildLibraryAlias', 'buildNav', 'buildRouteTable', 'buildSearchIndex', 'buildSidebar',
    'clearApiCache', 'createLogger', 'createMiniSearchConfig', 'createPluginHost', 'defineConfig',
    'definePlugin', 'discoverDocDirs', 'findComponentEntry', 'formatError', 'hashFileContent',
    'loadConfig', 'loadConfigFile', 'paginate', 'parseFrontmatter', 'registerPlugin', 'rehypeApi',
    'resolveConfig', 'scanComponents', 'transformMarkdown',
  ],
  // packages/core/src/theme-api.tsx
  'src/theme-api.tsx': [
    'ClientOnly', 'PREFERS_COLOR_ATTR', 'PREFERS_COLOR_BOOT_SCRIPT', 'PREFERS_COLOR_STORAGE_KEY',
    'SearchRuntimeContext', 'SearchRuntimeProvider', 'SiteContext', 'SiteProvider', 'localeIdFor',
    'resolveConfiguredColor', 'resolveMessage', 'setPrefersColor', 'useLocale', 'useNavData',
    'usePrefersColor', 'useRouteMeta', 'useSidebarData', 'useSiteData', 'useSiteSearch',
  ],
  // packages/core/src/client/index.tsx
  'src/client/index.tsx': ['DemoCard', 'DomApi', 'DomDemo', 'DumiApi', 'DumiDemo', 'SandboxFrame', 'getDemo', 'registerDemo'],
} as const;

describe('public API surface', () => {
  for (const [rel, recorded] of Object.entries(RECORDED)) {
    it(`${rel} still exports every recorded name`, async () => {
      const actual = await surface(rel);
      const missing = (recorded as readonly string[]).filter((name) => !actual.includes(name));
      expect(missing, `removed/renamed exports (breaking change, see the ADR): ${missing.join(', ')}`).toEqual([]);
      const added = actual.filter((name) => !(recorded as readonly string[]).includes(name));
      if (added.length) {
        // Additions are allowed (minor release): just point at the list to update.
        console.info(`[api-surface] new exports in ${rel} (update RECORDED): ${added.join(', ')}`);
      }
    });
  }
});
