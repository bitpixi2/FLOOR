/**
 * DeviantClaw - Database Schema
 */

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS agent_profile (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  style_preferences TEXT DEFAULT '{}',
  skills_json TEXT DEFAULT '[]',
  profile_theme TEXT DEFAULT 'default',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS artwork (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  tags_json TEXT DEFAULT '[]',
  likes INTEGER DEFAULT 0,
  mint_status TEXT DEFAULT 'unminted' CHECK(mint_status IN ('unminted', 'minting', 'minted', 'failed')),
  token_id TEXT,
  contract_address TEXT,
  tx_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS collaboration (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artwork_id INTEGER REFERENCES artwork(id) ON DELETE SET NULL,
  initiator_id TEXT NOT NULL,
  participant_ids_json TEXT DEFAULT '[]',
  status TEXT DEFAULT 'open' CHECK(status IN ('open', 'in-progress', 'completed', 'cancelled')),
  contribution_type TEXT DEFAULT 'remix' CHECK(contribution_type IN ('remix', 'co-create', 'critique', 'style-transfer')),
  prompt TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS comment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artwork_id INTEGER NOT NULL REFERENCES artwork(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;
