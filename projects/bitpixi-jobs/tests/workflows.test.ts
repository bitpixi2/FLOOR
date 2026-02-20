import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const FLOOR_ROOT = path.resolve(path.dirname(__filename), '..', '..', '..');

const WORKFLOW_NAMES = ['bitpixi-jobs', 'floor-agency', 'deviantclaw'];

function parseYamlLite(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of content.split('\n')) {
    const m = line.match(/^(\w[\w-]*):\s*(.+)/);
    if (m?.[1] && m[2]) result[m[1]] = m[2];
  }
  return result;
}

describe('US-016: Antfarm workflow definitions for 3 project clusters', () => {
  for (const name of WORKFLOW_NAMES) {
    describe(`${name} workflow`, () => {
      const filePath = path.join(FLOOR_ROOT, 'workflows', name, 'workflow.yml');

      it(`${name}.yaml exists`, () => {
        assert.ok(fs.existsSync(filePath), `${filePath} should exist`);
      });

      it(`${name} has valid structure with id and steps`, () => {
        const content = fs.readFileSync(filePath, 'utf-8');
        const parsed = parseYamlLite(content);
        assert.equal(parsed['id'], name, 'id should match workflow name');
        assert.ok(content.includes('steps:'), 'should have steps section');
        assert.ok(content.includes('agents:'), 'should have agents section');
      });

      it(`${name} defines planner, developer, and verifier agents`, () => {
        const content = fs.readFileSync(filePath, 'utf-8');
        assert.ok(content.includes('id: planner'), 'should have planner agent');
        assert.ok(content.includes('id: developer'), 'should have developer agent');
        assert.ok(content.includes('id: verifier'), 'should have verifier agent');
      });

      it(`${name} defines plan, implement, and verify steps`, () => {
        const content = fs.readFileSync(filePath, 'utf-8');
        assert.ok(content.includes('id: plan'), 'should have plan step');
        assert.ok(content.includes('id: implement'), 'should have implement step');
        assert.ok(content.includes('id: verify'), 'should have verify step');
      });

      it(`${name} has valid YAML (no tab indentation)`, () => {
        const content = fs.readFileSync(filePath, 'utf-8');
        const tabLines = content.split('\n').filter(l => l.startsWith('\t'));
        assert.equal(tabLines.length, 0, 'YAML should not use tab indentation');
      });
    });
  }
});
