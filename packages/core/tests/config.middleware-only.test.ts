import { describe, expect, it } from 'vitest';
import { resolveConfig } from '../src/config.js';
import { PEER_DEPS, checkPeerDeps } from '../src/vite/plugin.js';

const cwd = '/tmp/dommief-middleware-test';

const resolve = (c: Record<string, unknown>) => resolveConfig(c as never, { cwd });

describe('middlewareOnly config option', () => {
  it('accepts middlewareOnly: true', () => {
    const cfg = resolve({ middlewareOnly: true });
    expect(cfg.middlewareOnly).toBe(true);
  });

  it('defaults to false when not set', () => {
    const cfg = resolve({});
    expect(cfg.middlewareOnly).toBe(false);
  });

  it('is preserved through resolveConfig roundtrip', () => {
    const cfg = resolve({ middlewareOnly: true, vite: { build: { sourcemap: true } } });
    expect(cfg.middlewareOnly).toBe(true);
    expect(cfg.vite).toEqual({ build: { sourcemap: true } });
  });
});

describe('checkPeerDeps — non-blocking warnings', () => {
  it('returns empty warnings for nonexistent path', () => {
    const warnings = checkPeerDeps('/nonexistent/path/that/has/no/package.json');
    expect(warnings).toEqual([]);
  });

  it('PEER_DEPS includes expected entries', () => {
    expect(PEER_DEPS).toHaveProperty('react');
    expect(PEER_DEPS).toHaveProperty('react-dom');
    expect(PEER_DEPS).toHaveProperty('react-router');
  });
});
