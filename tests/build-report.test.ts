import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeBuildReport } from '../packages/core/src/build.ts';

describe('build report (DM-943)', () => {
  it('writes a small schema with relative miss paths only', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dm943-'));
    const file = path.join(root, 'reports', 'build.json');
    writeBuildReport({
      timings: { client: 12, ssg: 34 },
      cacheStats: { hit: 2, miss: 1, missReasons: { [path.join(root, 'docs/a.md')]: 'md' } },
    }, root, file);
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(json).toEqual({
      version: 1,
      timings: { client: 12, ssg: 34 },
      cache: { hit: 2, miss: 1, missReasons: { 'docs/a.md': 'md' } },
    });
    fs.rmSync(root, { recursive: true, force: true });
  });
});
