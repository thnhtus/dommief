import type { ApiExtractor } from './types.js';
import { reactExtractor } from './react.js';
import { vueExtractor } from './vue.js';
import { cemExtractor } from './cem.js';
import type { PluginHookHost } from '../../plugins.js';

/** Built-in framework extractors, registered before plugin contributions. Extension globs are disjoint. */
export const builtInExtractors: ApiExtractor[] = [reactExtractor, vueExtractor, cemExtractor];

/**
 * Danh sách extractor cho một lượt transform: built-ins + plugin-contributed.
 * `host` vắng (không plugin / markdown gọi độc lập) thì chỉ dùng built-ins.
 */
export function createApiExtractors(host?: PluginHookHost): ApiExtractor[] {
  const pluginExtractors =
    typeof host?.applyApiExtractors === 'function' ? host.applyApiExtractors() : [];
  return [...builtInExtractors, ...pluginExtractors];
}

/** Tìm extractor đầu tiên nhận xử lý đường dẫn tuyệt đối này; built-ins rồi tới plugins. */
export function resolveExtractor(
  extractors: ApiExtractor[],
  absPath: string,
): ApiExtractor | undefined {
  return extractors.find((x) => {
    try {
      return x.handles(absPath);
    } catch {
      return false;
    }
  });
}
