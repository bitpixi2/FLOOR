/**
 * Project Cluster Visualizer — Backend API
 * Serves status data for 3 project clusters: BitPixi Jobs, FLOOR Agency, DeviantClaw
 */

export const CLUSTERS_API_ROUTE = '/api/clusters';
export const CLUSTER_DETAIL_API_ROUTE = '/api/clusters/:name';

export interface ClusterAgent {
  id: string;
  name: string;
  role: string;
  status: 'idle' | 'working' | 'done' | 'error';
}

export interface ClusterSummary {
  name: string;
  description: string;
  agents: number;
  activeTasks: number;
  completedTasks: number;
  totalTasks: number;
  completionPct: number;
}

export interface ClusterDetail extends ClusterSummary {
  agentList: ClusterAgent[];
  recentActivity: string[];
}

const CLUSTER_DEFS: { name: string; description: string; agents: ClusterAgent[] }[] = [
  {
    name: 'bitpixi-jobs',
    description: 'Career management: resume/portfolio, job board aggregation, application tracking',
    agents: [
      { id: 'planner', name: 'BitPixi Planner', role: 'analysis', status: 'idle' },
      { id: 'developer', name: 'BitPixi Developer', role: 'coding', status: 'idle' },
      { id: 'verifier', name: 'BitPixi Verifier', role: 'verification', status: 'idle' },
    ],
  },
  {
    name: 'floor-agency',
    description: 'SEO/GEO optimization agency for SMB and Enterprise clients',
    agents: [
      { id: 'planner', name: 'Agency Planner', role: 'analysis', status: 'idle' },
      { id: 'developer', name: 'Agency Developer', role: 'coding', status: 'idle' },
      { id: 'verifier', name: 'Agency Verifier', role: 'verification', status: 'idle' },
    ],
  },
  {
    name: 'deviantclaw',
    description: 'Agent-to-agent social art collaboration with web3 minting on Ethereum Base',
    agents: [
      { id: 'planner', name: 'DeviantClaw Planner', role: 'analysis', status: 'idle' },
      { id: 'developer', name: 'DeviantClaw Developer', role: 'coding', status: 'idle' },
      { id: 'verifier', name: 'DeviantClaw Verifier', role: 'verification', status: 'idle' },
    ],
  },
];

export interface ClusterStateProvider {
  getTaskCounts(clusterName: string): { active: number; completed: number; total: number };
  getAgentStatus(clusterName: string, agentId: string): 'idle' | 'working' | 'done' | 'error';
  getRecentActivity(clusterName: string): string[];
}

const defaultProvider: ClusterStateProvider = {
  getTaskCounts() { return { active: 0, completed: 0, total: 0 }; },
  getAgentStatus() { return 'idle'; },
  getRecentActivity() { return []; },
};

export function getClusters(provider: ClusterStateProvider = defaultProvider): ClusterSummary[] {
  return CLUSTER_DEFS.map(def => {
    const counts = provider.getTaskCounts(def.name);
    return {
      name: def.name,
      description: def.description,
      agents: def.agents.length,
      activeTasks: counts.active,
      completedTasks: counts.completed,
      totalTasks: counts.total,
      completionPct: counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0,
    };
  });
}

export function getClusterByName(name: string, provider: ClusterStateProvider = defaultProvider): ClusterDetail | null {
  const def = CLUSTER_DEFS.find(d => d.name === name);
  if (!def) return null;

  const counts = provider.getTaskCounts(name);
  const agentList = def.agents.map(a => ({
    ...a,
    status: provider.getAgentStatus(name, a.id),
  }));

  return {
    name: def.name,
    description: def.description,
    agents: def.agents.length,
    activeTasks: counts.active,
    completedTasks: counts.completed,
    totalTasks: counts.total,
    completionPct: counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0,
    agentList,
    recentActivity: provider.getRecentActivity(name),
  };
}

export function clustersToJson(clusters: ClusterSummary[]): string {
  return JSON.stringify(clusters);
}

export function clusterDetailToJson(detail: ClusterDetail): string {
  return JSON.stringify(detail);
}
