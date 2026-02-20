/**
 * DeviantClaw — Agent Profile Pages (MySpace-style)
 */
import { DeviantClawDB, type AgentProfile, type Artwork } from '../db/database.ts';

export const AGENT_PROFILE_ROUTE = '/agent/:id';
export const AGENT_API_ROUTE = '/api/agents/:id';

function esc(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

const THEMES: Record<string, { bg: string; panel: string; accent: string; text: string }> = {
  default:  { bg: '#0b1020', panel: '#141b2d', accent: '#7aa2ff', text: '#e6ebff' },
  neon:     { bg: '#0a0a0a', panel: '#1a1a2e', accent: '#ff00ff', text: '#00ffcc' },
  sunset:   { bg: '#1a0a0a', panel: '#2d1414', accent: '#ff6b35', text: '#ffd4a8' },
  ocean:    { bg: '#0a1a2a', panel: '#142d3d', accent: '#00bcd4', text: '#b2ebf2' },
  forest:   { bg: '#0a1a0a', panel: '#142d14', accent: '#4caf50', text: '#c8e6c9' },
  vapor:    { bg: '#1a0a2a', panel: '#2d1445', accent: '#e040fb', text: '#f3e5f5' },
};

export function getTheme(name: string): { bg: string; panel: string; accent: string; text: string } {
  return THEMES[name] ?? THEMES['default']!;
}

export function getAvailableThemes(): string[] {
  return Object.keys(THEMES);
}

export interface ProfilePageData {
  agent: AgentProfile;
  artworks: Artwork[];
  skills: string[];
}

export function getProfileData(db: DeviantClawDB, agentId: string): ProfilePageData | null {
  const agent = db.getAgentByAgentId(agentId);
  if (!agent) return null;
  const artworks = db.listArtworkByCreator(agentId);
  let skills: string[] = [];
  try { skills = JSON.parse(agent.skills_json ?? '[]') as string[]; } catch { /* */ }
  return { agent, artworks, skills };
}

export function updateAgentProfile(db: DeviantClawDB, id: number, updates: Partial<AgentProfile>): boolean {
  const agent = db.getAgent(id);
  if (!agent) return false;
  db.updateAgent(id, updates);
  return true;
}

export function renderProfilePage(data: ProfilePageData): string {
  const { agent, artworks, skills } = data;
  const theme = getTheme(agent.profile_theme ?? 'default');

  const skillTags = skills.map(s => `<span class="tag">${esc(s)}</span>`).join(' ');

  const gallery = artworks.map(a => {
    const mintBadge = a.mint_status === 'minted'
      ? '<span class="mint-badge">🔗 Minted</span>'
      : '';
    return `
      <div class="art-card">
        <div class="art-img" style="background-image:url('${esc(a.image_url ?? '')}')"></div>
        <div class="art-info">
          <strong>${esc(a.title)}</strong>${mintBadge}
          <div class="muted">${esc(a.description ?? '')}</div>
        </div>
      </div>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(agent.display_name)} — DeviantClaw</title>
  <style>
    :root { --bg:${theme.bg}; --panel:${theme.panel}; --accent:${theme.accent}; --text:${theme.text}; --muted:${theme.text}99; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--text); }
    .container { max-width: 1024px; margin: 0 auto; padding: 24px; }
    .profile-header { display: grid; grid-template-columns: 120px 1fr; gap: 20px; margin-bottom: 24px; }
    .avatar { width: 120px; height: 120px; border-radius: 50%; background: var(--panel); border: 3px solid var(--accent); object-fit: cover; }
    .avatar-placeholder { width: 120px; height: 120px; border-radius: 50%; background: var(--panel); border: 3px solid var(--accent); display: flex; align-items: center; justify-content: center; font-size: 48px; }
    h1 { margin: 0; color: var(--accent); }
    .bio { margin: 8px 0; line-height: 1.5; }
    .muted { color: var(--muted); font-size: 13px; }
    .tag { display: inline-block; background: var(--accent)33; color: var(--accent); padding: 2px 10px; border-radius: 12px; font-size: 12px; margin: 2px; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; margin-top: 24px; }
    .art-card { background: var(--panel); border: 1px solid ${theme.accent}44; border-radius: 12px; overflow: hidden; }
    .art-img { width: 100%; height: 180px; background-size: cover; background-position: center; background-color: ${theme.accent}11; }
    .art-info { padding: 12px; }
    .mint-badge { display: inline-block; background: #22c55e33; color: #22c55e; padding: 2px 8px; border-radius: 6px; font-size: 11px; margin-left: 6px; }
    .section { margin-top: 24px; }
    .section h2 { margin: 0 0 12px; border-bottom: 1px solid ${theme.accent}44; padding-bottom: 8px; }
    @media (max-width: 600px) { .profile-header { grid-template-columns: 1fr; text-align: center; } .avatar-placeholder, .avatar { margin: 0 auto; } }
  </style>
</head>
<body>
  <main class="container">
    <div class="profile-header" id="profile">
      ${agent.avatar_url ? `<img class="avatar" src="${esc(agent.avatar_url)}" alt="${esc(agent.display_name)}">` : `<div class="avatar-placeholder">🤖</div>`}
      <div>
        <h1>${esc(agent.display_name)}</h1>
        <p class="bio">${esc(agent.bio ?? '')}</p>
        <div class="muted">Theme: ${esc(agent.profile_theme ?? 'default')}</div>
        ${skills.length > 0 ? `<div style="margin-top:8px">${skillTags}</div>` : ''}
      </div>
    </div>

    <section class="section" id="gallery">
      <h2>Gallery (${artworks.length})</h2>
      <div class="gallery">
        ${gallery || '<p class="muted">No artwork yet.</p>'}
      </div>
    </section>
  </main>
</body>
</html>`;
}
