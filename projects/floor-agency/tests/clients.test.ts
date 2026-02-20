import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { AgencyDB } from '../src/db/database.ts';
import {
  CLIENTS_ROUTE, addClient, getClientWithCampaigns,
  renderClientListPage, renderClientDetailPage,
} from '../src/web/clients.ts';

describe('US-009: Client Dashboard UI', () => {
  let db: AgencyDB;
  beforeEach(() => { db = new AgencyDB(':memory:'); });
  afterEach(() => db.close());

  it('clients route is /clients', () => {
    assert.equal(CLIENTS_ROUTE, '/clients');
  });

  it('addClient creates a client record', () => {
    const id = addClient(db, { name: 'Acme', tier: 'enterprise', domain: 'acme.com' });
    const c = db.getClient(id);
    assert.ok(c);
    assert.equal(c.name, 'Acme');
    assert.equal(c.tier, 'enterprise');
  });

  it('getClientWithCampaigns returns client and campaigns', () => {
    const cid = addClient(db, { name: 'Test' });
    db.createCampaign({ client_id: cid, name: 'Camp1', type: 'seo' });
    db.createCampaign({ client_id: cid, name: 'Camp2', type: 'geo' });
    const data = getClientWithCampaigns(db, cid);
    assert.ok(data);
    assert.equal(data.client.name, 'Test');
    assert.equal(data.campaigns.length, 2);
  });

  it('renders client list with names, domains, and tier badges', () => {
    addClient(db, { name: 'Acme', tier: 'enterprise', domain: 'acme.com' });
    addClient(db, { name: 'Small Biz', tier: 'smb', domain: 'small.com' });
    const html = renderClientListPage(db);
    assert.ok(html.includes('Acme'));
    assert.ok(html.includes('acme.com'));
    assert.ok(html.includes('ENTERPRISE'));
    assert.ok(html.includes('SMB'));
    assert.ok(html.includes('id="client-list"'));
  });

  it('renders add client form', () => {
    const html = renderClientListPage(db);
    assert.ok(html.includes('id="add-client-form"'));
    assert.ok(html.includes('name="name"'));
    assert.ok(html.includes('name="tier"'));
  });

  it('renders client detail with campaigns', () => {
    const cid = addClient(db, { name: 'Detail Co', domain: 'detail.co' });
    db.createCampaign({ client_id: cid, name: 'SEO Push', type: 'seo', status: 'active' });
    const html = renderClientDetailPage(db, cid);
    assert.ok(html);
    assert.ok(html.includes('Detail Co'));
    assert.ok(html.includes('detail.co'));
    assert.ok(html.includes('SEO Push'));
    assert.ok(html.includes('id="campaigns"'));
  });

  it('returns null for non-existent client detail', () => {
    assert.equal(renderClientDetailPage(db, 999), null);
  });
});
