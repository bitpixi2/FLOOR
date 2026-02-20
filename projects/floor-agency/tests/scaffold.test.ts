import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

describe('US-005: FLOOR Agency Project Scaffold', () => {
  it('has package.json with correct name', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf-8'));
    assert.equal(pkg.name, 'floor-agency');
    assert.ok(pkg.scripts?.typecheck);
    assert.ok(pkg.scripts?.test);
    assert.equal(pkg.type, 'module');
  });

  it('has tsconfig.json with strict mode', () => {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'tsconfig.json'), 'utf-8'));
    assert.equal(tsconfig.compilerOptions.strict, true);
    assert.equal(tsconfig.compilerOptions.noEmit, true);
    assert.equal(tsconfig.compilerOptions.noUncheckedIndexedAccess, true);
  });

  it('has README.md describing SMB and Enterprise tiers', () => {
    const readme = fs.readFileSync(path.join(PROJECT_ROOT, 'README.md'), 'utf-8');
    assert.ok(readme.includes('SEO'));
    assert.ok(readme.includes('GEO'));
    assert.ok(readme.includes('SMB'));
    assert.ok(readme.includes('Enterprise'));
  });

  it('has src directory with TypeScript source files', () => {
    assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'src', 'index.ts')));
    assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'src', 'types.ts')));
  });

  it('types.ts exports core agency types', () => {
    const content = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'types.ts'), 'utf-8');
    assert.ok(content.includes('Client'));
    assert.ok(content.includes('SeoAudit'));
    assert.ok(content.includes('GeoCampaign'));
    assert.ok(content.includes('ServiceTier'));
  });
});
