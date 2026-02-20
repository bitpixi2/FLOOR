import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { parseHtml, analyzeAudit, runAuditAndSave, formatAuditCli } from '../src/seo/audit.ts';
import { AgencyDB } from '../src/db/database.ts';

const GOOD_HTML = `<!doctype html>
<html>
<head>
  <title>Best SEO Agency in New York - FLOOR Agency</title>
  <meta name="description" content="FLOOR Agency provides top-tier SEO and GEO optimization services for businesses of all sizes. Get found online today.">
</head>
<body>
  <h1>Welcome to FLOOR Agency</h1>
  <h2>Our Services</h2>
  <p>We help businesses grow.</p>
  <img src="/logo.png" alt="FLOOR Agency Logo">
  <img src="/hero.jpg" alt="Team working on SEO strategies">
</body>
</html>`;

const BAD_HTML = `<!doctype html>
<html>
<head></head>
<body>
  <h2>No H1 here</h2>
  <img src="/pic1.png">
  <img src="/pic2.png">
  <img src="/pic3.png">
  <img src="/pic4.png" alt="">
</body>
</html>`;

describe('US-007: SEO Audit Engine', () => {
  describe('parseHtml', () => {
    it('extracts title from good HTML', () => {
      const { title } = parseHtml(GOOD_HTML);
      assert.ok(title);
      assert.ok(title.includes('FLOOR Agency'));
    });

    it('extracts meta description', () => {
      const { metaDescription } = parseHtml(GOOD_HTML);
      assert.ok(metaDescription);
      assert.ok(metaDescription.includes('SEO and GEO'));
    });

    it('extracts headings', () => {
      const { headings } = parseHtml(GOOD_HTML);
      assert.equal(headings.length, 2);
      assert.equal(headings[0]?.level, 1);
      assert.equal(headings[1]?.level, 2);
    });

    it('extracts images with alt info', () => {
      const { images } = parseHtml(GOOD_HTML);
      assert.equal(images.length, 2);
      assert.ok(images[0]?.hasAlt);
      assert.ok(images[1]?.hasAlt);
    });

    it('returns null for missing title/meta', () => {
      const { title, metaDescription } = parseHtml(BAD_HTML);
      assert.equal(title, null);
      assert.equal(metaDescription, null);
    });

    it('detects images without alt text', () => {
      const { images } = parseHtml(BAD_HTML);
      assert.equal(images.length, 4);
      const withoutAlt = images.filter(i => !i.hasAlt);
      assert.equal(withoutAlt.length, 4); // empty alt counts as no alt
    });
  });

  describe('analyzeAudit', () => {
    it('scores good HTML highly', () => {
      const result = analyzeAudit('https://example.com', GOOD_HTML);
      assert.ok(result.score >= 80);
      assert.equal(result.issues.length, 0);
    });

    it('flags missing title, meta, h1, and images in bad HTML', () => {
      const result = analyzeAudit('https://bad.com', BAD_HTML);
      assert.ok(result.score < 50);
      assert.ok(result.issues.length >= 3);
      const types = result.issues.map(i => i.type);
      assert.ok(types.includes('title'));
      assert.ok(types.includes('meta'));
      assert.ok(types.includes('headings'));
      assert.ok(types.includes('images'));
    });

    it('includes url in result', () => {
      const result = analyzeAudit('https://test.com', GOOD_HTML);
      assert.equal(result.url, 'https://test.com');
    });
  });

  describe('runAuditAndSave', () => {
    let db: AgencyDB;
    beforeEach(() => { db = new AgencyDB(':memory:'); });
    afterEach(() => db.close());

    it('persists audit to database', () => {
      const cid = db.createClient({ name: 'Test' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1' });
      const result = runAuditAndSave(db, campId, 'https://example.com', GOOD_HTML);
      assert.ok(result.score >= 80);

      const audits = db.listAuditsByCampaign(campId);
      assert.equal(audits.length, 1);
      assert.equal(audits[0]?.url, 'https://example.com');
      assert.equal(audits[0]?.score, result.score);
    });
  });

  describe('formatAuditCli', () => {
    it('formats output with score and url', () => {
      const result = analyzeAudit('https://example.com', GOOD_HTML);
      const output = formatAuditCli(result);
      assert.ok(output.includes('SEO Audit: https://example.com'));
      assert.ok(output.includes('Score:'));
      assert.ok(output.includes('Title:'));
      assert.ok(output.includes('Meta Description:'));
    });

    it('shows issues for bad HTML', () => {
      const result = analyzeAudit('https://bad.com', BAD_HTML);
      const output = formatAuditCli(result);
      assert.ok(output.includes('Issues:'));
      assert.ok(output.includes('CRITICAL'));
    });
  });
});
