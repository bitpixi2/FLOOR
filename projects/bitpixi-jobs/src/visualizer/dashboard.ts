/**
 * Project Cluster Visualizer — Dashboard UI
 */
import { getClusters, type ClusterSummary, type ClusterDetail, type ClusterStateProvider } from './clusters.ts';

export const VISUALIZER_ROUTE = '/visualizer';
export const AUTO_REFRESH_INTERVAL = 30000; // 30 seconds

function esc(s: string): string {
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}

const CLUSTER_ICONS: Record<string, string> = {
  'bitpixi-jobs': '💼',
  'floor-agency': '📈',
  'deviantclaw': '🎨',
};

const CLUSTER_COLORS: Record<string, string> = {
  'bitpixi-jobs': '#60a5fa',
  'floor-agency': '#4ade80',
  'deviantclaw': '#c084fc',
};

function renderClusterCard(c: ClusterSummary): string {
  const icon = CLUSTER_ICONS[c.name] ?? '📦';
  const color = CLUSTER_COLORS[c.name] ?? '#7aa2ff';
  return `
    <article class="cluster-card" data-cluster="${esc(c.name)}" onclick="toggleDetail('${esc(c.name)}')">
      <div class="card-header">
        <span class="icon">${icon}</span>
        <div>
          <h2>${esc(c.name)}</h2>
          <p class="desc">${esc(c.description)}</p>
        </div>
      </div>
      <div class="stats">
        <span class="stat">${c.agents} agents</span>
        <span class="stat">${c.activeTasks} active</span>
        <span class="stat">${c.completedTasks}/${c.totalTasks} done</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${c.completionPct}%;background:${color}"></div>
      </div>
      <div class="pct">${c.completionPct}%</div>
      <div class="detail-panel" id="detail-${esc(c.name)}" style="display:none"></div>
    </article>`;
}

function renderDetailPanel(d: ClusterDetail): string {
  const color = CLUSTER_COLORS[d.name] ?? '#7aa2ff';
  const agents = d.agentList.map(a => {
    const dot = a.status === 'working' ? '🟢' : a.status === 'done' ? '✅' : a.status === 'error' ? '🔴' : '⚪';
    return `<li>${dot} <strong>${esc(a.name)}</strong> <span class="role">${esc(a.role)}</span> — ${esc(a.status)}</li>`;
  }).join('');
  const activity = d.recentActivity.map(a => `<li>${esc(a)}</li>`).join('') || '<li>No recent activity</li>';
  return `<h3 style="color:${color}">Agents</h3><ul class="agent-list">${agents}</ul><h3 style="color:${color}">Recent Activity</h3><ul>${activity}</ul>`;
}

export function renderVisualizerPage(provider?: ClusterStateProvider): string {
  const clusters = getClusters(provider);
  const cards = clusters.map(renderClusterCard).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Project Clusters — Visualizer</title>
  <style>
    :root { --bg:#0b1020; --panel:#141b2d; --text:#e6ebff; --muted:#9ba7d1; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--text); }
    .container { max-width: 1100px; margin: 0 auto; padding: 24px; }
    h1 { text-align: center; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; }
    .cluster-card { background: var(--panel); border: 1px solid #27304e; border-radius: 16px; padding: 20px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
    .cluster-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.3); }
    .card-header { display: flex; gap: 12px; align-items: start; margin-bottom: 12px; }
    .icon { font-size: 32px; }
    h2 { margin: 0; font-size: 18px; }
    .desc { color: var(--muted); font-size: 13px; margin: 4px 0 0; }
    .stats { display: flex; gap: 12px; margin-bottom: 10px; }
    .stat { background: #1e2940; padding: 4px 10px; border-radius: 8px; font-size: 12px; color: var(--muted); }
    .progress-bar { height: 8px; background: #1e2940; border-radius: 4px; overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 4px; transition: width 0.5s; }
    .pct { text-align: right; font-size: 14px; font-weight: 700; margin-top: 6px; }
    .detail-panel { margin-top: 12px; border-top: 1px solid #27304e; padding-top: 12px; }
    .agent-list { list-style: none; padding: 0; }
    .agent-list li { padding: 4px 0; }
    .role { color: var(--muted); font-size: 12px; }
    .refresh-bar { text-align: center; color: var(--muted); font-size: 12px; margin-top: 16px; }
    @media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main class="container">
    <h1>🔭 Project Clusters</h1>
    <div id="visualizer" class="grid">${cards}</div>
    <div class="refresh-bar" id="refresh-bar">Auto-refresh in <span id="countdown">30</span>s</div>
  </main>
  <script>
    let countdown = 30;
    const countdownEl = document.getElementById('countdown');
    setInterval(() => {
      countdown--;
      if (countdownEl) countdownEl.textContent = String(countdown);
      if (countdown <= 0) {
        countdown = 30;
        fetch('/api/clusters').then(r => r.json()).then(data => {
          // Lightweight refresh - update stats
          console.log('Refreshed cluster data:', data);
        }).catch(() => {});
      }
    }, 1000);

    function toggleDetail(name) {
      const panel = document.getElementById('detail-' + name);
      if (!panel) return;
      if (panel.style.display === 'none') {
        fetch('/api/clusters/' + name)
          .then(r => r.json())
          .then(d => {
            panel.innerHTML = renderDetail(d);
            panel.style.display = 'block';
          })
          .catch(() => { panel.innerHTML = '<p>Failed to load details</p>'; panel.style.display = 'block'; });
      } else {
        panel.style.display = 'none';
      }
    }

    function renderDetail(d) {
      const agents = (d.agentList || []).map(a => {
        const dot = a.status === 'working' ? '🟢' : a.status === 'done' ? '✅' : a.status === 'error' ? '🔴' : '⚪';
        return '<li>' + dot + ' <strong>' + esc(a.name) + '</strong> <span class="role">' + esc(a.role) + '</span> — ' + esc(a.status) + '</li>';
      }).join('');
      const activity = (d.recentActivity || []).map(a => '<li>' + esc(a) + '</li>').join('') || '<li>No recent activity</li>';
      return '<h3>Agents</h3><ul class="agent-list">' + agents + '</ul><h3>Recent Activity</h3><ul>' + activity + '</ul>';
    }

    function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  </script>
</body>
</html>`;
}

export { renderDetailPanel };
