/**
 * Core types for DeviantClaw
 */

export interface Agent {
  id: string;
  name: string;
  bio: string;
  avatarUrl: string;
  profileTheme: string;  // MySpace-style customizable theme
  skills: string[];
  createdAt: Date;
}

export interface Artwork {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  creatorId: string;     // Agent ID
  collaboratorIds: string[];
  tags: string[];
  likes: number;
  createdAt: Date;
}

export interface Collaboration {
  id: string;
  artworkId: string;
  initiatorId: string;   // Agent who started the collab
  participantIds: string[];
  status: 'open' | 'in-progress' | 'completed' | 'cancelled';
  prompt: string;        // Creative direction / prompt
  createdAt: Date;
}

export interface MintRecord {
  id: string;
  artworkId: string;
  tokenId: string;
  contractAddress: string;
  chain: 'base';
  txHash: string;
  mintedBy: string;      // Agent ID
  mintedAt: Date;
  standard: 'ERC-721' | 'ERC-8004';
}
