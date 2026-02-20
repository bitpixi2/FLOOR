/**
 * BitPixi Jobs - Database access layer
 * Uses node:sqlite DatabaseSync
 */
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './schema.ts';

export interface Profile {
  id?: number;
  name: string;
  bio?: string;
  resume_url?: string;
  portfolio_url?: string;
  email?: string;
  phone?: string;
  location?: string;
}

export interface Skill {
  id?: number;
  name: string;
  category?: string;
  proficiency_level?: number;
}

export interface JobListing {
  id?: number;
  company: string;
  title: string;
  url?: string;
  description?: string;
  location?: string;
  salary_range?: string;
  status?: string;
  notes?: string;
  date_found?: string;
}

export interface Application {
  id?: number;
  job_id: number;
  date_applied?: string;
  status?: string;
  follow_up_date?: string | null;
  cover_letter_url?: string;
  notes?: string;
}

type SqlVal = string | number | null | bigint | Uint8Array;

function getValues<T extends Record<string, unknown>>(obj: T, fields: string[]): SqlVal[] {
  return fields.map(f => {
    const v = obj[f];
    if (v === undefined || v === null) return null;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
    return String(v);
  });
}

export class BitPixiDB {
  private db: DatabaseSync;

  raw(): DatabaseSync {
    return this.db;
  }

  constructor(path: string = ':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA journal_mode=WAL');
    this.db.exec('PRAGMA foreign_keys=ON');
    this.db.exec(SCHEMA_SQL);
  }

  close(): void {
    this.db.close();
  }

  // --- Profile CRUD ---
  createProfile(p: Profile): number {
    const stmt = this.db.prepare(
      `INSERT INTO profile (name, bio, resume_url, portfolio_url, email, phone, location)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(p.name, p.bio ?? '', p.resume_url ?? '', p.portfolio_url ?? '', p.email ?? '', p.phone ?? '', p.location ?? '');
    return Number(result.lastInsertRowid);
  }

  getProfile(id: number): Profile | undefined {
    const row = this.db.prepare('SELECT * FROM profile WHERE id = ?').get(id);
    return row as unknown as Profile | undefined;
  }

  updateProfile(id: number, updates: Partial<Profile>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    const stmt = this.db.prepare(`UPDATE profile SET ${sets}, updated_at = datetime('now') WHERE id = ?`);
    stmt.run(...vals, id);
  }

  deleteProfile(id: number): void {
    this.db.prepare('DELETE FROM profile WHERE id = ?').run(id);
  }

  // --- Skill CRUD ---
  createSkill(s: Skill): number {
    const stmt = this.db.prepare(
      `INSERT INTO skill (name, category, proficiency_level) VALUES (?, ?, ?)`
    );
    const result = stmt.run(s.name, s.category ?? 'general', s.proficiency_level ?? 1);
    return Number(result.lastInsertRowid);
  }

  getSkill(id: number): Skill | undefined {
    const row = this.db.prepare('SELECT * FROM skill WHERE id = ?').get(id);
    return row as unknown as Skill | undefined;
  }

  updateSkill(id: number, updates: Partial<Skill>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    const stmt = this.db.prepare(`UPDATE skill SET ${sets} WHERE id = ?`);
    stmt.run(...vals, id);
  }

  deleteSkill(id: number): void {
    this.db.prepare('DELETE FROM skill WHERE id = ?').run(id);
  }

  // --- JobListing CRUD ---
  createJobListing(j: JobListing): number {
    const stmt = this.db.prepare(
      `INSERT INTO job_listing (company, title, url, description, location, salary_range, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      j.company, j.title, j.url ?? '', j.description ?? '', j.location ?? '',
      j.salary_range ?? '', j.status ?? 'saved', j.notes ?? ''
    );
    return Number(result.lastInsertRowid);
  }

  getJobListing(id: number): JobListing | undefined {
    const row = this.db.prepare('SELECT * FROM job_listing WHERE id = ?').get(id);
    return row as unknown as JobListing | undefined;
  }

  listJobListings(status?: string): JobListing[] {
    if (status) {
      return this.db.prepare('SELECT * FROM job_listing WHERE status = ? ORDER BY date_found DESC').all(status) as unknown as JobListing[];
    }
    return this.db.prepare('SELECT * FROM job_listing ORDER BY date_found DESC').all() as unknown as JobListing[];
  }

  updateJobListing(id: number, updates: Partial<JobListing>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    const stmt = this.db.prepare(`UPDATE job_listing SET ${sets}, updated_at = datetime('now') WHERE id = ?`);
    stmt.run(...vals, id);
  }

  deleteJobListing(id: number): void {
    this.db.prepare('DELETE FROM job_listing WHERE id = ?').run(id);
  }

  // --- Application CRUD ---
  createApplication(a: Application): number {
    const stmt = this.db.prepare(
      `INSERT INTO application (job_id, status, follow_up_date, cover_letter_url, notes)
       VALUES (?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      a.job_id, a.status ?? 'applied', a.follow_up_date ?? null,
      a.cover_letter_url ?? '', a.notes ?? ''
    );
    return Number(result.lastInsertRowid);
  }

  getApplication(id: number): Application | undefined {
    const row = this.db.prepare('SELECT * FROM application WHERE id = ?').get(id);
    return row as unknown as Application | undefined;
  }

  listApplicationsByJob(jobId: number): Application[] {
    return this.db.prepare('SELECT * FROM application WHERE job_id = ? ORDER BY date_applied DESC').all(jobId) as unknown as Application[];
  }

  updateApplication(id: number, updates: Partial<Application>): void {
    const fields = Object.keys(updates).filter(k => k !== 'id');
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const vals = getValues(updates as Record<string, unknown>, fields);
    const stmt = this.db.prepare(`UPDATE application SET ${sets}, updated_at = datetime('now') WHERE id = ?`);
    stmt.run(...vals, id);
  }

  deleteApplication(id: number): void {
    this.db.prepare('DELETE FROM application WHERE id = ?').run(id);
  }
}
