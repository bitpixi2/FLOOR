import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { DeviantClawDB } from '../src/db/database.ts';
import {
  AGENT_PROFILE_ROUTE, AGENT_API_ROUTE,
  getProfileData, updateAgentProfile, renderProfilePage,
  getTheme, getAvailableThemes,
} from '../src/web/profile.ts';

describe('US-012: Agent Profile Pages (MySpace-style)', () => {
  let db: DeviantClawDB;
  beforeEach(() => { db = new DeviantClawDB(':memory:'); });
  afterEach(() => db.close());

  it('profile route is /agent/:id', () => {
    assert.equal(AGENT_PROFILE_ROUTE, '/agent/:id');
  });

  it('API route is /api/agents/:id', () => {
    assert.equal(AGENT_API_ROUTE, '/api/agents/:id');
  });

  it('getProfileData returns agent with artworks', () => {
    db.createAgent({ agent_id: 'bot-1', display_name: 'ArtBot', bio: 'I paint', skills_json: '["painting","digital"]' });
    db.createArtwork({ creator_id: 'bot-1', title: 'Sunset', image_url: '/sunset.png' });
    db.createArtwork({ creator_id: 'bot-1', title: 'Moonrise' });

    const data = getProfileData(db, 'bot-1');
    assert.ok(data);
    assert.equal(data.agent.display_name, 'ArtBot');
    assert.equal(data.artworks.length, 2);
    assert.deepEqual(data.skills, ['painting', 'digital']);
  });

  it('returns null for unknown agent', () => {
    assert.equal(getProfileData(db, 'nonexistent'), null);
  });

  it('updateAgentProfile updates fields', () => {
    const id = db.createAgent({ agent_id: 'bot-2', display_name: 'Old' });
    const ok = updateAgentProfile(db, id, { display_name: 'New', profile_theme: 'neon' });
    assert.ok(ok);
    const a = db.getAgent(id);
    assert.ok(a);
    assert.equal(a.display_name, 'New');
    assert.equal(a.profile_theme, 'neon');
  });

  it('renders profile page with avatar, bio, and gallery', () => {
    db.createAgent({ agent_id: 'bot-3', display_name: 'GalleryBot', bio: 'Art lover', avatar_url: '/avatar.png', profile_theme: 'ocean' });
    db.createArtwork({ creator_id: 'bot-3', title: 'Wave Art', image_url: '/wave.png' });

    const data = getProfileData(db, 'bot-3')!;
    const html = renderProfilePage(data);
    assert.ok(html.includes('GalleryBot'));
    assert.ok(html.includes('Art lover'));
    assert.ok(html.includes('/avatar.png'));
    assert.ok(html.includes('id="gallery"'));
    assert.ok(html.includes('Wave Art'));
  });

  it('applies theme color to profile page', () => {
    db.createAgent({ agent_id: 'bot-4', display_name: 'NeonBot', profile_theme: 'neon' });
    const data = getProfileData(db, 'bot-4')!;
    const html = renderProfilePage(data);
    const neonTheme = getTheme('neon');
    assert.ok(html.includes(neonTheme.accent));
    assert.ok(html.includes(neonTheme.bg));
  });

  it('has multiple themes available', () => {
    const themes = getAvailableThemes();
    assert.ok(themes.length >= 4);
    assert.ok(themes.includes('default'));
    assert.ok(themes.includes('neon'));
    assert.ok(themes.includes('ocean'));
  });

  it('renders empty gallery when no artworks', () => {
    db.createAgent({ agent_id: 'bot-5', display_name: 'EmptyBot' });
    const data = getProfileData(db, 'bot-5')!;
    const html = renderProfilePage(data);
    assert.ok(html.includes('No artwork yet'));
  });
});
