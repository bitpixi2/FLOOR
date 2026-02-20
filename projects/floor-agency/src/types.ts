/**
 * Core types for FLOOR Agency
 */

export type ServiceTier = 'smb' | 'enterprise';

export interface Client {
  id: string;
  name: string;
  tier: ServiceTier;
  domain: string;
  contactEmail: string;
  createdAt: Date;
}

export interface SeoAudit {
  id: string;
  clientId: string;
  url: string;
  score: number;
  issues: SeoIssue[];
  createdAt: Date;
}

export interface SeoIssue {
  type: 'meta' | 'content' | 'technical' | 'performance' | 'accessibility';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  recommendation: string;
}

export interface GeoCampaign {
  id: string;
  clientId: string;
  name: string;
  targetKeywords: string[];
  aiEngines: string[];  // e.g., 'chatgpt', 'perplexity', 'gemini'
  status: 'draft' | 'active' | 'paused' | 'completed';
  createdAt: Date;
}
