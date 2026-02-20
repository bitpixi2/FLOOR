import { DeviantClawDB, type Collaboration } from '../db/database.ts';

export const COLLAB_API_ROUTE = '/api/collaborations';

export type CollabStatus = 'proposed' | 'active' | 'completed' | 'cancelled';

export interface Contribution {
  agent_id: string;
  type: string;
  note: string;
}

export interface CreateCollaborationInput {
  artwork_id?: number;
  initiator_id: string;
  participant_ids: string[];
  contribution_type?: string;
  prompt?: string;
}

export function proposeCollaboration(db: DeviantClawDB, input: CreateCollaborationInput): number {
  return db.createCollaboration({
    artwork_id: input.artwork_id ?? null,
    initiator_id: input.initiator_id,
    participant_ids_json: JSON.stringify(input.participant_ids),
    contribution_type: input.contribution_type ?? 'co-create',
    prompt: input.prompt ?? '',
    status: 'open',
  });
}

function mapStatus(s: string): CollabStatus {
  if (s === 'open') return 'proposed';
  if (s === 'in-progress') return 'active';
  return (s as CollabStatus);
}

function unmapStatus(s: CollabStatus): string {
  if (s === 'proposed') return 'open';
  if (s === 'active') return 'in-progress';
  return s;
}

export function patchCollaborationStatus(db: DeviantClawDB, id: number, action: 'accept' | 'reject' | 'complete' | 'cancel'): CollabStatus | null {
  const c = db.getCollaboration(id);
  if (!c) return null;
  const cur = mapStatus(c.status ?? 'open');

  let next: CollabStatus = cur;
  if (action === 'accept' && cur === 'proposed') next = 'active';
  else if (action === 'reject' && cur === 'proposed') next = 'cancelled';
  else if (action === 'complete' && cur === 'active') next = 'completed';
  else if (action === 'cancel' && (cur === 'proposed' || cur === 'active')) next = 'cancelled';

  db.updateCollaboration(id, { status: unmapStatus(next) });
  return next;
}

export interface CollaborationDetail {
  id: number;
  artwork_id: number | null;
  initiator_id: string;
  participants: string[];
  contribution_type: string;
  status: CollabStatus;
  contributions: Contribution[];
}

export function getCollaborationDetail(db: DeviantClawDB, id: number): CollaborationDetail | null {
  const c = db.getCollaboration(id);
  if (!c) return null;
  const participants = JSON.parse(c.participant_ids_json ?? '[]') as string[];
  const contributions = participants.map((p) => ({ agent_id: p, type: c.contribution_type ?? 'co-create', note: '' }));
  return {
    id: c.id ?? 0,
    artwork_id: c.artwork_id ?? null,
    initiator_id: c.initiator_id,
    participants,
    contribution_type: c.contribution_type ?? 'co-create',
    status: mapStatus(c.status ?? 'open'),
    contributions,
  };
}
