/**
 * FLOOR Agency - Database access layer
 */
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './schema.ts';

type SqlVal = string | number | null | bigint | Uint8Array;

function getValues(obj: Record<string, unknown>, fields: string[]): SqlVal[] {
  return fields.map(f => {
    const v = obj[f];
    if (v === undefined || v === null) return null;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
    return String(v);
  });
}

export interface Client {
  id?: number;
  name: string;
  tier?: string;
  domain?: string;
  contact_email?: string;
  contact_name?: string;
  notes?: string;
}

export interface Campaign {
  id?: number;
  client_id: number;
  name: string;
  type?: string;
  status?: string;
  start_date?: string | null;
  end_date?: string | null;
  notes?: string;
}

export interface SeoAudit {
  id?: number;
  campaign_id: number;
  url: string;
  score?: number;
  issues_json?: string;
}

export interface GeoTarget {
  id?: number;
  campaign_id: number;
  location?: string;
  keywords_json?: string;
  ai_engines_json?: string;
  status?: string;
}

export class AgencyDB {
  private db: DatabaseSync;

  constructor(path: string = ':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA journal_mode=WAL');
    this.db.exec('PRAGMA foreign_keys=ON');
    this.db.exec(SCHEMA_SQL);
  }

  raw(): DatabaseSync { return this.db; }
  close(): void { this.db.close(); }

  // --- Client CRUD ---
  createClient(c: Client): number {
    const r = this.db.prepare(
      `INSERT INTO client (name, tier, domain, contact_email, contact_name, notes) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(c.name, c.tier ?? 'smb', c.domain ?? '', c.contact_email ?? '', c.contact_name ?? '', c.notes ?? '');
    return Number(r.lastInsertRowid);
  }

  getClient(id: number): Client | undefined {
    return this.db.prepare('SELECT * FROM client WHERE id = ?').get(id) as unknown as Client | undefined;
  }

  updateClient(id: number, updates: Partial<Client>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    this.db.prepare(`UPDATE client SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
  }

  deleteClient(id: number): void {
    this.db.prepare('DELETE FROM client WHERE id = ?').run(id);
  }

  listClients(tier?: string): Client[] {
    if (tier) return this.db.prepare('SELECT * FROM client WHERE tier = ? ORDER BY name').all(tier) as unknown as Client[];
    return this.db.prepare('SELECT * FROM client ORDER BY name').all() as unknown as Client[];
  }

  // --- Campaign CRUD ---
  createCampaign(c: Campaign): number {
    const r = this.db.prepare(
      `INSERT INTO campaign (client_id, name, type, status, start_date, end_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(c.client_id, c.name, c.type ?? 'seo', c.status ?? 'draft', c.start_date ?? null, c.end_date ?? null, c.notes ?? '');
    return Number(r.lastInsertRowid);
  }

  getCampaign(id: number): Campaign | undefined {
    return this.db.prepare('SELECT * FROM campaign WHERE id = ?').get(id) as unknown as Campaign | undefined;
  }

  updateCampaign(id: number, updates: Partial<Campaign>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    this.db.prepare(`UPDATE campaign SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
  }

  deleteCampaign(id: number): void {
    this.db.prepare('DELETE FROM campaign WHERE id = ?').run(id);
  }

  listCampaignsByClient(clientId: number): Campaign[] {
    return this.db.prepare('SELECT * FROM campaign WHERE client_id = ? ORDER BY created_at DESC').all(clientId) as unknown as Campaign[];
  }

  // --- SeoAudit CRUD ---
  createSeoAudit(a: SeoAudit): number {
    const r = this.db.prepare(
      `INSERT INTO seo_audit (campaign_id, url, score, issues_json) VALUES (?, ?, ?, ?)`
    ).run(a.campaign_id, a.url, a.score ?? 0, a.issues_json ?? '[]');
    return Number(r.lastInsertRowid);
  }

  getSeoAudit(id: number): SeoAudit | undefined {
    return this.db.prepare('SELECT * FROM seo_audit WHERE id = ?').get(id) as unknown as SeoAudit | undefined;
  }

  deleteSeoAudit(id: number): void {
    this.db.prepare('DELETE FROM seo_audit WHERE id = ?').run(id);
  }

  listAuditsByCampaign(campaignId: number): SeoAudit[] {
    return this.db.prepare('SELECT * FROM seo_audit WHERE campaign_id = ? ORDER BY created_at DESC').all(campaignId) as unknown as SeoAudit[];
  }

  // --- GeoTarget CRUD ---
  createGeoTarget(g: GeoTarget): number {
    const r = this.db.prepare(
      `INSERT INTO geo_target (campaign_id, location, keywords_json, ai_engines_json, status) VALUES (?, ?, ?, ?, ?)`
    ).run(g.campaign_id, g.location ?? '', g.keywords_json ?? '[]', g.ai_engines_json ?? '[]', g.status ?? 'pending');
    return Number(r.lastInsertRowid);
  }

  getGeoTarget(id: number): GeoTarget | undefined {
    return this.db.prepare('SELECT * FROM geo_target WHERE id = ?').get(id) as unknown as GeoTarget | undefined;
  }

  updateGeoTarget(id: number, updates: Partial<GeoTarget>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    this.db.prepare(`UPDATE geo_target SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
  }

  deleteGeoTarget(id: number): void {
    this.db.prepare('DELETE FROM geo_target WHERE id = ?').run(id);
  }

  listGeoTargetsByCampaign(campaignId: number): GeoTarget[] {
    return this.db.prepare('SELECT * FROM geo_target WHERE campaign_id = ? ORDER BY created_at DESC').all(campaignId) as unknown as GeoTarget[];
  }
}
