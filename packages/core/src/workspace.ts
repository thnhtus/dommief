import fs from 'node:fs';
import path from 'node:path';
import { winPath } from './utils/path.js';

// Monorepo aggregation, explicit opt-in: không glob ngầm. Adopter gọi helper này trong config
// để lấy danh sách `docDirs` từ các package con; core không tự đoán workspace layout.

export interface DiscoverDocDirsOptions {
  /** Thư mục gốc để quét (mặc định: `packages`). Tương đối theo cwd khi resolve config. */
  packagesDir?: string;
  /** Tên thư mục docs bên trong mỗi package (mặc định `docs`). Dùng `src` cho library preset. */
  docsDir?: string;
  /** Lọc tên package; mặc định bỏ package bắt đầu bằng `.`/`_` và `node_modules`. */
  include?: (name: string) => boolean;
  /**
   * Namespace route id theo tên package (`<pkg>/<id>`) để tránh `route_duplicate` khi hai package
   * cùng có `index.md` (collision policy ở mức helper — core route vẫn báo lỗi khi id/path trùng).
   * Thêm `{ prefix }` vào từng entry, và `scanRoutes` ghép `prefix` trước đường dẫn tương đối.
   */
  namespace?: boolean;
}

/**
 * Liệt kê `{ dir }` cho mỗi `<packagesDir>/<pkg>/<docsDir>` tồn tại, sort ổn định.
 * Trả path POSIX tương đối để dùng trực tiếp trong `docDirs`.
 *
 * ```ts
 * import { defineConfig, discoverDocDirs } from 'dommief';
 * export default defineConfig({ docDirs: [{ dir: 'docs' }, ...discoverDocDirs()] });
 * ```
 */
export function discoverDocDirs(opts: DiscoverDocDirsOptions = {}): { dir: string; prefix?: string }[] {
  const packagesDir = opts.packagesDir ?? 'packages';
  const docsDir = opts.docsDir ?? 'docs';
  const include = opts.include ?? ((name: string) => !name.startsWith('.') && !name.startsWith('_') && name !== 'node_modules');
  const abs = path.resolve(process.cwd(), packagesDir);
  if (!fs.existsSync(abs)) return [];
  const out: { dir: string; prefix?: string }[] = [];
  for (const e of fs.readdirSync(abs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!e.isDirectory() || !include(e.name)) continue;
    const candidate = path.join(abs, e.name, docsDir);
    let isDir = false;
    try {
      isDir = fs.statSync(candidate).isDirectory();
    } catch {
      isDir = false;
    }
    if (isDir) out.push({ dir: winPath(path.posix.join(packagesDir, e.name, docsDir)), ...(opts.namespace ? { prefix: e.name } : {}) });
  }
  return out;
}
