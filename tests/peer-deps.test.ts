import { existsSync, readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { checkPeerDeps } from '../packages/core/src/vite/plugin.ts';

const tmpDir = '/tmp/dommief-peer-deps-test';

function writePkg(root: string, pkg: Record<string, unknown>) {
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'package.json'), JSON.stringify(pkg, null, 2));
}

describe('checkPeerDeps', () => {
  beforeAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  afterAll(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns empty array when no package.json exists', () => {
    const emptyDir = join(tmpDir, 'empty');
    mkdirSync(emptyDir, { recursive: true });
    expect(checkPeerDeps(emptyDir)).toEqual([]);
  });

  it('warns on missing react when package.json has no react', () => {
    const dir = join(tmpDir, 'no-react');
    writePkg(dir, { dependencies: { react: undefined }, devDependencies: {} });
    const warnings = checkPeerDeps(dir);
    expect(warnings.some((w) => w.includes('react'))).toBe(true);
  });

  it('warns on non-compliant react version (17.x)', () => {
    const dir = join(tmpDir, 'react-17');
    writePkg(dir, { dependencies: { react: '^17.0.0' } });
    const warnings = checkPeerDeps(dir);
    expect(warnings.some((w) => w.includes('react'))).toBe(true);
  });

  it('no warning for react 18', () => {
    const dir = join(tmpDir, 'react-18');
    writePkg(dir, { dependencies: { react: '^18.2.0', 'react-dom': '^18.2.0' } });
    const warnings = checkPeerDeps(dir);
    expect(warnings.filter((w) => w.startsWith('[dommief] Peer dep react:'))).toEqual([]);
  });

  it('no warning for react 19', () => {
    const dir = join(tmpDir, 'react-19');
    writePkg(dir, { dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' } });
    const warnings = checkPeerDeps(dir);
    expect(warnings.filter((w) => w.startsWith('[dommief] Peer dep react:'))).toEqual([]);
  });

  it('no warning for react-router 8', () => {
    const dir = join(tmpDir, 'router-8');
    writePkg(dir, { dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', 'react-router': '^8.0.0' } });
    const warnings = checkPeerDeps(dir);
    expect(warnings.filter((w) => w.includes('react-router'))).toEqual([]);
  });

  it('warns on react-router 6', () => {
    const dir = join(tmpDir, 'router-6');
    writePkg(dir, { dependencies: { react: '^18.0.0', 'react-dom': '^18.0.0', 'react-router': '^6.20.0' } });
    const warnings = checkPeerDeps(dir);
    expect(warnings.some((w) => w.includes('react-router'))).toBe(true);
  });
});
