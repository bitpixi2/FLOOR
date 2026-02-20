import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { BitPixiDB } from '../src/db/database.ts';
import { renderResumePage, RESUME_ROUTE } from '../src/web/resume.ts';

describe('US-003: Resume and portfolio page', () => {
  let db: BitPixiDB;

  beforeEach(() => {
    db = new BitPixiDB(':memory:');
  });

  afterEach(() => db.close());

  it('renders at /resume route', () => {
    assert.equal(RESUME_ROUTE, '/resume');
  });

  it('displays profile data from database', () => {
    db.createProfile({
      name: 'BitPixi',
      bio: 'Creative engineer',
      email: 'hello@bitpixi.dev',
      location: 'Remote'
    });

    const html = renderResumePage(db);
    assert.ok(html.includes('BitPixi'));
    assert.ok(html.includes('Creative engineer'));
    assert.ok(html.includes('hello@bitpixi.dev'));
  });

  it('includes required sections', () => {
    const html = renderResumePage(db);
    assert.ok(html.includes('id="about"'));
    assert.ok(html.includes('id="skills"'));
    assert.ok(html.includes('id="projects"'));
    assert.ok(html.includes('id="experience"'));
    assert.ok(html.includes('id="contact"'));
  });

  it('contains responsive styles for mobile and desktop breakpoints', () => {
    const html = renderResumePage(db);
    assert.ok(html.includes('meta name="viewport"'));
    assert.ok(html.includes('max-width: 1024px'));
    assert.ok(html.includes('@media (min-width: 768px)'));
  });
});
