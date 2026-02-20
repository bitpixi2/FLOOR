import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { AgencyDB } from '../src/db/database.ts';

describe('US-006: FLOOR Agency Database Schema', () => {
  let db: AgencyDB;
  beforeEach(() => { db = new AgencyDB(':memory:'); });
  afterEach(() => db.close());

  describe('Client CRUD', () => {
    it('creates and retrieves a client', () => {
      const id = db.createClient({ name: 'Acme Corp', tier: 'enterprise', domain: 'acme.com' });
      const c = db.getClient(id);
      assert.ok(c);
      assert.equal(c.name, 'Acme Corp');
      assert.equal(c.tier, 'enterprise');
    });

    it('updates a client', () => {
      const id = db.createClient({ name: 'Test' });
      db.updateClient(id, { tier: 'enterprise', domain: 'test.com' });
      const c = db.getClient(id);
      assert.ok(c);
      assert.equal(c.tier, 'enterprise');
      assert.equal(c.domain, 'test.com');
    });

    it('deletes a client', () => {
      const id = db.createClient({ name: 'Del' });
      db.deleteClient(id);
      assert.equal(db.getClient(id), undefined);
    });

    it('lists clients by tier', () => {
      db.createClient({ name: 'A', tier: 'smb' });
      db.createClient({ name: 'B', tier: 'enterprise' });
      db.createClient({ name: 'C', tier: 'smb' });
      assert.equal(db.listClients('smb').length, 2);
      assert.equal(db.listClients('enterprise').length, 1);
      assert.equal(db.listClients().length, 3);
    });
  });

  describe('Campaign CRUD', () => {
    it('creates and retrieves a campaign', () => {
      const cid = db.createClient({ name: 'X' });
      const id = db.createCampaign({ client_id: cid, name: 'Q1 SEO', type: 'seo' });
      const c = db.getCampaign(id);
      assert.ok(c);
      assert.equal(c.name, 'Q1 SEO');
      assert.equal(c.type, 'seo');
      assert.equal(c.status, 'draft');
    });

    it('updates campaign status', () => {
      const cid = db.createClient({ name: 'X' });
      const id = db.createCampaign({ client_id: cid, name: 'C1' });
      db.updateCampaign(id, { status: 'active', start_date: '2026-03-01' });
      const c = db.getCampaign(id);
      assert.ok(c);
      assert.equal(c.status, 'active');
    });

    it('cascades delete from client', () => {
      const cid = db.createClient({ name: 'X' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1' });
      db.deleteClient(cid);
      assert.equal(db.getCampaign(campId), undefined);
    });
  });

  describe('SeoAudit CRUD', () => {
    it('creates and retrieves an audit', () => {
      const cid = db.createClient({ name: 'X' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1' });
      const id = db.createSeoAudit({ campaign_id: campId, url: 'https://x.com', score: 72, issues_json: '[{"type":"meta"}]' });
      const a = db.getSeoAudit(id);
      assert.ok(a);
      assert.equal(a.score, 72);
      assert.equal(a.url, 'https://x.com');
    });

    it('lists audits by campaign', () => {
      const cid = db.createClient({ name: 'X' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1' });
      db.createSeoAudit({ campaign_id: campId, url: 'https://x.com/a', score: 60 });
      db.createSeoAudit({ campaign_id: campId, url: 'https://x.com/b', score: 80 });
      assert.equal(db.listAuditsByCampaign(campId).length, 2);
    });
  });

  describe('GeoTarget CRUD', () => {
    it('creates and retrieves a geo target', () => {
      const cid = db.createClient({ name: 'X' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1', type: 'geo' });
      const id = db.createGeoTarget({
        campaign_id: campId,
        location: 'New York',
        keywords_json: '["seo agency nyc"]',
        ai_engines_json: '["chatgpt","perplexity"]'
      });
      const g = db.getGeoTarget(id);
      assert.ok(g);
      assert.equal(g.location, 'New York');
      assert.equal(g.status, 'pending');
    });

    it('updates geo target status', () => {
      const cid = db.createClient({ name: 'X' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1', type: 'geo' });
      const id = db.createGeoTarget({ campaign_id: campId, location: 'LA' });
      db.updateGeoTarget(id, { status: 'optimized' });
      const g = db.getGeoTarget(id);
      assert.ok(g);
      assert.equal(g.status, 'optimized');
    });

    it('cascades delete from campaign', () => {
      const cid = db.createClient({ name: 'X' });
      const campId = db.createCampaign({ client_id: cid, name: 'C1' });
      const gid = db.createGeoTarget({ campaign_id: campId, location: 'SF' });
      db.deleteCampaign(campId);
      assert.equal(db.getGeoTarget(gid), undefined);
    });
  });
});
