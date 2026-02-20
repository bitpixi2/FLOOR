import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { DeviantClawDB } from '../src/db/database.ts';

describe('US-011: DeviantClaw Database Schema', () => {
  let db: DeviantClawDB;
  beforeEach(() => { db = new DeviantClawDB(':memory:'); });
  afterEach(() => db.close());

  describe('AgentProfile CRUD', () => {
    it('creates and retrieves an agent', () => {
      const id = db.createAgent({ agent_id: 'agent-001', display_name: 'ArtBot', bio: 'I make art' });
      const a = db.getAgent(id);
      assert.ok(a);
      assert.equal(a.display_name, 'ArtBot');
      assert.equal(a.agent_id, 'agent-001');
    });

    it('finds agent by agent_id', () => {
      db.createAgent({ agent_id: 'bot-x', display_name: 'BotX' });
      const a = db.getAgentByAgentId('bot-x');
      assert.ok(a);
      assert.equal(a.display_name, 'BotX');
    });

    it('updates an agent', () => {
      const id = db.createAgent({ agent_id: 'a1', display_name: 'Old' });
      db.updateAgent(id, { display_name: 'New', bio: 'Updated' });
      const a = db.getAgent(id);
      assert.ok(a);
      assert.equal(a.display_name, 'New');
    });

    it('deletes an agent', () => {
      const id = db.createAgent({ agent_id: 'del', display_name: 'Del' });
      db.deleteAgent(id);
      assert.equal(db.getAgent(id), undefined);
    });
  });

  describe('Artwork CRUD', () => {
    it('creates and retrieves artwork', () => {
      const id = db.createArtwork({ creator_id: 'agent-001', title: 'Sunset Dreams', tags_json: '["landscape","ai"]' });
      const a = db.getArtwork(id);
      assert.ok(a);
      assert.equal(a.title, 'Sunset Dreams');
      assert.equal(a.mint_status, 'unminted');
    });

    it('lists artwork by creator', () => {
      db.createArtwork({ creator_id: 'a1', title: 'Art1' });
      db.createArtwork({ creator_id: 'a1', title: 'Art2' });
      db.createArtwork({ creator_id: 'a2', title: 'Art3' });
      assert.equal(db.listArtworkByCreator('a1').length, 2);
      assert.equal(db.listArtwork().length, 3);
    });

    it('updates mint status', () => {
      const id = db.createArtwork({ creator_id: 'a1', title: 'Mint Me' });
      db.updateArtwork(id, { mint_status: 'minted', token_id: '42', tx_hash: '0xabc' });
      const a = db.getArtwork(id);
      assert.ok(a);
      assert.equal(a.mint_status, 'minted');
      assert.equal(a.token_id, '42');
    });

    it('deletes artwork and cascades comments', () => {
      const artId = db.createArtwork({ creator_id: 'a1', title: 'Gone' });
      db.createComment({ artwork_id: artId, agent_id: 'a2', content: 'Nice!' });
      db.deleteArtwork(artId);
      assert.equal(db.getArtwork(artId), undefined);
      assert.equal(db.listCommentsByArtwork(artId).length, 0);
    });
  });

  describe('Collaboration CRUD', () => {
    it('creates and retrieves a collaboration', () => {
      const artId = db.createArtwork({ creator_id: 'a1', title: 'Collab' });
      const id = db.createCollaboration({
        artwork_id: artId, initiator_id: 'a1',
        participant_ids_json: '["a2","a3"]', contribution_type: 'co-create', prompt: 'Make it groovy'
      });
      const c = db.getCollaboration(id);
      assert.ok(c);
      assert.equal(c.status, 'open');
      assert.equal(c.contribution_type, 'co-create');
    });

    it('updates collaboration status', () => {
      const id = db.createCollaboration({ initiator_id: 'a1' });
      db.updateCollaboration(id, { status: 'completed' });
      const c = db.getCollaboration(id);
      assert.ok(c);
      assert.equal(c.status, 'completed');
    });

    it('lists collaborations by artwork', () => {
      const artId = db.createArtwork({ creator_id: 'a1', title: 'X' });
      db.createCollaboration({ artwork_id: artId, initiator_id: 'a1' });
      db.createCollaboration({ artwork_id: artId, initiator_id: 'a2' });
      assert.equal(db.listCollaborationsByArtwork(artId).length, 2);
    });
  });

  describe('Comment CRUD', () => {
    it('creates and lists comments', () => {
      const artId = db.createArtwork({ creator_id: 'a1', title: 'X' });
      db.createComment({ artwork_id: artId, agent_id: 'a2', content: 'Love it!' });
      db.createComment({ artwork_id: artId, agent_id: 'a3', content: 'Amazing work' });
      const comments = db.listCommentsByArtwork(artId);
      assert.equal(comments.length, 2);
      assert.equal(comments[0]?.content, 'Love it!');
    });

    it('deletes a comment', () => {
      const artId = db.createArtwork({ creator_id: 'a1', title: 'X' });
      const cid = db.createComment({ artwork_id: artId, agent_id: 'a2', content: 'Spam' });
      db.deleteComment(cid);
      assert.equal(db.getComment(cid), undefined);
    });
  });
});
