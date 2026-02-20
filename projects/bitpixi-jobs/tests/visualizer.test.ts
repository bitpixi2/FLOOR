import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { VISUALIZER_ROUTE, AUTO_REFRESH_INTERVAL, renderVisualizerPage, renderDetailPanel } from '../src/visualizer/dashboard.ts';
import { type ClusterStateProvider } from '../src/visualizer/clusters.ts';

const mockProvider: ClusterStateProvider = {
  getTaskCounts(name) {
    if (name === 'bitpixi-jobs') return { active: 1, completed: 4, total: 6 };
    if (name === 'floor-agency') return { active: 2, completed: 5, total: 8 };
    return { active: 0, completed: 5, total: 5 };
  },
  getAgentStatus(_n, id) { return id === 'developer' ? 'working' : 'idle'; },
  getRecentActivity() { return ['Task completed']; },
};

describe('US-018: Project cluster visualizer - Dashboard UI', () => {
  it('visualizer route is /visualizer', () => {
    assert.equal(VISUALIZER_ROUTE, '/visualizer');
  });

  it('renders page with 3 cluster cards', () => {
    const html = renderVisualizerPage(mockProvider);
    assert.ok(html.includes('id="visualizer"'));
    assert.ok(html.includes('data-cluster="bitpixi-jobs"'));
    assert.ok(html.includes('data-cluster="floor-agency"'));
    assert.ok(html.includes('data-cluster="deviantclaw"'));
  });

  it('each card displays project name, agent count, and progress bar', () => {
    const html = renderVisualizerPage(mockProvider);
    assert.ok(html.includes('bitpixi-jobs'));
    assert.ok(html.includes('3 agents'));
    assert.ok(html.includes('class="progress-bar"'));
    assert.ok(html.includes('class="progress-fill"'));
  });

  it('cards are clickable to show detail', () => {
    const html = renderVisualizerPage(mockProvider);
    assert.ok(html.includes("toggleDetail('bitpixi-jobs')"));
    assert.ok(html.includes('class="detail-panel"'));
  });

  it('page auto-refreshes every 30 seconds', () => {
    assert.equal(AUTO_REFRESH_INTERVAL, 30000);
    const html = renderVisualizerPage(mockProvider);
    assert.ok(html.includes('id="refresh-bar"'));
    assert.ok(html.includes('id="countdown"'));
    assert.ok(html.includes('/api/clusters'));
  });

  it('renders progress percentages', () => {
    const html = renderVisualizerPage(mockProvider);
    assert.ok(html.includes('67%')); // bitpixi: 4/6
    assert.ok(html.includes('63%')); // agency: 5/8
    assert.ok(html.includes('100%')); // deviantclaw: 5/5
  });

  it('renderDetailPanel produces agent list HTML', async () => {
    const { getClusterByName } = await import('../src/visualizer/clusters.ts');
    const detail = getClusterByName('bitpixi-jobs', mockProvider)!;
    const html = renderDetailPanel(detail);
    assert.ok(html.includes('class="agent-list"'));
    assert.ok(html.includes('BitPixi Developer'));
    assert.ok(html.includes('working'));
  });
});
