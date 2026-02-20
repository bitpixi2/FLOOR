import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

describe('US-001: BitPixi Jobs Project Scaffold', () => {
  it('has package.json with correct name', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf-8'));
    assert.equal(pkg.name, 'bitpixi-jobs');
  });

  it('has tsconfig.json with strict mode', () => {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'tsconfig.json'), 'utf-8'));
    assert.equal(tsconfig.compilerOptions.strict, true);
  });

  it('has README.md with project goals', () => {
    const readme = fs.readFileSync(path.join(PROJECT_ROOT, 'README.md'), 'utf-8');
    assert.ok(readme.includes('Resume'));
    assert.ok(readme.includes('Job Board Aggregation'));
    assert.ok(readme.includes('Application Tracking'));
  });

  it('has src/index.ts with exports', () => {
    assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'src', 'index.ts')));
  });

  it('tsconfig has noUncheckedIndexedAccess', () => {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'tsconfig.json'), 'utf-8'));
    assert.equal(tsconfig.compilerOptions.noUncheckedIndexedAccess, true);
  });
});
