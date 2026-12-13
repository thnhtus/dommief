import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { discoverDocDirs } from '../packages/core/src/workspace.ts';

let root: string;
const originalCwd = process.cwd();

function mk(rel: string) {
  fs.mkdirSync(path.join(root, rel), { recursive: true });
}

describe('discoverDocDirs (monorepo aggregation, opt-in)', () => {
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'dommief-ws-'));
    process.chdir(root);
  });
  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('returns packages that have a docs dir, sorted by name', () => {
    mk('packages/ui/docs');
    mk('packages/core/docs');
    mk('packages/cli'); // no docs
    expect(discoverDocDirs()).toEqual([
      { dir: 'packages/core/docs' },
      { dir: 'packages/ui/docs' },
    ]);
  });

  it('supports a custom packages dir and docs dir (library src)', () => {
    mk('modules/a/src');
    mk('modules/b/src');
    expect(discoverDocDirs({ packagesDir: 'modules', docsDir: 'src' })).toEqual([
      { dir: 'modules/a/src' },
      { dir: 'modules/b/src' },
    ]);
  });

  it('honours a custom include filter', () => {
    mk('packages/keep/docs');
    mk('packages/skip/docs');
    expect(discoverDocDirs({ include: (n) => n === 'keep' })).toEqual([{ dir: 'packages/keep/docs' }]);
  });

  it('ignores hidden/underscore/node_modules dirs and missing root', () => {
    mk('packages/.hidden/docs');
    mk('packages/_private/docs');
    mk('packages/node_modules/docs');
    expect(discoverDocDirs()).toEqual([]);
    expect(discoverDocDirs({ packagesDir: 'nope' })).toEqual([]);
  });
});
