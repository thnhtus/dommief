#!/usr/bin/env node
// Smoke test: pack `dommief`, install the tarball into a clean consumer, resolve the
// public exports, and build a one-page site with the packaged CLI.
// Run from the repo root after `pnpm -C packages/core build`:
//   node scripts/smoke-tarball.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const core = path.join(repo, 'packages/core');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-smoke-'));
const consumer = path.join(tmp, 'consumer');
const packDir = path.join(tmp, 'pack');

function run(cmd, args, cwd, opts = {}) {
  return execFileSync(cmd, args, {
    cwd,
    stdio: opts.stdio ?? 'pipe',
    encoding: 'utf8',
    env: { ...process.env, npm_config_yes: 'true' },
  });
}

const fail = (msg, err) => {
  console.error(`\n[smoke] FAIL: ${msg}`);
  if (err) console.error(err.stdout || err.stderr || err.message);
  console.error(`[smoke] temp dir kept for inspection: ${tmp}`);
  process.exit(1);
};

try {
  if (!fs.existsSync(path.join(core, 'dist/cli.js'))) {
    fail('packages/core/dist/cli.js missing — run `pnpm -C packages/core build` first');
  }

  fs.mkdirSync(packDir, { recursive: true });
  const packOut = run('npm', ['pack', '--pack-destination', packDir], core).trim().split('\n').pop();
  const tarball = path.join(packDir, packOut);
  if (!fs.existsSync(tarball)) fail(`tarball not found: ${tarball}`);

  fs.mkdirSync(path.join(consumer, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({
    name: 'dommief-smoke-consumer',
    private: true,
    type: 'module',
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(consumer, 'index.html'), [
    '<!doctype html>',
    '<html>',
    '  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>',
    '  <body><div id="root"></div></body>',
    '</html>',
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(consumer, 'dommief.config.ts'), [
    "import { defineConfig } from 'dommief';",
    "export default defineConfig({ title: 'Smoke' });",
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(consumer, 'docs/index.md'), '# Smoke\n\nHello from the packed tarball.\n');

  // Installing the tarball also installs its peer deps (react/react-dom/react-router/vite/typescript).
  run('npm', ['install', '--no-audit', '--no-fund', tarball], consumer, { stdio: 'inherit' });

  // Public exports must resolve from the installed package, not the workspace.
  const resolved = run(process.execPath, ['--input-type=module', '-e', `
    import { createRequire } from 'node:module';
    const require = createRequire(process.cwd() + '/__smoke__.js');
    for (const spec of ['dommief', 'dommief/theme-api', 'dommief/client']) {
      console.log(spec + ' -> ' + require.resolve(spec));
    }
  `], consumer);
  for (const spec of ['dommief', 'dommief/theme-api', 'dommief/client']) {
    if (!resolved.includes(`${spec} -> `)) fail(`export did not resolve: ${spec}`);
  }

  // Build a one-page site with the packaged CLI.
  run('npx', ['--no-install', 'dommief', 'build'], consumer, { stdio: 'inherit' });

  const out = path.join(consumer, 'dist/index.html');
  if (!fs.existsSync(out)) fail(`build produced no ${out}`);
  const html = fs.readFileSync(out, 'utf8');
  if (!html.includes('Hello from the packed tarball.')) fail('built HTML missing page content');

  console.log('\n[smoke] OK: tarball installs, exports resolve, and `dommief build` works');
  fs.rmSync(tmp, { recursive: true, force: true });
} catch (err) {
  fail('unexpected error', err);
}
