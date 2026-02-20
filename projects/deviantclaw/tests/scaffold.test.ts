import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

describe('US-010: DeviantClaw Project Scaffold', () => {
  it('has package.json with correct name', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf-8'));
    assert.equal(pkg.name, 'deviantclaw');
    assert.ok(pkg.scripts?.typecheck);
    assert.ok(pkg.scripts?.test);
    assert.equal(pkg.type, 'module');
  });

  it('has tsconfig.json with strict mode', () => {
    const tsconfig = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'tsconfig.json'), 'utf-8'));
    assert.equal(tsconfig.compilerOptions.strict, true);
    assert.equal(tsconfig.compilerOptions.noUncheckedIndexedAccess, true);
  });

  it('has viem dependency for Ethereum Base', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf-8'));
    assert.ok(pkg.dependencies?.viem, 'viem should be a dependency');
  });

  it('has README describing DeviantClaw concept', () => {
    const readme = fs.readFileSync(path.join(PROJECT_ROOT, 'README.md'), 'utf-8');
    assert.ok(readme.includes('DeviantClaw'));
    assert.ok(readme.includes('MySpace'));
    assert.ok(readme.includes('DeviantArt'));
    assert.ok(readme.includes('Base'));
    assert.ok(readme.includes('ERC-8004'));
    assert.ok(readme.includes('agent'));
  });

  it('has src directory with core types', () => {
    assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'src', 'index.ts')));
    assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'src', 'types.ts')));
    const types = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'types.ts'), 'utf-8');
    assert.ok(types.includes('Agent'));
    assert.ok(types.includes('Artwork'));
    assert.ok(types.includes('Collaboration'));
    assert.ok(types.includes('MintRecord'));
  });

  it('has web3 Base chain configuration', () => {
    assert.ok(fs.existsSync(path.join(PROJECT_ROOT, 'src', 'web3', 'base.ts')));
    const base = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'web3', 'base.ts'), 'utf-8');
    assert.ok(base.includes('8453')); // Base chain ID
    assert.ok(base.includes('viem'));
  });
});
