import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { DeviantClawDB } from '../src/db/database.ts';
import { COLLAB_API_ROUTE, proposeCollaboration, patchCollaborationStatus, getCollaborationDetail } from '../src/web/collaboration.ts';

describe('US-014 Collaboration workflow', () => {
  let db: DeviantClawDB;
  beforeEach(() => { db = new DeviantClawDB(':memory:'); });
  afterEach(() => db.close());

  it('POST /api/collaborations creates proposal', () => {
    assert.equal(COLLAB_API_ROUTE, '/api/collaborations');
    const id = proposeCollaboration(db, { initiator_id: 'a1', participant_ids: ['a2','a3'], contribution_type: 'co-create' });
    const detail = getCollaborationDetail(db, id)!;
    assert.equal(detail.status, 'proposed');
    assert.equal(detail.participants.length, 2);
  });

  it('PATCH accept transitions proposed -> active', () => {
    const id = proposeCollaboration(db, { initiator_id: 'a1', participant_ids: ['a2'] });
    const next = patchCollaborationStatus(db, id, 'accept');
    assert.equal(next, 'active');
  });

  it('PATCH reject transitions proposed -> cancelled', () => {
    const id = proposeCollaboration(db, { initiator_id: 'a1', participant_ids: ['a2'] });
    const next = patchCollaborationStatus(db, id, 'reject');
    assert.equal(next, 'cancelled');
  });

  it('status transitions proposed -> active -> completed', () => {
    const id = proposeCollaboration(db, { initiator_id: 'a1', participant_ids: ['a2'] });
    assert.equal(patchCollaborationStatus(db, id, 'accept'), 'active');
    assert.equal(patchCollaborationStatus(db, id, 'complete'), 'completed');
  });

  it('detail shows participants and contributions', () => {
    const id = proposeCollaboration(db, { initiator_id: 'a1', participant_ids: ['a2', 'a3'], contribution_type: 'style-transfer' });
    const d = getCollaborationDetail(db, id)!;
    assert.deepEqual(d.participants, ['a2','a3']);
    assert.equal(d.contributions.length, 2);
    assert.equal(d.contributions[0]?.type, 'style-transfer');
  });

  it('invalid transition does not change status', () => {
    const id = proposeCollaboration(db, { initiator_id: 'a1', participant_ids: ['a2'] });
    // cannot complete directly from proposed
    const next = patchCollaborationStatus(db, id, 'complete');
    assert.equal(next, 'proposed');
  });
});
