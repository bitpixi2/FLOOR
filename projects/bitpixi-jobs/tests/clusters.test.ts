import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  CLUSTERS_API_ROUTE, CLUSTER_DETAIL_API_ROUTE,
  getClusters, getClusterByName, clustersToJson, clusterDetailToJson,
  type ClusterStateProvider,
} from '../src/visualizer/clusters.ts';

const mockProvider: ClusterStateProvider = {
  getTaskCounts(name) {
    if (name === 'bitpixi-jobs') return { active: 2, completed: 4, total: 6 };
    if (name === 'floor-agency') return { active: 1, completed: 5, total: 6 };
    return { active: 0, completed: 3, total: 5 };
  },
  getAgentStatus(_name, agentId) {
    return agentId === 'developer' ? 'working' : 'idle';
  },
  getRecentActivity(name) {
    return [`${name}: task completed`];
  },
};

describe('US-017: Project cluster visualizer - Backend API', () => {
  it('GET /api/clusters route defined', () => {
    assert.equal(CLUSTERS_API_ROUTE, '/api/clusters');
    assert.equal(CLUSTER_DETAIL_API_ROUTE, '/api/clusters/:name');
  });

  it('getClusters returns array of 3 cluster objects', () => {
    const clusters = getClusters(mockProvider);
    assert.equal(clusters.length, 3);
  });

  it('each cluster has name, agents, activeTasks, completionPct', () => {
    const clusters = getClusters(mockProvider);
    for (const c of clusters) {
      assert.ok(typeof c.name === 'string');
      assert.ok(typeof c.agents === 'number');
      assert.ok(typeof c.activeTasks === 'number');
      assert.ok(typeof c.completionPct === 'number');
      assert.ok(c.completionPct >= 0 && c.completionPct <= 100);
    }
  });

  it('cluster completionPct is calculated correctly', () => {
    const clusters = getClusters(mockProvider);
    const bp = clusters.find(c => c.name === 'bitpixi-jobs')!;
    assert.equal(bp.completionPct, 67); // 4/6 = 66.67 -> 67
    assert.equal(bp.activeTasks, 2);
    assert.equal(bp.completedTasks, 4);
  });

  it('getClusterByName returns detail with agent statuses', () => {
    const detail = getClusterByName('bitpixi-jobs', mockProvider);
    assert.ok(detail);
    assert.equal(detail.name, 'bitpixi-jobs');
    assert.equal(detail.agentList.length, 3);
    const dev = detail.agentList.find(a => a.id === 'developer');
    assert.ok(dev);
    assert.equal(dev.status, 'working');
  });

  it('getClusterByName returns null for unknown cluster', () => {
    assert.equal(getClusterByName('nonexistent', mockProvider), null);
  });

  it('API returns valid JSON', () => {
    const clusters = getClusters(mockProvider);
    const json = clustersToJson(clusters);
    const parsed = JSON.parse(json);
    assert.ok(Array.isArray(parsed));
    assert.equal(parsed.length, 3);
  });

  it('detail API returns valid JSON', () => {
    const detail = getClusterByName('deviantclaw', mockProvider)!;
    const json = clusterDetailToJson(detail);
    const parsed = JSON.parse(json);
    assert.equal(parsed.name, 'deviantclaw');
    assert.ok(Array.isArray(parsed.agentList));
    assert.ok(Array.isArray(parsed.recentActivity));
  });
});
