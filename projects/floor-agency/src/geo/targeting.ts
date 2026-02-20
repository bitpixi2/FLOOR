/**
 * FLOOR Agency - GEO Targeting Module
 */
import { AgencyDB, type GeoTarget } from '../db/database.ts';

export interface GeoTargetInput {
  campaignId: number;
  location: string;
  keywords: string[];
  aiEngines?: string[];
}

export interface GeoReport {
  campaignId: number;
  campaignName: string;
  totalTargets: number;
  targets: GeoTargetSummary[];
  statusBreakdown: Record<string, number>;
  topKeywords: string[];
}

export interface GeoTargetSummary {
  id: number;
  location: string;
  keywords: string[];
  aiEngines: string[];
  status: string;
}

/**
 * Create a GEO target for a campaign.
 */
export function createGeoTarget(db: AgencyDB, input: GeoTargetInput): number {
  return db.createGeoTarget({
    campaign_id: input.campaignId,
    location: input.location,
    keywords_json: JSON.stringify(input.keywords),
    ai_engines_json: JSON.stringify(input.aiEngines ?? ['chatgpt', 'perplexity', 'gemini']),
    status: 'pending',
  });
}

/**
 * List all GEO targets for a campaign with parsed JSON fields.
 */
export function listGeoTargets(db: AgencyDB, campaignId: number): GeoTargetSummary[] {
  const raw = db.listGeoTargetsByCampaign(campaignId);
  return raw.map(toSummary);
}

function toSummary(g: GeoTarget): GeoTargetSummary {
  return {
    id: g.id ?? 0,
    location: g.location ?? '',
    keywords: safeParseJson(g.keywords_json),
    aiEngines: safeParseJson(g.ai_engines_json),
    status: g.status ?? 'pending',
  };
}

function safeParseJson(json: string | undefined): string[] {
  if (!json) return [];
  try { return JSON.parse(json) as string[]; }
  catch { return []; }
}

/**
 * Suggest keywords based on location (simple heuristic).
 */
export function suggestKeywords(location: string, industry?: string): string[] {
  const loc = location.toLowerCase().trim();
  const base = industry ? [industry] : ['services'];
  return [
    `${base[0]} in ${loc}`,
    `best ${base[0]} ${loc}`,
    `${loc} ${base[0]} near me`,
    `top ${base[0]} ${loc}`,
    `${base[0]} ${loc} reviews`,
  ];
}

/**
 * Generate a GEO report for a campaign.
 */
export function generateGeoReport(db: AgencyDB, campaignId: number): GeoReport {
  const campaign = db.getCampaign(campaignId);
  const targets = listGeoTargets(db, campaignId);

  const statusBreakdown: Record<string, number> = {};
  const allKeywords: string[] = [];

  for (const t of targets) {
    const s = t.status;
    statusBreakdown[s] = (statusBreakdown[s] ?? 0) + 1;
    allKeywords.push(...t.keywords);
  }

  // Top keywords by frequency
  const kwCount = new Map<string, number>();
  for (const kw of allKeywords) {
    kwCount.set(kw, (kwCount.get(kw) ?? 0) + 1);
  }
  const topKeywords = [...kwCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([kw]) => kw);

  return {
    campaignId,
    campaignName: campaign?.name ?? 'Unknown',
    totalTargets: targets.length,
    targets,
    statusBreakdown,
    topKeywords,
  };
}
