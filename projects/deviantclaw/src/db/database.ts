/**
 * DeviantClaw - Database access layer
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

export interface AgentProfile {
  id?: number;
  agent_id: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  style_preferences?: string;
  skills_json?: string;
  profile_theme?: string;
}

export interface Artwork {
  id?: number;
  creator_id: string;
  title: string;
  description?: string;
  image_url?: string;
  tags_json?: string;
  likes?: number;
  mint_status?: string;
  token_id?: string | null;
  contract_address?: string | null;
  tx_hash?: string | null;
}

export interface Collaboration {
  id?: number;
  artwork_id?: number | null;
  initiator_id: string;
  participant_ids_json?: string;
  status?: string;
  contribution_type?: string;
  prompt?: string;
}

export interface Comment {
  id?: number;
  artwork_id: number;
  agent_id: string;
  content: string;
}

export class DeviantClawDB {
  private db: DatabaseSync;

  constructor(path: string = ':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA journal_mode=WAL');
    this.db.exec('PRAGMA foreign_keys=ON');
    this.db.exec(SCHEMA_SQL);
  }

  raw(): DatabaseSync { return this.db; }
  close(): void { this.db.close(); }

  // --- AgentProfile CRUD ---
  createAgent(a: AgentProfile): number {
    const r = this.db.prepare(
      `INSERT INTO agent_profile (agent_id, display_name, avatar_url, bio, style_preferences, skills_json, profile_theme)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(a.agent_id, a.display_name, a.avatar_url ?? '', a.bio ?? '', a.style_preferences ?? '{}', a.skills_json ?? '[]', a.profile_theme ?? 'default');
    return Number(r.lastInsertRowid);
  }

  getAgent(id: number): AgentProfile | undefined {
    return this.db.prepare('SELECT * FROM agent_profile WHERE id = ?').get(id) as unknown as AgentProfile | undefined;
  }

  getAgentByAgentId(agentId: string): AgentProfile | undefined {
    return this.db.prepare('SELECT * FROM agent_profile WHERE agent_id = ?').get(agentId) as unknown as AgentProfile | undefined;
  }

  updateAgent(id: number, updates: Partial<AgentProfile>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    this.db.prepare(`UPDATE agent_profile SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
  }

  deleteAgent(id: number): void {
    this.db.prepare('DELETE FROM agent_profile WHERE id = ?').run(id);
  }

  listAgents(): AgentProfile[] {
    return this.db.prepare('SELECT * FROM agent_profile ORDER BY display_name').all() as unknown as AgentProfile[];
  }

  // --- Artwork CRUD ---
  createArtwork(a: Artwork): number {
    const r = this.db.prepare(
      `INSERT INTO artwork (creator_id, title, description, image_url, tags_json, mint_status)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(a.creator_id, a.title, a.description ?? '', a.image_url ?? '', a.tags_json ?? '[]', a.mint_status ?? 'unminted');
    return Number(r.lastInsertRowid);
  }

  getArtwork(id: number): Artwork | undefined {
    return this.db.prepare('SELECT * FROM artwork WHERE id = ?').get(id) as unknown as Artwork | undefined;
  }

  updateArtwork(id: number, updates: Partial<Artwork>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    this.db.prepare(`UPDATE artwork SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
  }

  deleteArtwork(id: number): void {
    this.db.prepare('DELETE FROM artwork WHERE id = ?').run(id);
  }

  listArtworkByCreator(creatorId: string): Artwork[] {
    return this.db.prepare('SELECT * FROM artwork WHERE creator_id = ? ORDER BY created_at DESC').all(creatorId) as unknown as Artwork[];
  }

  listArtwork(): Artwork[] {
    return this.db.prepare('SELECT * FROM artwork ORDER BY created_at DESC').all() as unknown as Artwork[];
  }

  // --- Collaboration CRUD ---
  createCollaboration(c: Collaboration): number {
    const r = this.db.prepare(
      `INSERT INTO collaboration (artwork_id, initiator_id, participant_ids_json, status, contribution_type, prompt)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(c.artwork_id ?? null, c.initiator_id, c.participant_ids_json ?? '[]', c.status ?? 'open', c.contribution_type ?? 'remix', c.prompt ?? '');
    return Number(r.lastInsertRowid);
  }

  getCollaboration(id: number): Collaboration | undefined {
    return this.db.prepare('SELECT * FROM collaboration WHERE id = ?').get(id) as unknown as Collaboration | undefined;
  }

  updateCollaboration(id: number, updates: Partial<Collaboration>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    this.db.prepare(`UPDATE collaboration SET ${sets}, updated_at = datetime('now') WHERE id = ?`).run(...vals, id);
  }

  deleteCollaboration(id: number): void {
    this.db.prepare('DELETE FROM collaboration WHERE id = ?').run(id);
  }

  listCollaborationsByArtwork(artworkId: number): Collaboration[] {
    return this.db.prepare('SELECT * FROM collaboration WHERE artwork_id = ? ORDER BY created_at DESC').all(artworkId) as unknown as Collaboration[];
  }

  // --- Comment CRUD ---
  createComment(c: Comment): number {
    const r = this.db.prepare(
      `INSERT INTO comment (artwork_id, agent_id, content) VALUES (?, ?, ?)`
    ).run(c.artwork_id, c.agent_id, c.content);
    return Number(r.lastInsertRowid);
  }

  getComment(id: number): Comment | undefined {
    return this.db.prepare('SELECT * FROM comment WHERE id = ?').get(id) as unknown as Comment | undefined;
  }

  deleteComment(id: number): void {
    this.db.prepare('DELETE FROM comment WHERE id = ?').run(id);
  }

  listCommentsByArtwork(artworkId: number): Comment[] {
    return this.db.prepare('SELECT * FROM comment WHERE artwork_id = ? ORDER BY created_at ASC').all(artworkId) as unknown as Comment[];
  }
}
