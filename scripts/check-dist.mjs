#!/usr/bin/env node
// Kiểm surface artifact đã publish của `packages/core` sau build (OpenSpec change
// dist-artifact-ci-check). CI build core rồi dùng `dist/cli.js` ngay — nếu một entry thiếu/rỗng
// hoặc bundle export rỗng, chỉ smoke tarball mới bắt được, muộn hơn nhiều.
// Chạy sau `pnpm -C packages/core build`:
//   pnpm check:dist
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const core = path.join(repo, 'packages/core');
const pkg = JSON.parse(fs.readFileSync(path.join(core, 'package.json'), 'utf8'));

const errors = [];
const fail = (msg) => errors.push(msg);

// 1. Mọi entry file mà package.json hứa (exports/bin) phải tồn tại và non-empty.
//    `./client` export trỏ thẳng source, nên nó cũng nằm trong danh sách.
const entries = new Set();
for (const target of Object.values(pkg.exports ?? {})) {
  if (typeof target === 'string') entries.add(target);
  else for (const v of Object.values(target)) entries.add(v);
}
for (const target of Object.values(pkg.bin ?? {})) entries.add(target);
// `files` quyết định cái gì được đóng gói; chỉ các entry còn thiếu ở trên mới cần thêm.
entries.add('src/client/index.tsx');
entries.add('theme-default/index.ts');

for (const rel of entries) {
  const abs = path.join(core, rel);
  if (!fs.existsSync(abs)) fail(`missing entry: ${rel}`);
  else if (fs.statSync(abs).size === 0) fail(`empty entry: ${rel}`);
}

// 2. Bundle chính và theme-api phải import được và có export public thật (không chỉ tồn tại file).
const expected = {
  'dist/index.js': ['defineConfig', 'loadConfig', 'transformMarkdown', 'buildRouteTable', 'DommiefError'],
  'dist/theme-api.js': ['SiteProvider', 'useSiteData', 'useSiteSearch'],
};
for (const [rel, names] of Object.entries(expected)) {
  if (!fs.existsSync(path.join(core, rel))) continue; // đã báo ở bước 1
  try {
    const mod = await import(pathToFileURL(path.join(core, rel)).href);
    for (const name of names) if (typeof mod[name] === 'undefined') fail(`${rel} does not export ${name}`);
  } catch (err) {
    fail(`${rel} failed to import: ${err.message}`);
  }
}

// 3. CLI phải chạy được (bin `dommief`).
if (fs.existsSync(path.join(core, 'dist/cli.js'))) {
  try {
    execFileSync(process.execPath, [path.join(core, 'dist/cli.js'), '--help'], { stdio: 'pipe' });
  } catch (err) {
    fail(`dist/cli.js --help failed: ${err.stderr?.toString() || err.message}`);
  }
}

if (errors.length) {
  console.error('[check-dist] FAIL');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`[check-dist] OK: ${entries.size} entry files present, exports resolve, CLI runs`);
