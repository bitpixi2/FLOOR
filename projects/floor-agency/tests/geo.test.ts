import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { AgencyDB } from '../src/db/database.ts';
import { createGeoTarget, listGeoTargets, suggestKeywords, generateGeoReport } from '../src/geo/targeting.ts';

describe('US-008: GEO Targeting Module', () => {
  let db: AgencyDB;
  let clientId: number;
  let campaignId: number;

  beforeEach(() => {
    db = new AgencyDB(':memory:');
    clientId = db.createClient({ name: 'TestCo', tier: 'smb', domain: 'test.com' });
    campaignId = db.createCampaign({ client_id: clientId, name: 'GEO Q1', type: 'geo' });
  });
  afterEach(() => db.close());

  describe('createGeoTarget', () => {
    it('creates a geo target record', () => {
      const id = createGeoTarget(db, {
        campaignId,
        location: 'New York',
        keywords: ['seo agency nyc', 'best seo new york'],
      });
      assert.ok(id > 0);
      const t = db.getGeoTarget(id);
      assert.ok(t);
      assert.equal(t.location, 'New York');
    });

    it('defaults AI engines when not provided', () => {
      const id = createGeoTarget(db, { campaignId, location: 'LA', keywords: ['seo la'] });
      const t = db.getGeoTarget(id);
      assert.ok(t);
      const engines = JSON.parse(t.ai_engines_json ?? '[]') as string[];
      assert.ok(engines.includes('chatgpt'));
      assert.ok(engines.includes('perplexity'));
    });
  });

  describe('listGeoTargets', () => {
    it('returns all targets for a campaign with parsed fields', () => {
      createGeoTarget(db, { campaignId, location: 'NYC', keywords: ['kw1'] });
      createGeoTarget(db, { campaignId, location: 'LA', keywords: ['kw2', 'kw3'] });
      const targets = listGeoTargets(db, campaignId);
      assert.equal(targets.length, 2);
      assert.ok(Array.isArray(targets[0]?.keywords));
      assert.ok(Array.isArray(targets[0]?.aiEngines));
    });
  });

  describe('suggestKeywords', () => {
    it('generates location-based keyword suggestions', () => {
      const kws = suggestKeywords('New York', 'plumbing');
      assert.ok(kws.length >= 3);
      assert.ok(kws.some(k => k.includes('new york')));
      assert.ok(kws.some(k => k.includes('plumbing')));
    });

    it('uses default industry when not provided', () => {
      const kws = suggestKeywords('Chicago');
      assert.ok(kws.some(k => k.includes('services')));
    });
  });

  describe('generateGeoReport', () => {
    it('returns structured report with status breakdown', () => {
      createGeoTarget(db, { campaignId, location: 'NYC', keywords: ['kw1'] });
      createGeoTarget(db, { campaignId, location: 'LA', keywords: ['kw2'] });
      const id3 = createGeoTarget(db, { campaignId, location: 'SF', keywords: ['kw1'] });
      db.updateGeoTarget(id3, { status: 'optimized' });

      const report = generateGeoReport(db, campaignId);
      assert.equal(report.campaignId, campaignId);
      assert.equal(report.campaignName, 'GEO Q1');
      assert.equal(report.totalTargets, 3);
      assert.equal(report.statusBreakdown['pending'], 2);
      assert.equal(report.statusBreakdown['optimized'], 1);
    });

    it('includes top keywords across targets', () => {
      createGeoTarget(db, { campaignId, location: 'NYC', keywords: ['seo', 'geo'] });
      createGeoTarget(db, { campaignId, location: 'LA', keywords: ['seo', 'ppc'] });
      const report = generateGeoReport(db, campaignId);
      assert.equal(report.topKeywords[0], 'seo'); // most frequent
    });

    it('handles empty campaign', () => {
      const report = generateGeoReport(db, campaignId);
      assert.equal(report.totalTargets, 0);
      assert.equal(report.topKeywords.length, 0);
    });
  });
});
